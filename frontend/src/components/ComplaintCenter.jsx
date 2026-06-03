import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';  // shared axios instance — base URL is http://127.0.0.1:8000/api

const REASONS = [
    { id: 'account', label: '🔒 Account Issue',            desc: 'Suspension, deactivation, access problem' },
    { id: 'payment', label: '💳 Payment Dispute',           desc: 'Incorrect charge, refund, transaction error' },
    { id: 'session', label: '📹 Session / Consultation',    desc: 'Technical issue, no-show, poor quality' },
    { id: 'vet',     label: '👨‍⚕️ Veterinarian Conduct',  desc: 'Unprofessional behaviour, wrong advice' },
    { id: 'ai',      label: '🤖 AI Diagnosis Issue',        desc: 'Wrong result, missing report, upload error' },
    { id: 'other',   label: '📋 Other',                     desc: 'Anything not covered above' },
];

const statusColors = {
    open:     'bg-amber-100 text-amber-700 border border-amber-200',
    resolved: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    closed:   'bg-slate-100 text-slate-500 border border-slate-200',
};

const fmtDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-PK', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

// ─────────────────────────────────────────────────────────────────────────────
const ComplaintCenter = ({ onBack, user: userProp }) => {
    const { user: authUser } = useAuth();
    const currentUser = userProp || authUser;

    const [complaints, setComplaints]         = useState([]);
    const [loading, setLoading]               = useState(true);
    const [step, setStep]                     = useState('list');   // 'list' | 'choose' | 'write'
    const [selectedReason, setSelectedReason] = useState(null);
    const [message, setMessage]               = useState('');
    const [sessionRef, setSessionRef]         = useState('');
    const [submitting, setSubmitting]         = useState(false);
    const [error, setError]                   = useState('');
    const bottomRef = useRef(null);

    // Load user's own complaints from backend
    const fetchComplaints = async () => {
        try {
            setLoading(true);
            const email = currentUser?.email;
            const res = await api.get('/accounts/complaints/mine/', {
                params: email ? { email } : {}
            });
            setComplaints(res.data || []);
        } catch (e) {
            console.error('Failed to load complaints', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchComplaints(); }, []);

    useEffect(() => {
        if (step === 'list') bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [complaints, step]);

    const handleSubmit = async () => {
        if (!message.trim()) { setError('Please write your message.'); return; }
        setSubmitting(true);
        setError('');
        try {
            const res = await api.post('/accounts/complaint/', {
                email: currentUser?.email,
                role: currentUser?.role || 'owner',
                reason: selectedReason.label.replace(/^\S+\s/, ''), // strip emoji
                message: message.trim(),
                session_ref: sessionRef.trim() || null,
            });
            const complaint = res.data?.complaint;
            if (complaint) {
                setComplaints(prev => [complaint, ...prev]);
                setStep('list');
                setMessage('');
                setSessionRef('');
                setSelectedReason(null);
            }
        } catch (e) {
            const errMsg = e.response?.data?.error || 'Submission failed. Please try again.';
            setError(errMsg);
        } finally {
            setSubmitting(false);
        }
    };

    // ── STEP: REASON CHOOSER ─────────────────────────────────────────────────
    if (step === 'choose') {
        return (
            <div className="min-h-screen bg-[#FFF7ED] flex flex-col">
                <header className="bg-white px-6 py-4 border-b border-gray-100 flex items-center gap-4 shadow-sm sticky top-0 z-10">
                    <button
                        onClick={() => setStep('list')}
                        className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-all"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M19 12H5M12 19l-7-7 7-7"/>
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-gray-900">File a Complaint</h1>
                        <p className="text-sm text-gray-500">Select the topic of your complaint</p>
                    </div>
                </header>

                <div className="flex-1 p-6 max-w-2xl mx-auto w-full animate-fadeIn">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {REASONS.map(r => (
                            <button
                                key={r.id}
                                onClick={() => { setSelectedReason(r); setStep('write'); }}
                                className="bg-white border border-gray-100 rounded-2xl p-5 text-left hover:border-orange-400 hover:shadow-md transition-all group"
                            >
                                <div className="text-2xl mb-3">{r.label.split(' ')[0]}</div>
                                <div className="font-bold text-gray-900 group-hover:text-orange-600 transition-colors">
                                    {r.label.replace(/^\S+\s/, '')}
                                </div>
                                <div className="text-xs text-gray-400 mt-1">{r.desc}</div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // ── STEP: WRITE MESSAGE ──────────────────────────────────────────────────
    if (step === 'write') {
        return (
            <div className="min-h-screen bg-[#FFF7ED] flex flex-col">
                <header className="bg-white px-6 py-4 border-b border-gray-100 flex items-center gap-4 shadow-sm sticky top-0 z-10">
                    <button
                        onClick={() => setStep('choose')}
                        className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-all"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M19 12H5M12 19l-7-7 7-7"/>
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-gray-900">{selectedReason?.label}</h1>
                        <p className="text-sm text-gray-500">Describe the issue in detail</p>
                    </div>
                </header>

                <div className="flex-1 p-6 max-w-2xl mx-auto w-full space-y-5 animate-fadeIn">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>
                    )}

                    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                            Describe your issue <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            rows={7}
                            autoFocus
                            value={message}
                            onChange={e => setMessage(e.target.value)}
                            placeholder="Please explain everything in detail — what happened, when it happened, and what outcome you expect..."
                            className="w-full border border-gray-200 rounded-xl p-4 text-sm text-gray-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 resize-none"
                        />
                    </div>

                    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                        <label className="block text-sm font-bold text-gray-700 mb-1">
                            Session / Diagnosis Reference ID
                            <span className="text-gray-400 font-normal ml-2 text-xs">(optional)</span>
                        </label>
                        <p className="text-xs text-gray-400 mb-3">
                            Paste the ID from your consultation history or AI diagnosis card to help us locate the session quickly.
                        </p>
                        <input
                            type="text"
                            value={sessionRef}
                            onChange={e => setSessionRef(e.target.value)}
                            placeholder="e.g. CONS-V3-O7-XY2K9A or AIDIAG-O1234-BUDD-X3K9P2"
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono text-gray-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-200"
                    >
                        {submitting ? 'Submitting...' : 'Submit Complaint'}
                    </button>
                </div>
            </div>
        );
    }

    // ── STEP: CHAT LIST ──────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#FFF7ED] flex flex-col">
            {/* Header */}
            <header className="bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between shadow-sm sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-all"
                        >
                            <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M19 12H5M12 19l-7-7 7-7"/>
                            </svg>
                        </button>
                    )}
                    <div>
                        <h1 className="text-lg font-bold text-gray-900">Support Center</h1>
                        <p className="text-sm text-gray-500">Your complaints &amp; admin responses</p>
                    </div>
                </div>
                <button
                    onClick={() => setStep('choose')}
                    className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-md shadow-orange-200"
                >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 5v14M5 12h14"/>
                    </svg>
                    New Complaint
                </button>
            </header>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <svg className="animate-spin h-8 w-8 text-orange-500" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                    </div>
                ) : complaints.length === 0 ? (
                    <div className="text-center py-20 animate-fadeIn">
                        <div className="text-6xl mb-4">📭</div>
                        <p className="font-bold text-gray-700 text-lg">No complaints yet</p>
                        <p className="text-gray-400 text-sm mt-1 mb-6">
                            If you face any issue, tap "New Complaint" to reach our support team.
                        </p>
                        <button
                            onClick={() => setStep('choose')}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-8 py-3 rounded-xl transition-all shadow-md shadow-orange-200"
                        >
                            File First Complaint
                        </button>
                    </div>
                ) : (
                    [...complaints].reverse().map((c, idx) => (
                        <div key={c.id || idx} className="space-y-4">
                            {/* ── USER BUBBLE (right side) */}
                            <div className="flex justify-end">
                                <div className="max-w-[85%]">
                                    <div className="flex items-center justify-end gap-2 mb-1.5">
                                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize ${statusColors[c.status] || statusColors.open}`}>
                                            {c.status || 'open'}
                                        </span>
                                        <span className="text-[10px] text-gray-400">{fmtDate(c.created_at)}</span>
                                    </div>
                                    <div className="bg-orange-500 text-white rounded-2xl rounded-tr-sm px-5 py-4 shadow-sm">
                                        <div className="text-[11px] font-bold uppercase tracking-wide opacity-80 mb-1.5">
                                            📋 {c.reason}
                                        </div>
                                        <p className="text-sm leading-relaxed">{c.message}</p>
                                        {c.session_ref && (
                                            <div className="mt-3 bg-orange-600/40 rounded-xl px-3 py-1.5 text-[11px] font-mono">
                                                🔗 Ref: {c.session_ref}
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-gray-400 text-right mt-1">You</p>
                                </div>
                            </div>

                            {/* ── ADMIN RESPONSES (multiple possible) */}
                            {c.responses && c.responses.length > 0 ? (
                                c.responses.map((resp, ridx) => (
                                    <div key={resp.id || ridx} className="flex justify-start">
                                        <div className="max-w-[85%]">
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
                                                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                                                    </svg>
                                                </div>
                                                <span className="text-[10px] text-gray-400">
                                                    SkinIntel Support · {fmtDate(resp.created_at)}
                                                </span>
                                            </div>
                                            <div className="bg-white border border-blue-100 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                                                {ridx === 0 && (
                                                    <div className="text-[11px] font-bold uppercase tracking-wide text-blue-600 mb-1.5">
                                                        🛡️ Official Response
                                                    </div>
                                                )}
                                                <p className="text-sm text-gray-700 leading-relaxed">{resp.message}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                !c.admin_response && (
                                    <div className="flex justify-start">
                                        <div className="max-w-[85%]">
                                            <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl px-5 py-4 shadow-sm">
                                                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
                                                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <circle cx="12" cy="12" r="10"/>
                                                        <path d="M12 8v4M12 16h.01"/>
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-600">Awaiting admin response...</p>
                                                    <p className="text-[11px] text-gray-400">Our team typically responds within 24 hours.</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            )}
                            
                            {/* Compatibility Fallback for old single response */}
                            {c.admin_response && (!c.responses || c.responses.length === 0) && (
                                <div className="flex justify-start">
                                    <div className="max-w-[85%]">
                                        <div className="flex items-center gap-2 mb-1.5">
                                            <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
                                                <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                                                </svg>
                                            </div>
                                            <span className="text-[10px] text-gray-400">
                                                SkinIntel Support · {fmtDate(c.admin_responded_at)}
                                            </span>
                                        </div>
                                        <div className="bg-white border border-blue-100 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                                            <div className="text-[11px] font-bold uppercase tracking-wide text-blue-600 mb-1.5">
                                                🛡️ Official Response
                                            </div>
                                            <p className="text-sm text-gray-700 leading-relaxed">{c.admin_response}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </div>

            {/* Footer */}
            {complaints.length > 0 && (
                <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-3 text-center">
                    <p className="text-xs text-gray-400">
                        Responses appear here after admin review ·{' '}
                        <button
                            onClick={fetchComplaints}
                            className="text-orange-500 font-semibold hover:underline"
                        >
                            Refresh
                        </button>
                    </p>
                </div>
            )}
        </div>
    );
};

export default ComplaintCenter;
