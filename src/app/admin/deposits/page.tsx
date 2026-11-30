"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Search, Loader2, CheckCircle, XCircle, Clock, Trash2, Plus, User as UserIcon, Wallet, Check } from "lucide-react";
import Swal from 'sweetalert2';

type Deposit = {
  id: string;
  amount: string;
  paymentMethod: string;
  transactionId: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    phone: string;
  };
};

type AppUser = {
  id: string;
  fullName: string;
  phone: string;
  walletBalance: string;
};

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Manual Deposit Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearchText, setUserSearchText] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualForm, setManualForm] = useState({
    userId: "",
    amount: "",
    paymentMethod: "Manual (Admin)",
    transactionId: "",
    note: ""
  });

  useEffect(() => {
    fetchDeposits();
  }, []);

  const fetchDeposits = async () => {
    try {
      const res = await fetch("/api/admin/deposits");
      const data = await res.json();
      if (res.ok) {
        setDeposits(data.deposits || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleOpenManualModal = () => {
    fetchUsers();
    setManualForm({
      userId: "",
      amount: "",
      paymentMethod: "Manual (Admin)",
      transactionId: "",
      note: ""
    });
    setUserSearchText("");
    setShowManualModal(true);
  };

  const handleManualDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.userId) {
      Swal.fire({ icon: 'warning', title: 'User Required', text: 'Please select a user to deposit to' });
      return;
    }
    const numAmount = Number(manualForm.amount);
    if (!manualForm.amount || isNaN(numAmount) || numAmount <= 0) {
      Swal.fire({ icon: 'warning', title: 'Invalid Amount', text: 'Please enter a valid deposit amount greater than 0' });
      return;
    }

    const selectedUser = users.find(u => u.id === manualForm.userId);
    const confirm = await Swal.fire({
      title: 'Confirm Deposit?',
      html: `Deposit <b>৳${numAmount.toFixed(2)}</b> to <b>${selectedUser?.fullName || 'this user'}</b> (${selectedUser?.phone})?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#374151',
      confirmButtonText: 'Yes, Deposit Now'
    });

    if (!confirm.isConfirmed) return;

    setSubmittingManual(true);
    try {
      const res = await fetch("/api/admin/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manualForm)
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
        setShowManualModal(false);
        fetchDeposits();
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
      setSubmittingManual(false);
    }
  };

  const handleDelete = async (ids: string[]) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Are you sure you want to delete ${ids.length} item(s)? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes'
    });
    if (!result.isConfirmed) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "Deposit", ids })
      });
      if (res.ok) {
        setDeposits(prev => prev.filter((item: any) => !ids.includes(item.id)));
        setSelectedIds([]);
      } else {
        const data = await res.json();
        Swal.fire("Failed to delete: " + data.error);
      }
    } catch (err) {
      Swal.fire("Error deleting items");
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === deposits.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deposits.map((item: any) => item.id));
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(i => i !== id));
    } else {
      setSelectedIds(prev => [...prev, id]);
    }
  };

  // Filtered deposits based on search
  const filteredDeposits = deposits.filter(d => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      d.transactionId?.toLowerCase().includes(q) ||
      d.paymentMethod?.toLowerCase().includes(q) ||
      d.user?.fullName?.toLowerCase().includes(q) ||
      d.user?.phone?.toLowerCase().includes(q)
    );
  });

  // Filtered users for manual deposit modal
  const filteredUsers = users.filter(u => {
    if (!userSearchText.trim()) return true;
    const q = userSearchText.toLowerCase().trim();
    return (
      u.fullName?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q)
    );
  });

  const selectedUserObj = users.find(u => u.id === manualForm.userId);

  // Calculate Stats
  const totalDeposits = deposits.length;
  const pendingCount = deposits.filter(d => d.status === 'pending').length;
  const approvedAmount = deposits.filter(d => d.status === 'approved').reduce((acc, d) => acc + Number(d.amount), 0);
  const rejectedAmount = deposits.filter(d => d.status === 'rejected').reduce((acc, d) => acc + Number(d.amount), 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-2">
            <ArrowDownToLine className="text-blue-400" /> Deposit Requests
          </h2>
          <p className="text-gray-400">Manage, approve, or manually credit user deposits.</p>
        </div>

        <button
          onClick={handleOpenManualModal}
          className="flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-green-600/20 active:scale-95"
        >
          <Plus size={18} /> Manual Deposit (টাকা যোগ করুন)
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard 
          title="Total Requests" 
          value={totalDeposits.toString()} 
          icon={<ArrowDownToLine className="text-blue-400" size={24} />} 
        />
        <StatCard 
          title="Pending Approvals" 
          value={pendingCount.toString()} 
          icon={<Clock className="text-yellow-400" size={24} />} 
        />
        <StatCard 
          title="Approved Amount" 
          value={`৳ ${approvedAmount.toFixed(2)}`} 
          icon={<CheckCircle className="text-green-400" size={24} />} 
        />
        <StatCard 
          title="Rejected Amount" 
          value={`৳ ${rejectedAmount.toFixed(2)}`} 
          icon={<XCircle className="text-red-400" size={24} />} 
        />
      </div>

      <div className="bg-[#111] border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/40">
          
          {selectedIds.length > 0 && (
            <button 
              onClick={() => handleDelete(selectedIds)}
              disabled={isDeleting}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium mr-4 transition-colors"
            >
              <Trash2 size={16} /> Delete Selected ({selectedIds.length})
            </button>
          )}
          <div className="relative w-64 sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search TrxID, User, Phone..."
              className="w-full bg-black border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-gray-400">
              <tr>
                <th className="p-4 w-12"><input type="checkbox" className="rounded border-gray-600 bg-black/50 accent-red-500 w-4 h-4" checked={filteredDeposits.length > 0 && selectedIds.length === filteredDeposits.length} onChange={toggleSelectAll} /></th>
                <th className="p-4 font-medium">User</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Method</th>
                <th className="p-4 font-medium">TrxID</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <Loader2 className="animate-spin mx-auto text-blue-500 mb-2" size={24} />
                    <p className="text-gray-500">Loading deposits...</p>
                  </td>
                </tr>
              ) : filteredDeposits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">
                    {searchQuery ? `No deposits matching "${searchQuery}"` : 'No deposits found.'}
                  </td>
                </tr>
              ) : (
                filteredDeposits.map((deposit) => (
                  <tr key={deposit.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 w-12"><input type="checkbox" className="rounded border-gray-600 bg-black/50 accent-red-500 w-4 h-4" checked={selectedIds.includes(deposit.id)} onChange={() => toggleSelect(deposit.id)} /></td>
                    <td className="p-4">
                      <p className="font-medium text-white">{deposit.user?.fullName}</p>
                      <p className="text-xs text-gray-500">{deposit.user?.phone}</p>
                    </td>
                    <td className="p-4 font-bold text-white">৳ {Number(deposit.amount).toFixed(2)}</td>
                    <td className="p-4 text-gray-300">
                      <span className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-semibold">
                        {deposit.paymentMethod}
                      </span>
                    </td>
                    <td className="p-4 text-gray-300 font-mono text-xs">{deposit.transactionId}</td>
                    <td className="p-4 text-gray-400 text-xs">{new Date(deposit.createdAt).toLocaleString()}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                        deposit.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : 
                        deposit.status === 'rejected' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                        'bg-green-500/10 text-green-500 border border-green-500/20'
                      }`}>
                        {deposit.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <Link 
                        href={`/admin/deposits/${deposit.id}`}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-xs font-medium"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Deposit Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/10 p-6 sm:p-8 rounded-3xl w-full max-w-lg animate-in zoom-in-95 duration-200 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Plus className="text-green-500" size={24} /> Manual Deposit
                </h3>
                <p className="text-xs text-gray-400 mt-1">ইউজারের ওয়ালেটে সরাসরি টাকা জমা করুন (Approved)</p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-gray-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualDeposit} className="space-y-4">
              {/* Select User Section */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Select User (ইউজার নির্বাচন করুন) *
                </label>
                
                {/* Search input for users */}
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input
                    type="text"
                    value={userSearchText}
                    onChange={e => setUserSearchText(e.target.value)}
                    placeholder="Search user by name or phone..."
                    className="w-full bg-black border border-white/10 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white focus:outline-none focus:border-green-500"
                  />
                </div>

                {/* User selection scroll box */}
                <div className="max-h-40 overflow-y-auto border border-white/10 rounded-xl bg-black/50 divide-y divide-white/5">
                  {loadingUsers ? (
                    <div className="p-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                      <Loader2 size={16} className="animate-spin text-green-500" /> Loading users...
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-500">
                      No users found matching "{userSearchText}"
                    </div>
                  ) : (
                    filteredUsers.map(user => {
                      const isSelected = manualForm.userId === user.id;
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => setManualForm({ ...manualForm, userId: user.id })}
                          className={`w-full text-left p-3 flex items-center justify-between transition-colors ${
                            isSelected ? "bg-green-500/15 border-l-4 border-green-500" : "hover:bg-white/5"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{user.fullName}</p>
                            <p className="text-[11px] text-gray-400">{user.phone}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-gray-400">Balance:</span>
                            <p className="text-xs font-bold text-green-400">৳{Number(user.walletBalance || 0).toFixed(2)}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Selected user badge indicator */}
                {selectedUserObj && (
                  <div className="mt-2 p-2.5 bg-green-500/10 border border-green-500/30 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-green-400 font-medium">
                      <Check size={16} />
                      <span>Selected: <strong>{selectedUserObj.fullName}</strong> ({selectedUserObj.phone})</span>
                    </div>
                    <span className="text-gray-300">Wallet: <strong className="text-white">৳{Number(selectedUserObj.walletBalance || 0).toFixed(2)}</strong></span>
                  </div>
                )}
              </div>

              {/* Amount & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Deposit Amount (৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={manualForm.amount}
                    onChange={e => setManualForm({ ...manualForm, amount: e.target.value })}
                    placeholder="e.g. 500"
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-green-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Payment Method
                  </label>
                  <select
                    value={manualForm.paymentMethod}
                    onChange={e => setManualForm({ ...manualForm, paymentMethod: e.target.value })}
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
              </div>

              {/* Optional Transaction ID & Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    TrxID (Optional)
                  </label>
                  <input
                    type="text"
                    value={manualForm.transactionId}
                    onChange={e => setManualForm({ ...manualForm, transactionId: e.target.value })}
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
                    value={manualForm.note}
                    onChange={e => setManualForm({ ...manualForm, note: e.target.value })}
                    placeholder="e.g. Received via WhatsApp"
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingManual}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-green-600/30 active:scale-95"
                >
                  {submittingManual ? (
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

function StatCard({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 relative overflow-hidden group hover:border-white/20 transition-colors">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-black/40 rounded-2xl">{icon}</div>
      </div>
      <div>
        <h3 className="text-gray-400 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold">{value}</p>
      </div>
    </div>
  );
}
