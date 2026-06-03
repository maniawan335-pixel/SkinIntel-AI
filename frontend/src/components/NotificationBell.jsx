import React, { useState, useEffect, useRef } from 'react';
import { Bell, X, CheckCircle, AlertCircle, CreditCard, Video, DollarSign } from 'lucide-react';
import { getNotifications, markNotificationRead, getUnreadCount } from '../utils/api';

const typeIcons = {
    request_received: Bell,
    request_accepted: CheckCircle,
    request_rejected: AlertCircle,
    payment_received: CreditCard,
    session_ready: Video,
    payment_released: DollarSign,
};

const typeColors = {
    request_received: 'text-orange-500',
    request_accepted: 'text-green-500',
    request_rejected: 'text-red-500',
    payment_received: 'text-blue-500',
    session_ready: 'text-purple-500',
    payment_released: 'text-emerald-500',
};

const NotificationBell = ({ user, userRole = 'owner', onNavigate }) => {
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const dropdownRef = useRef(null);

    const fetchNotifications = async () => {
        if (!user?.email) return;
        try {
            const data = await getNotifications();
            setNotifications(data);
            setUnreadCount(data.filter(n => !n.is_read).length);
        } catch (e) {
            console.error('Failed to fetch notifications', e);
        }
    };

    // Poll every 30 seconds
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [user?.email, userRole]);

    // Listen for real-time websocket updates from ConsultationContext
    useEffect(() => {
        const handleUpdate = () => fetchNotifications();
        window.addEventListener('appointment_update', handleUpdate);
        return () => window.removeEventListener('appointment_update', handleUpdate);
    }, [user?.email]);

    // Close on outside click
    useEffect(() => {
        const handler = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const handleClick = async (notif) => {
        // Mark as read
        if (!notif.is_read) {
            try {
                await markNotificationRead(notif.id);
                setNotifications(prev =>
                    prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n)
                );
                setUnreadCount(prev => Math.max(0, prev - 1));
            } catch (e) { }
        }
        setOpen(false);

        // Navigate based on type
        if (['request_accepted', 'session_ready', 'payment_released'].includes(notif.notification_type)) {
            onNavigate && onNavigate('dashboard');
        } else if (['request_received', 'payment_received'].includes(notif.notification_type)) {
            onNavigate && onNavigate('dashboard');
        }
    };

    const markAllRead = async () => {
        const unread = notifications.filter(n => !n.is_read);
        await Promise.all(unread.map(n => markNotificationRead(n.id).catch(() => {})));
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
    };

    const timeAgo = (isoString) => {
        const diff = Date.now() - new Date(isoString).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => { setOpen(!open); if (!open) fetchNotifications(); }}
                className="relative p-2 rounded-xl text-gray-500 hover:text-orange-500 hover:bg-orange-50 transition-all"
                aria-label="Notifications"
            >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[100]">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                        <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                        <div className="flex items-center gap-2">
                            {unreadCount > 0 && (
                                <button
                                    onClick={markAllRead}
                                    className="text-xs text-orange-500 hover:text-orange-700 font-medium"
                                >
                                    Mark all read
                                </button>
                            )}
                            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* List */}
                    <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                        {notifications.length === 0 ? (
                            <div className="py-8 text-center">
                                <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                                <p className="text-gray-400 text-sm">No notifications yet</p>
                            </div>
                        ) : notifications.map(n => {
                            const Icon = typeIcons[n.notification_type] || Bell;
                            const color = typeColors[n.notification_type] || 'text-gray-400';
                            return (
                                <button
                                    key={n.id}
                                    onClick={() => handleClick(n)}
                                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-orange-50 transition-colors ${!n.is_read ? 'bg-orange-50/60' : ''}`}
                                >
                                    <div className={`mt-0.5 flex-shrink-0 ${color}`}>
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm leading-snug ${!n.is_read ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                                            {n.message}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5">{timeAgo(n.created_at)}</p>
                                    </div>
                                    {!n.is_read && (
                                        <span className="flex-shrink-0 w-2 h-2 bg-orange-500 rounded-full mt-1.5" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
