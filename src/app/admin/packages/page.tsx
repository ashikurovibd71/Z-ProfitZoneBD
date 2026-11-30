"use client";

import { useState, useEffect } from "react";
import { Package as PackageIcon, Plus, Loader2, Trash2, Edit2 } from "lucide-react";
import Swal from 'sweetalert2';

type Package = {
  id: string;
  name: string;
  description: string;
  price: string;
  durationDays: number;
  dailyTasks: number;
};

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    durationDays: '',
    dailyTasks: ''
  });

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const res = await fetch('/api/admin/packages');
      const data = await res.json();
      if (res.ok) {
        setPackages(data.packages || []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingPackage(null);
    setFormData({ name: '', description: '', price: '', durationDays: '', dailyTasks: '' });
    setShowModal(true);
  };

  const handleOpenEditModal = (pkg: Package) => {
    setEditingPackage(pkg);
    setFormData({
      name: pkg.name,
      description: pkg.description || '',
      price: String(pkg.price),
      durationDays: String(pkg.durationDays),
      dailyTasks: String(pkg.dailyTasks)
    });
    setShowModal(true);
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
        body: JSON.stringify({ entity: "Package", ids })
      });
      if (res.ok) {
        setPackages(prev => prev.filter((item: any) => !ids.includes(item.id)));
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
    if (selectedIds.length === packages.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(packages.map((item: any) => item.id));
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(i => i !== id));
    } else {
      setSelectedIds(prev => [...prev, id]);
    }
  };

  const handleSubmitPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingPackage ? `/api/admin/packages/${editingPackage.id}` : '/api/admin/packages';
      const method = editingPackage ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowModal(false);
        setEditingPackage(null);
        setFormData({ name: '', description: '', price: '', durationDays: '', dailyTasks: '' });
        fetchPackages();
        Swal.fire({
          icon: 'success',
          title: editingPackage ? 'Package Updated!' : 'Package Created!',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        const data = await res.json();
        Swal.fire(data.error || (editingPackage ? 'Failed to update package' : 'Failed to create package'));
      }
    } catch (error) {
      console.error(error);
      Swal.fire('An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-2">
            <PackageIcon className="text-blue-400" /> Manage Packages
          </h2>
          <p className="text-gray-400">Create and manage task packages for users.</p>
        </div>
        <button 
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          <Plus size={20} /> Create Package
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex flex-col items-center justify-center p-12 text-blue-500">
            <Loader2 className="animate-spin mb-2" size={32} />
            <p className="text-gray-400">Loading packages...</p>
          </div>
        ) : packages.length === 0 ? (
          <div className="col-span-full text-center p-12 bg-[#111] rounded-2xl border border-dashed border-white/20 text-gray-400">
            No packages created yet. Click "Create Package" to add one.
          </div>
        ) : (
          packages.map((pkg) => (
            <div key={pkg.id} className="bg-[#111] border border-white/10 hover:border-white/20 p-6 rounded-3xl relative group transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button 
                      onClick={() => handleOpenEditModal(pkg)}
                      className="p-2 bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white rounded-xl border border-blue-500/20 transition-all text-xs font-semibold flex items-center gap-1"
                      title="Edit Package"
                    >
                      <Edit2 size={14} />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    <button 
                      onClick={() => handleDelete([pkg.id])}
                      className="p-2 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white rounded-xl border border-red-500/20 transition-all text-xs font-semibold flex items-center gap-1"
                      title="Delete Package"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <p className="text-2xl font-black text-blue-400 mb-4">৳ {Number(pkg.price).toFixed(2)}</p>
                
                <div className="space-y-2 mb-4 text-sm text-gray-300">
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span>Duration:</span>
                    <span className="font-bold text-white">{pkg.durationDays} Days</span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span>Daily Tasks:</span>
                    <span className="font-bold text-white">{pkg.dailyTasks} Tasks</span>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 line-clamp-3">{pkg.description}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-white/10 p-8 rounded-3xl w-full max-w-md animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-bold text-white mb-6">
              {editingPackage ? 'Edit Package' : 'Create New Package'}
            </h3>
            
            <form onSubmit={handleSubmitPackage} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Package Name</label>
                <input 
                  type="text" required
                  value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Starter Pack"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Price (৳)</label>
                  <input 
                    type="number" required min="0" step="0.01"
                    value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Duration (Days)</label>
                  <input 
                    type="number" required min="1"
                    value={formData.durationDays} onChange={e => setFormData({...formData, durationDays: e.target.value})}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Daily Tasks Limit</label>
                <input 
                  type="number" required min="1"
                  value={formData.dailyTasks} onChange={e => setFormData({...formData, dailyTasks: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                <textarea 
                  rows={3}
                  value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 resize-none"
                  placeholder="Short description..."
                ></textarea>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button" onClick={() => { setShowModal(false); setEditingPackage(null); }}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" disabled={submitting}
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-medium transition-colors flex items-center justify-center"
                >
                  {submitting ? <Loader2 className="animate-spin" size={20} /> : (editingPackage ? 'Save Changes' : 'Create Package')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
