import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';
import './SidebarRight.css';

export default function SidebarRight({ isOpen, closeSidebar, recommendations = [], isTyping }) {
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const handleFeedbackSubmit = async (type) => {
    try {
      await fetch('http://localhost:8000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          user_id: 1, 
          type: type, 
          comment: commentText || "User clicked " + type 
        })
      });   
      setConfirmation('Thanks! We will remember this for next time.'); 
      setShowCommentBox(false);
      setCommentText('');
      setTimeout(() => setConfirmation(''), 3000); 
    } catch (error) {
      console.error("Failed to save feedback", error);
    }
  };

  return (
    <aside className={`sidebar-right ${isOpen ? "open" : ""}`}>
      <div className="right-sidebar-header sidebar-header">
        <h3>Style Recommendations</h3>
      </div>
      
      <div className="recommendation-content">    
        {isTyping ? (
          <div className="loading-text">Searching for a perfect outfit!!!</div>
        ) : (
          <div className="outfit-grid">
            {recommendations.map((outfit, index) => (
              <div key={index} className="outfit-card">
                <img src={outfit.imageUrl} alt={outfit.name} className="outfit-image" />
                <div className="outfit-details">
                  <h4>{outfit.name}</h4>
                  <p>{outfit.description}</p>
                  <a href={outfit.buyLink} target="_blank" rel="noopener noreferrer" className="buy-btn">
                    Shop Now
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="feedback-module">
          <p className="feedback-title">Did we understand your style?</p>
          
          {confirmation ? (
             <p className="feedback-confirmation" style={{color: '#10b981', fontSize: '14px'}}>{confirmation}</p>
          ) : (
             <div className="feedback-buttons">
                <button className="action-btn" onClick={() => handleFeedbackSubmit('like')}>
                  <ThumbsUp size={16} /> Like
                </button>
                <button className="action-btn" onClick={() => handleFeedbackSubmit('dislike')}>
                  <ThumbsDown size={16} /> Dislike
                </button>
                <button className="action-btn" onClick={() => setShowCommentBox(!showCommentBox)}>
                  <MessageSquare size={16} /> Comment
                </button>
              </div>
          )}

          {showCommentBox && (
            <div className="comment-box-container">
              <textarea 
                className="comment-textarea"
                placeholder="Tell us what you didn't like..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button className="submit-comment-btn" onClick={() => handleFeedbackSubmit('comment')}>
                Send Feedback
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}