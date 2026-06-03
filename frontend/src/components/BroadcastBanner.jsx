import React, { useState, useEffect } from 'react';
import { Megaphone, X } from 'lucide-react';
import { getBroadcasts } from '../utils/api';

const BroadcastBanner = ({ userRole }) => {
    const [broadcasts, setBroadcasts] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const fetchBroadcasts = async () => {
            const data = await getBroadcasts(userRole);
            setBroadcasts(data);
        };
        fetchBroadcasts();
        
        // Refresh every 5 minutes
        const interval = setInterval(fetchBroadcasts, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [userRole]);

    useEffect(() => {
        if (broadcasts.length > 1) {
            const slideInterval = setInterval(() => {
                setCurrentIndex((prev) => (prev + 1) % broadcasts.length);
            }, 8000); // Rotate every 8 seconds
            return () => clearInterval(slideInterval);
        }
    }, [broadcasts]);

    if (!isVisible || broadcasts.length === 0) return null;

    const currentMsg = broadcasts[currentIndex];

    return (
        <div className="bg-gradient-to-r from-orange-600 via-rose-600 to-orange-600 bg-[length:200%_auto] animate-gradient shadow-lg text-white py-3 px-6 relative overflow-hidden flex items-center justify-center gap-3">
            <div className="flex items-center gap-3 relative z-10">
                <div className="bg-white/20 p-1.5 rounded-full animate-bounce">
                    <Megaphone size={18} />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                    <span className="text-[10px] uppercase tracking-widest font-black bg-white/20 px-2 py-0.5 rounded border border-white/30 backdrop-blur-sm">
                        System Announcement
                    </span>
                    <p className="text-sm font-bold tracking-wide drop-shadow-sm line-clamp-1 sm:line-clamp-none">
                        {currentMsg.message}
                    </p>
                </div>
            </div>
            
            <button 
                onClick={() => setIsVisible(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 hover:bg-white/20 rounded-full transition-all duration-200 backdrop-blur-sm"
                title="Dismiss"
            >
                <X size={16} />
            </button>

            {/* Micro-indicators if multiple messages */}
            {broadcasts.length > 1 && (
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {broadcasts.map((_, idx) => (
                        <div 
                            key={idx}
                            className={`h-1 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-4 bg-white' : 'w-1 bg-white/40'}`}
                        />
                    ))}
                </div>
            )}

            <style>{`
                @keyframes gradient {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                .animate-gradient {
                    animation: gradient 6s ease infinite;
                }
            `}</style>
        </div>
    );
};

export default BroadcastBanner;
