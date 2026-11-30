export interface ReportGuide {
  id: string;
  title: string;
  whatItShows: string[];
  howItWorks: string;
  dataUsed: string[];
  bestUsedFor: string[];
  whatToWatchFor: string[];
  proTip?: string;
  adminOnly?: boolean;
}

export function getReportGuides(clientLabel: string): Record<string, ReportGuide> {
  const client = clientLabel.toLowerCase();
  return {
  pipeline: {
    id: "pipeline",
    title: "Sales Pipeline Report",
    whatItShows: [
      "Current leads at each stage of your sales process",
      "Active projects and their total dollar values",
      "Overall health of your sales funnel"
    ],
    howItWorks: "This report takes the leads and projects created in the dates you choose and groups them by their current status. Converted leads are included under their current stage (normally won). Project totals are annualized: a monthly amount counts 12 times, so monthly, yearly and one-time work can be added fairly. Active projects are prospects; completed projects are won. Dates are whole days in your time zone, and the end date is included.",
    dataUsed: [
      "Lead records with their current status",
      "Project records with status and dollar values",
      "Date range filters (optional)"
    ],
    bestUsedFor: [
      "Daily/weekly pipeline reviews",
      "Identifying bottlenecks in your sales process",
      "Forecasting which deals are moving forward",
      "Team meetings to discuss active opportunities"
    ],
    whatToWatchFor: [
      "Too many leads stuck in one stage (indicates bottleneck)",
      "Projects sitting in active status too long",
      "Conversion drops between stages"
    ]
  },

  sources: {
    id: "sources",
    title: "Lead Source Report",
    whatItShows: [
      "Which marketing channels bring you the most leads",
      "Conversion rates for each source (how many become customers)",
      "Which sources deliver your best quality leads"
    ],
    howItWorks: "The system tracks where each lead came from (website, referral, cold call, email campaign, social media, trade show, advertisement, partner, or other). It then calculates how many leads from each source converted to customers and what percentage that represents.",
    dataUsed: [
      "Lead source field for each lead",
      "Lead status (to determine conversions)",
      "Total lead count per source"
    ],
    bestUsedFor: [
      "Marketing ROI analysis",
      "Budget allocation decisions (invest more in high-performing sources)",
      "Identifying which channels to expand or cut",
      "Sales team training (what works best)"
    ],
    whatToWatchFor: [
      "Low conversion sources (might need better qualification)",
      "High-volume but low-quality sources",
      "Sources with small sample sizes (need more data)"
    ],
    proTip: "Leads must have a source assigned for this report to be accurate. Update older leads if needed."
  },

  conversion: {
    id: "conversion",
    title: "Conversion Rate Report",
    whatItShows: [
      "Overall percentage of leads that become paying customers",
      "How long it typically takes to close a deal",
      "Individual team member performance (admin view)"
    ],
    howItWorks: `The system counts all leads created in your selected time period, then calculates what percentage became a ${client} using the Convert to ${clientLabel} button. A lead only marked 'won' without a ${client} is not counted as converted. The time to convert runs from the lead's creation to the day its ${client} was made. It also tracks the average number of days between lead creation and conversion. Leads that were converted to ${client}s are included in this count even after they are removed from the leads list.`,
    dataUsed: [
      "Total leads created",
      "Number of converted leads",
      "Dates of creation and conversion",
      "Assignment data (for per-user breakdown)"
    ],
    bestUsedFor: [
      "Setting realistic sales goals",
      "Identifying top performers",
      "Spotting team members who need coaching",
      "Benchmarking your sales process over time"
    ],
    whatToWatchFor: [
      "Declining conversion rates (process problem?)",
      "Increasing time-to-convert (deals stalling?)",
      "Wide variation between team members (training opportunity?)"
    ],
    adminOnly: true
  },

  revenue: {
    id: "revenue",
    title: "Revenue Reports",
    whatItShows: [
      `Your top ${client}s by total project value`,
      "Split between completed revenue and active (in-progress) opportunities",
      "Predicted future revenue based on your current pipeline",
      "Monthly and annual recurring revenue from subscriptions (if enabled)"
    ],
    howItWorks: `Revenue is tracked in two separate buckets that are never double-counted. Project revenue comes from projects linked to ${client}s — completed projects count as earned, active projects count as pipeline (prospects). All project amounts are annualized: a monthly amount counts 12 times. Subscription revenue (if your plan includes it) comes from recurring billing records on ${client}s; MRR and ARR show what active subscriptions brought in on the last of your chosen dates (or today), and the chosen dates add a "new in this period" figure. The forecast is a snapshot of current projects and ignores the dates: active projects at 30%, completed at 100%, pending, cancelled and lost at 0%. Deleted records and records under a deleted ${client} are left out of current figures.`,
    dataUsed: [
      `All projects linked to each ${client}`,
      "Project values, statuses, and billing types (one-time, monthly, yearly)",
      "Subscription records (if subscriptions are enabled)",
      "Optional date range filters"
    ],
    bestUsedFor: [
      "Understanding true recurring revenue vs one-time project income",
      "Account management prioritization",
      "Revenue planning and forecasting",
      "Identifying upsell and cross-sell opportunities"
    ],
    whatToWatchFor: [
      `${clientLabel}s with large active project values (need attention to close)`,
      `One-project ${client}s with no subscription (upsell opportunity)`,
      `High-value ${client}s with no recent activity (retention risk)`,
      "Heavy dependence on a few large one-time deals (revenue volatility)"
    ],
    proTip: "If your business model is subscription-first (you build first, then charge monthly), keep projects at $0 and track all recurring income through subscriptions. Your MRR and ARR are then your real business health metrics. If you charge for both project work and subscriptions, both will appear as separate line items — they are never combined."
  },

  activity: {
    id: "activity",
    title: "Activity Reports",
    whatItShows: [
      `Leads, ${client}s and projects entered by each salesperson`,
      "Interactions entered, edits, deletions and record views",
      "A dated list of the records and actions behind the totals",
      "Historical activity for active and inactive team members"
    ],
    howItWorks: "Activity is credited to the person who performed it, not the current assignee. Apply a date range or Last 7 days, then select a salesperson to inspect their work. Report dates are whole days in your own time zone and include the entire end date. Clear returns to all recorded history.",
    dataUsed: [
      "Record creators and creation timestamps",
      "Saved activity logs with the person who performed each action",
      "Latest historical edits where a complete log is unavailable",
      "Legacy interactions shown without attribution when the author was not recorded"
    ],
    bestUsedFor: [
      "Reviewing work performed during a week",
      "Seeing which records a salesperson entered or changed",
      "Following up on team activity",
      "Preparing sales coaching conversations"
    ],
    whatToWatchFor: [
      "Older interactions may have no recorded author",
      "Older edits may show only the latest saved edit, not a complete history",
      "Record views are shown separately from entries and changes",
      "Activity counts reflect recorded CRM work, not all work performed outside the CRM"
    ],
    proTip: "Choose Last 7 days and a salesperson, then review the activity details alongside their totals. Private chat messages are not included.",
    adminOnly: true
  },

  overview: {
    id: "overview",
    title: "Reports Overview",
    whatItShows: [
      "Combined view of Pipeline, Lead Sources, and Conversion Rate",
      "Quick snapshot of your sales health",
      "Key metrics at a glance"
    ],
    howItWorks: "This view combines your most important reports on one screen, giving you a comprehensive overview of your sales performance without switching between tabs.",
    dataUsed: [
      "All data from Pipeline Report",
      "All data from Lead Source Report",
      "All data from Conversion Rate Report"
    ],
    bestUsedFor: [
      "Daily check-ins on overall performance",
      "Quick status updates for team meetings",
      "Identifying which detailed report to dive into",
      "High-level health checks"
    ],
    whatToWatchFor: [
      "Any red flags in pipeline flow",
      "Conversion rate trends",
      "Source performance anomalies"
    ]
  },

  myActivity: {
    id: "myActivity",
    title: "My Activity",
    whatItShows: [
      `Leads, ${client}s, projects and interactions you entered, and your edits`,
      "Follow-up outcomes, stage moves, conversions and project outcomes",
      "A day-by-day count and the list of recorded events"
    ],
    howItWorks: "Activity is credited to the person who performed it. Choose a start and end date (at most 366 days); both days are included, read in your own time zone. Project values are annualized and shown only for projects that are still yours. Stage moves and follow-up outcomes are recorded from the date shown as Tracked since.",
    dataUsed: [
      "Saved activity logs with the person who performed each action",
      "Interaction types and follow-up changes",
      "Lead and project status changes"
    ],
    bestUsedFor: [
      "Reviewing your own week",
      "Preparing for a one-to-one"
    ],
    whatToWatchFor: [
      "Older interactions may have no recorded author and are not counted",
      "Counts reflect recorded CRM work, not all work done outside the CRM"
    ]
  },

  myPipeline: {
    id: "myPipeline",
    title: "My Pipeline",
    whatItShows: [
      "Your open leads by stage and open projects by status, right now",
      "Status movement on your records in the chosen period",
      "Stale open records and follow-ups that are due or overdue"
    ],
    howItWorks: `Records are yours when they are assigned to you, or unassigned and entered by you. Movement counts status changes in the chosen period on records that are yours now, by anyone; a lead counts as won only when it is converted to a ${client}. A record is stale when it has had no interaction for the number of days you choose (14 by default). Project values are annualized.`,
    dataUsed: [
      "Lead and project records you own, with their status and value",
      "Status changes and conversions",
      "Interactions and pending follow-ups"
    ],
    bestUsedFor: [
      "Planning your day or week",
      "Finding deals that need attention"
    ],
    whatToWatchFor: [
      "Leads marked won but not converted are listed but not counted as wins",
      "Follow-ups due cover today and the next 6 days"
    ]
  },

  myCoverage: {
    id: "myCoverage",
    title: "My Coverage",
    whatItShows: [
      `How long since each of your ${client}s was last contacted`,
      `Your quiet ${client}s, never contacted first and then the oldest contact`
    ],
    howItWorks: `Contact is the most recent interaction on the ${client} or on any of its projects. ${client.charAt(0).toUpperCase() + client.slice(1)}s contacted in the last 30 days are not listed. This report always shows right now; the date range does not apply.`,
    dataUsed: [
      `${client.charAt(0).toUpperCase() + client.slice(1)} records you own`,
      "Interactions on those records and their projects"
    ],
    bestUsedFor: [
      "Keeping in touch with every account",
      "Spotting retention risks early"
    ],
    whatToWatchFor: [
      "Contact made outside the CRM is not counted until it is logged"
    ]
  }
};

}

export function getGeneralTips(clientLabel: string) {
  const client = clientLabel.toLowerCase();
  return {
  dateRanges: {
    title: "Using Date Ranges",
    tips: [
      "Compare this month vs. last month",
      "Analyze seasonal trends",
      "Focus on recent activity vs. historical data",
      "Generate monthly/quarterly board reports"
    ]
  },
  reviewSchedule: {
    title: "Recommended Review Schedule",
    schedule: {
      daily: ["Follow-Up Report", "Upcoming Tasks Report"],
      weekly: ["Sales Pipeline Report", "User Activity Report (managers)"],
      monthly: ["All revenue and performance reports"],
      quarterly: ["Retention", "Conversion Rate", "Lead Source (for strategic decisions)"]
    }
  },
  dataQuality: {
    title: "Data Quality Matters",
    points: [
      "Keep lead sources up to date",
      `Log all ${client} interactions`,
      "Update project statuses promptly",
      "Schedule follow-ups consistently",
      "Assign ownership clearly"
    ]
  }
};

}
