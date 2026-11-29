import { formatDateTime } from "../lib/format";
import type { Pallet } from "../types";

export function PalletDetails({ pallet }: { pallet: Pallet }) {
  const rows: [string, string][] = [
    ["Pallet number", pallet.pallet_number],
    ["Barcode", pallet.barcode],
    ["Product", pallet.product_name],
    ["Quantity", pallet.quantity.toLocaleString()],
    ["Location", pallet.location],
    ["Loaded", formatDateTime(pallet.loaded_at)],
    ["Loaded by", pallet.loaded_by ?? "Unknown"],
  ];
  return (
    <dl className="divide-y divide-steel-100 text-sm" data-testid="pallet-details">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2">
          <dt className="text-steel-600">{label}</dt>
          <dd className="break-all text-right font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
