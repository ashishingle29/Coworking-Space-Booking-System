import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import SpaceList from './pages/SpaceList';
import SpaceDetails from './pages/SpaceDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import MemberDashboard from './pages/MemberDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <div>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/spaces" replace />} />
          <Route path="/spaces" element={<SpaceList />} />
          <Route path="/spaces/:id" element={<SpaceDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Member Protected Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['member', 'admin']}>
                <MemberDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/spaces" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
