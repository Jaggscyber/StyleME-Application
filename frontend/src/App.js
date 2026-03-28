import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './AuthPage';
import ChatHome from './components/ChatHome';

const PrivateRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('styleme_token');
  return isAuthenticated ? children : <Navigate to="/auth" />;
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/auth" />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route 
          path="/chat" 
          element={
            <PrivateRoute>
              <ChatHome />
            </PrivateRoute>
          } 
        />
      </Routes>
    </Router>
  );
}