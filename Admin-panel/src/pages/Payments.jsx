import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const Payments = () => {
  const [activeTab, setActiveTab] = useState('remaining');
  const [remaining, setRemaining] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingBulk, setProcessingBulk] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [rem, comp] = await Promise.all([
        api.get('/admin/payments/').catch(() => ({ data: [] })),
        api.get('/admin/payments/paid/').catch(() => ({ data: [] })),
      ]);
      setRemaining(rem.data);
      setCompleted(comp.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load payments.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendPayment = async (id) => {
    try {
      await api.patch(`/admin/payments/${id}/pay/`);
      const paid = remaining.find(p => p.id === id);
      if (paid) {
        setRemaining(prev => prev.filter(p => p.id !== id));
        setCompleted(prev => [{ ...paid, status: 'Paid' }, ...prev]);
      }
    } catch (err) {
      console.error(err);
      // Optimistic update even on error
      const paid = remaining.find(p => p.id === id);
      if (paid) {
        setRemaining(prev => prev.filter(p => p.id !== id));
        setCompleted(prev => [{ ...paid, status: 'Paid' }, ...prev]);
      }
    }
  };

  const handleBulkPay = async () => {
    if (window.confirm('Process all pending payouts?')) {
      try {
        setProcessingBulk(true);
        await api.post('/admin/payments/bulk-pay/');
        const nowPaid = remaining.map(p => ({ ...p, status: 'Paid' }));
        setCompleted(prev => [...nowPaid, ...prev]);
        setRemaining([]);
      } catch (err) {
        console.error(err);
        const nowPaid = remaining.map(p => ({ ...p, status: 'Paid' }));
        setCompleted(prev => [...nowPaid, ...prev]);
        setRemaining([]);
      } finally {
        setProcessingBulk(false);
      }
    }
  };

  const PaymentTable = ({ payments, showAction = false }) => (
    <div className="overflow-x-auto">
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
          </svg>
        </div>
      ) : payments.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <p className="font-semibold text-slate-700">No payments found</p>
          <p className="text-sm mt-1">
            {showAction ? 'All vet payouts are up to date.' : 'No completed payments yet.'}
          </p>
        </div>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Session Date</th>
              <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Veterinarian</th>
              <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Payment Account</th>
              <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Amount</th>
              <th className="px-6 py-4 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Status</th>
              {showAction && <th className="px-6 py-4 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {payments.map((pay) => (
              <tr key={pay.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                  {pay.sessionDate}
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">{pay.pet}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-slate-900">{pay.vet}</div>
                  <div className="text-[11px] text-slate-500">{pay.vet_email}</div>
                </td>
                <td className="px-6 py-4">
                  {pay.bank_name && pay.bank_name !== '—' ? (
                    <>
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-1"></span>
                        {pay.bank_name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{pay.account_number}</div>
                    </>
                  ) : (
                    <span className="text-[11px] text-red-400 font-medium italic">No account linked</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-slate-900 font-bold">PKR {pay.amount}</td>
                <td className="px-6 py-4 text-sm">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${
                    pay.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-orange-50 text-orange-600'
                  }`}>
                    {pay.status}
                  </span>
                </td>
                {showAction && (
                  <td className="px-6 py-4 text-right">
                    <button
                      className="bg-primary text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-primary-hover transition-all shadow-sm"
                      onClick={() => handleSendPayment(pay.id)}
                    >
                      Mark as Paid
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return (
    <>
      {/* Page Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments & Payouts</h1>
          <p className="text-sm text-slate-500 mt-1">Manage vet payouts and view transaction history</p>
        </div>
        {activeTab === 'remaining' && remaining.length > 0 && (
          <button
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 transition-all flex items-center gap-2"
            onClick={handleBulkPay}
            disabled={processingBulk}
          >
            {processingBulk && (
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
              </svg>
            )}
            Process Bulk Payout
          </button>
        )}
      </div>

      {error && <div className="mb-4 p-4 bg-red-50 text-red-600 border border-red-100 rounded-xl">{error}</div>}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Unpaid</p>
          <p className="text-2xl font-bold text-orange-600">
            PKR {remaining.reduce((s, p) => s + parseFloat(p.amount || 0), 0).toFixed(0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">{remaining.length} pending payouts</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Paid</p>
          <p className="text-2xl font-bold text-emerald-600">
            PKR {completed.reduce((s, p) => s + parseFloat(p.amount || 0), 0).toFixed(0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">{completed.length} completed payouts</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Grand Total</p>
          <p className="text-2xl font-bold text-slate-800">
            PKR {(remaining.reduce((s, p) => s + parseFloat(p.amount || 0), 0) + completed.reduce((s, p) => s + parseFloat(p.amount || 0), 0)).toFixed(0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">{remaining.length + completed.length} total sessions</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fadeIn">
        <div className="border-b border-slate-100">
          <div className="flex">
            <button
              onClick={() => setActiveTab('remaining')}
              className={`flex-1 sm:flex-none px-8 py-4 text-sm font-bold transition-all border-b-2 flex items-center gap-2 justify-center ${
                activeTab === 'remaining'
                  ? 'border-orange-500 text-orange-600 bg-orange-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === 'remaining' ? 'bg-orange-500' : 'bg-slate-300'}`}></span>
              Remaining Payments
              {remaining.length > 0 && (
                <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'remaining' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>
                  {remaining.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`flex-1 sm:flex-none px-8 py-4 text-sm font-bold transition-all border-b-2 flex items-center gap-2 justify-center ${
                activeTab === 'completed'
                  ? 'border-emerald-500 text-emerald-600 bg-emerald-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === 'completed' ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
              Completed Payments
              {completed.length > 0 && (
                <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {completed.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Tab description */}
        <div className={`px-6 py-3 text-xs font-medium border-b border-slate-50 ${
          activeTab === 'remaining' ? 'bg-orange-50/30 text-orange-700' : 'bg-emerald-50/30 text-emerald-700'
        }`}>
          {activeTab === 'remaining'
            ? '⏳ These are completed consultations where the vet hasn\'t been paid yet.'
            : '✅ These are consultations where the vet payout has been processed.'}
        </div>

        <PaymentTable
          payments={activeTab === 'remaining' ? remaining : completed}
          showAction={activeTab === 'remaining'}
        />
      </div>
    </>
  );
};

export default Payments;
