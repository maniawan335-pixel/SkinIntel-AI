import React, { useEffect, useState } from 'react';
import { getAdminBookings, releasePayment, disputePayment } from '../utils/api';
import { RefreshCw, Search, CheckCircle, AlertTriangle, ArrowLeft } from 'lucide-react';

const AdminPaymentDashboard = ({ onBack }) => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState(''); // '' means all

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const data = await getAdminBookings(filter);
            setBookings(data);
        } catch (err) {
            console.error("Failed to fetch admin bookings", err);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchBookings();
    }, [filter]);

    const handleRelease = async (id) => {
        if(!window.confirm('Are you sure you want to release 85% to the vet?')) return;
        try {
            await releasePayment(id);
            fetchBookings(); // refresh
        } catch (err) {
            alert('Failed to release payment');
        }
    };

    const handleDispute = async (id) => {
        if(!window.confirm('Are you sure you want to mark this as disputed?')) return;
        try {
            await disputePayment(id);
            fetchBookings(); // refresh
        } catch (err) {
            alert('Failed to dispute payment');
        }
    };

    const getStatusBadge = (status) => {
        const classes = {
            'pending': 'bg-yellow-100 text-yellow-800',
            'held': 'bg-blue-100 text-blue-800',
            'in_session': 'bg-purple-100 text-purple-800',
            'completed': 'bg-teal-100 text-teal-800',
            'released': 'bg-green-100 text-green-800',
            'disputed': 'bg-red-100 text-red-800',
        };
        return <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${classes[status] || 'bg-gray-100 text-gray-800'}`}>{status.toUpperCase()}</span>;
    };

    const filters = [
        { label: 'All', value: '' },
        { label: 'Pending', value: 'pending' },
        { label: 'Held', value: 'held' },
        { label: 'Completed', value: 'completed' },
        { label: 'Released', value: 'released' },
        { label: 'Disputed', value: 'disputed' },
    ];

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-4">
                        <button onClick={onBack} className="p-2 bg-white rounded-full shadow hover:bg-gray-100 transition">
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Payment Dashboard</h1>
                            <p className="text-sm text-gray-500">Manage Safepay transactions, vet shares, and disputes.</p>
                        </div>
                    </div>
                    <button 
                        onClick={fetchBookings}
                        className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg shadow-sm hover:bg-gray-50 flex items-center gap-2 font-medium transition"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                </div>

                {/* Filters */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex gap-2 overflow-x-auto">
                    {filters.map(f => (
                        <button
                            key={f.value}
                            onClick={() => setFilter(f.value)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${filter === f.value ? 'bg-orange-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                {/* Table */}
                <div className="bg-white shadow-sm rounded-2xl border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Booking ID</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Pet Owner</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Vet</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Total Amount</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Vet Share (85%)</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Admin Share (15%)</th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {bookings.length === 0 && !loading && (
                                    <tr>
                                        <td colSpan="8" className="px-6 py-10 text-center text-gray-500 font-medium">
                                            No bookings found.
                                        </td>
                                    </tr>
                                )}
                                {bookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#{booking.id}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.pet_owner}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.vet}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">PKR {booking.total_amount}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">PKR {booking.vet_share}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">PKR {booking.admin_share}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(booking.payment_status)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex justify-end gap-2">
                                                {/* Release button should be available if held or completed */}
                                                {['held', 'completed', 'disputed'].includes(booking.payment_status) && (
                                                    <button
                                                        onClick={() => handleRelease(booking.id)}
                                                        className="bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 hover:text-green-700 px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                                                    >
                                                        <CheckCircle className="w-4 h-4" /> Release
                                                    </button>
                                                )}
                                                {['held', 'completed'].includes(booking.payment_status) && (
                                                    <button
                                                        onClick={() => handleDispute(booking.id)}
                                                        className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 hover:text-red-700 px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                                                    >
                                                        <AlertTriangle className="w-4 h-4" /> Dispute
                                                    </button>
                                                )}
                                                {booking.payment_status === 'released' && (
                                                    <span className="text-gray-400 text-xs italic">Released</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminPaymentDashboard;
