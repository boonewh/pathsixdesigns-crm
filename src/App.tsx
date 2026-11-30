import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/authContext";
import Login from "@/pages/Login";
import Accounts from "@/pages/Accounts";
import AdminUsersPage from "@/pages/AdminUsersPage";
import Dashboard from "@/pages/Dashboard";
import Clients from "@/pages/Clients";
import Leads from "@/pages/Leads";
import Projects from "@/pages/Projects";
import Reports from "@/pages/Reports";
import MyReports from "@/pages/MyReports";
import Settings from "@/pages/Settings";
import HelpPage from "@/pages/HelpPage";
import NotFound from "@/pages/NotFound";
import LeadDetailPage from "@/pages/LeadDetailPage";
import ClientDetailPage from "@/pages/ClientDetailPage";
import CalendarPage from "@/pages/CalendarPage";
import ProtectedLayout from "@/pages/ProtectedLayout";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import AdminLeadsPage from "./pages/AdminLeadsPage";
import AdminClientsPage from "./pages/AdminClientsPage";
import AdminInteractionsPage from "./pages/AdminInteractionsPage";
import AdminProjectsPage from "./pages/AdminProjectsPage";
import AdminImportPage from "./pages/AdminImportPage";
// DISABLED: Backup feature - possible future project
// import AdminBackupsPage from "./pages/AdminBackupsPage";
import { ErrorBoundary } from "./components/ErrorBoundary";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import ContactsPage from "./pages/ContactsPage";
import TrashPage from "./pages/TrashPage";
import Vault from "./pages/Vault";
import ProjectArchivePage from "./pages/ProjectArchivePage";

function AdminRoute() {
  const { user } = useAuth();
  return user?.roles.includes("admin") ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function App() {
  const location = useLocation();
  return (
    <ErrorBoundary key={location.pathname}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Protected Routes */}
        <Route element={<ProtectedLayout />}>
          <Route path="/owner/project-archive" element={<ProjectArchivePage />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/clients/:id" element={<ClientDetailPage />} />
          <Route path="/leads/:id" element={<LeadDetailPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          {/* Admin-only routes */}
          <Route element={<AdminRoute />}>
            <Route path="/reports" element={<Reports />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/leads" element={<AdminLeadsPage />} />
            <Route path="/admin/clients" element={<AdminClientsPage />} />
            <Route path="/admin/interactions" element={<AdminInteractionsPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/import" element={<AdminImportPage />} />
            {/* DISABLED: Backup feature - possible future project */}
            {/* <Route path="/admin/backups" element={<AdminBackupsPage />} /> */}
          </Route>
          <Route path="/trash" element={<TrashPage />} />
          <Route path="/vault" element={<Vault />} />
        </Route>
        {/* Catch all */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
