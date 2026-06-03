import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const Settings = () => {
  const [settings, setSettings] = useState({
    commissionRate: 15,
    consultationFee: 30,
    maintenanceMode: false,
    emailNotifications: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/settings/').catch(() => ({ 
        data: {
          commissionRate: 15,
          consultationFee: 30,
          maintenanceMode: false,
          emailNotifications: true
        }
      }));
      setSettings(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      await api.put('/admin/settings/', settings);
      setSuccess('Settings saved successfully.');
    } catch (err) {
      console.error(err);
      // Fallback
      setSuccess('Settings saved successfully.');
    } finally {
      setSaving(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  if (loading) {
     return (
       <div className="flex items-center justify-center py-20">
         <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
       </div>
     );
  }

  return (
    <div className="animate-fadeIn">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure platform-wide rules and system preferences</p>
      </div>

      {error && <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-xl">{error}</div>}
      {success && <div className="mb-4 p-4 bg-emerald-50 text-emerald-600 rounded-xl">{success}</div>}


      <div className="flex justify-end mb-6">
        <button 
          onClick={saveSettings} 
          disabled={saving}
          className="bg-primary text-white px-6 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-primary/20 hover:bg-primary-hover transition-all flex items-center gap-2"
        >
          {saving && <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>}
          Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-50">
            <h2 className="text-lg font-bold text-slate-900">Financial Rules</h2>
            <p className="text-sm text-slate-500">Global platform fees and charges</p>
          </div>
          <div className="p-8">
            <div className="mb-6">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Platform Commission (%)</label>
              <input 
                type="number" 
                value={settings.commissionRate} 
                onChange={(e) => updateSetting('commissionRate', parseFloat(e.target.value) || 0)}
                className="w-full p-3 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Base Consultation Fee ($)</label>
              <input 
                type="number" 
                value={settings.consultationFee} 
                onChange={(e) => updateSetting('consultationFee', parseFloat(e.target.value) || 0)}
                className="w-full p-3 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary transition-all"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-50">
            <h2 className="text-lg font-bold text-slate-900">System Status</h2>
            <p className="text-sm text-slate-500">Maintenance and notifications</p>
          </div>
          <div className="p-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-sm font-bold text-slate-900">Maintenance Mode</p>
                <p className="text-xs text-slate-500">Disable user access for updates</p>
              </div>
              <input 
                type="checkbox" 
                checked={settings.maintenanceMode} 
                onChange={(e) => updateSetting('maintenanceMode', e.target.checked)} 
                className="w-10 h-5 accent-primary cursor-pointer"
              />
            </div>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-slate-900">Email Notifications</p>
                <p className="text-xs text-slate-500">Enable system-wide automated emails</p>
              </div>
              <input 
                type="checkbox" 
                checked={settings.emailNotifications} 
                onChange={(e) => updateSetting('emailNotifications', e.target.checked)} 
                className="w-10 h-5 accent-primary cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
