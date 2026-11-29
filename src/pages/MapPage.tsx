import { useState } from "react";
import { PackagePlus, PackageMinus, RefreshCw } from "lucide-react";
import { LoadDialog } from "../components/LoadDialog";
import { PalletDetails } from "../components/PalletDetails";
import { Legend, WarehouseGrid } from "../components/WarehouseGrid";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Card, ErrorState, Loading, PageTitle } from "../components/ui/Feedback";
import { useToast } from "../components/ui/Toast";
import { MAP_POLL_MS } from "../config";
import { useAuth } from "../context/AuthContext";
import { usePolling } from "../hooks/usePolling";
import { canOperate, formatTime } from "../lib/format";
import { warehouseApi } from "../services/api";
import { toProblem } from "../services/http";

export default function MapPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, loading, updatedAt, refresh } = usePolling(warehouseApi.map, MAP_POLL_MS);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [unloadOpen, setUnloadOpen] = useState(false);
  const [unloadError, setUnloadError] = useState<string | null>(null);

  if (loading && !data) return <Loading label="Loading the warehouse…" />;
  if (!data) return <ErrorState message={error?.message ?? "Could not load the warehouse."} onRetry={refresh} />;

  const operator = canOperate(user?.role);
  const selected = data.locations.find((l) => l.code === selectedCode) ?? null;
  const freeLocations = data.locations.filter((l) => l.status === "free");

  async function unload() {
    if (!selected?.pallet) return;
    setUnloadError(null);
    try {
      await warehouseApi.unload(selected.code, selected.pallet.pallet_number);
      toast("success", `Pallet ${selected.pallet.pallet_number} unloaded from ${selected.code}. It has left warehouse stock.`);
      setUnloadOpen(false);
    } catch (e) {
      const problem = toProblem(e);
      setUnloadError(problem.message);
      toast("error", problem.message);
    } finally {
      await refresh();
    }
  }

  return (
    <>
      <PageTitle
        title="Warehouse map"
        subtitle={`${data.counts.occupied} of ${data.counts.total} storage locations occupied`}
        action={
          operator && (
            <Button onClick={() => setLoadOpen(true)} disabled={freeLocations.length === 0}>
              <PackagePlus className="size-4" aria-hidden /> Load pallet
            </Button>
          )
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-md bg-taken p-3 text-sm font-medium text-taken-ink">
          Live updates paused: {error.message} Showing the last known state.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <WarehouseGrid locations={data.locations} selected={selectedCode} onSelect={setSelectedCode} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-steel-100 pt-3">
            <Legend />
            <p className="flex items-center gap-1.5 text-xs text-steel-600" data-testid="last-updated">
              <RefreshCw className="size-3.5" aria-hidden /> Live · updated {updatedAt ? formatTime(updatedAt) : "—"}
            </p>
          </div>
        </Card>

        <Card title={selected ? `Location ${selected.code}` : "Location details"} className="self-start">
          {!selected && <p className="text-sm text-steel-600">Select a location on the map to see what is stored there.</p>}

          {selected?.status === "transfer" && (
            <p className="text-sm">A1 is the transfer point. Pallets pass through it when they enter or leave the warehouse. It never stores a pallet.</p>
          )}

          {selected?.status === "free" && (
            <div className="space-y-3 text-sm">
              <p><span className="font-semibold text-free-ink">Free.</span> This storage location is empty.</p>
              {operator ? (
                <Button onClick={() => setLoadOpen(true)}><PackagePlus className="size-4" aria-hidden /> Load pallet to {selected.code}</Button>
              ) : (
                <p className="text-steel-600">Your role has read-only access, so loading is not available.</p>
              )}
            </div>
          )}

          {selected?.status === "occupied" && selected.pallet && (
            <div className="space-y-3">
              <PalletDetails pallet={selected.pallet} />
              {operator ? (
                <Button variant="danger" onClick={() => { setUnloadError(null); setUnloadOpen(true); }}>
                  <PackageMinus className="size-4" aria-hidden /> Unload pallet
                </Button>
              ) : (
                <p className="text-sm text-steel-600">Your role has read-only access, so unloading is not available.</p>
              )}
            </div>
          )}
        </Card>
      </div>

      <LoadDialog
        open={loadOpen}
        freeLocations={freeLocations}
        initialLocation={selected?.status === "free" ? selected.code : null}
        onClose={() => setLoadOpen(false)}
        onConflict={refresh}
        onLoaded={async (palletNumber, location) => {
          setLoadOpen(false);
          setSelectedCode(location);
          toast("success", `Pallet ${palletNumber} loaded to ${location}.`);
          await refresh();
        }}
      />

      <ConfirmDialog
        open={unloadOpen && Boolean(selected?.pallet)}
        title="Unload pallet?"
        confirmLabel="Unload pallet"
        onConfirm={unload}
        onClose={() => setUnloadOpen(false)}
      >
        <p>
          The shuttle will return pallet <strong>{selected?.pallet?.pallet_number}</strong> ({selected?.pallet?.product_name}, {selected?.pallet?.quantity.toLocaleString()} units)
          from <strong>{selected?.code}</strong> to A1. The pallet then leaves warehouse stock.
        </p>
        {unloadError && <div role="alert" className="rounded-md bg-taken p-3 font-medium text-taken-ink">{unloadError}</div>}
      </ConfirmDialog>
    </>
  );
}
