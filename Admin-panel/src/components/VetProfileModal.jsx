import React, { useState } from 'react';

// ── Inline SVG icons (no lucide-react dependency needed) ──────────────────────
const Icon = ({ d, size = 16, className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        strokeLinejoin="round" className={className}>
        {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
    </svg>
);

const ICONS = {
    close:     'M18 6 6 18M6 6l12 12',
    mail:      'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm0 0l8 8 8-8',
    phone:     'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.9 13.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.8 2.7h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 10.5a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    file:      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
    award:     'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89 7 23l5-3 5 3-1.21-9.12',
    card:      'M1 4h22v16H1zM1 10h22',
    steth:     'M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.3.3 0 1 0 .2.3M8 15v1a6 6 0 0 0 6 6v0M22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    building:  'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18zM6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4',
    map:       'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 10m-3 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
    shield:    'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    external:  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
};

// ─────────────────────────────────────────────────────────────────────────────

const VetProfileModal = ({ vet, onClose, onStatusChange }) => {
    const [activeTab, setActiveTab] = useState('profile');

    if (!vet) return null;

    const BASE_URL = 'http://127.0.0.1:8000';
    const resolveUrl = (url) => {
        if (!url) return null;
        return url.startsWith('http') ? url : `${BASE_URL}${url}`;
    };

    const statusColors = {
        Active:      'bg-emerald-100 text-emerald-700 border border-emerald-200',
        Suspended:   'bg-amber-100 text-amber-700 border border-amber-200',
        Deactivated: 'bg-red-100 text-red-700 border border-red-200',
    };

    const docs = [
        { label: 'DVM / Degree',       url: vet.degree_document  },
        { label: 'Veterinary License', url: vet.license_document },
        { label: 'CNIC / ID Card',     url: vet.cnic_document    },
        { label: 'Other Documents',    url: vet.other_documents  },
    ].filter(d => d.url);

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">

                {/* ── Header ─────────────────────────────────────────────── */}
                <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 text-orange-500 rounded-xl flex items-center justify-center">
                            <Icon d={ICONS.steth} size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">Veterinarian Profile</h2>
                            <p className="text-sm text-slate-500">Full details &amp; credentials</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                    >
                        <Icon d={ICONS.close} size={18} />
                    </button>
                </div>

                {/* ── Tabs ───────────────────────────────────────────────── */}
                <div className="flex border-b border-slate-100 shrink-0 px-8 bg-white">
                    {['profile', 'documents'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-4 px-2 mr-6 text-sm font-bold capitalize transition-all border-b-2 ${
                                activeTab === tab
                                    ? 'border-orange-500 text-orange-500'
                                    : 'border-transparent text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            {tab === 'profile' ? 'Profile Overview' : `Verification Docs${docs.length ? ` (${docs.length})` : ''}`}
                        </button>
                    ))}
                </div>

                {/* ── Scrollable Content ──────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">

                    {/* ── PROFILE TAB ─────────────────────────────────────── */}
                    {activeTab === 'profile' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                            {/* Left Column */}
                            <div className="space-y-4">

                                {/* Avatar Card */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm text-center relative">
                                    <span className={`absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold ${statusColors[vet.status] || statusColors.Active}`}>
                                        {vet.status}
                                    </span>

                                    <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden border-4 border-slate-100 mb-4 bg-slate-100 flex items-center justify-center shadow">
                                        {vet.image ? (
                                            <img src={resolveUrl(vet.image)} alt={vet.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-4xl font-bold text-slate-300">
                                                {vet.name?.charAt(0)?.toUpperCase()}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-center gap-1.5 mb-1">
                                        <h3 className="text-lg font-bold text-slate-900">Dr. {vet.name}</h3>
                                        {vet.isApproved && (
                                            <svg className="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                            </svg>
                                        )}
                                    </div>
                                    <p className="text-orange-500 font-bold text-xs mb-5 uppercase tracking-widest">{vet.specialty}</p>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-slate-50 p-3 rounded-2xl text-center border border-slate-100">
                                            <Icon d={ICONS.award} size={16} className="mx-auto text-orange-400 mb-1" />
                                            <div className="text-[10px] text-slate-400 font-medium">Experience</div>
                                            <div className="font-bold text-slate-900 text-sm">{vet.experience || '—'}</div>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-2xl text-center border border-slate-100">
                                            <Icon d={ICONS.card} size={16} className="mx-auto text-orange-400 mb-1" />
                                            <div className="text-[10px] text-slate-400 font-medium">Fee</div>
                                            <div className="font-bold text-slate-900 text-sm">PKR {vet.fee || '—'}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Contact Card */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">Contact</h4>
                                    {[
                                        { icon: ICONS.mail,  label: 'Email',  value: vet.email,            mono: false },
                                        { icon: ICONS.phone, label: 'Phone',  value: vet.phone || '—',     mono: false },
                                        { icon: ICONS.file,  label: 'CNIC',   value: vet.cnic  || '—',     mono: true  },
                                    ].map(({ icon, label, value, mono }) => (
                                        <div key={label} className="flex items-start gap-3">
                                            <Icon d={icon} size={15} className="text-slate-400 mt-0.5 shrink-0" />
                                            <div>
                                                <div className="text-[10px] text-slate-400 font-medium">{label}</div>
                                                <div className={`text-xs font-semibold text-slate-800 break-all ${mono ? 'font-mono' : ''}`}>{value}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Status Change */}
                                {onStatusChange && (
                                    <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 mb-3">Change Status</h4>
                                        <select
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium px-3 py-2.5 outline-none focus:border-orange-400 cursor-pointer transition-all"
                                            value={vet.status}
                                            onChange={(e) => onStatusChange(vet.id, e.target.value)}
                                        >
                                            <option value="Active">✅ Active</option>
                                            <option value="Suspended">⚠️ Suspended</option>
                                            <option value="Deactivated">🚫 Deactivated</option>
                                        </select>
                                    </div>
                                )}
                            </div>

                            {/* Right Column */}
                            <div className="md:col-span-2 space-y-4">

                                {/* Professional Summary */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Professional Summary</h4>

                                    {vet.headline && (
                                        <div className="mb-4">
                                            <div className="text-[10px] text-slate-400 font-medium mb-1">Headline</div>
                                            <p className="text-base text-slate-800 font-semibold italic">"{vet.headline}"</p>
                                        </div>
                                    )}

                                    <div className="mb-4">
                                        <div className="text-[10px] text-slate-400 font-medium mb-1">Biography</div>
                                        <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            {vet.bio || 'No biography provided yet.'}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <div className="text-[10px] text-slate-400 font-medium mb-1.5">License Number</div>
                                            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
                                                <Icon d={ICONS.shield} size={14} className="text-orange-400 shrink-0" />
                                                <span className="text-sm font-bold text-slate-900 font-mono">{vet.licenseNumber || '—'}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] text-slate-400 font-medium mb-1.5">Specialization</div>
                                            <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
                                                <Icon d={ICONS.steth} size={14} className="text-orange-400 shrink-0" />
                                                <span className="text-sm font-bold text-slate-900">{vet.specialty || '—'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Clinic Info */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">Clinic Information</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div className="flex items-start gap-3">
                                            <Icon d={ICONS.building} size={18} className="text-slate-300 mt-0.5 shrink-0" />
                                            <div>
                                                <div className="text-[10px] text-slate-400 font-medium mb-0.5">Clinic Name</div>
                                                <div className="text-sm font-semibold text-slate-900">{vet.clinicName || '—'}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <Icon d={ICONS.map} size={18} className="text-slate-300 mt-0.5 shrink-0" />
                                            <div>
                                                <div className="text-[10px] text-slate-400 font-medium mb-0.5">Clinic Address</div>
                                                <div className="text-sm font-semibold text-slate-900 leading-relaxed">{vet.clinicAddress || '—'}</div>
                                                {vet.location && (
                                                    <div className="text-sm font-semibold text-slate-900 leading-relaxed mt-1 flex items-center gap-1">
                                                        📍 {vet.location}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── DOCUMENTS TAB ───────────────────────────────────── */}
                    {activeTab === 'documents' && (
                        <div className="space-y-4">
                            {docs.length === 0 ? (
                                <div className="text-center py-16 text-slate-400">
                                    <Icon d={ICONS.file} size={48} className="mx-auto mb-3 text-slate-200" />
                                    <p className="font-semibold">No verification documents uploaded yet.</p>
                                </div>
                            ) : (
                                docs.map((doc, idx) => (
                                    <div key={idx} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-orange-50 border border-orange-100 rounded-xl flex items-center justify-center text-orange-400">
                                                <Icon d={ICONS.file} size={24} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-900 text-sm">{doc.label}</div>
                                                <div className="text-xs text-slate-400 mt-0.5">Uploaded document</div>
                                            </div>
                                        </div>
                                        <a
                                            href={resolveUrl(doc.url)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
                                        >
                                            <Icon d={ICONS.external} size={13} />
                                            View
                                        </a>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VetProfileModal;
