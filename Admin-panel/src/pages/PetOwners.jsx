import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import OwnerProfileModal from '../components/OwnerProfileModal';

const PetOwners = () => {
  const [owners, setOwners] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOwner, setSelectedOwner] = useState(null);

  useEffect(() => { fetchOwners(); }, []);

  const fetchOwners = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/owners/').catch(() => ({ data: [] }));
      setOwners(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load pet owners.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/admin/owners/${id}/status/`, { status: newStatus });
      setOwners(owners.map(o => o.id === id ? { ...o, status: newStatus } : o));
      if (selectedOwner?.id === id) setSelectedOwner(prev => ({ ...prev, status: newStatus }));
    } catch (err) {
      console.error('Failed to update status', err);
      setOwners(owners.map(o => o.id === id ? { ...o, status: newStatus } : o));
    }
  };

  const filteredOwners = owners.filter(o =>
    o.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusBadge = (status) => {
    const map = {
      Active:      'bg-emerald-50 text-emerald-600',
      Suspended:   'bg-amber-50 text-amber-600',
      Deactivated: 'bg-red-50 text-red-600',
    };
    return map[status] || map.Active;
  };

  return (
    <>
      {selectedOwner && (
        <OwnerProfileModal
          owner={selectedOwner}
          onClose={() => setSelectedOwner(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Pet Owners</h1>
        <p className="text-sm text-slate-500 mt-1">Manage registered pet owners across the platform</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fadeIn">
        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pet Owners</h2>
            <p className="text-sm text-slate-500">Manage registered pet owners across the platform</p>
          </div>
          <input
            type="text"
            placeholder="Filter by name or email..."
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
          ) : filteredOwners.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No pet owners found.</div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Owner</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 hidden md:table-cell">Email</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 hidden lg:table-cell">Phone</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Pets</th>
                  <th className="px-8 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Status</th>
                  <th className="px-8 py-4 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredOwners.map((owner) => (
                  <tr key={owner.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                          {owner.image ? (
                            <img src={owner.image} alt={owner.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm font-bold text-slate-400">{owner.name?.charAt(0)?.toUpperCase()}</span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-slate-900">{owner.name}</div>
                      </div>
                    </td>
                    <td className="px-8 py-4 text-sm text-slate-600 hidden md:table-cell">{owner.email}</td>
                    <td className="px-8 py-4 text-sm text-slate-600 hidden lg:table-cell">{owner.phone}</td>
                    <td className="px-8 py-4">
                      <span className="inline-flex items-center gap-1.5 bg-orange-50 text-orange-600 border border-orange-100 px-2.5 py-1 rounded-full text-xs font-bold">
                        🐾 {owner.petsCount}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-sm">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${statusBadge(owner.status)}`}>
                        {owner.status}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <div className="flex justify-end gap-3 items-center">
                        <select
                          className="bg-white border border-slate-200 rounded-lg text-xs font-medium px-2 py-1.5 outline-none focus:border-primary cursor-pointer"
                          value={owner.status}
                          onChange={(e) => handleStatusChange(owner.id, e.target.value)}
                        >
                          <option value="Active">Active</option>
                          <option value="Suspended">Suspend</option>
                          <option value="Deactivated">Deactivate</option>
                        </select>
                        <button
                          onClick={() => setSelectedOwner(owner)}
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

export default PetOwners;
