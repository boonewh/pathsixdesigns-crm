import { useEffect, useState } from "react";
import { useCRMConfig } from "@/config/crmConfig";
import { reportService, myReportFailure, isRefusedUser, MyFollowUpItem, MyPipelineResponse } from "@/lib/reportService";
import {
  directionLabel, formatDateTime, formatDay, formatMoney, parseStaleDays, statusLabel,
} from "@/lib/myReportsFormat";
import { MyReportCard, RecordLink, ReportError, ReportLoading, StatTile } from "@/components/reports/MyReportParts";

type Props = {
  startDate: string; endDate: string; userId: number | null;
  /** Called when the server refuses the selected user (403). */
  onForbidden?: () => void;
};

const MOVEMENT_LIST_LIMIT = 50;

export function MyPipelineReport({ startDate, endDate, userId, onForbidden }: Props) {
  const config = useCRMConfig();
  const clientLabel = config.labels.client;
  const [staleDays, setStaleDays] = useState(14);
  const [staleInput, setStaleInput] = useState("14");
  const [data, setData] = useState<MyPipelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const staleInputValue = parseStaleDays(staleInput);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    reportService.getMyPipeline({
      start_date: startDate || undefined, end_date: endDate || undefined, stale_days: staleDays, user_id: userId,
    })
      .then((result) => { if (active) setData(result); })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(myReportFailure(err));
        if (isRefusedUser(err, userId)) onForbidden?.();
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [startDate, endDate, userId, staleDays, retry, onForbidden]);

  if (loading) return <ReportLoading label="Loading pipeline…" />;
  if (error) return <ReportError message={error} onRetry={() => setRetry((value) => value + 1)} />;
  if (!data) return null;

  const periodScope = data.range.start_date || data.range.end_date ? "period" : "history";
  const followUpList = (items: MyFollowUpItem[], empty: string) => items.length === 0
    ? <p className="text-sm text-gray-500">{empty}</p>
    : <ul className="divide-y divide-gray-200 text-sm">{items.map((item) => (
      <li key={item.interaction_id} className="py-2">
        <div className="flex flex-wrap justify-between gap-2">
          <RecordLink type={item.parent_type} id={item.parent_id} name={item.parent_name} />
          <span className="text-gray-600 whitespace-nowrap">{formatDateTime(item.follow_up, "No date")}</span>
        </div>
        {item.summary && <p className="text-gray-600">{item.summary}</p>}
      </li>
    ))}</ul>;

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600">As of {formatDay(data.as_of)} ({data.timezone}). Values are annualized: monthly amounts count 12 times.</p>

      <div className="grid md:grid-cols-2 gap-5">
        <MyReportCard title="Open leads by stage" scope="now">
          <div className="grid grid-cols-3 gap-3">
            {data.open_leads_by_stage.map((item) => <StatTile key={item.status} label={statusLabel(item.status)} value={item.count} />)}
          </div>
        </MyReportCard>
        <MyReportCard title="Open projects by status" scope="now">
          <div className="grid grid-cols-2 gap-3">
            {data.open_projects_by_status.map((item) => <StatTile key={item.status} label={statusLabel(item.status)}
              value={item.count} detail={`${formatMoney(item.annualized_value)} annualized`} />)}
          </div>
        </MyReportCard>
      </div>

      <MyReportCard title="Movement" scope={periodScope}
        note={`Status changes on records that are yours now, by anyone. A lead counts as won only when it is converted to a ${clientLabel.toLowerCase()}.`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatTile label="Forward" value={data.movement.forward} />
          <StatTile label="Back" value={data.movement.back} />
          <StatTile label="Won" value={data.movement.won} />
          <StatTile label="Lost" value={data.movement.lost} />
        </div>
        {data.movement.items.length === 0 ? <p className="text-sm text-gray-500">No status changes.</p> : (
          <div className="overflow-x-auto"><table className="min-w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {["When", "Record", "Change", "What happened", "By"].map((label) => <th scope="col" key={label} className="p-3 text-left">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-200">{data.movement.items.map((item, index) => (
              <tr key={`${item.record_type}:${item.record_id}:${item.direction}:${item.occurred_at}:${index}`}>
                <td className="p-3 whitespace-nowrap">{formatDateTime(item.occurred_at)}</td>
                {/* Stale, follow-up and coverage records are live and always linked. A converted
                    lead is trashed by its conversion, so its "converted" line is plain text. */}
                <td className="p-3"><RecordLink type={item.record_type} id={item.record_id} name={item.record_name}
                  linkable={item.direction !== "converted"} />
                  <span className="block text-xs text-gray-500 capitalize">{item.record_type}</span></td>
                <td className="p-3">{item.from ? `${statusLabel(item.from)} → ` : ""}{statusLabel(item.to)}</td>
                <td className="p-3">{directionLabel(item.direction, item.record_type, clientLabel)}</td>
                <td className="p-3">{item.actor_email || "Not recorded"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        {data.movement.items.length >= MOVEMENT_LIST_LIMIT && <p className="text-xs text-gray-500">Showing the latest {MOVEMENT_LIST_LIMIT} changes.</p>}
      </MyReportCard>

      <MyReportCard title="Stale open leads and projects" scope="now"
        note={`Open records with no interaction in the last ${data.stale_days} days, oldest first.`}>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
          event.preventDefault();
          if (staleInputValue !== null) setStaleDays(staleInputValue);
        }}>
          <div>
            <label htmlFor="my-stale-days" className="block text-sm font-medium text-gray-600 mb-1">Stale after (days)</label>
            <input id="my-stale-days" type="number" min={1} max={365} step={1} value={staleInput}
              onChange={(event) => setStaleInput(event.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm w-28" />
          </div>
          <button type="submit" disabled={staleInputValue === null}
            className="border border-gray-300 px-4 py-2 rounded-md text-sm disabled:opacity-40">Apply</button>
          {staleInputValue === null && <p role="alert" className="text-sm text-red-600">Use a whole number from 1 to 365.</p>}
        </form>
        {data.stale.length === 0 ? <p className="text-sm text-gray-500">Nothing stale.</p> : (
          <div className="overflow-x-auto"><table className="min-w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {["Record", "Type", "Status", "Last interaction", "Days"].map((label) => <th scope="col" key={label} className="p-3 text-left">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-200">{data.stale.map((item) => (
              <tr key={`${item.type}:${item.id}`}>
                <td className="p-3"><RecordLink type={item.type} id={item.id} name={item.name} /></td>
                <td className="p-3 capitalize">{item.type}</td>
                <td className="p-3">{statusLabel(item.status)}</td>
                <td className="p-3">{formatDay(item.last_interaction)}</td>
                <td className="p-3 tabular-nums">{item.days_since ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </MyReportCard>

      <div className="grid md:grid-cols-2 gap-5">
        <MyReportCard title={`Follow-ups overdue · ${data.follow_ups_overdue.length}`} scope="now">
          {followUpList(data.follow_ups_overdue, "No overdue follow-ups.")}
        </MyReportCard>
        <MyReportCard title={`Follow-ups due in the next 7 days · ${data.follow_ups_due.length}`} scope="now">
          {followUpList(data.follow_ups_due, "No follow-ups due in the next 7 days.")}
        </MyReportCard>
      </div>
    </div>
  );
}
