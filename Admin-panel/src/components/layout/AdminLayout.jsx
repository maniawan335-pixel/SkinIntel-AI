import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

// We'll pass modals state down or handle them via context, but for now we lift the state here
const AdminLayout = ({ setShowBroadcastModal, notification }) => {
  const { isLoggedIn } = useAuth();
  const [openComplaints, setOpenComplaints] = useState(0);
  const location = useLocation();

  useEffect(() => {
    if (isLoggedIn) {
      // Fetch stats to get open complaints count
      api.get('/admin/dashboard-stats/')
         .then(res => setOpenComplaints(res.data.openComplaints || 0))
         .catch(err => console.error("Failed to fetch sidebar stats", err));
    }
  }, [isLoggedIn, location.pathname]); // Re-fetch occasionally, e.g. on navigation

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen grid grid-cols-[300px_1fr] grid-rows-[auto_1fr] bg-slate-50">
      {/* Sidebar Navigation */}
      <Sidebar complaintsCount={openComplaints} />

      {/* Notification Toast */}
      {notification && (
        <div className="fixed top-6 right-6 bg-success text-white px-6 py-4 rounded-xl shadow-2xl z-[9999] flex items-center gap-3 animate-fadeIn border border-white/20">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <span className="font-semibold tracking-wide">{notification}</span>
        </div>
      )}

      {/* Header */}
      <Header 
        setShowBroadcastModal={setShowBroadcastModal} 
      />

      {/* Main Content Area */}
      <main className="p-10 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
