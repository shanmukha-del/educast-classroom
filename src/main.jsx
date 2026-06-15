import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';
import LecturerPage from './pages/LecturerPage';
import ClassroomPage from './pages/ClassroomPage';
import SetupPage from './pages/SetupPage';

import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/classroom" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/lecturer" element={<LecturerPage />} />
          <Route path="/classroom" element={<ClassroomPage />} />
          <Route path="/setup" element={<SetupPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
