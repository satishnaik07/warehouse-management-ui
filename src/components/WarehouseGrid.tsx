import { ArrowLeftRight, CheckCircle2, Package } from "lucide-react";
import type { WarehouseLocation } from "../types";

const COLUMNS = ["A", "B", "C", "D", "E"];

interface Props {
  locations: WarehouseLocation[];
  selected: string | null;
  onSelect: (code: string) => void;
}

function describe(loc: WarehouseLocation): string {
  if (loc.status === "transfer") return `${loc.code}, transfer point`;
  if (loc.status === "occupied") return `${loc.code}, occupied, pallet ${loc.pallet?.pallet_number}`;
  return `${loc.code}, free`;
}

function Cell({ loc, selected, onSelect }: { loc: WarehouseLocation; selected: boolean; onSelect: (code: string) => void }) {
  const base = "relative flex min-h-[4.5rem] min-w-0 flex-col items-start justify-between overflow-hidden rounded-md border-2 p-1 text-left sm:aspect-square sm:p-2.5";
  const tone =
    loc.status === "transfer"
      ? "border-steel-800 bg-white"
      : loc.status === "occupied"
        ? "border-taken-edge bg-taken text-taken-ink hover:brightness-95"
        : "border-free-edge bg-free text-free-ink hover:brightness-95";
  const ring = selected ? "ring-4 ring-steel-900 ring-offset-1" : "";

  return (
    <button
      type="button"
      data-testid={`cell-${loc.code}`}
      data-status={loc.status}
      aria-label={describe(loc)}
      aria-pressed={selected}
      onClick={() => onSelect(loc.code)}
      className={`${base} ${tone} ${ring}`}
    >
      {loc.status === "transfer" && <span className="hazard-stripes absolute inset-x-0 top-0 h-2 rounded-t-sm" aria-hidden />}
      <span className="text-sm font-bold leading-none sm:text-lg">{loc.code}</span>
      <span className="flex w-full flex-col gap-0.5 text-[0.625rem] font-semibold leading-tight sm:text-xs">
        {loc.status === "transfer" && (<span className="flex items-center gap-1"><ArrowLeftRight className="hidden size-3.5 shrink-0 sm:block" aria-hidden />Transfer</span>)}
        {loc.status === "free" && (<span className="flex items-center gap-1"><CheckCircle2 className="hidden size-3.5 shrink-0 sm:block" aria-hidden />Free</span>)}
        {loc.status === "occupied" && (
          <>
            <span className="flex items-center gap-1"><Package className="hidden size-3.5 shrink-0 sm:block" aria-hidden />Occupied</span>
            <span className="truncate font-medium">{loc.pallet?.pallet_number}</span>
          </>
        )}
      </span>
    </button>
  );
}

export function WarehouseGrid({ locations, selected, onSelect }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]));
  const rows = [1, 2, 3, 4, 5];

  return (
    <div className="grid grid-cols-[0.75rem_repeat(5,minmax(0,1fr))] sm:grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] gap-1 sm:gap-2" role="group" aria-label="Warehouse floor, columns A to E, rows 1 to 5">
      <span aria-hidden />
      {COLUMNS.map((c) => (
        <span key={c} className="text-center text-xs font-semibold text-steel-600" aria-hidden>{c}</span>
      ))}
      {rows.map((row) => (
        <RowCells key={row} row={row} byCode={byCode} selected={selected} onSelect={onSelect} />
      ))}
    </div>
  );
}

function RowCells({ row, byCode, selected, onSelect }: { row: number; byCode: Map<string, WarehouseLocation>; selected: string | null; onSelect: (c: string) => void }) {
  return (
    <>
      <span className="flex items-center text-xs font-semibold text-steel-600" aria-hidden>{row}</span>
      {COLUMNS.map((c) => {
        const loc = byCode.get(`${c}${row}`);
        return loc ? <Cell key={loc.code} loc={loc} selected={selected === loc.code} onSelect={onSelect} /> : <span key={`${c}${row}`} />;
      })}
    </>
  );
}

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Legend">
      <li className="flex items-center gap-2"><span className="flex size-5 items-center justify-center rounded border-2 border-free-edge bg-free text-free-ink"><CheckCircle2 className="size-3" aria-hidden /></span>Free storage</li>
      <li className="flex items-center gap-2"><span className="flex size-5 items-center justify-center rounded border-2 border-taken-edge bg-taken text-taken-ink"><Package className="size-3" aria-hidden /></span>Occupied storage</li>
      <li className="flex items-center gap-2"><span className="hazard-stripes size-5 rounded border-2 border-steel-800" aria-hidden />A1 transfer point (not storage)</li>
    </ul>
  );
}
