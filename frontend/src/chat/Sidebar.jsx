// import { useEffect } from "react";
// import { getChatHistory, createNewChat } from "../api/chat";
// import "./Sidebar.css";

// export default function Sidebar({
//   sessions,
//   setSessions,
//   activeSessionId,
//   setActiveSessionId,
// }) {
//   // 🔹 Load chat history on mount
//   useEffect(() => {
//     async function loadHistory() {
//       try {
//         const history = await getChatHistory();
//         setSessions(
//           history.map((c) => ({
//             id: c.chat_id,
//             title: `Document ${c.chat_id.slice(-4)}`,
//           }))
//         );
//       } catch (e) {
//         console.error("Failed to load history");
//       }
//     }

//     loadHistory();
//   }, [setSessions]);

//   // 🔹 New chat = new document
//   const handleNewChat = async () => {
//     const chatId = await createNewChat();

//     setSessions((prev) => [
//       { id: chatId, title: `Document ${prev.length + 1}` },
//       ...prev,
//     ]);
//     setActiveSessionId(chatId);
//   };

//   return (
//     <aside className="sidebar">
//       <button className="new-chat-btn" onClick={handleNewChat}>
//         + New Document
//       </button>

//       <div className="chat-list">
//         {sessions.map((s) => (
//           <div
//             key={s.id}
//             className={`chat-item ${
//               s.id === activeSessionId ? "active" : ""
//             }`}
//             onClick={() => setActiveSessionId(s.id)}
//           >
//             {s.title}
//           </div>
//         ))}
//       </div>
//     </aside>
//   );
// }











// // Add this useEffect to AUTO-SELECT first chat when history loads
// useEffect(() => {
//   async function loadHistory() {
//     try {
//       const history = await getChatHistory();
//       const formattedSessions = history.map((c) => ({
//         id: c.chat_id,
//         title: `Document ${c.chat_id.slice(-4)}`,
//       }));
      
//       setSessions(formattedSessions);
      
//       // AUTO-SELECT FIRST CHAT IF NONE SELECTED
//       if (formattedSessions.length > 0 && !activeSessionId) {
//         setActiveSessionId(formattedSessions[0].id);
//       }
      
//     } catch (e) {
//       console.error("Failed to load history");
//     }
//   }

//   loadHistory();
// }, [setSessions, activeSessionId]); // Add activeSessionId dependency
   






import "./Sidebar.css";

export default function Sidebar({
  sessions,
  setSessions,
  activeSessionId,
  setActiveSessionId,
}) {
  // ❌ REMOVE the useEffect that loads data
  // Data is now loaded in App.jsx

  // 🔹 New chat = new document
  const handleNewChat = async () => {
    const chatId = await createNewChat();

    setSessions((prev) => [
      { id: chatId, title: `Document ${prev.length + 1}` },
      ...prev,
    ]);
    setActiveSessionId(chatId);
  };

  console.log("🔍 Sidebar Render - Sessions:", sessions.length);

  return (
    <aside className="sidebar">
      <button className="new-chat-btn" onClick={handleNewChat}>
        + New Document
      </button>

      <div className="chat-list">
        {sessions.length === 0 ? (
          <div className="no-chats">No documents yet</div>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className={`chat-item ${
                s.id === activeSessionId ? "active" : ""
              }`}
              onClick={() => {
                console.log("🖱️ Clicked chat:", s.id);
                setActiveSessionId(s.id);
              }}
            >
              {s.title}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}