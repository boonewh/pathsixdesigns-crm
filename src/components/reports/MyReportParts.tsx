import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { recordPath } from "@/lib/myReportsFormat";

export type ReportScope = "period" | "now" | "history";

const SCOPE_LABELS: Record<ReportScope, string> = {
  period: "In this period",
  now: "Right now",
  history: "All recorded history",
};

/** A report card that states whether it covers the chosen period or right now. */
export function MyReportCard({ title, scope, children, note }: {
  title: string; scope: ReportScope; children: ReactNode; note?: ReactNode;
}) {
  return (
    <section className="bg-white rounded-lg border p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span className={`text-xs font-medium rounded-full px-2 py-0.5 ${
          scope === "now" ? "bg-emerald-50 text-emerald-800" : "bg-blue-50 text-blue-800"
        }`}>{SCOPE_LABELS[scope]}</span>
      </div>
      {note && <p className="text-xs text-gray-500">{note}</p>}
      {children}
    </section>
  );
}

export function StatTile({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className="p-3 bg-gray-50 rounded">
      <div className="text-sm text-gray-600">{label}</div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      {detail && <div className="text-xs text-gray-500 mt-1">{detail}</div>}
    </div>
  );
}

export function ReportError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="p-6 bg-red-50 text-red-700 rounded-lg">
      {message}
      <button className="ml-3 underline" onClick={onRetry}>Retry</button>
    </div>
  );
}

export function ReportLoading({ label }: { label: string }) {
  return <p role="status" className="p-6 text-center text-gray-500">{label}</p>;
}

/**
 * A record's name, linked to its page when the web app has one. Pass
 * `linkable={false}` for records that are likely gone (deleted, or a lead
 * trashed by conversion): their pages would not open, so show plain text.
 */
export function RecordLink({ type, id, name, linkable = true }: {
  type: string; id: number | null | undefined; name: string | null; linkable?: boolean;
}) {
  const path = linkable ? recordPath(type, id) : null;
  const text = name || `#${id ?? "?"}`;
  return path ? <Link to={path} className="text-blue-600 hover:underline">{text}</Link> : <span>{text}</span>;
}
