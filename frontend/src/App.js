import { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import ChatPanel from "./components/ChatPanel";
import Preview from "./components/preview";
import Sidebar from "./components/Sidebar";
import Landing from "./components/Landing";
import TemplatePage from "./pages/TemplatePage";

import Login from "./auth/Login";
import Signup from "./auth/Signup";
import ForgotPassword from "./auth/ForgotPassword";
import ResetPassword from "./auth/ResetPassword";

import "./App.css";

/* ================= AUTH GUARD ================= */
function RequireAuth({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [documentsBySession, setDocumentsBySession] = useState({});
  const [activeTemplate, setActiveTemplate] = useState("academic");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    console.log("🔑 App mounted - Token check:", token ? "EXISTS" : "MISSING");
  }, []);

  /* ---------- LOAD CHAT HISTORY ---------- */
  useEffect(() => {
    const loadFromMongoDB = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setLoading(false);
          return;
        }

        const response = await fetch("http://localhost:8000/chat/history", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const history = await response.json();

          const formattedSessions = history.map((chat) => ({
            id: chat.chat_id,
            title: chat.title || "Document",
            createdAt: new Date(chat.created_at).getTime(),
            date: new Date(chat.created_at).toLocaleDateString(),
          }));

          setSessions(formattedSessions);

          if (formattedSessions.length > 0 && !activeSessionId) {
            setActiveSessionId(formattedSessions[0].id);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadFromMongoDB();
  }, []);

  /* =====================================================
     ✅ NEW: LOAD PREVIEW DOCUMENT FROM MONGODB
     ===================================================== */
  useEffect(() => {
    if (!activeSessionId) return;

    const loadDocument = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await fetch(
          `http://localhost:8000/chat/${activeSessionId}/document`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!res.ok) return;

        const data = await res.json();

        setDocumentsBySession((prev) => ({
          ...prev,
          [activeSessionId]: data.sections || [],
        }));
      } catch (e) {
        console.error("Failed to load document", e);
      }
    };

    loadDocument();
  }, [activeSessionId]);

  /* ---------- NEW CHAT ---------- */
  const handleNewChat = async () => {
    const token = localStorage.getItem("token");
    const res = await fetch("http://localhost:8000/chat/new", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    const newSession = {
      id: data.chat_id,
      title: "New Document",
      createdAt: Date.now(),
      date: "Now",
    };

    setSessions((p) => [newSession, ...p]);
    setActiveSessionId(data.chat_id);
    setDocumentsBySession((p) => ({ ...p, [data.chat_id]: [] }));
  };

  /* =====================================================
     ✅ UPDATED: SAVE PREVIEW DOCUMENT TO MONGODB
     ===================================================== */
  const handleUpdateDocumentForActive = (updater) => {
    if (!activeSessionId) return;

    setDocumentsBySession((prev) => {
      const updated =
        typeof updater === "function"
          ? updater(prev[activeSessionId] || [])
          : updater;

      const token = localStorage.getItem("token");
      fetch(`http://localhost:8000/chat/${activeSessionId}/document`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sections: updated }),
      });

      return {
        ...prev,
        [activeSessionId]: updated,
      };
    });
  };

  const updateSessionTitle = (sessionId, text) => {
    const title = text.split(" ").slice(0, 5).join(" ");
    setSessions((p) =>
      p.map((s) => (s.id === sessionId ? { ...s, title } : s))
    );
  };

  const activeSections = activeSessionId
    ? documentsBySession[activeSessionId] || []
    : [];

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <>
                <Navbar />
                <div className="app-shell">
                  <Sidebar
                    open={sidebarOpen}
                    onToggle={() => setSidebarOpen(!sidebarOpen)}
                    sessions={sessions}
                    activeSessionId={activeSessionId}
                    onSelectSession={setActiveSessionId}
                    onNewChat={handleNewChat}
                    loading={loading}
                  />

                  <main className="app-main">
                    {!activeSessionId ? (
                      <Landing onNewChat={handleNewChat} />
                    ) : (
                      <div className="workspace">
                        <Preview
                          sections={activeSections}
                          template={activeTemplate}
                        />
                        <ChatPanel
                          sessionId={activeSessionId}
                          onUpdateDocument={handleUpdateDocumentForActive}
                          onFirstUserMessage={updateSessionTitle}
                        />
                      </div>
                    )}
                  </main>
                </div>
              </>
            </RequireAuth>
          }
        />

        <Route
          path="/templates"
          element={
            <RequireAuth>
              <>
                <Navbar />
                <TemplatePage
                  activeTemplate={activeTemplate}
                  onSelectTemplate={setActiveTemplate}
                />
              </>
            </RequireAuth>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
