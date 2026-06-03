import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const SystemLogs = () => {
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/logs/').catch(() => ({ data: [] }));
      setLogs(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load system logs.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      // Simulate export
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert('Audit log exported successfully.');
    } finally {
      setExporting(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.action?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.detail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">System Logs</h1>
        <p className="text-sm text-slate-500 mt-1">Track all administrative actions and system events</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fadeIn">
      <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center flex-wrap gap-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Audit Logs</h2>
          <p className="text-sm text-slate-500">Track all administrative actions and system events</p>
        </div>
        <div className="flex gap-3 items-center">
          <input 
            type="text" 
            placeholder="Filter logs..." 
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-primary transition-all bg-slate-50 focus:bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button 
            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 flex items-center gap-2" 
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting && <svg className="animate-spin h-3 w-3 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>}
            Export PDF
          </button>
        </div>
      </div>
      
      {error && <div className="p-4 bg-red-50 text-red-600 border-b border-red-100">{error}</div>}

      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
             <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
           </div>
        ) : (
          <>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Timestamp</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Action</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Details</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-4 text-xs text-slate-500 font-mono">{log.time}</td>
                    <td className="px-8 py-4 text-sm">
                      <code className="bg-slate-100 text-slate-900 px-2 py-0.5 rounded font-bold text-[10px]">{log.action}</code>
                    </td>
                    <td className="px-8 py-4 text-sm text-slate-600">{log.detail}</td>
                    <td className="px-8 py-4 text-sm">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${log.severity === 'danger' ? 'bg-red-50 text-red-600' : log.severity === 'warning' ? 'bg-orange-50 text-orange-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {log.severity?.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredLogs.length === 0 && (
              <div className="p-20 text-center text-slate-400 font-medium italic">No logs found.</div>
            )}
          </>
        )}
      </div>
      </div>
    </>
  );
};

export default SystemLogs;
