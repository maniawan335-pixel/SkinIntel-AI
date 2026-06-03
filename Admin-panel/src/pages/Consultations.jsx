import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import ConsultationDetailModal from '../components/ConsultationDetailModal';

const statusBadge = (status) => {
  const map = {
    Completed:  'bg-emerald-50 text-emerald-600',
    In_session: 'bg-blue-50 text-blue-600',
    Paid:       'bg-violet-50 text-violet-600',
    Accepted:   'bg-teal-50 text-teal-600',
    Pending:    'bg-amber-50 text-amber-600',
    Rejected:   'bg-red-50 text-red-600',
    Cancelled:  'bg-slate-100 text-slate-500',
  };
  return map[status] || 'bg-slate-100 text-slate-500';
};

const Consultations = () => {
  const [consultations, setConsultations] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  useEffect(() => { fetchConsultations(); }, []);

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/consultations/').catch(() => ({ data: [] }));
      setConsultations(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load consultations.');
    } finally {
      setLoading(false);
    }
  };

  const FILTERS = ['All', 'Completed', 'In_session', 'Paid', 'Accepted', 'Pending', 'Rejected', 'Cancelled'];
  const filteredConsultations = consultations.filter(c =>
    filter === 'All' || c.status?.toLowerCase().replace(' ', '_') === filter.toLowerCase()
  );

  return (
    <>
      {selectedConsultation && (
        <ConsultationDetailModal
          consultation={selectedConsultation}
          onClose={() => setSelectedConsultation(null)}
        />
      )}

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Consultations</h1>
        <p className="text-sm text-slate-500 mt-1">View and manage all consultation sessions</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fadeIn">
        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center flex-wrap gap-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">All Consultations</h2>
            <p className="text-sm text-slate-500">View consultation histories and session details</p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map(f => (
              <button
                key={f}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${filter === f ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                onClick={() => setFilter(f)}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="p-4 bg-red-50 text-red-600 border-b border-red-100">{error}</div>}

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : filteredConsultations.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No consultations found.</div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Session ID</th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Date</th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Veterinarian</th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 hidden md:table-cell">Pet Owner</th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 hidden lg:table-cell">Pet</th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Status</th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredConsultations.map((cons) => (
                  <tr key={cons.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      {cons.session_id ? (
                        <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-1 rounded-lg">{cons.session_id}</span>
                      ) : (
                        <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-900 whitespace-nowrap">{cons.date}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-slate-900">{cons.vet}</div>
                      <div className="text-[11px] text-slate-400">{cons.vet_email}</div>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <div className="text-sm text-slate-700 font-medium">{cons.owner}</div>
                      <div className="text-[11px] text-slate-400">{cons.pet_owner_email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 hidden lg:table-cell">
                      <div className="font-medium">{cons.pet}</div>
                      {cons.pet_type && <div className="text-[11px] text-slate-400">{cons.pet_type}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex flex-col gap-1.5 items-start">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${statusBadge(cons.status)}`}>
                          {cons.status?.replace('_', ' ')}
                        </span>
                        {cons.status?.toLowerCase() === 'completed' && (
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider ${cons.is_vet_paid ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-500 border-red-100'}`}>
                            {cons.is_vet_paid ? 'Vet Paid' : 'Vet Unpaid'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedConsultation(cons)}
                        className="bg-primary/10 text-primary px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-primary hover:text-white transition-all"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
};

export default Consultations;
