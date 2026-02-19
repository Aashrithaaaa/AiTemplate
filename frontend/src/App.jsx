import { useState, useEffect } from "react"; // 👈 ADD useEffect
import Login from "./auth/Login";
import Sidebar from "./chat/Sidebar";
import ChatWindow from "./chat/ChatWindow";
import "./App.css";
import { getChatHistory } from "./api/chat"; // 👈 ADD THIS IMPORT

function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("token"));
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [loading, setLoading] = useState(true); // 👈 ADD loading state

// 🔥 DEBUG: Expose setSessions to window for manual testing
useEffect(() => {
  window.appSetSessions = setSessions;
  window.appSetActiveSessionId = setActiveSessionId;
  console.log("🔧 App.jsx: Functions exposed to window");
  
  return () => {
    window.appSetSessions = null;
    window.appSetActiveSessionId = null;
  };
}, []);



  // 🔥 ADD THIS useEffect TO LOAD INITIAL DATA
  useEffect(() => {
    if (loggedIn) {
      loadInitialData();
    }
  }, [loggedIn]);

  const loadInitialData = async () => {
    try {
      console.log("🚀 App.jsx: Loading initial chat history...");
      const history = await getChatHistory();
      console.log("✅ App.jsx: History received:", history);
      
      const formattedSessions = history.map((c) => ({
        id: c.chat_id,
        title: `Document ${c.chat_id.slice(-4)}`,
      }));
      
      setSessions(formattedSessions);
      
      if (formattedSessions.length > 0 && !activeSessionId) {
        console.log("🎯 App.jsx: Setting first chat as active:", formattedSessions[0].id);
        setActiveSessionId(formattedSessions[0].id);
      }
      
    } catch (error) {
      console.error("❌ App.jsx: Failed to load history:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '18px'
      }}>
        Loading your documents...
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar
        sessions={sessions}
        setSessions={setSessions}
        activeSessionId={activeSessionId}
        setActiveSessionId={setActiveSessionId}
      />
      <ChatWindow chatId={activeSessionId} />
    </div>
  );
}


export default App;