import React, { useState, useEffect } from 'react';
import { adminService, AdminFoodRecord } from '../../../services/adminService';
import {
  Utensils,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Apple,
  Flame,
  ShieldCheck,
} from 'lucide-react';

export const NutritionFoodManagementPage: React.FC = () => {
  const [foods, setFoods] = useState<AdminFoodRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewFood, setViewFood] = useState<AdminFoodRecord | null>(null);
  const [editFood, setEditFood] = useState<AdminFoodRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteFoodId, setDeleteFoodId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category: 'Proteins',
    servingSize: '100g',
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
    isVerified: true,
  });

  const matchesFoodCategory = (itemCategory: string | undefined, filter: string): boolean => {
    if (filter === 'all') return true;
    const cat = (itemCategory || '').trim().toLowerCase();
    const f = filter.trim().toLowerCase();
    if (f === 'proteins' || f === 'protein') return cat.startsWith('protein');
    if (f === 'grains & breads' || f === 'carbohydrates') return cat.includes('grain') || cat.includes('carb');
    if (f === 'snacks & healthy fats' || f === 'fats') return cat.includes('fat') || cat.includes('snack');
    if (f === 'dairy & eggs' || f === 'dairy') return cat.includes('dairy');
    if (f === 'vegetables') return cat.startsWith('vegetable');
    if (f === 'fruits') return cat.startsWith('fruit');
    return cat === f;
  };

  const fetchFoods = () => adminService.getFoodItems();

  const loadFoods = async () => {
    setLoading(true);
    try {
      const data = await fetchFoods();
      setFoods(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve nutrition food database.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchFoods()
      .then((data) => {
        if (active) setFoods(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve nutrition food database.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setToast({ type: 'error', message: 'Food item name is required.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createFoodItem({
        name: formData.name,
        title: formData.name,
        description: `Verified ${formData.category} food item.`,
        status: 'active',
        metadata: {
          category: formData.category,
          servingSize: formData.servingSize,
          calories: Number(formData.calories),
          protein: Number(formData.protein),
          carbs: Number(formData.carbs),
          fat: Number(formData.fat),
          isVerified: formData.isVerified,
        },
      });
      setToast({ type: 'success', message: 'Nutrition food item registered.' });
      setShowAddModal(false);
      setFormData({
        name: '',
        category: 'Proteins',
        servingSize: '100g',
        calories: 165,
        protein: 31,
        carbs: 0,
        fat: 3.6,
        isVerified: true,
      });
      loadFoods();
    } catch {
      setToast({ type: 'error', message: 'Failed to register food item.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFood) return;

    setActionLoading(true);
    try {
      await adminService.updateFoodItem(editFood._id, {
        name: editFood.name,
        title: editFood.name,
        description: editFood.description,
        status: editFood.status,
        metadata: {
          ...editFood.metadata,
        },
      });
      setToast({ type: 'success', message: 'Nutrition entry updated.' });
      setEditFood(null);
      loadFoods();
    } catch {
      setToast({ type: 'error', message: 'Failed to update food item.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteFood = async () => {
    if (!deleteFoodId) return;
    setActionLoading(true);
    try {
      await adminService.deleteFoodItem(deleteFoodId);
      setFoods((prev) => prev.filter((f) => f._id !== deleteFoodId));
      setToast({ type: 'success', message: 'Food entry removed from database.' });
      setDeleteFoodId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete food entry.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = foods.map((f) => ({
      ID: f._id,
      Name: f.name || f.title,
      Category: f.metadata?.category || 'General',
      ServingSize: f.metadata?.servingSize || '100g',
      Calories: f.metadata?.calories || 0,
      Protein_g: f.metadata?.protein || 0,
      Carbs_g: f.metadata?.carbs || 0,
      Fat_g: f.metadata?.fat || 0,
      Verified: f.metadata?.isVerified ? 'Yes' : 'No',
    }));
    adminService.exportToCSV('platform-food-database', exportData);
  };

  // Filter & Search
  const filteredFoods = foods.filter((f) => {
    const matchesSearch =
      (f.name || f.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (f.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (f.metadata?.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = matchesFoodCategory(f.metadata?.category, categoryFilter);
    return matchesSearch && matchesCategory;
  });

  const totalCount = foods.length;
  const verifiedCount = foods.filter((f) => f.metadata?.isVerified === true).length;
  const proteinCount = foods.filter((f) => matchesFoodCategory(f.metadata?.category, 'Proteins')).length;
  const carbCount = foods.filter((f) => matchesFoodCategory(f.metadata?.category, 'Grains & Breads')).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Nutrition & Food Database</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Maintain verified caloric data, macronutrient profiles, and platform dietary ingredients.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Food Item</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Utensils className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Food Items</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Verified Profiles</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{verifiedCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Protein Staples</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{proteinCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <Apple className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Carb & Grain Sources</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{carbCount}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search foods by name, macro, category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            aria-label="Filter food category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Categories</option>
            <option value="Proteins">Proteins</option>
            <option value="Grains & Breads">Grains &amp; Breads (Carbs)</option>
            <option value="Dairy & Eggs">Dairy &amp; Eggs</option>
            <option value="Snacks & Healthy Fats">Snacks &amp; Healthy Fats</option>
            <option value="Vegetables">Vegetables</option>
            <option value="Fruits">Fruits</option>
            <option value="Supplements">Supplements</option>
          </select>

          <button
            onClick={loadFoods}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Loading food database...</p>
          </div>
        ) : filteredFoods.length === 0 ? (
          <div className="p-12 text-center">
            <Utensils className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No food items found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              No nutrition items match the current query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Food Item</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Serving</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Calories</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Protein</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Carbs</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Fat</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredFoods.map((f) => (
                  <tr key={f._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#26332D]">{f.name || f.title}</span>
                        {f.metadata?.isVerified && (
                          <span title="Verified Macro Profile">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#159B65]" />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#4A5B53]">{f.metadata?.category || 'General'}</span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {f.metadata?.servingSize || '100g'}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-[#26332D]">
                      {f.metadata?.calories || 0} kcal
                    </td>

                    <td className="py-3.5 px-4 text-[#159B65] font-semibold">
                      {f.metadata?.protein || 0}g
                    </td>

                    <td className="py-3.5 px-4 text-[#26332D] font-semibold">
                      {f.metadata?.carbs || 0}g
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53] font-semibold">
                      {f.metadata?.fat || 0}g
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewFood(f)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="View Nutritional Breakdown"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditFood(f)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="Edit Food Profile"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteFoodId(f._id)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                          title="Delete Food Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Food Breakdown */}
      {viewFood && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#159B65]" />
                <h3 className="text-sm font-bold text-[#26332D]">{viewFood.name || viewFood.title}</h3>
              </div>
              <button onClick={() => setViewFood(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-[#4A5B53] block">Per Serving:</span>
                  <span className="font-bold text-[#26332D]">{viewFood.metadata?.servingSize || '100g'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-[#4A5B53] block">Energy:</span>
                  <span className="font-bold text-lg text-[#159B65]">{viewFood.metadata?.calories || 0} kcal</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-2">Macronutrient Ratio Breakdown</span>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-[#159B65]">Protein</span>
                      <span className="font-bold text-[#26332D]">{viewFood.metadata?.protein || 0}g</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4F8F6] overflow-hidden">
                      <div
                        className="h-full bg-[#159B65] rounded-full"
                        style={{ width: `${Math.min(100, ((viewFood.metadata?.protein || 0) * 4 / Math.max(1, viewFood.metadata?.calories || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-[#26332D]">Carbohydrates</span>
                      <span className="font-bold text-[#26332D]">{viewFood.metadata?.carbs || 0}g</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4F8F6] overflow-hidden">
                      <div
                        className="h-full bg-[#26332D] rounded-full"
                        style={{ width: `${Math.min(100, ((viewFood.metadata?.carbs || 0) * 4 / Math.max(1, viewFood.metadata?.calories || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-[#4A5B53]">Fats</span>
                      <span className="font-bold text-[#26332D]">{viewFood.metadata?.fat || 0}g</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4F8F6] overflow-hidden">
                      <div
                        className="h-full bg-[#4A5B53] rounded-full"
                        style={{ width: `${Math.min(100, ((viewFood.metadata?.fat || 0) * 9 / Math.max(1, viewFood.metadata?.calories || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewFood(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Food Item */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Add Food Nutrition Profile</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFood} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Food Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Atlantic Wild Salmon"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Proteins">Proteins</option>
                    <option value="Grains & Breads">Grains &amp; Breads</option>
                    <option value="Dairy & Eggs">Dairy &amp; Eggs</option>
                    <option value="Snacks & Healthy Fats">Snacks &amp; Healthy Fats</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Supplements">Supplements</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Serving Size</label>
                  <input
                    type="text"
                    value={formData.servingSize}
                    onChange={(e) => setFormData({ ...formData, servingSize: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.calories}
                    onChange={(e) => setFormData({ ...formData, calories: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={formData.protein}
                    onChange={(e) => setFormData({ ...formData, protein: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={formData.carbs}
                    onChange={(e) => setFormData({ ...formData, carbs: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={formData.fat}
                    onChange={(e) => setFormData({ ...formData, fat: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Add Food Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Food */}
      {editFood && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Food Entry</h3>
              <button onClick={() => setEditFood(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateFood} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Food Name</label>
                <input
                  type="text"
                  required
                  value={editFood.name || editFood.title || ''}
                  onChange={(e) => setEditFood({ ...editFood, name: e.target.value, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={editFood.metadata?.category || 'Proteins'}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, category: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Proteins">Proteins</option>
                    <option value="Grains & Breads">Grains &amp; Breads</option>
                    <option value="Dairy & Eggs">Dairy &amp; Eggs</option>
                    <option value="Snacks & Healthy Fats">Snacks &amp; Healthy Fats</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Supplements">Supplements</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Serving Size</label>
                  <input
                    type="text"
                    value={editFood.metadata?.servingSize || '100g'}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, servingSize: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    min={0}
                    value={editFood.metadata?.calories ?? 0}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, calories: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={editFood.metadata?.protein ?? 0}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, protein: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={editFood.metadata?.carbs ?? 0}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, carbs: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={editFood.metadata?.fat ?? 0}
                    onChange={(e) =>
                      setEditFood({
                        ...editFood,
                        metadata: { ...editFood.metadata, fat: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#26332D] pt-1">
                <input
                  type="checkbox"
                  checked={editFood.metadata?.isVerified === true}
                  onChange={(e) =>
                    setEditFood({
                      ...editFood,
                      metadata: { ...editFood.metadata, isVerified: e.target.checked },
                    })
                  }
                  className="rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
                />
                <span>Verified Nutrition Profile</span>
              </label>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditFood(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Update Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteFoodId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Purge Food Profile?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This food item will be removed from the platform nutrition library.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteFoodId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFood}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Purging...' : 'Delete Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NutritionFoodManagementPage;
