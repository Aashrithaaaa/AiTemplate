// import { useEffect, useState } from "react";
// import api from "../api/api";

// export default function ChatWindow({ chatId }) {
//   const [messages, setMessages] = useState([]);
//   const [text, setText] = useState("");

//   useEffect(() => {
//     if (!chatId) return;
//     api.get(`/chat/${chatId}`).then(res => setMessages(res.data));
//   }, [chatId]);

//   const send = async () => {
//     const res = await api.post("/chat/send", {
//       chat_id: chatId,
//       message: text
//     });
//     setMessages([...messages, { role: "user", content: text }, { role: "assistant", content: res.data.response }]);
//     setText("");
//   };

//   if (!chatId) return <div>Select a chat</div>;

//   return (
//     <div>
//       {messages.map((m, i) => (
//         <p key={i}><b>{m.role}:</b> {m.content}</p>
//       ))}
//       <input value={text} onChange={e => setText(e.target.value)} />
//       <button onClick={send}>Send</button>
//     </div>
//   );
// }






















import { useEffect, useState } from "react";
import api from "../api/api";

export default function ChatWindow({ chatId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔍 DEBUG: See what chatId we receive
  console.log("🔍 ChatWindow received chatId:", chatId);

  useEffect(() => {
    console.log("🔄 useEffect triggered for chatId:", chatId);
    
    if (!chatId) {
      console.log("⚠️ No chatId, skipping message load");
      return;
    }
    
    const loadMessages = async () => {
      try {
        setLoading(true);
        console.log(`📨 Loading messages for chat: ${chatId}`);
        
        const res = await api.get(`/chat/${chatId}`);
        console.log("✅ Messages loaded:", res.data);
        console.log("📊 Number of messages:", res.data.length);
        
        setMessages(res.data);
        
      } catch (error) {
        console.error("❌ Failed to load messages:", error);
        console.log("Error details:", error.response?.data || error.message);
        
        // If 404, maybe create new chat?
        if (error.response?.status === 404) {
          console.log("Chat not found, maybe create new one?");
        }
      } finally {
        setLoading(false);
      }
    };
    
    loadMessages();
  }, [chatId]);

  const send = async () => {
    if (!text.trim() || !chatId) {
      console.log("❌ Cannot send: no text or chatId");
      return;
    }
    
    console.log("🚀 Sending message:", text, "to chat:", chatId);
    
    try {
      const res = await api.post("/chat/send", {
        chat_id: chatId,
        message: text
      });
      
      console.log("✅ Send response:", res.data);
      
      setMessages([
        ...messages, 
        { role: "user", content: text }, 
        { role: "assistant", content: res.data.response }
      ]);
      setText("");
      
    } catch (error) {
      console.error("❌ Send failed:", error);
      console.log("Error details:", error.response?.data || error.message);
      alert("Failed to send message. Check console for details.");
    }
  };

  // 🔍 DEBUG: Show messages state
  console.log("💬 Current messages state:", messages);

  if (!chatId) {
    console.log("🟡 Rendering: No chat selected");
    return (
      <div style={{
        padding: '40px',
        textAlign: 'center',
        color: '#666'
      }}>
        <h3>No Document Selected</h3>
        <p>Please select a document from the sidebar or create a new one.</p>
      </div>
    );
  }

  console.log("🟢 Rendering: Chat with", messages.length, "messages");

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      padding: '20px'
    }}>
      {/* Chat Header */}
      <div style={{
        padding: '15px',
        borderBottom: '1px solid #ddd',
        marginBottom: '20px'
      }}>
        <h3>Document ID: {chatId.slice(-8)}</h3>
        <small>Total messages: {messages.length}</small>
      </div>

      {/* Messages Container */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '10px',
        border: '1px solid #eee',
        borderRadius: '8px',
        marginBottom: '20px',
        backgroundColor: '#fafafa'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((m, i) => (
            <div 
              key={i} 
              style={{
                padding: '10px 15px',
                marginBottom: '10px',
                backgroundColor: m.role === 'user' ? '#e3f2fd' : '#f5f5f5',
                borderRadius: '10px',
                maxWidth: '80%',
                marginLeft: m.role === 'user' ? 'auto' : '0',
                borderLeft: m.role === 'user' ? 'none' : '4px solid #007bff'
              }}
            >
              <div style={{ 
                fontWeight: 'bold', 
                color: m.role === 'user' ? '#1565c0' : '#d32f2f',
                marginBottom: '5px'
              }}>
                {m.role === 'user' ? 'You' : 'AI Assistant'}
              </div>
              <div>{m.content}</div>
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <div style={{
        display: 'flex',
        gap: '10px'
      }}>
        <input 
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyPress={e => e.key === 'Enter' && send()}
          placeholder="Type your message here..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '12px',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '16px'
          }}
        />
        <button 
          onClick={send}
          disabled={!text.trim() || loading}
          style={{
            padding: '12px 24px',
            backgroundColor: text.trim() ? '#007bff' : '#ccc',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: text.trim() ? 'pointer' : 'not-allowed',
            fontSize: '16px'
          }}
        >
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>
    </div>
  );
}