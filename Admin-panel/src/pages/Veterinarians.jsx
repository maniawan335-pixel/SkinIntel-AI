import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import VetProfileModal from '../components/VetProfileModal';

const Veterinarians = () => {
  const [vets, setVets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVet, setSelectedVet] = useState(null);

  useEffect(() => {
    fetchVets();
  }, []);

  const fetchVets = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/vets/').catch(() => ({ data: [] }));
      setVets(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load veterinarians.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/admin/vets/${id}/status/`, { status: newStatus });
      setVets(vets.map(v => v.id === id ? { ...v, status: newStatus } : v));
      // Keep modal vet in sync if it's open
      if (selectedVet?.id === id) setSelectedVet(prev => ({ ...prev, status: newStatus }));
    } catch (err) {
      console.error('Failed to update status', err);
      setVets(vets.map(v => v.id === id ? { ...v, status: newStatus } : v));
    }
  };

  const filteredVets = vets.filter(v =>
    v.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.licenseNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      {/* Profile Modal */}
      {selectedVet && (
        <VetProfileModal
          vet={selectedVet}
          onClose={() => setSelectedVet(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Veterinarians</h1>
        <p className="text-sm text-slate-500 mt-1">Manage and review registered veterinarians</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fadeIn">
        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Registered Veterinarians</h2>
            <p className="text-sm text-slate-500">Manage all registered vets and their account statuses</p>
          </div>
          <input
            type="text"
            placeholder="Filter by name or license..."
            className="px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary transition-all bg-slate-50 focus:bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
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
          ) : filteredVets.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No veterinarians found.</div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Name</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">License</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Specialty</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Status</th>
                  <th className="px-8 py-4 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredVets.map((vet) => (
                  <tr key={vet.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        <div className="w-9 h-9 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                          {vet.image ? (
                            <img src={vet.image} alt={vet.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm font-bold text-slate-400">{vet.name?.charAt(0)?.toUpperCase()}</span>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                            {vet.name}
                            {vet.isApproved && (
                              <svg className="w-3.5 h-3.5 text-emerald-500" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                              </svg>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">{vet.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-4 text-sm text-slate-600 font-mono">{vet.licenseNumber}</td>
                    <td className="px-8 py-4 text-sm text-slate-600">{vet.specialty}</td>
                    <td className="px-8 py-4 text-sm">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${
                        vet.status === 'Active' ? 'bg-emerald-50 text-emerald-600' :
                        vet.status === 'Suspended' ? 'bg-amber-50 text-amber-600' :
                        'bg-red-50 text-red-600'
                      }`}>
                        {vet.status}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <div className="flex justify-end gap-3 items-center">
                        <select
                          className="bg-white border border-slate-200 rounded-lg text-xs font-medium px-2 py-1.5 outline-none focus:border-primary cursor-pointer"
                          value={vet.status}
                          onChange={(e) => handleStatusChange(vet.id, e.target.value)}
                        >
                          <option value="Active">Active</option>
                          <option value="Suspended">Suspend</option>
                          <option value="Deactivated">Deactivate</option>
                        </select>
                        <button
                          onClick={() => setSelectedVet(vet)}
                          className="bg-primary/10 text-primary px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-primary hover:text-white transition-all"
                        >
                          View Profile
                        </button>
                      </div>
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

export default Veterinarians;
