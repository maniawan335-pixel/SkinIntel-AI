import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';

const Header = ({ setShowBroadcastModal }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  
  // Extract title from path
  const path = location.pathname.split('/').pop() || 'overview';
  const title = path.replace('-', ' ');

  return (
    <header className="bg-white px-10 py-5 flex justify-between items-center border-b border-slate-200 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-slate-900 leading-tight capitalize">{title}</h1>
          <p className="text-xs text-slate-500 font-medium">Welcome back, Admin</p>
        </div>
      </div>
      <div className="flex gap-4 items-center">
        <div className="relative w-[300px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input 
            type="text" 
            placeholder="Quick search..." 
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none bg-slate-50 transition-all focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 bg-white transition-all hover:bg-slate-50" onClick={() => setShowBroadcastModal(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          <span>Broadcast</span>
        </button>

      </div>
    </header>
  );
};

export default Header;
