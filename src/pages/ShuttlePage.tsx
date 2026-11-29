import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium } from "lucide-react";
import { Card, ErrorState, Loading, PageTitle } from "../components/ui/Feedback";
import { useAsync } from "../hooks/useAsync";
import { formatDateTime } from "../lib/format";
import { shuttleApi } from "../services/api";

const STATUS_STYLE: Record<string, string> = {
  idle: "bg-steel-100 text-steel-800",
  moving: "bg-free text-free-ink",
  charging: "bg-hazard/30 text-steel-900",
  error: "bg-taken text-taken-ink",
};

export default function ShuttlePage() {
  const { data, error, loading, reload } = useAsync(shuttleApi.get);

  if (loading && !data) return <Loading label="Loading shuttle status…" />;
  if (!data) return <ErrorState message={error?.message ?? "Could not load the shuttle."} onRetry={reload} />;

  const level = data.battery_percent;
  const BatteryIcon = data.status === "charging" ? BatteryCharging : level >= 70 ? BatteryFull : level >= 30 ? BatteryMedium : BatteryLow;
  const barColor = level >= 30 ? "bg-free-edge" : level >= 15 ? "bg-hazard" : "bg-taken-edge";

  return (
    <>
      <PageTitle title="Shuttle status" subtitle="Values are read from the database. Hardware is not connected." />
      <Card className="max-w-xl">
        <dl className="grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-steel-600">Shuttle</dt>
            <dd className="mt-1 text-xl font-semibold" data-testid="shuttle-id">{data.identifier}</dd>
          </div>
          <div>
            <dt className="text-sm text-steel-600">Status</dt>
            <dd className="mt-1">
              <span data-testid="shuttle-status" className={`inline-block rounded-md px-2.5 py-1 text-sm font-semibold ${STATUS_STYLE[data.status] ?? STATUS_STYLE.idle}`}>
                {data.status_label}
              </span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="flex items-center gap-2 text-sm text-steel-600"><BatteryIcon className="size-4" aria-hidden /> Battery</dt>
            <dd className="mt-2">
              <p className="text-xl font-semibold" data-testid="shuttle-battery">{level}%</p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-steel-100" role="progressbar" aria-valuenow={level} aria-valuemin={0} aria-valuemax={100} aria-label="Battery level">
                <div className={`h-full ${barColor}`} style={{ width: `${level}%` }} />
              </div>
            </dd>
          </div>
        </dl>
        <p className="mt-5 border-t border-steel-100 pt-3 text-xs text-steel-600">Last updated {formatDateTime(data.updated_at)}</p>
      </Card>
    </>
  );
}
