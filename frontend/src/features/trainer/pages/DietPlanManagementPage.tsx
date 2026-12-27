import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import {
  trainerService,
  TrainerDietPlan,
  ClientProfile,
} from '../../../services/trainerService';
import {
  Utensils,
  Plus,
  Search,
  Trash2,
  Edit,
  Download,
  Users,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  RefreshCw,
} from 'lucide-react';

interface MealSlot {
  name: string;
  type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | 'Post-Workout';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  foods: string[];
}

export const DietPlanManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<TrainerDietPlan[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [clientFilter, setClientFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [assignedClientId, setAssignedClientId] = useState('');
  const [calories, setCalories] = useState(2500);
  const [protein, setProtein] = useState(180);
  const [carbs, setCarbs] = useState(260);
  const [fat, setFat] = useState(70);
  const [waterMl, setWaterMl] = useState(3000);
  const [meals, setMeals] = useState<MealSlot[]>([
    {
      name: 'Power Protein Oats',
      type: 'Breakfast',
      calories: 600,
      protein: 45,
      carbs: 75,
      fat: 14,
      foods: ['Rolled Oats (100g)', 'Whey Isolate (30g)', 'Almond Butter (20g)', 'Berries (100g)'],
    },
    {
      name: 'Grilled Chicken & Sweet Potato Bowl',
      type: 'Lunch',
      calories: 750,
      protein: 55,
      carbs: 85,
      fat: 18,
      foods: ['Chicken Breast (200g)', 'Baked Sweet Potato (250g)', 'Steamed Greens', 'Olive Oil (10ml)'],
    },
    {
      name: 'Grass-Fed Sirloin & Quinoa',
      type: 'Dinner',
      calories: 800,
      protein: 55,
      carbs: 80,
      fat: 22,
      foods: ['Lean Beef Sirloin (180g)', 'Cooked Quinoa (180g)', 'Asparagus', 'Avocado (40g)'],
    },
  ]);
  const [guidelinesText, setGuidelinesText] = useState(
    'Distribute protein evenly across 4 meals.\nHydrate with 750ml upon waking.\nConsume high-carb feeding 90 mins prior to intense lifting.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TrainerDietPlan | null>(null);

  const trainerId = user?.id || user?._id || '';

  const loadData = useCallback(() => {
    Promise.all([
      trainerService.getDietPlans({ trainerId }),
      trainerService.getClients({ trainerId }),
    ])
      .then(([plansData, clientsData]) => {
        setPlans(plansData || []);
        setClients(clientsData || []);

        const clientParam = searchParams.get('clientId');
        if (clientParam) {
          setClientFilter(clientParam);
        }
      })
      .catch(() => {
        setToast({ type: 'error', message: 'Failed to load nutrition plans directory.' });
      })
      .finally(() => setLoading(false));
  }, [trainerId, searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPlans = plans.filter((p) => {
    const titleMatch = (p.name || p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const clientMatch = clientFilter === 'all' || p.userId === clientFilter;
    return titleMatch && clientMatch;
  });

  const openCreateModal = () => {
    setEditingPlanId(null);
    setPlanTitle('');
    setPlanDesc('');
    setAssignedClientId(clients[0]?._id || '');
    setCalories(2500);
    setProtein(180);
    setCarbs(260);
    setFat(70);
    setWaterMl(3000);
    setMeals([
      {
        name: 'Nutrient-Dense Power Breakfast',
        type: 'Breakfast',
        calories: 620,
        protein: 45,
        carbs: 70,
        fat: 16,
        foods: ['Whole Eggs (3)', 'Sourdough (2 slices)', 'Avocado (40g)', 'Spinach'],
      },
      {
        name: 'Lean Protein & Complex Carb Lunch',
        type: 'Lunch',
        calories: 720,
        protein: 50,
        carbs: 80,
        fat: 18,
        foods: ['Chicken Breast (180g)', 'Brown Rice (200g)', 'Broccoli', 'Olive Oil'],
      },
      {
        name: 'Omega Recovery Dinner',
        type: 'Dinner',
        calories: 760,
        protein: 50,
        carbs: 75,
        fat: 24,
        foods: ['Wild Salmon (180g)', 'Roasted Sweet Potato', 'Zucchini', 'Walnuts (15g)'],
      },
    ]);
    setIsModalOpen(true);
  };

  const openEditModal = (plan: TrainerDietPlan) => {
    setEditingPlanId(plan._id || plan.id || null);
    setPlanTitle(plan.name || plan.title || '');
    setPlanDesc(plan.description || '');
    setAssignedClientId(plan.userId || '');
    setCalories(plan.metadata?.targetCalories || 2500);
    setProtein(plan.metadata?.proteinGrams || 180);
    setCarbs(plan.metadata?.carbsGrams || 260);
    setFat(plan.metadata?.fatGrams || 70);
    setWaterMl(plan.metadata?.waterTargetMl || 3000);
    setMeals(plan.metadata?.meals || []);
    setGuidelinesText((plan.metadata?.guidelines || []).join('\n'));
    setIsModalOpen(true);
  };

  const handleAddMealSlot = () => {
    setMeals((prev) => [
      ...prev,
      {
        name: `Meal ${prev.length + 1}`,
        type: 'Snack',
        calories: 350,
        protein: 25,
        carbs: 35,
        fat: 10,
        foods: ['Greek Yogurt (200g)', 'Honey (15g)', 'Almonds (20g)'],
      },
    ]);
  };

  const handleRemoveMealSlot = (index: number) => {
    setMeals((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMealChange = (index: number, field: keyof MealSlot, value: string | number | string[]) => {
    setMeals((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) {
      setToast({ type: 'error', message: 'Please provide a nutrition plan title.' });
      return;
    }
    if (!assignedClientId) {
      setToast({ type: 'error', message: 'Please select an assigned client for this diet plan.' });
      return;
    }

    const assignedClient = clients.find((c) => c._id === assignedClientId);
    setIsSubmitting(true);

    const payload: Partial<TrainerDietPlan> = {
      name: planTitle.trim(),
      title: planTitle.trim(),
      description: planDesc.trim(),
      userId: assignedClientId,
      trainerId,
      status: 'active',
      metadata: {
        clientName: assignedClient?.fullName || assignedClient?.name || 'Assigned Client',
        targetCalories: Number(calories),
        proteinGrams: Number(protein),
        carbsGrams: Number(carbs),
        fatGrams: Number(fat),
        waterTargetMl: Number(waterMl),
        isTrainerAssigned: true,
        trainerName: user?.fullName || user?.name || 'Certified Trainer',
        meals,
        guidelines: guidelinesText.split('\n').filter((l) => l.trim().length > 0),
      },
    };

    try {
      if (editingPlanId) {
        const updated = await trainerService.updateDietPlan(editingPlanId, payload);
        setPlans((prev) => prev.map((p) => ((p._id || p.id) === editingPlanId ? updated : p)));
        setToast({ type: 'success', message: 'Nutrition plan updated successfully!' });
      } else {
        const created = await trainerService.createDietPlan(payload);
        setPlans((prev) => [created, ...prev]);
        setToast({ type: 'success', message: 'Diet plan assigned to client panel!' });
      }
      setIsModalOpen(false);
    } catch {
      setToast({ type: 'error', message: 'Failed to save nutrition plan.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeletePlan = async () => {
    if (!deleteTarget) return;
    const id = String(deleteTarget._id || deleteTarget.id || '');
    try {
      await trainerService.deleteDietPlan(id);
      setPlans((prev) => prev.filter((p) => (p._id || p.id) !== id));
      setToast({ type: 'success', message: 'Diet plan removed.' });
      setDeleteTarget(null);
    } catch {
      setToast({ type: 'error', message: 'Could not delete diet plan.' });
    }
  };

  const handleExportPlan = (plan: TrainerDietPlan) => {
    const lines = [
      `Client: ${plan.metadata?.clientName || 'Assigned Athlete'}`,
      `Target Daily Calories: ${plan.metadata?.targetCalories || 2500} kcal`,
      `Macro Split: Protein ${plan.metadata?.proteinGrams || 180}g | Carbs ${plan.metadata?.carbsGrams || 260}g | Fat ${plan.metadata?.fatGrams || 70}g`,
      `Hydration Target: ${plan.metadata?.waterTargetMl || 3000} ml / day`,
      `Overview: ${plan.description || 'Custom tailored macronutrient prescription.'}`,
    ];

    if (plan.metadata?.meals) {
      plan.metadata.meals.forEach((m, idx) => {
        lines.push(
          `Meal ${idx + 1} (${m.type}): ${m.name} â€” ${m.calories} kcal (P: ${m.protein}g, C: ${m.carbs}g, F: ${m.fat}g). Foods: ${m.foods?.join(', ')}`
        );
      });
    }

    trainerService.exportToPDF(plan.name || plan.title || 'Diet & Macro Plan', [
      { title: 'Nutritional Prescription & Macro Protocol', lines },
    ]);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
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
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold underline ml-4 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
            Nutrition Station
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Diet & Meal Plan Management</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Prescribe targeted macronutrients, caloric thresholds, and structured meal timings for your clients.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs sm:text-sm font-semibold hover:bg-[#159B65] transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Diet Plan</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search diet plans by title, foods or client name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5B53] font-medium shrink-0">
            <Users className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Client:</span>
          </div>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] bg-white focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Clients ({clients.length})</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName || c.name || c.email}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading custom nutrition plans...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center text-[#4A5B53]">
          <Utensils className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No Diet Plans Prescribed Yet</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            Design a custom macronutrient protocol tailored to your athletes' body recomposition goals.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition-colors"
          >
            + Create First Diet Plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPlans.map((plan) => {
            const planId = plan._id || plan.id || '';
            const mealsList = plan.metadata?.meals || [];
            return (
              <div
                key={planId}
                className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between hover:border-[#159B65]/40 transition-all space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                          {plan.metadata?.targetCalories || 2500} kcal / day
                        </span>
                        <span className="text-[10px] font-semibold text-[#4A5B53]">
                          {mealsList.length} Meals
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#26332D] mt-1">
                        {plan.name || plan.title || 'Diet Protocol'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleExportPlan(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6] hover:text-[#26332D]"
                        title="Download PDF Prescription"
                      >
                        <Download className="w-4 h-4 text-[#159B65]" />
                      </button>
                      <button
                        onClick={() => openEditModal(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6] hover:text-[#26332D]"
                        title="Edit Plan"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#EBF7F1] hover:text-[#26332D]"
                        title="Delete Plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#4A5B53] line-clamp-2">
                    {plan.description || 'Targeted macronutrient distribution balancing protein synthesis and energy.'}
                  </p>

                  {/* Macro Ratio Cards */}
                  <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-[#F4F8F6] text-center border border-[#DDE7E2]/60 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Calories</span>
                      <p className="font-extrabold text-[#26332D]">{plan.metadata?.targetCalories || 2500}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Protein</span>
                      <p className="font-extrabold text-[#159B65]">{plan.metadata?.proteinGrams || 180}g</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Carbs</span>
                      <p className="font-extrabold text-[#26332D]">{plan.metadata?.carbsGrams || 260}g</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Fat</span>
                      <p className="font-extrabold text-[#26332D]">{plan.metadata?.fatGrams || 70}g</p>
                    </div>
                  </div>

                  {/* Client Info */}
                  <div className="flex items-center gap-2 pt-1 text-xs text-[#4A5B53]">
                    <Users className="w-3.5 h-3.5 text-[#159B65]" />
                    <span>Assigned to: <strong className="text-[#26332D]">{plan.metadata?.clientName || 'Assigned Client'}</strong></span>
                  </div>

                  {/* Meals Breakdown Preview */}
                  {mealsList.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-[#4A5B53] uppercase tracking-wider">
                        Structured Meals
                      </span>
                      <div className="space-y-1">
                        {mealsList.slice(0, 3).map((m, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white border border-[#DDE7E2]"
                          >
                            <span className="font-medium text-[#26332D]">{m.name}</span>
                            <span className="text-[11px] font-semibold text-[#159B65]">
                              {m.calories} kcal (P: {m.protein}g)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#DDE7E2] flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#159B65] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Active in User Meal Planner</span>
                  </span>
                  <button
                    onClick={() => openEditModal(plan)}
                    className="text-xs font-semibold text-[#159B65] hover:underline"
                  >
                    Edit Diet Plan â†’
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Diet Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full border border-[#DDE7E2] shadow-xl my-8 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2] shrink-0">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D]">
                  {editingPlanId ? 'Edit Nutrition Protocol' : 'Create Custom Diet Plan'}
                </h3>
                <p className="text-xs text-[#4A5B53]">
                  Prescribe macro targets and meal distributions that synchronize with the user's dashboard
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4 mt-4 overflow-y-auto pr-1 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Diet Plan Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lean Bulk & Performance Protocol"
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Assign to Client *</label>
                  <select
                    required
                    value={assignedClientId}
                    onChange={(e) => setAssignedClientId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="">Select Athlete</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName || c.name || c.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Macros Row */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Calories</label>
                  <input
                    type="number"
                    min={1000}
                    max={6000}
                    value={calories}
                    onChange={(e) => setCalories(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min={50}
                    max={400}
                    value={protein}
                    onChange={(e) => setProtein(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    min={20}
                    max={800}
                    value={carbs}
                    onChange={(e) => setCarbs(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Fat (g)</label>
                  <input
                    type="number"
                    min={20}
                    max={200}
                    value={fat}
                    onChange={(e) => setFat(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Water (ml)</label>
                  <input
                    type="number"
                    min={1000}
                    max={8000}
                    value={waterMl}
                    onChange={(e) => setWaterMl(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Plan Description / Purpose</label>
                <textarea
                  rows={2}
                  value={planDesc}
                  onChange={(e) => setPlanDesc(e.target.value)}
                  placeholder="e.g. Balanced metabolic protocol to maintain lean mass while stripping body fat..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              {/* Meal Slots Section */}
              <div className="space-y-2 pt-2 border-t border-[#DDE7E2]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#26332D]">Daily Meals & Food Components</span>
                  <button
                    type="button"
                    onClick={handleAddMealSlot}
                    className="flex items-center gap-1 text-xs font-semibold text-[#159B65] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Meal Slot</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {meals.map((meal, index) => (
                    <div
                      key={index}
                      className="p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]/50 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Meal Name (e.g. Post-Workout Shake & Fruit)"
                          value={meal.name}
                          onChange={(e) => handleMealChange(index, 'name', e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white focus:outline-none focus:border-[#159B65]"
                        />
                        <select
                          value={meal.type}
                          onChange={(e) => handleMealChange(index, 'type', e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs bg-white text-[#26332D]"
                        >
                          <option value="Breakfast">Breakfast</option>
                          <option value="Lunch">Lunch</option>
                          <option value="Dinner">Dinner</option>
                          <option value="Snack">Snack</option>
                          <option value="Post-Workout">Post-Workout</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveMealSlot(index)}
                          className="p-1.5 text-[#4A5B53] hover:text-[#26332D] hover:bg-[#EBF7F1] rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Calories</label>
                          <input
                            type="number"
                            value={meal.calories}
                            onChange={(e) => handleMealChange(index, 'calories', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Protein (g)</label>
                          <input
                            type="number"
                            value={meal.protein}
                            onChange={(e) => handleMealChange(index, 'protein', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Carbs (g)</label>
                          <input
                            type="number"
                            value={meal.carbs}
                            onChange={(e) => handleMealChange(index, 'carbs', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Fat (g)</label>
                          <input
                            type="number"
                            value={meal.fat}
                            onChange={(e) => handleMealChange(index, 'fat', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs bg-white"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Foods included (comma separated: e.g. Chicken (180g), Brown Rice (150g), Broccoli)"
                        value={meal.foods?.join(', ') || ''}
                        onChange={(e) =>
                          handleMealChange(
                            index,
                            'foods',
                            e.target.value.split(',').map((f) => f.trim())
                          )
                        }
                        className="w-full px-2.5 py-1 rounded-lg border border-[#DDE7E2] text-[11px] text-[#4A5B53] bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Guidelines */}
              <div className="pt-2 border-t border-[#DDE7E2]">
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Supplementation & Hydration Guidelines (1 per line)
                </label>
                <textarea
                  rows={2}
                  value={guidelinesText}
                  onChange={(e) => setGuidelinesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2] shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving Protocol...' : 'Save & Assign Diet Plan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete assigned diet plan?"
        description={`â€œ${deleteTarget?.title || 'This plan'}â€ will be removed from the client's assigned nutrition plans.`}
        tone="danger"
        confirmLabel="Delete Plan"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeletePlan}
      />
    </div>
  );
};

export default DietPlanManagementPage;
