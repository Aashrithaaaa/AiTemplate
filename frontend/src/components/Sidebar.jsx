import React from "react";

const Sidebar = ({
  open,
  onToggle,
  sessions,
  setSessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  loading = false
}) => {
  
  const handleNewChatClick = () => {
    console.log("➕ New chat button clicked");
    // Just call the prop function from App.js
    if (onNewChat) {
      onNewChat();
    }
  };

  if (!open) {
    return (
      <div style={{
        width: '60px',
        background: '#f8f9fa',
        borderRight: '1px solid #ddd',
        padding: '10px',
        height: '100vh'
      }}>
        <button onClick={onToggle} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>☰</button>
        <button onClick={handleNewChatClick} style={{ marginTop: '10px', border: 'none', background: 'none', cursor: 'pointer' }}>+</button>
        {sessions.slice(0, 5).map(s => (
          <div 
            key={s.id}
            onClick={() => onSelectSession(s.id)}
            style={{
              width: '40px',
              height: '40px',
              background: s.id === activeSessionId ? '#4f46e5' : '#e9ecef',
              margin: '5px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              borderRadius: '8px',
              color: s.id === activeSessionId ? 'white' : '#495057',
              fontWeight: 'bold'
            }}
          >
            {s.title.charAt(0)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{
      width: '280px',
      background: '#f8f9fa',
      borderRight: '1px solid #ddd',
      padding: '20px',
      height: '100vh',
      overflowY: 'auto'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={onToggle} style={{ border: 'none', background: 'none', cursor: 'pointer', marginRight: '10px' }}>←</button>
        <h3 style={{ margin: 0 }}>Your Documents</h3>
      </div>

      <button 
        onClick={handleNewChatClick}
        style={{
          background: '#4f46e5',
          color: 'white',
          border: 'none',
          padding: '12px',
          width: '100%',
          marginBottom: '20px',
          cursor: 'pointer',
          borderRadius: '8px',
          fontWeight: 'bold'
        }}
      >
        + New Document
      </button>

      <div>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>Loading...</div>
        ) : sessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>No documents yet</div>
        ) : (
          sessions.map(s => (
            <div
              key={s.id}
              onClick={() => onSelectSession(s.id)}
              style={{
                background: s.id === activeSessionId ? '#e0e7ff' : 'white',
                border: `1px solid ${s.id === activeSessionId ? '#4f46e5' : '#dee2e6'}`,
                padding: '12px',
                marginBottom: '10px',
                cursor: 'pointer',
                borderRadius: '8px'
              }}
            >
              <div style={{ fontWeight: 'bold', color: '#212529' }}>{s.title}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{s.date}</div>
            </div>
          ))
        )}
      </div>

      <div style={{
        marginTop: '20px',
        padding: '10px',
        background: '#f0f0f0',
        borderRadius: '4px',
        fontSize: '12px',
        color: '#666'
      }}>
        <div>Total documents: {sessions.length}</div>
        <div>Active: {activeSessionId ? 'Selected' : 'None'}</div>
      </div>
    </div>
  );
};

export default Sidebar;