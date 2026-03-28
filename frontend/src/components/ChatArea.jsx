import React, { useState } from 'react';
import { Menu, Sparkles } from 'lucide-react'; 
import './ChatArea.css';

export default function ChatArea({ onToggleLeft, onToggleRight, setRecommendations, isTyping, setIsTyping }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! What occasion are we styling for today?' }
  ]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userText = input;
    setInput('');
    
    // 1. Add user's message to the chat
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    

    setIsTyping(true); 

    try {
      const response = await fetch('http://localhost:8000/api/get-style', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: userText, preferences: "" }), 
      });

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, { role: 'ai', text: data.message }]);
      
      if (data.outfits) {
        setRecommendations(data.outfits);
        onToggleRight(); 
      }

    } catch (error) {
      console.error("Failed to fetch style:", error);
      setMessages(prev => [...prev, { role: 'ai', text: "Oops, I couldn't connect to the server. Please make sure your backend is running!" }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <main className="chat-main">
      <header className="chat-header">
        <button className="mobile-toggle-btn" onClick={onToggleLeft}>
          <Menu size={24} />
        </button>
        
        <h3>StyleMe Assistant</h3>
        
        <button className="mobile-toggle-btn right-btn" onClick={onToggleRight}>
          <Sparkles size={24} color="#7c3aed" />
        </button>
      </header>
      
      <div className="chat-messages">
        {/* Dynamically render messages */}
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role === 'ai' ? 'ai-message' : 'user-message'}`}>
            <div className={`avatar ${msg.role === 'ai' ? 'ai-avatar' : 'user-avatar'}`}>
              {msg.role === 'ai' ? 'S' : 'U'}
            </div>
            <div className="bubble">{msg.text}</div>
          </div>
        ))}
        
        {/* Show typing indicator while waiting for API */}
        {isTyping && (
          <div className="message ai-message">
            <div className="avatar ai-avatar">S</div>
            <div className="bubble">Thinking...</div>
          </div>
        )}
      </div>
      
      <div className="chat-input-container">
        <form className="chat-input-box" onSubmit={handleSend}>
          <input 
            type="text" 
            placeholder="Message StyleMe..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
          />
          <button type="submit" className="send-btn" disabled={!input.trim() || isTyping}>
            Send
          </button>
        </form>
      </div>
    </main>
  );
}