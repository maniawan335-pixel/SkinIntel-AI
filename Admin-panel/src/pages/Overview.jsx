import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const Overview = () => {
  const [stats, setStats] = useState({ totalVets: 0, consultations: 0, revenue: 0, grossRevenue: 0, pendingReview: 0 });
  const [aiFeed, setAiFeed] = useState([]);
  const [pendingVets, setPendingVets] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetching all dashboard data concurrently
      const [statsRes, aiRes, vetsRes, activitiesRes] = await Promise.all([
        api.get('/admin/dashboard-stats/').catch(() => ({ data: { totalVets: 5, consultations: 120, revenue: 12450, pendingReview: 3 } })),
        api.get('/admin/ai-feed/').catch(() => ({ data: [] })),
        api.get('/admin/vets/pending/').catch(() => ({ data: [] })),
        api.get('/admin/activities/').catch(() => ({ data: [] }))
      ]);

      setStats(statsRes.data);
      setAiFeed(aiRes.data);
      setPendingVets(vetsRes.data);
      setActivities(activitiesRes.data);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveAI = async (id) => {
    try {
      await api.patch(`/admin/ai-feed/${id}/resolve/`);
      setAiFeed(prev => prev.map(item => item.id === id ? { ...item, status: 'Resolved' } : item));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDismissAI = (id) => {
    setAiFeed(prev => prev.filter(item => item.id !== id));
  };

  const [selectedVetForReview, setSelectedVetForReview] = useState(null);

  const handleApproveVet = async (id) => {
    try {
      await api.patch(`/admin/vets/${id}/status/`, { status: 'Approve' });
      setPendingVets(prev => prev.filter(vet => vet.id !== id));
      setSelectedVetForReview(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectVet = async (id) => {
    const reason = prompt("Enter rejection reason:");
    if (reason === null) return;
    try {
      await api.patch(`/admin/vets/${id}/status/`, { status: 'Reject', reason });
      setPendingVets(prev => prev.filter(vet => vet.id !== id));
      setSelectedVetForReview(null);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      {error && <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-xl">{error}</div>}
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-1 animate-slideUp">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Vets</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.totalVets}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-1 animate-slideUp [animation-delay:100ms]">
          <div className="w-12 h-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Consultations</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.consultations}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-1 animate-slideUp [animation-delay:200ms]">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">System Revenue</p>
            <h3 className="text-2xl font-bold text-slate-900">
              PKR {Number(stats.revenue || 0).toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              15% share · Gross: PKR {Number(stats.grossRevenue || 0).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-1 animate-slideUp [animation-delay:300ms]">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Pending Review</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.pendingReview}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-1 animate-slideUp [animation-delay:400ms]">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Open Complaints</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.openComplaints || 0}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* AI Diagnostic Monitoring */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full lg:col-span-1">
          <div className="px-6 py-5 border-b border-slate-50 flex justify-between items-center bg-white">
            <div>
              <h2 className="text-base font-bold text-slate-900">AI Diagnostic Feed</h2>
              <p className="text-xs text-slate-500">Real-time pet skin analysis monitoring</p>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">LIVE</span>
          </div>
          <div className="p-6 overflow-y-auto">
            {aiFeed.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No recent AI diagnostics.</p>
            ) : aiFeed.map(item => (
              <div key={item.id} className="group py-4 border-b border-slate-50 last:border-0 flex justify-between items-start transition-all">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.pet} <span className="font-normal text-slate-400">by {item.user}</span></p>
                  <p className={`text-xs mt-1 font-medium ${item.condition === 'Healthy' ? 'text-emerald-600' : 'text-red-500'}`}>{item.condition}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{item.time}</p>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold ${item.confidence > 90 ? 'text-emerald-600' : 'text-orange-500'}`}>{item.confidence}%</div>
                  <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                      onClick={() => handleDismissAI(item.id)}
                      className="bg-slate-50 text-slate-500 px-2 py-1 rounded text-[10px] font-semibold hover:bg-slate-100"
                      >
                      Dismiss
                      </button>
                      <button 
                      onClick={() => handleResolveAI(item.id)}
                      className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded text-[10px] font-semibold hover:bg-emerald-100"
                      >
                      Resolve
                      </button>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">{item.status}</p>
                </div>
              </div>
            ))}
            <button className="w-full py-3 mt-4 border border-dashed border-slate-200 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors italic">View All AI History</button>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full lg:col-span-1">
          <div className="px-6 py-5 border-b border-slate-50 flex justify-between items-center bg-white">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pending Approvals</h2>
              <p className="text-xs text-slate-500">Veterinarians waiting for verification</p>
            </div>
          </div>
          <div className="p-6">
            {pendingVets.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No pending approvals.</p>
            ) : pendingVets.map((vet) => (
              <div className="flex items-center justify-between mb-4 last:mb-0" key={vet.id}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{backgroundColor: vet.color || '#8b5cf6'}}>{vet.initials || vet.name.charAt(0)}</div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{vet.name}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{vet.specialty}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedVetForReview(vet)}
                  className="bg-primary/10 text-primary px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-primary hover:text-white transition-all"
                >
                  Review
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* System Activity */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full lg:col-span-1">
          <div className="px-6 py-5 border-b border-slate-50 flex justify-between items-center bg-white">
            <div>
              <h2 className="text-base font-bold text-slate-900">System Activity</h2>
              <p className="text-xs text-slate-500">Latest platform events</p>
            </div>
            <button 
              onClick={() => setActivities([])}
              className="text-[10px] font-bold text-primary hover:underline"
            >
              Clear All
            </button>
          </div>
          <div className="p-6 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No recent activity.</p>
            ) : activities.map((activity) => (
              <div className="flex gap-4 mb-6 last:mb-0" key={activity.id}>
                <div className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{backgroundColor: activity.bgColor || '#f1f5f9', color: activity.iconColor || '#64748b'}}>
                  {activity.type === 'approve' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  {activity.type === 'register' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/></svg>}
                  {activity.type === 'payment' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/></svg>}
                  {activity.type === 'suspend' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/></svg>}
                  {activity.type === 'complaint' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
                </div>
                <div>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">{activity.message}</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">{activity.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedVetForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-xl font-bold">Review Veterinarian Registration</h2>
              <button onClick={() => setSelectedVetForReview(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  {selectedVetForReview.profile_photo ? (
                    <img src={selectedVetForReview.profile_photo} alt={selectedVetForReview.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-xl">
                      {selectedVetForReview.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{selectedVetForReview.name}</h3>
                  <p className="text-slate-500 text-sm">{selectedVetForReview.specialty}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block mb-1">Email</label>
                  <p className="font-medium text-sm">{selectedVetForReview.email}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block mb-1">Experience</label>
                  <p className="font-medium text-sm">{selectedVetForReview.experience || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block mb-1">CNIC Number</label>
                  <p className="font-medium text-sm">{selectedVetForReview.cnic_number || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block mb-1">Clinic Name</label>
                  <p className="font-medium text-sm">{selectedVetForReview.clinic_name || 'Not provided'}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold border-b border-slate-100 pb-2 mb-3">Verification Documents</h3>
                <div className="space-y-3">
                  {selectedVetForReview.document_license ? (
                    <a href={selectedVetForReview.document_license} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all">
                      <span className="font-medium text-sm text-slate-700">Veterinary License</span>
                      <span className="text-primary text-xs font-bold bg-primary/10 px-2 py-1 rounded">View Document</span>
                    </a>
                  ) : <p className="text-sm text-red-500">No License uploaded</p>}
                  
                  {selectedVetForReview.document_degree ? (
                    <a href={selectedVetForReview.document_degree} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all">
                      <span className="font-medium text-sm text-slate-700">DVM Degree</span>
                      <span className="text-primary text-xs font-bold bg-primary/10 px-2 py-1 rounded">View Document</span>
                    </a>
                  ) : <p className="text-sm text-red-500">No Degree uploaded</p>}

                  {selectedVetForReview.document_id ? (
                    <a href={selectedVetForReview.document_id} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all">
                      <span className="font-medium text-sm text-slate-700">CNIC / ID Card</span>
                      <span className="text-primary text-xs font-bold bg-primary/10 px-2 py-1 rounded">View Document</span>
                    </a>
                  ) : <p className="text-sm text-red-500">No ID uploaded</p>}

                  {selectedVetForReview.document_other && (
                    <a href={selectedVetForReview.document_other} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all">
                      <span className="font-medium text-sm text-slate-700">Other Verification Document</span>
                      <span className="text-primary text-xs font-bold bg-primary/10 px-2 py-1 rounded">View Document</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button 
                  onClick={() => handleRejectVet(selectedVetForReview.id)}
                  className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-bold py-3 rounded-xl transition-all"
                >
                  Reject & Request Re-upload
                </button>
                <button 
                  onClick={() => handleApproveVet(selectedVetForReview.id)}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Approve Veterinarian
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Overview;
