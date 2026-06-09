import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { PublicLayout, AdminLayout } from './components/Layouts';
import Home from './pages/Home';
import Procedures from './pages/Procedures';
import AdminDashboard from './pages/AdminDashboard';
import AdminRequests from './pages/AdminRequests';
import AdminProcedures from './pages/AdminProcedures';
import AdminClients from './pages/AdminClients';
import AdminResults from './pages/AdminResults';
import AdminLogin from './pages/AdminLogin';
import AdminProfessionals from './pages/AdminProfessionals';
import AdminSettings from './pages/AdminSettings';
import AdminUsers from './pages/AdminUsers';
import AdminAgenda from './pages/AdminAgenda';
import AdminProfile from './pages/AdminProfile';
import { AuthProvider } from './contexts/AuthContext';
import { ClinicProvider } from './contexts/ClinicContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import AdminAttendance from './pages/AdminAttendance';
import AdminTestimonials from './pages/AdminTestimonials';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ClinicProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
            <Route path="/procedures" element={<PublicLayout><Procedures /></PublicLayout>} />
            <Route path="/admin/login" element={<AdminLogin />} />
            
            {/* Admin Routes (Protected) */}
            {/* Admin Routes (Protected) */}
            <Route path="/admin" element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route index element={<AdminDashboard />} />
              <Route path="clients" element={
                <ProtectedRoute allowedRoles={['admin', 'recepcionista']}>
                  <AdminClients />
                </ProtectedRoute>
              } />
              <Route path="procedures" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminProcedures />
                </ProtectedRoute>
              } />
              <Route path="professionals" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminProfessionals />
                </ProtectedRoute>
              } />
              <Route path="results" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminResults />
                </ProtectedRoute>
              } />
              <Route path="requests" element={
                <ProtectedRoute allowedRoles={['admin', 'recepcionista']}>
                  <AdminRequests />
                </ProtectedRoute>
              } />
              <Route path="agenda" element={
                <ProtectedRoute allowedRoles={['admin', 'recepcionista', 'profissional']}>
                  <AdminAgenda />
                </ProtectedRoute>
              } />
              <Route path="attendance" element={
                <ProtectedRoute allowedRoles={['admin', 'profissional']}>
                  <AdminAttendance />
                </ProtectedRoute>
              } />
              <Route path="testimonials" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminTestimonials />
                </ProtectedRoute>
              } />
              <Route path="users" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminUsers />
                </ProtectedRoute>
              } />
              <Route path="settings" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminSettings />
                </ProtectedRoute>
              } />
              <Route path="profile" element={
                <AdminProfile />
              } />
            </Route>
          </Routes>
        </Router>
      </ClinicProvider>
    </AuthProvider>
  );
};

export default App;