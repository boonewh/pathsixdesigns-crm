import { apiFetch } from "@/lib/api";
import { myReportErrorMessage, myReportQuery } from "@/lib/myReportsFormat";

// ── Pipeline ─────────────────────────────────────────────────────────────────
export interface LeadPipelineItem {
  status: string;
  count: number;
}

export interface ProjectPipelineItem {
  status: string;
  count: number;
  /** Raw amounts added as entered; use annualized_value for totals. */
  total_value: number;
  /** Monthly x 12; yearly and one-time as entered. */
  annualized_value: number;
  by_value_type: Record<string, { count: number; total_value: number }>;
}

/** The whole days the backend used, in the viewer's time zone (both ends included). */
export interface ReportRange {
  start_date: string | null;
  end_date: string | null;
  timezone: string;
}

export interface PipelineResponse {
  leads: LeadPipelineItem[];
  projects: ProjectPipelineItem[];
  range?: ReportRange;
}

// ── Lead Source ───────────────────────────────────────────────────────────────
export interface LeadSourceData {
  source: string;
  total_leads: number;
  converted: number;
  qualified: number;
  conversion_rate: number;
}

// ── Conversion Rate ───────────────────────────────────────────────────────────
export interface ConversionOverall {
  total_leads: number;
  converted_leads: number;
  conversion_rate: number;
  avg_days_to_convert: number | null;
}

export interface ConversionByUser {
  user_id: number;
  user_email: string;
  total_leads: number;
  converted: number;
  conversion_rate: number;
}

export interface ConversionResponse {
  overall: ConversionOverall;
  by_user: ConversionByUser[];
}

// ── Revenue by Client ─────────────────────────────────────────────────────────
export interface ValueTypeBreakdown {
  one_time?: number;
  monthly?: number;
  yearly?: number;
}

export interface RevenueByClientItem {
  client_id: number;
  client_name: string;
  project_count: number;
  /** Annualized values. Active = still a prospect; pending = not started. */
  won_value: number;
  active_value: number;
  pending_value: number;
  total_value: number;
  value_type_breakdown: ValueTypeBreakdown;
  mrr: number;
}

// ── User Activity ─────────────────────────────────────────────────────────────
export interface UserActivityData {
  user_id: number;
  email: string;
  interactions: number;
  leads_assigned: number;
  clients_assigned: number;
  activity_count: number;
}

// ── Follow-ups ────────────────────────────────────────────────────────────────
export interface OverdueFollowUp {
  interaction_id: number;
  client_id: number | null;
  lead_id: number | null;
  entity_name: string;
  follow_up_date: string;
  summary: string;
  days_overdue: number;
}

export interface InactiveClient {
  client_id: number;
  name: string;
  last_interaction: string | null;
  days_inactive: number | null;
}

export interface InactiveLead {
  lead_id: number;
  name: string;
  last_interaction: string | null;
  days_inactive: number | null;
}

export interface ConvertedLead {
  lead_id: number;
  name: string;
  lead_source: string | null;
  converted_on: string | null;
  days_in_pipeline: number | null;
  client_id: number | null;
  client_name: string | null;
  assigned_to: string | null;
}

export interface FollowUpsResponse {
  overdue_follow_ups: OverdueFollowUp[];
  inactive_clients: InactiveClient[];
  inactive_leads: InactiveLead[];
}

// ── Revenue Forecast ──────────────────────────────────────────────────────────
export interface ForecastByTypeDetail {
  count: number;
  total_value: number;
  annualized_value: number;
}

export interface ForecastProjectStatus {
  status: string;
  count: number;
  total_value: number;
  annualized_value: number;
  weighted_value: number;
  weight: number;
  by_type: Record<string, ForecastByTypeDetail>;
}

export interface RevenueForecastResponse {
  projects: ForecastProjectStatus[];
  total_weighted_forecast: number;
  mrr_from_projects: number;
  arr_from_projects: number;
  lead_pipeline: LeadPipelineItem[];
  weights: Record<string, number>;
}

// ── Subscriptions ─────────────────────────────────────────────────────────────
export interface SubscriptionClientBreakdown {
  client_id: number;
  client_name: string | null;
  subscription_count: number;
  monthly_total: number;
  yearly_total: number;
  mrr: number;
}

export interface SubscriptionIncomeResponse {
  active_subscriptions: number;
  mrr: number;
  arr: number;
  monthly_subscription_count: number;
  yearly_subscription_count: number;
  monthly_revenue: number;
  yearly_revenue: number;
  by_client: SubscriptionClientBreakdown[];
  /** Subscriptions that started in the chosen range; null without a range. */
  new_in_period: { count: number; mrr: number } | null;
  /** The day MRR and ARR describe: the range's end day, or today (YYYY-MM-DD). */
  as_of: string;
}

