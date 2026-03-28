import React, { useState, useEffect } from 'react';
import './SidebarLeft.css';

export default function SidebarLeft({ onLogout }) {
  const [sessions, setSessions] = useState([]);

  const fetchHistory = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/history/1'); 
      if (response.ok) {
        const data = await response.json();
        setSessions(data);
      }
    } catch (error) {
      console.error("Could not fetch history", error);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <aside className="sidebar-left">
      <div className="sidebar-header">
        <button className="new-chat-btn" onClick={fetchHistory}>
          + New chat
        </button>
      </div>
      
      <div className="sidebar-history">
        <div className="history-label">Chats</div>
        <ul className="history-list">
          {sessions.length === 0 ? (
            <li style={{color: '#9ca3af', padding: '10px', fontSize: '14px'}}>
              No recent sessions
            </li>
          ) : (
            sessions.map((session) => (
              <li key={session.id} style={{padding: '10px', borderBottom: '1px solid #f0f0f0', fontSize: '14px', cursor: 'pointer'}}>
                {session.title}
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={onLogout}>Log Out</button>
      </div>
    </aside>
  );
}