import React, { useState, useEffect } from 'react';
import api from '../api/axios';

// ── Helpers ───────────────────────────────────────────────────────────────────
const statusCfg = {
    open:     { label: 'Open',     cls: 'bg-amber-50 text-amber-600 border border-amber-200' },
    resolved: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-600 border border-emerald-200' },
    closed:   { label: 'Closed',   cls: 'bg-slate-100 text-slate-500 border border-slate-200' },
};

const fmtDate = (s) => {
    if (!s) return '—';
    return new Date(s).toLocaleString('en-PK', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

// ── Respond Modal ─────────────────────────────────────────────────────────────
const RespondModal = ({ complaint, onClose, onSaved }) => {
    const [responseText, setResponseText] = useState('');
    const [newStatus, setNewStatus]       = useState(complaint.status || 'open');
    const [saving, setSaving]             = useState(false);
    const [error, setError]               = useState('');

    const handleSave = async () => {
        if (!responseText.trim()) { setError('Please type a response.'); return; }
        setSaving(true);
        setError('');
        try {
            const res = await api.post(`/admin/complaints/${complaint.id}/respond/`, {
                admin_response: responseText.trim(),
                status: newStatus,
            });
            
            // updated state in parent
            const newResp = res.data.response;
            const updatedComplaint = {
                ...complaint,
                status: newStatus,
                responses: [...(complaint.responses || []), newResp]
            };
            
            onSaved(updatedComplaint);
            onClose();
        } catch (err) {
            setError('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-slideUp">
                {/* Modal Header */}
                <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex justify-between items-start">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">Add Response</h2>
                        <p className="text-sm text-slate-500 mt-0.5">Replying to {complaint.submittedBy}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                    >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6 6 18M6 6l12 12"/>
                        </svg>
                    </button>
                </div>

                <div className="p-8 space-y-6">
                    {/* User's original complaint */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
                         <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Original Complaint</div>
                        <p className="text-sm text-slate-700 leading-relaxed">{complaint.message}</p>
                    </div>

                    {/* Textarea */}
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                            Your Message <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            rows={5}
                            autoFocus
                            value={responseText}
                            onChange={e => setResponseText(e.target.value)}
                            placeholder="Type your official response..."
                            className="w-full border border-slate-200 rounded-xl p-4 text-sm text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-none"
                        />
                    </div>

                    {/* Status selector */}
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Update Complaint Status</label>
                        <div className="flex gap-3">
                            {['open', 'resolved', 'closed'].map(s => (
                                <button
                                    key={s}
                                    onClick={() => setNewStatus(s)}
                                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold capitalize border-2 transition-all ${
                                        newStatus === s
                                            ? s === 'open'     ? 'bg-amber-50 text-amber-600 border-amber-400'
                                            : s === 'resolved' ? 'bg-emerald-50 text-emerald-600 border-emerald-400'
                                            :                    'bg-slate-100 text-slate-600 border-slate-400'
                                            : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>

                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button onClick={onClose} className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all">
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                        >
                            {saving ? 'Saving...' : 'Post Response'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ── Edit Response Modal ───────────────────────────────────────────────────────
const EditResponseModal = ({ response, onClose, onSaved }) => {
    const [msg, setMsg] = useState(response.message);
    const [saving, setSaving] = useState(false);

    const handleUpdate = async () => {
        setSaving(true);
        try {
            await api.patch(`/admin/complaints/responses/${response.id}/`, { message: msg });
            onSaved(response.id, msg);
            onClose();
        } catch (err) {
            alert('Failed to update');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[201] bg-black/40 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-xl overflow-hidden p-8 animate-fadeIn">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Edit Response</h3>
                <textarea
                    rows={4}
                    value={msg}
                    onChange={e => setMsg(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-primary mb-6"
                />
                <div className="flex gap-3">
                    <button onClick={onClose} className="flex-1 py-2 bg-slate-100 rounded-lg text-sm font-bold">Cancel</button>
                    <button onClick={handleUpdate} disabled={saving} className="flex-1 py-2 bg-primary text-white rounded-lg text-sm font-bold">
                        {saving ? 'Updating...' : 'Update'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ── Complaint Card ────────────────────────────────────────────────────────────
const ComplaintCard = ({ comp, onRespond, onUpdateComplaint }) => {
    const [expanded, setExpanded] = useState(false);
    const [editingResponse, setEditingResponse] = useState(null);
    const st = statusCfg[comp.status] || statusCfg.open;
    const isLong = (comp.message || '').length > 180;

    const handleDeleteResponse = async (rid) => {
        if (!window.confirm("Delete this response?")) return;
        try {
            await api.delete(`/admin/complaints/responses/${rid}/`);
            onUpdateComplaint({
                ...comp,
                responses: comp.responses.filter(r => r.id !== rid)
            });
        } catch (err) {
            alert("Failed to delete");
        }
    };

    const handleEditSaved = (rid, newMsg) => {
        onUpdateComplaint({
            ...comp,
            responses: comp.responses.map(r => r.id === rid ? { ...r, message: newMsg } : r)
        });
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
            {editingResponse && (
                <EditResponseModal 
                    response={editingResponse} 
                    onClose={() => setEditingResponse(null)} 
                    onSaved={handleEditSaved} 
                />
            )}
            
            {/* Card Header */}
            <div className="px-6 py-4 border-b border-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Avatar */}
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {(comp.submittedBy || '?').charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div className="text-sm font-bold text-slate-800 leading-tight">{comp.submittedBy}</div>
                        <div className="text-[11px] text-slate-400">{comp.date}</div>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ml-1 ${st.cls}`}>
                        {st.label}
                    </span>
                    {comp.session_ref && comp.session_ref !== '—' && (
                        <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg border border-slate-200">
                            🔗 {comp.session_ref}
                        </span>
                    )}
                </div>

                <button
                    onClick={() => onRespond(comp)}
                    className="text-xs font-bold px-4 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all"
                >
                    ↩ Add Response
                </button>
            </div>

            {/* Card Body (Chat View) */}
            <div className="px-6 py-5 space-y-6">
                {/* ── User complaint bubble (LEFT side) */}
                <div className="flex justify-start">
                    <div className="max-w-[88%]">
                        <div className="bg-slate-100 border border-slate-200 text-slate-800 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                📋 {comp.subject}
                            </div>
                            <p className="text-sm leading-relaxed">
                                {expanded || !isLong ? comp.message : comp.message.slice(0, 180) + '…'}
                            </p>
                            {isLong && (
                                <button
                                    onClick={() => setExpanded(!expanded)}
                                    className="text-[11px] text-slate-500 hover:text-slate-700 mt-1.5 font-semibold underline"
                                >
                                    {expanded ? 'Show less' : 'Read more'}
                                </button>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 text-left mt-1">User · {comp.date}</p>
                    </div>
                </div>

                {/* ── Admin responses bubble (RIGHT side) */}
                {comp.responses && comp.responses.length > 0 ? (
                    <div className="space-y-4">
                        {comp.responses.map((resp, idx) => (
                            <div key={resp.id} className="flex justify-end group">
                                <div className="max-w-[88%] relative">
                                    {/* Action buttons (Delete/Edit) */}
                                    <div className="absolute -left-16 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={() => setEditingResponse(resp)}
                                            className="w-7 h-7 bg-white shadow-sm border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-blue-500"
                                        >
                                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                        </button>
                                        <button 
                                            onClick={() => handleDeleteResponse(resp.id)}
                                            className="w-7 h-7 bg-white shadow-sm border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500"
                                        >
                                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                        </button>
                                    </div>

                                    <div className="bg-blue-600 rounded-2xl rounded-tr-sm px-5 py-4 shadow-sm">
                                        {idx === 0 && <div className="text-[10px] font-bold text-blue-100 uppercase tracking-wider mb-1.5">🛡️ Admin Response</div>}
                                        <p className="text-sm text-white leading-relaxed">{resp.message}</p>
                                    </div>
                                    <p className="text-[10px] text-slate-400 text-right mt-1">
                                        SkinIntel Admin · {resp.created_at}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-[12px] text-slate-400 italic pl-1">
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
                        </svg>
                        No response yet — click "Add Response" to reply to this complaint.
                    </div>
                )}
            </div>
        </div>
    );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const Complaints = () => {
    const [complaints, setComplaints] = useState([]);
    const [filter, setFilter]         = useState('All');
    const [loading, setLoading]       = useState(true);
    const [error, setError]           = useState('');
    const [respondTarget, setRespondTarget] = useState(null);

    useEffect(() => { fetchComplaints(); }, []);

    const fetchComplaints = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/complaints/');
            setComplaints(res.data);
        } catch (err) {
            setError('Failed to load complaints.');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateComplaint = (updated) => {
        setComplaints(prev => prev.map(c => c.id === updated.id ? updated : c));
    };

    const FILTERS = ['All', 'open', 'resolved', 'closed'];
    const filtered = complaints.filter(c =>
        filter === 'All' || (c.status || 'open').toLowerCase() === filter
    );

    const counts = {
        All:      complaints.length,
        open:     complaints.filter(c => (c.status || 'open') === 'open').length,
        resolved: complaints.filter(c => c.status === 'resolved').length,
        closed:   complaints.filter(c => c.status === 'closed').length,
    };

    return (
        <>
            {respondTarget && (
                <RespondModal
                    complaint={respondTarget}
                    onClose={() => setRespondTarget(null)}
                    onSaved={handleUpdateComplaint}
                />
            )}

            {/* Page Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900">Complaints &amp; Support</h1>
                <p className="text-sm text-slate-500 mt-1">Review and respond to user-submitted complaints</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
                {FILTERS.map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-5 py-2 rounded-full text-xs font-bold transition-all capitalize flex items-center gap-1.5 ${
                            filter === f
                                ? 'bg-primary text-white shadow-md shadow-primary/20'
                                : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        {f === 'All' ? 'All' : f}
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                            filter === f ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                        }`}>
                            {counts[f] ?? 0}
                        </span>
                    </button>
                ))}
            </div>

            {error && (
                <div className="mb-4 p-4 bg-red-50 text-red-600 border border-red-100 rounded-xl text-sm">{error}</div>
            )}

            {/* Cards Grid */}
            {loading ? (
                <div className="flex items-center justify-center py-24">
                    <svg className="animate-spin h-10 w-10 text-primary" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm text-center py-16">
                    <div className="text-5xl mb-4">📭</div>
                    <p className="font-bold text-slate-600 text-lg">No complaints found</p>
                    <p className="text-slate-400 text-sm mt-1">
                        {filter === 'All' ? 'No complaints have been submitted yet.' : `No ${filter} complaints.`}
                    </p>
                </div>
            ) : (
                <div className="space-y-5">
                    {filtered.map(comp => (
                        <ComplaintCard
                            key={comp.id}
                            comp={comp}
                            onRespond={setRespondTarget}
                            onUpdateComplaint={handleUpdateComplaint}
                        />
                    ))}
                </div>
            )}
        </>
    );
};

export default Complaints;
