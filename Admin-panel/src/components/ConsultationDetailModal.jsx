import React, { useState } from 'react';

// ── Inline SVG helper ─────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        strokeLinejoin="round" className={className}>
        {Array.isArray(d)
            ? d.map((p, i) => <path key={i} d={p} />)
            : <path d={d} />}
    </svg>
);

const D = {
    close:    'M18 6 6 18M6 6l12 12',
    user:     'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    vet:      'M22 12h-4l-3 9L9 3l-3 9H2',
    pet:      'M10 5.172C10 3.782 8.423 2.679 6.5 3c-2.823.47-4.113 6.006-4 7 .08.703 1.725 1.722 3.656 1 1.261-.472 1.96-1.45 2.344-2.5M14.267 5.172c0-1.39 1.577-2.493 3.5-2.172 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.96-1.45-2.344-2.5M8 14v.5M16 14v.5M11.25 16.25h1.5L12 17l-.75-.75z',
    mail:     'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm0 0l8 8 8-8',
    phone:    'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.9 13.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.8 2.7h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 10.5a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    steth:    'M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3M14 12a6 6 0 0 0 6 6M20 12v6',
    rx:       'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM9 9h6M9 15h6M9 12h6',
    id:       'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2zM13 5v14M9 9h1M9 12h1',
    copy:     ['M9 9h13v13H9z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
    calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
};

const statusStyle = {
    completed:  'bg-emerald-100 text-emerald-700 border border-emerald-200',
    in_session: 'bg-blue-100 text-blue-700 border border-blue-200',
    pending:    'bg-amber-100 text-amber-700 border border-amber-200',
    paid:       'bg-violet-100 text-violet-700 border border-violet-200',
    accepted:   'bg-teal-100 text-teal-700 border border-teal-200',
    rejected:   'bg-red-100 text-red-700 border border-red-200',
    cancelled:  'bg-slate-100 text-slate-500 border border-slate-200',
};

// ─────────────────────────────────────────────────────────────────────────────

const CopyBadge = ({ value, label }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <div className="flex items-center gap-2">
            {label && <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{label}:</span>}
            <button
                onClick={handleCopy}
                title="Click to copy"
                className="font-mono text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all cursor-pointer flex items-center gap-1.5"
            >
                {copied ? '✓ Copied!' : value}
                {!copied && <Icon d={D.copy} size={11} />}
            </button>
        </div>
    );
};

const InfoRow = ({ icon, label, value }) => (
    <div className="flex items-start gap-3 py-3 border-b border-slate-50 last:border-0">
        <div className="w-8 h-8 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
            <Icon d={icon} size={15} className="text-slate-400" />
        </div>
        <div>
            <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{label}</div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5">{value || '—'}</div>
        </div>
    </div>
);

// ─────────────────────────────────────────────────────────────────────────────