export interface UpcomingRenewal {
  subscription_id: number;
  client_id: number;
  client_name: string | null;
  plan_name: string;
  price: number;
  billing_cycle: string;
  /** Calendar date, YYYY-MM-DD. */
  renewal_date: string;
  days_until_renewal: number;
}

export interface UpcomingRenewalsResponse {
  days_ahead: number;
  total: number;
  upcoming_renewals: UpcomingRenewal[];
}

// ── Filters ───────────────────────────────────────────────────────────────────
export interface ReportFilters {
  start_date?: string;
  end_date?: string;
  user_id?: number;
  status?: string;
  limit?: number;
  days?: number;
  cycle?: "all" | "monthly" | "yearly";
}

/** The viewer's IANA time zone, so date ranges and "today" match their calendar. */
export function viewerTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// ── Service ───────────────────────────────────────────────────────────────────
class ReportService {
  async getSalesActivity(filters: ReportFilters, page = 1): Promise<SalesActivityResponse> {
    return this.fetchReport<SalesActivityResponse>(`sales-activity?page=${page}`, filters);
  }
  private async fetchReport<T>(endpoint: string, filters: ReportFilters = {}): Promise<T> {
    const params = new URLSearchParams();

    if (filters.start_date) params.append("start_date", filters.start_date);
    if (filters.end_date) params.append("end_date", filters.end_date);
    if (filters.user_id) params.append("user_id", filters.user_id.toString());
    if (filters.status) params.append("status", filters.status);
    if (filters.limit) params.append("limit", filters.limit.toString());
    if (filters.days) params.append("days", filters.days.toString());
    if (filters.cycle) params.append("cycle", filters.cycle);
    params.append("tz", viewerTimeZone());

    const queryString = params.toString();
    const url = queryString ? `/reports/${endpoint}${endpoint.includes("?") ? "&" : "?"}${queryString}` : `/reports/${endpoint}`;

    const response = await apiFetch(url, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${endpoint} report`);
    }

    return await response.json();
  }

  async getPipeline(filters?: ReportFilters): Promise<PipelineResponse> {
    return this.fetchReport<PipelineResponse>("pipeline", filters);
  }

  async getLeadSource(filters?: ReportFilters): Promise<LeadSourceData[]> {
    const data = await this.fetchReport<{ sources: LeadSourceData[] }>("lead-source", filters);
    return data.sources ?? [];
  }

  async getConversionRate(filters?: ReportFilters): Promise<ConversionResponse> {
    return this.fetchReport<ConversionResponse>("conversion-rate", filters);
  }

  async getRevenueByClient(filters?: ReportFilters): Promise<RevenueByClientItem[]> {
    const data = await this.fetchReport<{ clients: RevenueByClientItem[] }>("revenue-by-client", filters);
    return data.clients ?? [];
  }

  async getUserActivity(filters?: ReportFilters): Promise<UserActivityData[]> {
    const data = await this.fetchReport<{ users: UserActivityData[] }>("user-activity", filters);
    return data.users ?? [];
  }

  async getFollowUps(filters?: ReportFilters): Promise<FollowUpsResponse> {
    return this.fetchReport<FollowUpsResponse>("follow-ups", filters);
  }

  async getConvertedLeads(filters?: ReportFilters): Promise<ConvertedLead[]> {
    const data = await this.fetchReport<{ converted_leads: ConvertedLead[] }>("converted-leads", filters);
    return data.converted_leads ?? [];
  }

  async getRevenueForecast(filters?: ReportFilters): Promise<RevenueForecastResponse> {
    return this.fetchReport<RevenueForecastResponse>("revenue-forecast", filters);
  }

  async getSubscriptionIncome(filters?: ReportFilters): Promise<SubscriptionIncomeResponse> {
    return this.fetchReport<SubscriptionIncomeResponse>("subscriptions/income", filters);
  }

  async getUpcomingRenewals(filters?: ReportFilters): Promise<UpcomingRenewalsResponse> {
    return this.fetchReport<UpcomingRenewalsResponse>("subscriptions/upcoming-renewals", filters);
  }

  // ── My reports (any signed-in user; admins may pass user_id) ──────────────
  private async fetchMyReport<T>(endpoint: string, params: MyReportParams, page?: number): Promise<T> {
    const query = myReportQuery({
      start_date: params.start_date,
      end_date: params.end_date,
      tz: viewerTimeZone(),
      page,
      stale_days: params.stale_days,
      user_id: params.user_id,
    });
    // Errors are shown on the page, so no toast here.
    const response = await apiFetch(`/reports/my/${endpoint}?${query}`, undefined, { showErrorToast: false });
    if (!response.ok) {
      let serverMessage: string | undefined;
      try {
        const body: unknown = await response.json();
        if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
          serverMessage = body.error;
        }
      } catch {
        // No JSON body: use the default message.
      }
      throw new ReportRequestError(response.status, myReportErrorMessage(response.status, {
        userSelected: Boolean(params.user_id), serverMessage,
      }));
    }
    return await response.json();
  }

  async getMyActivity(params: MyReportParams, page = 1): Promise<MyActivityResponse> {
    return this.fetchMyReport<MyActivityResponse>("activity", params, page);
  }

  async getMyPipeline(params: MyReportParams): Promise<MyPipelineResponse> {
    return this.fetchMyReport<MyPipelineResponse>("pipeline", params);
  }

  async getMyCoverage(params: MyReportParams): Promise<MyCoverageResponse> {
    return this.fetchMyReport<MyCoverageResponse>("coverage", params);
  }
}

/** A report request the server refused; `message` is ready to show. */
export class ReportRequestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ReportRequestError";
    this.status = status;
  }
}

/** True when the server refused a request for another user (403), e.g. after a demotion. */
export function isRefusedUser(error: unknown, userId: number | null | undefined): boolean {
  return Boolean(userId) && error instanceof ReportRequestError && error.status === 403;
}

/** A message for any error thrown while loading a My report. */
export function myReportFailure(error: unknown): string {
  return error instanceof ReportRequestError ? error.message : myReportErrorMessage(0);
}

export const reportService = new ReportService();

export interface SalesActivityUser {
  user_id: number; email: string; is_active: boolean;
  leads_created: number; clients_created: number; projects_created: number;
  interactions: number; edits: number; deletions: number; views: number; total: number;
}
export interface SalesActivityResponse {
  users: SalesActivityUser[];
  events: { source: string; event_id: number; user_id: number | null; email: string;
    occurred_at: string | null; action: string; entity_type: string; entity_id: number;
    record_name: string | null }[];
  total: number; page: number; per_page: number; unattributed_total: number; timezone: string;
}

// ── My reports ────────────────────────────────────────────────────────────────
export interface MyReportParams {
  start_date?: string;
  end_date?: string;
  stale_days?: number;
  /** Admins only: another user of the company. Omit for your own numbers. */
  user_id?: number | null;
}

/** Whose numbers these are, and the time zone the days were read in. */
export interface MyReportHeader {
  user_id: number;
  email: string;
  timezone: string;
}

export type ActivityEvent = SalesActivityResponse["events"][number];

export interface MyProjectOutcome {
  count: number;
  /** How many of `count` the person still owns; only those carry a value. */
  valued_count: number;
  annualized_value: number;
}

export interface MyStageMove {
  field: string;
  from: string | null;
  to: string | null;
  count: number;
}

export interface MyActivityResponse extends MyReportHeader {
  /** When stage moves and follow-up outcomes started being recorded (ISO), or null. */
  tracked_since: string | null;
  range: ReportRange;
  counts: {
    leads_created: number; clients_created: number; projects_created: number;
    interactions: number; edits: number; deletions: number; views: number; total: number;
  };
  interactions_by_type: Record<string, number>;
  follow_ups: { completed_on_time: number; completed_late: number; rescheduled: number; contacted: number };
  stage_moves: MyStageMove[];
  leads_lost: number;
  leads_converted: number;
  projects_won: MyProjectOutcome;
  projects_lost: MyProjectOutcome;
  projects_cancelled: MyProjectOutcome;
  value_basis: string;
  timeline: { date: string; count: number }[];
  events: ActivityEvent[];
  total: number;
  page: number;
  per_page: number;
}

export interface MyMovementItem {
  record_type: string;
  record_id: number;
  record_name: string | null;
  from: string | null;
  to: string | null;
  /** converted, marked_won, forward, back, won, lost or other. */
  direction: string;
  actor_email: string | null;
  occurred_at: string | null;
}

export interface MyStaleItem {
  type: string;
  id: number;
  name: string | null;
  status: string;
  last_interaction: string | null;
  days_since: number | null;
}

export interface MyFollowUpItem {
  interaction_id: number;
  summary: string | null;
  /** Wall-clock local time, no zone. */
  follow_up: string | null;
  interaction_type: string | null;
  parent_type: string;
  parent_id: number;
  parent_name: string | null;
}

export interface MyPipelineResponse extends MyReportHeader {
  tracked_since: string | null;
  as_of: string;
  range: ReportRange;
  value_basis: string;
  open_leads_by_stage: { status: string; count: number }[];
  open_projects_by_status: { status: string; count: number; annualized_value: number }[];
  movement: { forward: number; back: number; won: number; lost: number; items: MyMovementItem[] };
  stale_days: number;
  stale: MyStaleItem[];
  follow_ups_due: MyFollowUpItem[];
  follow_ups_overdue: MyFollowUpItem[];
}

export interface MyCoverageClient {
  client_id: number;
  name: string | null;
  last_interaction: string | null;
  days_since: number | null;
}

export interface MyCoverageResponse extends MyReportHeader {
  as_of: string;
  total_clients: number;
  buckets: { days_30_59: number; days_60_89: number; days_90_plus: number; never: number };
  clients: MyCoverageClient[];
}
