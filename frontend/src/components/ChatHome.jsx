import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SidebarLeft from './SidebarLeft';
import ChatArea from './ChatArea';
import SidebarRight from './SidebarRight';
import './ChatHome.css';

export default function ChatHome() {
  const navigate = useNavigate();
  
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  
  // Shared state between ChatArea and SidebarRight
  const [recommendations, setRecommendations] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  // Authentication Check
  useEffect(() => {
    const token = localStorage.getItem('styleme_token');
    if (!token) {
      navigate('/auth');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('styleme_token');
    localStorage.removeItem('styleme_user');
    navigate('/auth');
  };

  return (
    <div className="chat-layout">
      {(leftOpen || rightOpen) && (
        <div 
          className="mobile-overlay" 
          onClick={() => { setLeftOpen(false); setRightOpen(false); }}
        ></div>
      )}

      {/* Left Sidebar (History) */}
      <div className={`sidebar-wrapper left-wrapper ${leftOpen ? 'open' : ''}`}>
        <SidebarLeft onLogout={handleLogout} />
      </div>

      {/* Main Chat Area */}
      <ChatArea 
        onToggleLeft={() => setLeftOpen(true)} 
        onToggleRight={() => setRightOpen(true)}
        setRecommendations={setRecommendations}
        isTyping={isTyping}
        setIsTyping={setIsTyping}
      />

      {/* Right Sidebar*/}
      <div className={`sidebar-wrapper right-wrapper ${rightOpen ? 'open' : ''}`}>
        <SidebarRight 
          isOpen={rightOpen}
          closeSidebar={() => setRightOpen(false)}
          recommendations={recommendations}
          isTyping={isTyping}
        />
      </div>
    </div>
  );
}