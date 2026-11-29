import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, EmptyState, ErrorState, Loading, PageTitle } from "../components/ui/Feedback";
import { useAsync } from "../hooks/useAsync";
import { formatDateTime, formatDay } from "../lib/format";
import { dashboardApi } from "../services/api";

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="rounded-lg border border-steel-200 bg-white p-4">
      <p className="text-sm text-steel-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold" data-testid={testId}>{value}</p>
    </div>
  );
}

const SOURCE_LABEL = { live: "Live now", sample: "Sample data", recorded: "Recorded", missing: "No data" } as const;

export default function DashboardPage() {
  const summary = useAsync(dashboardApi.summary);
  const history = useAsync(dashboardApi.history);

  if ((summary.loading && !summary.data) || (history.loading && !history.data)) return <Loading label="Loading dashboard…" />;
  if (!summary.data || !history.data) {
    return <ErrorState message={(summary.error ?? history.error)?.message ?? "Could not load the dashboard."} onRetry={() => { void summary.reload(); void history.reload(); }} />;
  }

  const s = summary.data;
  const points = history.data.points;
  const chartData = points.map((p) => ({ day: formatDay(p.date), Occupied: p.occupied, Free: p.free }));
  const hasSample = points.some((p) => p.source === "sample");
  const hasMissing = points.some((p) => p.source === "missing");

  return (
    <>
      <PageTitle title="Auditor dashboard" subtitle="Current stock and the last seven days of occupancy." action={undefined} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Occupied locations" value={String(s.occupied)} testId="stat-occupied" />
        <Stat label="Free locations" value={String(s.free)} testId="stat-free" />
        <Stat label="Storage capacity" value={String(s.capacity)} testId="stat-capacity" />
        <Stat label="Occupancy" value={`${s.occupancy_percent}%`} testId="stat-percent" />
      </div>

      <Card title="Occupancy, last 7 days" className="mt-5">
        <div className="h-64 sm:h-72" role="img" aria-label="Stacked bar chart of occupied and free storage locations for each of the last seven days">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, s.capacity]} allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Occupied" stackId="cap" fill="#b83228" isAnimationActive={false} />
              <Bar dataKey="Free" stackId="cap" fill="#2c8a52" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 space-y-1 text-xs text-steel-600">
          <p>Each bar is the number of occupied and free storage locations at the <strong>end of that UTC day</strong>. Today&apos;s bar is live and still changing.</p>
          {hasSample && <p className="font-medium text-steel-800">Earlier days in this demo are generated sample data, not recorded operations. Only today&apos;s bar reflects the real warehouse.</p>}
          {hasMissing && <p>Days marked “No data” have no stored snapshot.</p>}
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">View chart data as a table</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-left">
              <thead className="text-steel-600"><tr><th className="py-1 pr-3">Day</th><th className="pr-3">Occupied</th><th className="pr-3">Free</th><th>Source</th></tr></thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.date} className="border-t border-steel-100">
                    <td className="py-1 pr-3">{formatDay(p.date)}</td><td className="pr-3">{p.occupied ?? "—"}</td><td className="pr-3">{p.free ?? "—"}</td><td>{SOURCE_LABEL[p.source]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Pallets in stock">
          {s.pallets.length === 0 ? (
            <EmptyState title="The warehouse is empty" hint="Pallets appear here once a technician loads them." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-sm" data-testid="pallet-table">
                <thead className="text-steel-600"><tr><th className="py-1 pr-3">Location</th><th className="pr-3">Pallet</th><th className="pr-3">Product</th><th className="pr-3 text-right">Qty</th><th>Loaded</th></tr></thead>
                <tbody>
                  {s.pallets.map((p) => (
                    <tr key={p.pallet_number} className="border-t border-steel-100">
                      <td className="py-1.5 pr-3 font-semibold">{p.location}</td><td className="pr-3">{p.pallet_number}</td><td className="pr-3">{p.product_name}</td>
                      <td className="pr-3 text-right">{p.quantity.toLocaleString()}</td><td>{formatDateTime(p.loaded_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-steel-600">{s.total_units.toLocaleString()} units in stock{s.oldest_pallet ? ` · oldest pallet ${s.oldest_pallet.pallet_number} at ${s.oldest_pallet.location}` : ""}</p>
        </Card>

        <Card title="Recent movements">
          <p className="mb-2 text-xs text-steel-600">{s.loads_today} loaded and {s.unloads_today} unloaded today (UTC).</p>
          {s.recent_movements.length === 0 ? (
            <EmptyState title="No movements yet" />
          ) : (
            <ul className="divide-y divide-steel-100 text-sm" data-testid="movement-list">
              {s.recent_movements.map((m) => (
                <li key={m.id} className="flex flex-col py-2">
                  <span><strong>{m.action === "load" ? "Loaded" : "Unloaded"}</strong> {m.pallet_number} {m.action === "load" ? "to" : "from"} {m.location_code}</span>
                  <span className="text-xs text-steel-600">{m.performed_by ?? "unknown"} · {formatDateTime(m.performed_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
