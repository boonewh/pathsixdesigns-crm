// Plain helpers for My reports: query strings, labels, links and messages.
// No imports, so tests/my-reports-format.test.mjs can load this file directly.

export const MAX_ACTIVITY_DAYS = 366;

export interface MyReportQuery {
  start_date?: string;
  end_date?: string;
  tz: string;
  page?: number;
  stale_days?: number;
  /** Only admins send this; null or undefined means "my own numbers". */
  user_id?: number | null;
}

export function myReportQuery(query: MyReportQuery): string {
  const params = new URLSearchParams();
  if (query.start_date) params.append("start_date", query.start_date);
  if (query.end_date) params.append("end_date", query.end_date);
  params.append("tz", query.tz);
  if (query.page) params.append("page", String(query.page));
  if (query.stale_days) params.append("stale_days", String(query.stale_days));
  if (query.user_id) params.append("user_id", String(query.user_id));
  return params.toString();
}

/** A user id from the URL: a positive whole number, otherwise null (ignored). */
export function parseUserIdParam(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,10}$/.test(value)) return null;
  const id = Number(value);
  return id >= 1 && id <= 2147483647 ? id : null;
}

/**
 * A readable message for a failed My reports request (status 0: no response).
 * `userSelected`: an admin asked for another user. `serverMessage`: the body's error text.
 */
export function myReportErrorMessage(status: number, options: { userSelected?: boolean; serverMessage?: string } = {}): string {
  const server = options.serverMessage?.trim();
  if (status === 400) {
    if (options.userSelected) {
      return `The selected user can't be shown. Pick another user.${server ? ` (${server})` : ""}`;
    }
    return server || "This report could not use those settings. Choose both dates, with the start on or before the end and no more than 366 days apart, and stale days from 1 to 365.";
  }
  if (status === 403) return "You can only see your own reports.";
  if (status === 401) return "Your session has ended. Please sign in again.";
  return "Could not load this report. Check your connection, then retry.";
}

const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The last 7 local calendar days, today included (matches DateRangePicker). */
export function lastSevenDays(today: Date = new Date()): { start: string; end: string } {
  const day = new Date(today.getTime());
  const end = localDay(day);
  day.setDate(day.getDate() - 6);
  return { start: localDay(day), end };
}

function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000;
}

/** Why an activity range cannot be requested, or null when it can. */
export function activityRangeProblem(start: string, end: string): string | null {
  if (!start || !end) return "Choose a start and end date (or Last 7 days) to see activity.";
  const first = dayNumber(start);
  const last = dayNumber(end);
  if (first === null || last === null) return "Use valid dates.";
  if (first > last) return "Start date must be on or before end date.";
  if (last - first + 1 > MAX_ACTIVITY_DAYS) return "Activity covers at most 366 days. Choose a shorter range.";
  return null;
}

/** The stale-days value from its input, or null when it is not a whole number from 1 to 365. */
export function parseStaleDays(value: string): number | null {
  if (!/^\d{1,3}$/.test(value.trim())) return null;
  const days = Number(value.trim());
  return days >= 1 && days <= 365 ? days : null;
}

export function recordPath(type: string, id: number | null | undefined): string | null {
  if (!id) return null;
  if (type === "lead") return `/leads/${id}`;
  if (type === "client") return `/clients/${id}`;
  if (type === "project") return `/projects/${id}`;
  return null;
}

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
  active: "Active (prospect)",
  pending: "Pending",
  completed: "Completed (won)",
  cancelled: "Cancelled",
  converted: "Converted",
};

export function statusLabel(status: string | null | undefined): string {
  const key = (status || "").trim().toLowerCase();
  if (!key) return "None";
  return STATUS_LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);
}

const INTERACTION_TYPE_LABELS: Record<string, string> = {
  call: "Calls",
  meeting: "Meetings",
  email: "Emails",
  text: "Texts",
  other: "Other",
  not_recorded: "Type not recorded",
};

export function interactionTypeLabel(kind: string): string {
  return INTERACTION_TYPE_LABELS[kind] || statusLabel(kind);
}

/** Plain-English label for a pipeline movement direction. */
export function directionLabel(direction: string, recordType: string, clientLabel = "Client"): string {
  switch (direction) {
    case "converted":
      return `Converted to ${clientLabel.toLowerCase()} (counts as won)`;
    case "marked_won":
      return "Marked won (counts only once converted)";
    case "forward":
      return "Moved forward";
    case "back":
      return "Moved back";
    case "won":
      return recordType === "project" ? "Won (completed)" : "Won";
    case "lost":
      return recordType === "project" ? "Lost or cancelled" : "Lost";
    default:
      return "Other status change";
  }
}

/** The note under a project outcome when some of its value now belongs to someone else. */
export function valueNote(count: number, valuedCount: number, viewingSelf: boolean): string | null {
  if (valuedCount >= count) return null;
  return `value shown for ${valuedCount} still ${viewingSelf ? "yours" : "theirs"}`;
}

export function formatMoney(value: number): string {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export interface WallClockParts {
  year: number; month: number; day: number; hour: number; minute: number; second: number;
}

/**
 * The parts of a zone-less ISO string (a wall-clock time such as a follow-up),
 * read as written. Returns null for strings with Z or an offset, or that do not parse.
 */
export function wallClockParts(value: string): WallClockParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]), month: Number(match[2]), day: Number(match[3]),
    hour: Number(match[4] ?? 0), minute: Number(match[5] ?? 0), second: Number(match[6] ?? 0),
  };
}

// Wall-clock values are formatted as a UTC instant in the UTC zone, which has no
// daylight-saving changes, so 02:30 stays 02:30 whatever the viewer's zone.
function wallClockDate(parts: WallClockParts): Date {
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
}

/** A backend date, wall-clock time or instant (ending in Z) as a local date, or a fallback. */
export function formatDay(value: string | null | undefined, fallback = "Never"): string {
  if (!value) return fallback;
  const parts = wallClockParts(value);
  if (parts) return wallClockDate(parts).toLocaleDateString(undefined, { timeZone: "UTC" });
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString();
}

export function formatDateTime(value: string | null | undefined, fallback = "Date not recorded"): string {
  if (!value) return fallback;
  const parts = wallClockParts(value);
  if (parts) return wallClockDate(parts).toLocaleString(undefined, { timeZone: "UTC" });
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}
