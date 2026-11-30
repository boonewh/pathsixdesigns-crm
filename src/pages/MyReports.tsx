import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Activity, TrendingUp, Users, HelpCircle } from "lucide-react";
import { useAuth } from "@/authContext";
import { useCRMConfig } from "@/config/crmConfig";
import { apiFetch } from "@/lib/api";
import { lastSevenDays, parseUserIdParam } from "@/lib/myReportsFormat";
import { getReportGuides } from "@/lib/reportGuideData";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import ReportHelpModal from "@/components/reports/ReportHelpModal";
import { MyActivityReport } from "@/components/reports/MyActivityReport";
import { MyPipelineReport } from "@/components/reports/MyPipelineReport";
import { MyCoverageReport } from "@/components/reports/MyCoverageReport";

type MyTab = "myActivity" | "myPipeline" | "myCoverage";

interface CompanyUser {
  id: number;
  email: string;
  is_active: boolean;
}

export default function MyReports() {
  const config = useCRMConfig();
  const reportGuides = getReportGuides(config.labels.client);
  const { user } = useAuth();
  const isAdmin = !!user?.roles.includes("admin");
  const [searchParams, setSearchParams] = useSearchParams();
  // After a 403 for another user, the picker stays hidden for this page session;
  // a reload re-reads roles through the /me refresh in authContext.
  const [refused, setRefused] = useState(false);
  // Only admins may view someone else; a rep's URL parameter is ignored. A deep
  // link is not held back waiting for a role check: the server enforces access.
  const canPick = isAdmin && !refused;
  const requestedId = canPick ? parseUserIdParam(searchParams.get("user_id")) : null;
  const userId = requestedId !== null && requestedId !== user?.id ? requestedId : null;

  const [activeTab, setActiveTab] = useState<MyTab>("myActivity");
  const [startDate, setStartDate] = useState(() => lastSevenDays().start);
  const [endDate, setEndDate] = useState(() => lastSevenDays().end);
  const [appliedStart, setAppliedStart] = useState(startDate);
  const [appliedEnd, setAppliedEnd] = useState(endDate);
  const [showHelp, setShowHelp] = useState<MyTab | null>(null);
  const [users, setUsers] = useState<CompanyUser[]>([]);
  const [usersError, setUsersError] = useState("");
  const [refusedNotice, setRefusedNotice] = useState("");

  // The server refused the selected user (e.g. this admin was demoted): go back to own reports.
  const handleForbidden = useCallback(() => {
    setRefused(true);
    setRefusedNotice("You can only see your own reports.");
    setSearchParams({});
  }, [setSearchParams]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    apiFetch("/users/", undefined, { showErrorToast: false })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load users");
        return res.json() as Promise<CompanyUser[]>;
      })
      .then((list) => { if (active) setUsers(list); })
      .catch(() => { if (active) setUsersError("Could not load the user list. You can still see your own reports."); });
    return () => { active = false; };
  }, [isAdmin]);

  const tabs = [
    { id: "myActivity" as MyTab, label: "My activity", icon: Activity },
    { id: "myPipeline" as MyTab, label: "My pipeline", icon: TrendingUp },
    { id: "myCoverage" as MyTab, label: "My coverage", icon: Users },
  ];
  const others = users.filter((item) => item.id !== user?.id);
  const viewed = userId !== null ? users.find((item) => item.id === userId) : undefined;
  const sectionKey = `${userId ?? "me"}:${appliedStart}:${appliedEnd}`;

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Reports</h1>
          <p className="text-sm text-gray-600">
            {userId === null ? "Your own work, pipeline and coverage." : `Viewing ${viewed?.email ?? `user #${userId}`}.`}
          </p>
        </div>
        {canPick && (
          <div>
            <label htmlFor="my-reports-viewing" className="block text-sm font-medium">Viewing</label>
            <select id="my-reports-viewing" className="block mt-1 border rounded-md p-2 w-full sm:w-80"
              value={userId ?? ""}
              onChange={(event) => {
                setRefusedNotice("");
                setSearchParams(event.target.value ? { user_id: event.target.value } : {});
              }}>
              <option value="">Me{user?.email ? ` (${user.email})` : ""}</option>
              {userId !== null && !viewed && <option value={userId}>User #{userId}</option>}
              {others.map((item) => (
                <option key={item.id} value={item.id}>{item.email}{item.is_active ? "" : " (inactive)"}</option>
              ))}
            </select>
            {usersError && <p className="text-xs text-red-600 mt-1">{usersError}</p>}
          </div>
        )}
      </div>

      {refusedNotice && <p role="alert" className="p-4 bg-amber-50 text-amber-900 rounded-lg">{refusedNotice}</p>}

      {activeTab !== "myCoverage" && (
        <>
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onApply={(start, end) => {
              setAppliedStart(start);
              setAppliedEnd(end);
            }}
          />
          {activeTab === "myPipeline" && (
            <p className="text-sm text-gray-600 -mt-3">The dates set the period for Movement only; the other pipeline cards show right now.</p>
          )}
        </>
      )}

      <div className="border-b">
        <nav className="-mb-px flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => (
            <div key={tab.id} className="flex items-center gap-1">
              <button
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap
                  ${
                    activeTab === tab.id
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  }
                `}
              >
                <tab.icon className="h-5 w-5" />
                {tab.label}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHelp(tab.id);
                }}
                className="p-1 text-muted-foreground hover:text-primary transition-colors"
                aria-label={`Help for ${tab.label}`}
                title={`Learn about ${tab.label}`}
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>
          ))}
        </nav>
      </div>

      <div>
        {activeTab === "myActivity" && (
          <MyActivityReport key={sectionKey} startDate={appliedStart} endDate={appliedEnd} userId={userId}
            viewingSelf={userId === null} onForbidden={handleForbidden} />
        )}
        {activeTab === "myPipeline" && (
          <MyPipelineReport key={sectionKey} startDate={appliedStart} endDate={appliedEnd} userId={userId}
            onForbidden={handleForbidden} />
        )}
        {activeTab === "myCoverage" && <MyCoverageReport key={userId ?? "me"} userId={userId} onForbidden={handleForbidden} />}
      </div>

      {showHelp && reportGuides[showHelp] && (
        <ReportHelpModal guide={reportGuides[showHelp]} onClose={() => setShowHelp(null)} />
      )}
    </div>
  );
}
