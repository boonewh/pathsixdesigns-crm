import { useEffect, useState } from "react";
import { useCRMConfig } from "@/config/crmConfig";
import { reportService, myReportFailure, isRefusedUser, MyCoverageResponse } from "@/lib/reportService";
import { formatDay } from "@/lib/myReportsFormat";
import { MyReportCard, RecordLink, ReportError, ReportLoading, StatTile } from "@/components/reports/MyReportParts";

type Props = {
  userId: number | null;
  /** Called when the server refuses the selected user (403). */
  onForbidden?: () => void;
};

export function MyCoverageReport({ userId, onForbidden }: Props) {
  const config = useCRMConfig();
  const clientLabel = config.labels.client;
  const [data, setData] = useState<MyCoverageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    reportService.getMyCoverage({ user_id: userId })
      .then((result) => { if (active) setData(result); })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(myReportFailure(err));
        if (isRefusedUser(err, userId)) onForbidden?.();
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId, retry, onForbidden]);

  if (loading) return <ReportLoading label="Loading coverage…" />;
  if (error) return <ReportError message={error} onRetry={() => setRetry((value) => value + 1)} />;
  if (!data) return null;

  return (
    <div className="space-y-5">
      <MyReportCard title={`${clientLabel}s by time since last contact`} scope="now"
        note={`As of ${formatDay(data.as_of)} (${data.timezone}). ${data.total_clients} ${clientLabel.toLowerCase()}s in total; contact includes interactions on their projects.`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatTile label="30–59 days" value={data.buckets.days_30_59} />
          <StatTile label="60–89 days" value={data.buckets.days_60_89} />
          <StatTile label="90+ days" value={data.buckets.days_90_plus} />
          <StatTile label="Never contacted" value={data.buckets.never} />
        </div>
      </MyReportCard>

      <MyReportCard title={`Quiet ${clientLabel.toLowerCase()}s`} scope="now"
        note="No contact for 30 days or more. Never contacted first, then the oldest contact first.">
        {data.clients.length === 0 ? <p className="text-sm text-gray-500">Every {clientLabel.toLowerCase()} was contacted in the last 30 days.</p> : (
          <div className="overflow-x-auto"><table className="min-w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {[clientLabel, "Last contact", "Days"].map((label) => <th scope="col" key={label} className="p-3 text-left">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-200">{data.clients.map((client) => (
              <tr key={client.client_id}>
                <td className="p-3"><RecordLink type="client" id={client.client_id} name={client.name} /></td>
                <td className="p-3">{formatDay(client.last_interaction)}</td>
                <td className="p-3 tabular-nums">{client.days_since ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </MyReportCard>
    </div>
  );
}
