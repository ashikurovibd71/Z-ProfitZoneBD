"use client";

import { useEffect, useState, use } from "react";
import { ArrowLeft, User as UserIcon, Wallet, Activity, Calendar, ShieldCheck, Mail, Phone, Loader2, ArrowDownToLine, Clock, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Swal from 'sweetalert2';

export default function UserDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Manual Deposit Modal State
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositMethod, setDepositMethod] = useState("Manual (Admin)");
  const [trxId, setTrxId] = useState("");
  const [depositNote, setDepositNote] = useState("");
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  useEffect(() => {
    fetchUser();
  }, [resolvedParams.id]);

  const fetchUser = async () => {
    try {
      const res = await fetch(`/api/admin/users/${resolvedParams.id}`);
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalDeposit = (deposits?: any[]) => {
    if (!deposits) return 0;
    return deposits
      .filter((d) => d.status === 'approved')
      .reduce((sum, d) => sum + Number(d.amount), 0);
  };

  const handleManualDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(depositAmount);
    if (!depositAmount || isNaN(numAmount) || numAmount <= 0) {
      Swal.fire({ icon: 'warning', title: 'Invalid Amount', text: 'Please enter a valid amount greater than 0' });
      return;
    }

    const confirm = await Swal.fire({
      title: 'Confirm Deposit?',
      html: `Are you sure you want to deposit <b>৳${numAmount.toFixed(2)}</b> to <b>${user.fullName}</b> (${user.phone})?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#374151',
      confirmButtonText: 'Yes, Deposit Now'
    });

    if (!confirm.isConfirmed) return;

    setSubmittingDeposit(true);
    try {
      const res = await fetch("/api/admin/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          amount: numAmount,
          paymentMethod: depositMethod,
          transactionId: trxId,
          note: depositNote
        })
      });
      const data = await res.json();
      if (res.ok) {
        Swal.fire({
          icon: 'success',
          title: 'Deposit Successful!',
          text: data.message || `৳${numAmount.toFixed(2)} deposited successfully!`,
          timer: 2000,
          showConfirmButton: false
        });
        setShowDepositModal(false);
        setDepositAmount("");
        setTrxId("");
        setDepositNote("");
        fetchUser();
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Deposit Failed',
          text: data.error || 'Failed to complete manual deposit'
        });
      }
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err?.message || 'Something went wrong' });
    } finally {
      setSubmittingDeposit(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-blue-500">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p className="text-gray-400">Loading user profile...</p>
      </div>
    );
  }

  if (!user) {
    return <div className="text-center p-12 text-red-400 font-bold">User not found.</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <Link 
          href="/admin/users" 
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} /> Back to Users
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-[#111] border border-white/10 rounded-3xl p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-blue-900/40 to-transparent"></div>
            <div className="w-24 h-24 bg-blue-500/20 border-2 border-blue-500/50 rounded-full mx-auto mb-4 flex items-center justify-center text-blue-400 relative z-10">
              <UserIcon size={40} />
            </div>
            <h2 className="text-2xl font-bold text-white relative z-10">{user.fullName}</h2>
            <p className="text-gray-400 mb-6 relative z-10">{user.role.toUpperCase()}</p>
            
            <div className="space-y-3 text-sm text-left relative z-10">
              <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                <Phone className="text-gray-400" size={16} />
                <span className="font-medium">{user.phone}</span>
              </div>
              {user.email && (
                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                  <Mail className="text-gray-400" size={16} />
                  <span className="font-medium truncate">{user.email}</span>
                </div>
              )}
              <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                <ShieldCheck className={user.kycStatus === 'approved' ? 'text-green-400' : 'text-yellow-400'} size={16} />
                <span className="font-medium capitalize">KYC: {user.kycStatus}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats & History */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#111] border border-white/10 p-6 rounded-3xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-500/10 rounded-2xl text-green-400">
                  <Wallet size={24} />
                </div>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Current Wallet Balance</p>
                  <p className="text-2xl font-bold text-white">৳ {Number(user.walletBalance).toFixed(2)}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDepositModal(true)}
                className="px-3.5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-green-600/20 active:scale-95"
              >
                <Plus size={16} /> Add Balance
              </button>
            </div>
            <div className="bg-[#111] border border-white/10 p-6 rounded-3xl flex items-center gap-4">
              <div className="p-4 bg-blue-500/10 rounded-2xl text-blue-400">
                <ArrowDownToLine size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-sm mb-1">Total Deposited (Approved)</p>
                <p className="text-2xl font-bold text-white">৳ {calculateTotalDeposit(user.deposits).toFixed(2)}</p>
              </div>
            </div>
            <div className="bg-[#111] border border-white/10 p-6 rounded-3xl flex items-center gap-4">
              <div className="p-4 bg-purple-500/10 rounded-2xl text-purple-400">
                <Calendar size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-sm mb-1">Account Created</p>
                <p className="text-lg font-bold text-white">{new Date(user.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="bg-[#111] border border-white/10 p-6 rounded-3xl flex items-center gap-4">
              <div className="p-4 bg-orange-500/10 rounded-2xl text-orange-400">
                <Activity size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-sm mb-1">Last Login</p>
                <p className="text-lg font-bold text-white">
                  {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
          </div>

          {/* Deposit History */}
          <div className="bg-[#111] border border-white/10 rounded-3xl p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Clock className="text-gray-400" /> Recent Deposit Requests
            </h3>
            
            {user.deposits && user.deposits.length > 0 ? (
              <div className="space-y-3">
                {user.deposits.slice().reverse().map((deposit: any) => (
                  <div key={deposit.id} className="flex justify-between items-center p-4 bg-black/40 rounded-2xl border border-white/5">
                    <div>
                      <p className="font-bold text-white">৳ {Number(deposit.amount).toFixed(2)}</p>
                      <p className="text-xs text-gray-500">{deposit.paymentMethod} • TrxID: {deposit.transactionId}</p>
                      <p className="text-[10px] text-gray-600 mt-1">{new Date(deposit.createdAt).toLocaleString()}</p>
                    </div>
                    <div>
                      <span className={`px-3 py-1 rounded text-xs font-bold uppercase ${
                        deposit.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' : 
                        deposit.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                        'bg-green-500/10 text-green-500'
                      }`}>
                        {deposit.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8 text-gray-500 border border-dashed border-white/10 rounded-2xl">
                This user has not made any deposit requests yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Manual Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/10 p-6 sm:p-8 rounded-3xl w-full max-w-md animate-in zoom-in-95 duration-200 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Plus className="text-green-500" size={20} /> Add Balance (ম্যানুয়াল ডিপোজিট)
                </h3>
                <p className="text-xs text-gray-400 mt-1">To: <span className="text-white font-semibold">{user.fullName}</span> ({user.phone})</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="text-gray-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Deposit Amount (৳) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={depositAmount}
                  onChange={e => setDepositAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-base font-bold focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Payment Method
                </label>
                <select
                  value={depositMethod}
                  onChange={e => setDepositMethod(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-green-500"
                >
                  <option value="Manual (Admin)">Manual (Admin)</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Cash">Cash (ক্যাশ গ্রহণ)</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Admin Bonus">Admin Bonus (বোনাস)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  TrxID (Optional)
                </label>
                <input
                  type="text"
                  value={trxId}
                  onChange={e => setTrxId(e.target.value)}
                  placeholder="Auto-generated if blank"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs font-mono focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Note / Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={depositNote}
                  onChange={e => setDepositNote(e.target.value)}
                  placeholder="e.g. Added via offline payment"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-green-500"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowDepositModal(false)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDeposit}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-green-600/30 active:scale-95"
                >
                  {submittingDeposit ? (
                    <>
                      <Loader2 className="animate-spin" size={18} /> Processing...
                    </>
                  ) : (
                    <>
                      <Plus size={18} /> Confirm Deposit
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