const ConsultationDetailModal = ({ consultation, onClose }) => {
    const [activeTab, setActiveTab] = useState('overview');

    if (!consultation) return null;

    const c = consultation;
    const statusKey = (c.status || '').toLowerCase().replace(' ', '_');
    const meds = Array.isArray(c.prescription_medications) ? c.prescription_medications : [];
    const hasPrescription = c.prescription_diagnosis || meds.length > 0 || c.prescription_notes;

    const tabs = [
        { id: 'overview',  label: 'Overview' },
        { id: 'vet',       label: 'Veterinarian' },
        { id: 'owner',     label: 'Pet Owner' },
        { id: 'pet',       label: 'Pet Details' },
        ...(hasPrescription ? [{ id: 'rx', label: 'Prescription' }] : []),
    ];

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">

                {/* ── Header ─────────────────────────────────────────────── */}
                <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-start bg-slate-50 shrink-0">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-100 text-blue-500 rounded-2xl flex items-center justify-center mt-0.5">
                            <Icon d={D.steth} size={22} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">Consultation Details</h2>
                            <p className="text-sm text-slate-500 mt-0.5">{c.pet_name || c.pet} · {c.vet_name || c.vet}</p>
                            {/* Session ID badge */}
                            {c.session_id && (
                                <div className="mt-2">
                                    <CopyBadge label="Session ID" value={c.session_id} />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${statusStyle[statusKey] || 'bg-slate-100 text-slate-500'}`}>
                            {c.status}
                        </span>
                        <button
                            onClick={onClose}
                            className="w-9 h-9 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                        >
                            <Icon d={D.close} size={16} />
                        </button>
                    </div>
                </div>

                {/* ── Tabs ───────────────────────────────────────────────── */}
                <div className="flex border-b border-slate-100 shrink-0 px-8 bg-white overflow-x-auto">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`py-4 px-2 mr-6 text-sm font-bold whitespace-nowrap transition-all border-b-2 ${activeTab === tab.id
                                ? 'border-primary text-primary'
                                : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* ── Body ───────────────────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/40">

                    {/* OVERVIEW TAB */}
                    {activeTab === 'overview' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Session Info */}
                            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Session Info</h4>
                                <InfoRow icon={D.calendar} label="Date"         value={c.date || c.created_at?.split('T')[0]} />
                                <InfoRow icon={D.steth}    label="Type"         value="Video Consultation" />
                                <InfoRow icon={D.user}     label="Pet Owner"    value={c.owner || c.pet_owner_email} />
                                <InfoRow icon={D.vet}      label="Veterinarian" value={c.vet   || c.vet_email} />
                                <InfoRow icon={D.pet}      label="Pet"          value={c.pet   || c.pet_name} />
                            </div>

                            {/* Financial Info */}
                            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Financial</h4>
                                {[
                                    ['Total Fee',    c.total_amount ? `PKR ${c.total_amount}` : c.price || '—'],
                                    ['Vet Share',    c.vet_share    ? `PKR ${c.vet_share}`    : '—'],
                                    ['Admin Share',  c.admin_share  ? `PKR ${c.admin_share}`  : '—'],
                                ].map(([lbl, val]) => (
                                    <div key={lbl} className="flex justify-between items-center py-3 border-b border-slate-50 last:border-0">
                                        <span className="text-sm text-slate-500 font-medium">{lbl}</span>
                                        <span className="text-sm font-bold text-slate-900">{val}</span>
                                    </div>
                                ))}
                                {c.safepay_tracker && (
                                    <div className="pt-3">
                                        <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Payment Tracker</span>
                                        <div className="font-mono text-xs text-slate-600 mt-1 break-all">{c.safepay_tracker}</div>
                                    </div>
                                )}
                            </div>

                            {/* Condition */}
                            {c.condition && (
                                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm md:col-span-2">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Reported Condition</h4>
                                    <p className="text-sm text-slate-700 leading-relaxed">{c.condition}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* VET TAB */}
                    {activeTab === 'vet' && (
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Veterinarian Information</h4>
                            <div className="flex items-center gap-4 mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-500 text-2xl font-bold">
                                    {(c.vet_name || c.vet || '?').charAt(0)}
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 text-lg">{c.vet_name || c.vet}</div>
                                    <div className="text-xs text-slate-500">{c.vet_specialization || 'Veterinarian'}</div>
                                </div>
                            </div>
                            <InfoRow icon={D.mail}  label="Email"          value={c.vet_email  || c.vet} />
                            <InfoRow icon={D.phone} label="Phone"          value={c.vet_phone  || '—'} />
                            <InfoRow icon={D.steth} label="Specialization" value={c.vet_specialization || '—'} />
                        </div>
                    )}

                    {/* OWNER TAB */}
                    {activeTab === 'owner' && (
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Pet Owner Information</h4>
                            <div className="flex items-center gap-4 mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-500 text-2xl font-bold">
                                    {(c.owner || c.pet_owner_email || c.user_full_name || '?').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 text-lg">{c.owner || c.user_full_name || '—'}</div>
                                    <div className="text-xs text-slate-500">Pet Owner</div>
                                </div>
                            </div>
                            <InfoRow icon={D.mail}  label="Email" value={c.pet_owner_email || c.owner} />
                            <InfoRow icon={D.phone} label="Phone" value={c.user_phone || '—'} />
                        </div>
                    )}

                    {/* PET TAB */}
                    {activeTab === 'pet' && (
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Pet Information</h4>
                            <div className="flex items-center gap-4 mb-6 p-4 bg-orange-50 rounded-2xl border border-orange-100">
                                <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center text-4xl">
                                    🐾
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 text-lg">{c.pet_name || c.pet}</div>
                                    <div className="text-xs text-orange-500 font-semibold">{c.pet_type || 'Pet'}</div>
                                </div>
                            </div>
                            {[
                                ['Breed',  c.pet_breed],
                                ['Age',    c.pet_age],
                                ['Gender', c.pet_gender],
                                ['Type',   c.pet_type],
                            ].map(([lbl, val]) => (
                                <div key={lbl} className="flex justify-between items-center py-3 border-b border-slate-50 last:border-0">
                                    <span className="text-sm text-slate-500 font-medium">{lbl}</span>
                                    <span className="text-sm font-bold text-slate-900">{val || '—'}</span>
                                </div>
                            ))}
                            {c.condition && (
                                <div className="mt-4 bg-amber-50 border border-amber-100 rounded-xl p-4">
                                    <div className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Reported Condition</div>
                                    <p className="text-sm text-slate-700 leading-relaxed">{c.condition}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* PRESCRIPTION TAB */}
                    {activeTab === 'rx' && (
                        <div className="space-y-4">
                            {c.prescription_diagnosis && (
                                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Diagnosis</h4>
                                    <p className="text-sm text-slate-700 leading-relaxed">{c.prescription_diagnosis}</p>
                                </div>
                            )}
                            {meds.length > 0 && (
                                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Medications</h4>
                                    <div className="space-y-3">
                                        {meds.map((med, i) => (
                                            <div key={i} className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                                                <div className="font-bold text-slate-900">{med.name}</div>
                                                <div className="flex flex-wrap gap-x-6 gap-y-1 mt-1.5">
                                                    {med.dosage   && <span className="text-xs text-slate-500">Dosage: <span className="font-semibold text-slate-700">{med.dosage}</span></span>}
                                                    {med.duration && <span className="text-xs text-slate-500">Duration: <span className="font-semibold text-slate-700">{med.duration}</span></span>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {c.prescription_notes && (
                                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Vet Notes</h4>
                                    <p className="text-sm text-slate-700 leading-relaxed">{c.prescription_notes}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ConsultationDetailModal;
