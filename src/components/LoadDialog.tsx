import { useEffect, useState, type FormEvent } from "react";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Field, SelectInput, TextInput } from "./ui/Field";
import { warehouseApi } from "../services/api";
import { toProblem } from "../services/http";
import type { WarehouseLocation } from "../types";

interface Props {
  open: boolean;
  freeLocations: WarehouseLocation[];
  initialLocation: string | null;
  onClose: () => void;
  onLoaded: (palletNumber: string, location: string) => void;
  onConflict: () => void;
}

const EMPTY = { pallet_number: "", barcode: "", product_name: "", quantity: "", location: "" };

export function LoadDialog({ open, freeLocations, initialLocation, onClose, onLoaded, onConflict }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Fresh form each time the dialog opens, with the clicked location preselected.
  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY, location: initialLocation ?? "" });
      setErrors({});
      setFormError(null);
    }
  }, [open, initialLocation]);

  const set = (field: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  function validateLocally() {
    const found: Record<string, string> = {};
    if (!form.pallet_number.trim()) found.pallet_number = "Enter the pallet number.";
    if (!form.barcode.trim()) found.barcode = "Enter the barcode.";
    if (!form.product_name.trim()) found.product_name = "Enter the product name.";
    const quantity = Number(form.quantity);
    if (!form.quantity.trim()) found.quantity = "Enter the quantity.";
    else if (!Number.isInteger(quantity) || quantity < 1) found.quantity = "Quantity must be a whole number of at least 1.";
    if (!form.location) found.location = "Choose a destination storage location.";
    return found;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const found = validateLocally();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const pallet = await warehouseApi.load({
        pallet_number: form.pallet_number.trim(),
        barcode: form.barcode.trim(),
        product_name: form.product_name.trim(),
        quantity: Number(form.quantity),
        location: form.location,
      });
      onLoaded(pallet.pallet_number, pallet.location);
    } catch (err) {
      const problem = toProblem(err);
      const fieldMessages = Object.fromEntries(Object.entries(problem.fieldErrors).map(([k, v]) => [k, v.join(" ")]));
      setErrors(fieldMessages);
      setFormError(problem.message);
      // 409: the map on screen was out of date (e.g. someone else took the location).
      if (problem.status === 409) onConflict();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} title="Load pallet" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-3">
        <p className="text-sm text-steel-600">The pallet is palletised at A1, then the shuttle moves it to the chosen location.</p>
        {formError && <div role="alert" className="rounded-md bg-taken p-3 text-sm font-medium text-taken-ink">{formError}</div>}
        <Field label="Pallet number" htmlFor="pallet_number" error={errors.pallet_number}>
          <TextInput id="pallet_number" value={form.pallet_number} onChange={set("pallet_number")} error={errors.pallet_number} maxLength={32} autoComplete="off" />
        </Field>
        <Field label="Barcode" htmlFor="barcode" error={errors.barcode}>
          <TextInput id="barcode" value={form.barcode} onChange={set("barcode")} error={errors.barcode} maxLength={64} autoComplete="off" />
        </Field>
        <Field label="Product name" htmlFor="product_name" error={errors.product_name}>
          <TextInput id="product_name" value={form.product_name} onChange={set("product_name")} error={errors.product_name} maxLength={120} autoComplete="off" />
        </Field>
        <Field label="Quantity" htmlFor="quantity" error={errors.quantity}>
          <TextInput id="quantity" type="number" inputMode="numeric" min={1} step={1} value={form.quantity} onChange={set("quantity")} error={errors.quantity} />
        </Field>
        <Field label="Destination location" htmlFor="location" error={errors.location} hint={`${freeLocations.length} free storage locations`}>
          <SelectInput id="location" value={form.location} onChange={set("location")} error={errors.location}>
            <option value="">Select a location…</option>
            {freeLocations.map((l) => <option key={l.code} value={l.code}>{l.code}</option>)}
          </SelectInput>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" busy={busy}>Load pallet</Button>
        </div>
      </form>
    </Dialog>
  );
}
