import React, { useState } from 'react';

// ── Inline SVG helper ─────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        strokeLinejoin="round" className={className}>
        {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
    </svg>
);

const D = {
    close:  'M18 6 6 18M6 6l12 12',
    user:   'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    mail:   'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm0 0l8 8 8-8',
    phone:  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.9 13.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.8 2.7h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 10.5a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    paw:    'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10zM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    check:  'M20 6 9 17l-5-5',
};

const statusColors = {
    Active:      'bg-emerald-100 text-emerald-700 border border-emerald-200',
    Suspended:   'bg-amber-100 text-amber-700 border border-amber-200',
    Deactivated: 'bg-red-100 text-red-700 border border-red-200',
};

// Pet type emoji map
const PET_EMOJI = { Dog: '🐕', Cat: '🐈', Bird: '🐦', Rabbit: '🐇', Fish: '🐟', Hamster: '🐹', Other: '🐾' };

// ─────────────────────────────────────────────────────────────────────────────

const OwnerProfileModal = ({ owner, onClose, onStatusChange }) => {
    const [activeTab, setActiveTab] = useState('profile');

    if (!owner) return null;

    const BASE_URL = 'http://127.0.0.1:8000';
    const resolveUrl = (url) => {
        if (!url) return null;
        return url.startsWith('http') ? url : `${BASE_URL}${url}`;
    };

    const pets = owner.pets || [];

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">

                {/* ── Header ─────────────────────────────────────────────── */}
                <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 text-orange-500 rounded-xl flex items-center justify-center">
                            <Icon d={D.user} size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">Pet Owner Profile</h2>
                            <p className="text-sm text-slate-500">Full account details &amp; registered pets</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                    >
                        <Icon d={D.close} size={18} />
                    </button>
                </div>

                {/* ── Tabs ───────────────────────────────────────────────── */}
                <div className="flex border-b border-slate-100 shrink-0 px-8 bg-white">
                    {['profile', 'pets'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-4 px-2 mr-6 text-sm font-bold capitalize transition-all border-b-2 ${
                                activeTab === tab
                                    ? 'border-orange-500 text-orange-500'
                                    : 'border-transparent text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            {tab === 'profile' ? 'Profile Overview' : `My Pets (${pets.length})`}
                        </button>
                    ))}
                </div>

                {/* ── Content ─────────────────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">

                    {/* ── PROFILE TAB ─────────────────────────────────────── */}
                    {activeTab === 'profile' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                            {/* Left — Avatar Card */}
                            <div className="space-y-4">
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm text-center relative">
                                    <span className={`absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold ${statusColors[owner.status] || statusColors.Active}`}>
                                        {owner.status}
                                    </span>

                                    {/* Profile Photo */}
                                    <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden border-4 border-slate-100 mb-4 bg-slate-100 flex items-center justify-center shadow">
                                        {owner.image ? (
                                            <img src={resolveUrl(owner.image)} alt={owner.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-4xl font-bold text-slate-300">
                                                {owner.name?.charAt(0)?.toUpperCase()}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="text-lg font-bold text-slate-900 mb-1">{owner.name}</h3>
                                    <p className="text-xs text-slate-400 mb-5">Pet Owner</p>

                                    {/* Stats */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-orange-50 p-3 rounded-2xl text-center border border-orange-100">
                                            <div className="text-2xl mb-0.5">🐾</div>
                                            <div className="text-[10px] text-slate-400 font-medium">Pets</div>
                                            <div className="font-bold text-slate-900 text-lg">{pets.length}</div>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-2xl text-center border border-slate-100">
                                            <div className="text-2xl mb-0.5">🆔</div>
                                            <div className="text-[10px] text-slate-400 font-medium">Owner ID</div>
                                            <div className="font-bold text-slate-900 text-lg">#{owner.id}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Change Status */}
                                {onStatusChange && (
                                    <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 mb-3">Change Status</h4>
                                        <select
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium px-3 py-2.5 outline-none focus:border-orange-400 cursor-pointer transition-all"
                                            value={owner.status}
                                            onChange={(e) => onStatusChange(owner.id, e.target.value)}
                                        >
                                            <option value="Active">✅ Active</option>
                                            <option value="Suspended">⚠️ Suspended</option>
                                            <option value="Deactivated">🚫 Deactivated</option>
                                        </select>
                                    </div>
                                )}
                            </div>

                            {/* Right — Contact & Account Info */}
                            <div className="md:col-span-2 space-y-4">
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-5">Contact Information</h4>

                                    <div className="space-y-4">
                                        {[
                                            { icon: D.user,  label: 'Full Name',      value: owner.name },
                                            { icon: D.mail,  label: 'Email Address',  value: owner.email },
                                            { icon: D.phone, label: 'Phone Number',   value: owner.phone || '—' },
                                        ].map(({ icon, label, value }) => (
                                            <div key={label} className="flex items-start gap-4 py-3 border-b border-slate-50 last:border-0">
                                                <div className="w-9 h-9 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center shrink-0">
                                                    <Icon d={icon} size={16} className="text-slate-400" />
                                                </div>
                                                <div>
                                                    <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{label}</div>
                                                    <div className="text-sm font-semibold text-slate-900 mt-0.5 break-all">{value}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Account Security */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-5">Account Security</h4>
                                    <div className="flex items-center gap-4 py-2">
                                        <div className="w-9 h-9 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center shrink-0">
                                            <Icon d={D.shield} size={16} className="text-slate-400" />
                                        </div>
                                        <div>
                                            <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Account Status</div>
                                            <div className={`inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-full text-xs font-bold ${statusColors[owner.status] || statusColors.Active}`}>
                                                <Icon d={D.check} size={11} />
                                                {owner.status}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── PETS TAB ────────────────────────────────────────── */}
                    {activeTab === 'pets' && (
                        <div>
                            {pets.length === 0 ? (
                                <div className="text-center py-16 text-slate-400">
                                    <div className="text-6xl mb-4">🐾</div>
                                    <p className="font-semibold text-slate-500 text-lg">No pets registered</p>
                                    <p className="text-sm text-slate-400 mt-1">This owner hasn't added any pets yet.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {pets.map((pet) => (
                                        <div key={pet.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-center gap-4 hover:border-orange-200 hover:shadow-md transition-all">
                                            {/* Pet Photo or Emoji */}
                                            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                                                {pet.image ? (
                                                    <img src={resolveUrl(pet.image)} alt={pet.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-3xl">{PET_EMOJI[pet.pet_type] || '🐾'}</span>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-slate-900 text-base truncate">{pet.name}</div>
                                                <div className="text-xs text-orange-500 font-semibold mb-2">{pet.pet_type}</div>
                                                <div className="flex flex-wrap gap-x-4 gap-y-1">
                                                    {[
                                                        ['Breed',  pet.breed  || '—'],
                                                        ['Age',    pet.age    || '—'],
                                                        ['Gender', pet.gender || '—'],
                                                        ['Weight', pet.weight || '—'],
                                                    ].map(([k, v]) => (
                                                        <div key={k} className="text-[11px]">
                                                            <span className="text-slate-400">{k}: </span>
                                                            <span className="font-semibold text-slate-700">{v}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OwnerProfileModal;
