import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  userDataService,
  GenericRecord,
  finiteNumber,
  localDateKey,
  roundTo,
} from '../../../services/userDataService';
import {
  Database,
  Search,
  Plus,
  Flame,
  Pencil,
  Trash2,
  Check,
  X,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface FoodItem {
  id: string;
  name: string;
  description?: string;
  userId?: string;
  isCustom: boolean;
  category: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

const EMPTY_FORM = {
  name: '',
  category: 'Proteins',
  servingSize: '100g',
  calories: 200,
  protein: 20,
  carbs: 15,
  fat: 5,
};

function normalize(value: string): string {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export const FoodDatabasePage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [servingMultipliers, setServingMultipliers] = useState<Record<string, number>>({});
  const [mealTypes, setMealTypes] = useState<Record<string, MealType>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const fetchFoods = useCallback(
    () =>
      userDataService.getFoods().then((records) =>
        (Array.isArray(records) ? records : []).map((record: GenericRecord): FoodItem => {
          const meta = record.metadata || {};
          return {
            id: record._id || record.id || '',
            name: record.name || record.title || 'Unnamed food',
            description: record.description,
            userId: record.userId,
            isCustom: Boolean(meta.isCustomFood) || Boolean(record.userId),
            category: String(meta.category || 'Other'),
            servingSize: String(meta.servingSize || '1 serving'),
            calories: finiteNumber(meta.calories),
            protein: finiteNumber(meta.protein),
            carbs: finiteNumber(meta.carbs),
            fat: finiteNumber(meta.fat),
          };
        }),
      ),
    []
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFoods(await fetchFoods());
      setLoadError(null);
    } catch {
      setFoods([]);
      setLoadError('The food database could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [fetchFoods]);

  useEffect(() => {
    let active = true;
    fetchFoods()
      .then((items) => {
        if (active) {
          setFoods(items);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (active) {
          setFoods([]);
          setLoadError('The food database could not be loaded. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchFoods]);

  const categories = useMemo(
    () => Array.from(new Set(foods.map((food) => food.category).filter(Boolean))).sort(),
    [foods],
  );

  const isOwner = (food: FoodItem) => Boolean(food.userId && user?.id && food.userId === user.id);

  const filteredFoods = useMemo(() => {
    const query = normalize(searchQuery);
    return foods.filter((food) => {
      const matchesSearch =
        !query ||
        normalize(food.name).includes(query) ||
        normalize(food.description || '').includes(query) ||
        normalize(food.category).includes(query);
      const matchesCat = selectedCategory === 'all' || normalize(food.category) === normalize(selectedCategory);
      return matchesSearch && matchesCat;
    });
  }, [foods, searchQuery, selectedCategory]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (food: FoodItem) => {
    setEditingId(food.id);
    setForm({
      name: food.name,
      category: food.category,
      servingSize: food.servingSize,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
    });
    setModalOpen(true);
  };

  const handleSaveCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      addNotification({ type: 'error', message: 'Please provide a food name.' });
      return;
    }
    const duplicate = foods.some(
      (food) => isOwner(food) && normalize(food.name) === normalize(name) && food.id !== editingId,
    );
    if (duplicate) {
      addNotification({ type: 'error', message: 'You already have a custom food with this name.' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        servingSize: form.servingSize.trim() || '1 serving',
        calories: Math.max(0, roundTo(Number(form.calories))),
        protein: Math.max(0, roundTo(Number(form.protein))),
        carbs: Math.max(0, roundTo(Number(form.carbs))),
        fat: Math.max(0, roundTo(Number(form.fat))),
        category: form.category,
      };
      if (editingId) {
        await userDataService.updateCustomFood(editingId, {
          name: payload.name,
          title: payload.name,
          description: 'Custom food created and owned by the user',
          status: 'active',
          metadata: { ...payload, isCustomFood: true },
        });
        addNotification({ type: 'success', message: `${name} updated.` });
      } else {
        await userDataService.createCustomFood(payload);
        addNotification({ type: 'success', message: `${name} added to your custom foods.` });
      }
      setModalOpen(false);
      await load();
    } catch (err: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(err, 'The food could not be saved. Please try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCustomFood = async (food: FoodItem) => {
    setSaving(true);
    try {
      await userDataService.deleteCustomFood(food.id);
      await load();
      addNotification({ type: 'info', message: `${food.name} deleted.` });
    } catch {
      addNotification({ type: 'error', message: 'The food could not be deleted.' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogToMeals = async (food: FoodItem) => {
    const factor = servingMultipliers[food.id] || 1;
    const mealType = mealTypes[food.id] || 'snacks';
    setSaving(true);
    try {
      const created = await userDataService.addNutritionLog({
        date: localDateKey(),
        mealType,
        foodName: food.name,
        foodId: food.id,
        servings: factor,
        calories: roundTo(food.calories * factor),
        protein: roundTo(food.protein * factor),
        carbs: roundTo(food.carbs * factor),
        fat: roundTo(food.fat * factor),
      });
      if (!created?._id && !created?.id) throw new Error('Not persisted');
      addNotification({
        type: 'success',
        message: `${food.name} (${factor}× serving) logged to ${mealType}.`,
      });
    } catch {
      addNotification({ type: 'error', message: 'The food could not be logged to your nutrition diary.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Nutritional Database
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Food Database & Directory</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Shared Admin-managed foods and your own custom foods. Custom foods are private to your account and available to your planner and nutrition diary.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Food</span>
        </button>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
          <button onClick={() => void load()} className="ml-auto font-bold text-[#159B65] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Search food by name, category or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-11 pr-4 py-3 rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="font-bold text-[#4A5B53] shrink-0">Category:</span>
          {['all', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-3.5 py-1.5 rounded-xl font-bold capitalize shrink-0 transition-all ${
                selectedCategory === c
                  ? 'bg-[#159B65] text-white shadow-xs'
                  : 'bg-[#F4F8F6] text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              {c === 'all' ? 'All Foods' : c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2] text-xs text-[#4A5B53] flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading food database...
        </div>
      ) : filteredFoods.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
          <Database className="w-9 h-9 text-[#26332D] mx-auto mb-3" />
          <p className="text-sm font-bold text-[#26332D]">No foods found</p>
          <p className="text-xs text-[#4A5B53] mt-1">Add a custom food or clear your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFoods.map((food) => {
            const factor = servingMultipliers[food.id] || 1;
            const mealType = mealTypes[food.id] || 'snacks';
            return (
              <div
                key={food.id}
                className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                      {food.category}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F8F6] text-[#4A5B53]">
                      {isOwner(food) ? 'My custom food' : 'Shared catalog'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#26332D]">{food.name}</h3>
                  <p className="text-xs text-[#4A5B53] mt-1 line-clamp-2 leading-relaxed">
                    {food.description || `${food.servingSize} serving from the food database.`}
                  </p>
                  <p className="text-[10px] text-[#4A5B53] mt-1">{food.servingSize}</p>

                  <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#4A5B53]">Serving Multiplier:</span>
                    <select
                      value={factor}
                      onChange={(e) => setServingMultipliers((prev) => ({ ...prev, [food.id]: Number(e.target.value) }))}
                      className="text-xs font-bold px-2.5 py-1 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D]"
                    >
                      {[0.5, 1, 1.5, 2, 3].map((value) => (
                        <option key={value} value={value}>{value}×</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 mt-3 text-center">
                    {[
                      { label: 'Calories', value: `${roundTo(food.calories * factor)}` },
                      { label: 'Protein', value: `${roundTo(food.protein * factor)}g` },
                      { label: 'Carbs', value: `${roundTo(food.carbs * factor)}g` },
                      { label: 'Fats', value: `${roundTo(food.fat * factor)}g` },
                    ].map((macro) => (
                      <div key={macro.label} className="p-2 rounded-xl bg-[#EBF7F1]/60 border border-[#DDE7E2]">
                        <span className="block text-[9px] text-[#4A5B53]">{macro.label}</span>
                        <span className="text-xs font-black text-[#159B65]">{macro.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#DDE7E2] space-y-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={mealType}
                      onChange={(e) => setMealTypes((prev) => ({ ...prev, [food.id]: e.target.value as MealType }))}
                      className="flex-1 text-xs px-2.5 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D]"
                    >
                      {(['breakfast', 'lunch', 'dinner', 'snacks'] as MealType[]).map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleLogToMeals(food)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                    >
                      <Flame className="w-3.5 h-3.5" /> Log to diary
                    </button>
                  </div>
                  {isOwner(food) && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(food)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53]"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteCustomFood(food)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#26332D] disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D]">
                  {editingId ? 'Edit Custom Food' : 'Add Custom Food'}
                </h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D] hover:bg-[#F4F8F6]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomFood} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Food Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Homemade Protein Pancakes"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]"
                  >
                    {['Proteins', 'Grains & Breads', 'Dairy & Eggs', 'Vegetables', 'Fruits', 'Snacks & Healthy Fats'].map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Serving Size</label>
                  <input
                    type="text"
                    value={form.servingSize}
                    onChange={(e) => setForm({ ...form, servingSize: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]"
                  />
                </div>
                {[
                  { key: 'calories' as const, label: 'Calories (kcal)', max: 5000 },
                  { key: 'protein' as const, label: 'Protein (g)', max: 1000 },
                  { key: 'carbs' as const, label: 'Carbs (g)', max: 1000 },
                  { key: 'fat' as const, label: 'Fats (g)', max: 1000 },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="text-xs font-bold text-[#4A5B53] block mb-1">{field.label}</label>
                    <input
                      type="number"
                      min="0"
                      max={field.max}
                      step="0.1"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, [field.key]: Math.max(0, Math.min(field.max, Number(e.target.value))) })}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" /> {editingId ? 'Save Changes' : 'Save Food'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FoodDatabasePage;
