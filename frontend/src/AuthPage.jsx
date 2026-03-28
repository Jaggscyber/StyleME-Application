import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './AuthPage.css';

export default function AuthPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('login');
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSubmit = async (e) => {
    e.preventDefault();   
    try {
      if (activeTab === 'signup') {
        if (formData.password !== formData.confirmPassword) {
          alert("Passwords do not match!");
          return;
        }

        const response = await fetch('http://localhost:8000/api/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password
          })
        });

        if (response.ok) {
          alert("Account created! Please log in.");
          setActiveTab('login'); 
        } else {
          const errorData = await response.json();
          alert("Signup failed: " + errorData.detail);
        }
    } else {
        const response = await fetch('http://localhost:8000/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password
          })
        });

        if (response.ok) {
          const data = await response.json();
          localStorage.setItem('styleme_token', data.token);
          localStorage.setItem('styleme_user', data.user_name);
          navigate('/chat');
        } else {
          const errorData = await response.json();
          alert("Login failed: " + errorData.detail);
        }
      }
    } catch (error) {
      console.error("Network error:", error);
      alert("Could not connect to the server. Is FastAPI running?");
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        
        <div className="auth-header">
          <h2>{activeTab === 'login' ? 'Log in to your account' : 'Create an account'}</h2>
          <p>{activeTab === 'login' ? 'Welcome back! Please enter your details.' : 'Start your styling journey today.'}</p>
        </div>

        <div className="auth-toggle">
          <button
            type="button"
            onClick={() => setActiveTab('signup')}
            className={activeTab === 'signup' ? 'active' : ''}>Sign up</button>
          <button
            type="button"
            onClick={() => setActiveTab('login')}
            className={activeTab === 'login' ? 'active' : ''}>Log in</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          
          {activeTab === 'signup' && (
            <div className="form-group">
              <label>Full Name</label>
              <input 
                type="text" 
                name="name"
                placeholder="Enter your name" 
                onChange={handleInputChange}
                required 
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input 
              type="email" 
              name="email"
              placeholder="Enter your email" 
              onChange={handleInputChange}
              required 
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-with-icon">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                onChange={handleInputChange}
                required
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {activeTab === 'signup' && (
            <div className="form-group">
              <label>Confirm Password</label>
              <input 
                type="password" 
                name="confirmPassword"
                placeholder="Confirm your password" 
                onChange={handleInputChange}
                required 
              />
            </div>
          )}

          <div className="button-group">
            <button type="submit" className="btn btn-primary">
              {activeTab === 'login' ? 'Sign in' : 'Create Account'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}