import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AdminLayout from './components/layout/AdminLayout';
import api from './api/axios';
import Login from './pages/Login';
import Overview from './pages/Overview';
import Veterinarians from './pages/Veterinarians';
import PetOwners from './pages/PetOwners';
import Consultations from './pages/Consultations';
import Complaints from './pages/Complaints';
import Payments from './pages/Payments';
import Settings from './pages/Settings';
import SystemLogs from './pages/SystemLogs';

function AppRoutes() {
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [notification, setNotification] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState('all');
  const [broadcastMessage, setBroadcastMessage] = useState('');

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/broadcasts/', {
        target: broadcastTarget,
        message: broadcastMessage
      });
      setShowBroadcastModal(false);
      setBroadcastMessage('');
      setNotification('Announcement broadcasted successfully.');
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error("Failed to send broadcast", err);
      alert("Failed to send broadcast. Please try again.");
    }
  };

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/admin" element={
          <AdminLayout 
            setShowBroadcastModal={setShowBroadcastModal}
            notification={notification}
          />
        }>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="veterinarians" element={<Veterinarians />} />
          <Route path="petowners" element={<PetOwners />} />
          <Route path="consultations" element={<Consultations />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="payments" element={<Payments />} />
          <Route path="settings" element={<Settings />} />
          <Route path="logs" element={<SystemLogs />} />
        </Route>

        <Route path="*" element={<Navigate to="/admin/overview" replace />} />
      </Routes>

      {/* Broadcast Modal */}
      {showBroadcastModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn" onClick={() => setShowBroadcastModal(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp" onClick={e => e.stopPropagation()}>
            <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-slate-900">Send System Announcement</h2>
              <button className="text-slate-400 hover:text-slate-600 transition-colors" onClick={() => setShowBroadcastModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSendBroadcast}>
              <div className="p-8">
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Target Audience</label>
                  <select 
                    value={broadcastTarget} 
                    onChange={(e) => setBroadcastTarget(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary transition-all bg-slate-50"
                  >
                    <option value="all">Everyone (Vets & Owners)</option>
                    <option value="vet">Veterinarians Only</option>
                    <option value="owner">Pet Owners Only</option>
                  </select>
                </div>
                <div className="mb-8">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Message</label>
                  <textarea 
                    className="w-full p-4 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary transition-all bg-slate-50 min-h-[120px] resize-none" 
                    placeholder="Enter your announcement here..."
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    required
                  ></textarea>
                </div>
                <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.98]">
                  Send Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
