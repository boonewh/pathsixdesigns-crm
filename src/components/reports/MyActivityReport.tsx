import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useCRMConfig } from "@/config/crmConfig";
import { reportService, myReportFailure, isRefusedUser, MyActivityResponse, MyProjectOutcome } from "@/lib/reportService";
import {
  activityRangeProblem, formatDateTime, formatDay, formatMoney, interactionTypeLabel, statusLabel, valueNote,
} from "@/lib/myReportsFormat";
import { MyReportCard, RecordLink, ReportError, ReportLoading, StatTile } from "@/components/reports/MyReportParts";

type Props = {
  startDate: string; endDate: string; userId: number | null; viewingSelf: boolean;
  /** Called when the server refuses the selected user (403). */
  onForbidden?: () => void;
};

export function MyActivityReport({ startDate, endDate, userId, viewingSelf, onForbidden }: Props) {
  const config = useCRMConfig();
  const clientLabel = config.labels.client;
  const entityLabel = (type: string) => type === "client" ? clientLabel : type;
  const problem = activityRangeProblem(startDate, endDate);
  const [data, setData] = useState<MyActivityResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (problem) return;
    let active = true;
    setLoading(true);
    setError("");
    reportService.getMyActivity({ start_date: startDate, end_date: endDate, user_id: userId }, page)
      .then((result) => { if (active) setData(result); })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(myReportFailure(err));
        if (isRefusedUser(err, userId)) onForbidden?.();
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [startDate, endDate, userId, page, retry, problem, onForbidden]);

  if (problem) return <p role="alert" className="p-6 bg-amber-50 text-amber-900 rounded-lg">{problem}</p>;
  if (loading) return <ReportLoading label="Loading activity…" />;
  if (error) return <ReportError message={error} onRetry={() => setRetry((value) => value + 1)} />;
  if (!data) return null;

  const outcome = (label: string, item: MyProjectOutcome) => {
    const note = valueNote(item.count, item.valued_count, viewingSelf);
    return <StatTile key={label} label={label} value={item.count}
      detail={<>{formatMoney(item.annualized_value)} annualized{note && <span className="block">{note}</span>}</>} />;
  };
  const followUps = [
    ["Completed on time", data.follow_ups.completed_on_time],
    ["Completed late", data.follow_ups.completed_late],
    ["Rescheduled", data.follow_ups.rescheduled],
    ["Contacted", data.follow_ups.contacted],
  ] as const;
  const trackedNote = data.tracked_since
    ? `Tracked since ${formatDay(data.tracked_since)}: stage moves and follow-up outcomes are recorded from then on.`
    : undefined;
  const lastPage = Math.max(1, Math.ceil(data.total / data.per_page));

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium">
        {data.range.start_date} through {data.range.end_date} ({data.timezone}). Both days are included.
      </p>
      {trackedNote && <p className="text-sm text-gray-600">{trackedNote}</p>}

      <MyReportCard title="Work entered" scope="period">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatTile label="Leads added" value={data.counts.leads_created} />
          <StatTile label={`${clientLabel}s added`} value={data.counts.clients_created} />
          <StatTile label="Projects added" value={data.counts.projects_created} />
          <StatTile label="Interactions" value={data.counts.interactions} />
          <StatTile label="Edits" value={data.counts.edits} />
        </div>
      </MyReportCard>

      <div className="grid md:grid-cols-2 gap-5">
        <MyReportCard title="Interactions by type" scope="period">
          <ul className="divide-y divide-gray-200 text-sm">
            {Object.entries(data.interactions_by_type).map(([kind, count]) => (
              <li key={kind} className="flex justify-between py-2">
                <span>{interactionTypeLabel(kind)}</span><span className="tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
        </MyReportCard>
        <MyReportCard title="Follow-ups" scope="period" note={trackedNote}>
          <div className="grid grid-cols-2 gap-3">
            {followUps.map(([label, count]) => <StatTile key={label} label={label} value={count} />)}
          </div>
        </MyReportCard>
      </div>

      <MyReportCard title="Outcomes" scope="period" note="Project values are annualized: monthly amounts count 12 times.">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatTile label="Leads converted" value={data.leads_converted} />
          <StatTile label="Leads lost" value={data.leads_lost} />
          {outcome("Projects won", data.projects_won)}
          {outcome("Projects lost", data.projects_lost)}
          {outcome("Projects cancelled", data.projects_cancelled)}
        </div>
      </MyReportCard>

      <MyReportCard title="Stage moves" scope="period" note={trackedNote}>
        {data.stage_moves.length === 0 ? <p className="text-sm text-gray-500">No stage moves in this period.</p> : (
          <div className="overflow-x-auto"><table className="min-w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {["Record type", "From", "To", "Moves"].map((label) => <th scope="col" key={label} className="p-3 text-left">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-200">{data.stage_moves.map((move) => (
              <tr key={`${move.field}:${move.from}:${move.to}`}>
                <td className="p-3">{move.field === "project_status" ? "Project" : "Lead"}</td>
                <td className="p-3">{statusLabel(move.from)}</td>
                <td className="p-3">{statusLabel(move.to)}</td>
                <td className="p-3 tabular-nums">{move.count}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </MyReportCard>

      <MyReportCard title="Day by day" scope="period">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.timeline}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Recorded events" fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </MyReportCard>

      <MyReportCard title={`Activity details · ${data.total} recorded events`} scope="period">
        <div className="overflow-x-auto"><table className="min-w-full text-sm">
          <thead className="bg-gray-50"><tr>
            {["When", "Action", "Record type", "Record"].map((label) => <th scope="col" key={label} className="p-3 text-left">{label}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-200">{data.events.map((event) => (
            <tr key={`${event.source}:${event.entity_type}:${event.event_id}`}>
              <td className="p-3 whitespace-nowrap">{formatDateTime(event.occurred_at)}</td>
              <td className="p-3 capitalize">{event.action}</td>
              <td className="p-3 capitalize">{entityLabel(event.entity_type)}</td>
              {/* Deletion events are never linked: the record is in Deletes or gone. */}
              <td className="p-3"><RecordLink type={event.entity_type} id={event.entity_id} linkable={event.action !== "deleted"}
                name={event.record_name || `${entityLabel(event.entity_type)} #${event.entity_id}`} /></td>
            </tr>
          ))}</tbody>
        </table></div>
        {data.total === 0 && <p className="p-6 text-center text-gray-500">No recorded activity in this period.</p>}
        <div className="flex items-center justify-between gap-3">
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm">Page {page} of {lastPage}</span>
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </MyReportCard>
    </div>
  );
}
