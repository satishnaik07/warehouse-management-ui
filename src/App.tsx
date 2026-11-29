import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { RequireRole } from "./components/RequireRole";
import { Loading } from "./components/ui/Feedback";
import { useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import MapPage from "./pages/MapPage";
import NotFoundPage from "./pages/NotFoundPage";
import ShuttlePage from "./pages/ShuttlePage";
import UsersPage from "./pages/UsersPage";

// The chart library is large, so the dashboard loads only when it is opened.
const DashboardPage = lazy(() => import("./pages/DashboardPage"));

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Restoring your session…" />;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={user ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route index element={<MapPage />} />
        <Route path="shuttle" element={<ShuttlePage />} />
        <Route path="dashboard" element={<RequireRole roles={["auditor", "admin"]}><Suspense fallback={<Loading label="Loading dashboard…" />}><DashboardPage /></Suspense></RequireRole>} />
        <Route path="users" element={<RequireRole roles={["admin"]}><UsersPage /></RequireRole>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
