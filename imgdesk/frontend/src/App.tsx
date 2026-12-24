import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  fetchIssues,
  fetchMe,
  logoutUser,
  type CurrentUser,
  type Issue,
} from "./api/client";
import { useBoardSocket } from "./hooks/useBoardSocket";
import LoginPage from "./pages/LoginPage";
import ReporterPortal from "./pages/ReporterPortal";
import DeveloperWorkspace from "./pages/DeveloperWorkspace";

export default function App() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const navigate = useNavigate();

  const loadIssues = useCallback(async () => {
    try {
      const data = await fetchIssues();
      setIssues(data);
    } catch {
      // Ignore if unauthenticated or backend unreachable
    }
  }, []);

  useEffect(() => {
    fetchMe()
      .then((me) => {
        setUser(me);
        loadIssues();
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, [loadIssues]);

  useBoardSocket("chakra", () => {
    if (user) loadIssues();
  });

  const handleAuthSuccess = (authedUser: CurrentUser) => {
    setUser(authedUser);
    loadIssues();
    navigate("/issues");
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setIssues([]);
    navigate("/login");
  };

  if (!authChecked) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FAFAFA] text-xs font-medium text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route
          path="/login"
          element={<LoginPage onAuthSuccess={handleAuthSuccess} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/issues" replace />} />
      <Route path="/" element={<Navigate to="/issues" replace />} />
      <Route
        path="/report"
        element={<ReporterPortal issues={issues} onIssueCreated={loadIssues} />}
      />
      <Route
        path="/*"
        element={
          <DeveloperWorkspace
            user={user}
            issues={issues}
            onSwitchToReporter={() => navigate("/report")}
            onRefresh={loadIssues}
            onLogout={handleLogout}
          />
        }
      />
    </Routes>
  );
}