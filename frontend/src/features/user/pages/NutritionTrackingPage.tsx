import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotificationStore } from '../../../store/notificationStore';
import {
  userDataService,
  GenericRecord,
  finiteNumber,
  localDateKey,
  roundTo,
} from '../../../services/userDataService';
import {
  Utensils,
  Plus,
  Flame,
  CheckCircle2,
  Trash2,
  Calendar,
  Coffee,
  Sun,
  Moon,
  Cookie,
  X,
  RefreshCw,
  AlertCircle,
  Database,
} from 'lucide-react';

type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

interface FoodLogItem {
  id: string;
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface FoodChoice {
  id: string;
  name: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const EMPTY_LOGS: Record<MealCategory, FoodLogItem[]> = {
  breakfast: [],
  lunch: [],
  dinner: [],
  snacks: [],
};

function clampNumber(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return roundTo(Math.min(max, Math.max(0, value)), 1);
}

export const NutritionTrackingPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [selectedDate, setSelectedDate] = useState(localDateKey());
  const [targets, setTargets] = useState({ calories: 2000, protein: 120, carbs: 220, fat: 65 });
  const [logs, setLogs] = useState<Record<MealCategory, FoodLogItem[]>>(EMPTY_LOGS);
  const [foodChoices, setFoodChoices] = useState<FoodChoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [activeMealCategory, setActiveMealCategory] = useState<MealCategory>('breakfast');
  const [foodName, setFoodName] = useState('');
  const [portion, setPortion] = useState('1 serving');
  const [calories, setCalories] = useState(200);
  const [protein, setProtein] = useState(15);
  const [carbs, setCarbs] = useState(20);
  const [fat, setFat] = useState(5);

  const fetchDiary = useCallback(
    () =>
      Promise.all([
        userDataService.loadPreferences(),
        userDataService.getNutritionLogs(),
        userDataService.getFoods().catch(() => [] as GenericRecord[]),
      ]).then(([{ preferences }, records, foods]) => {
        const nextTargets = {
          calories: finiteNumber(preferences.calorieTarget, 2000) || 2000,
          protein: finiteNumber(preferences.proteinTarget, 120) || 120,
          carbs: finiteNumber(preferences.carbsTarget, 220) || 220,
          fat: finiteNumber(preferences.fatTarget, 65) || 65,
        };

        const grouped: Record<MealCategory, FoodLogItem[]> = {
          breakfast: [],
          lunch: [],
          dinner: [],
          snacks: [],
        };
        for (const record of Array.isArray(records) ? records : []) {
          const meta = record.metadata || {};
          const mealType = String(meta.mealType || 'snacks') as MealCategory;
          if (!(mealType in grouped)) continue;
          grouped[mealType].push({
            id: record._id || record.id || '',
            name: String(meta.foodName || record.title || record.name || 'Food item'),
            portion: String(meta.servings ? `${meta.servings} serving(s)` : meta.portion || '1 serving'),
            calories: finiteNumber(meta.calories),
            protein: finiteNumber(meta.protein),
            carbs: finiteNumber(meta.carbs),
            fat: finiteNumber(meta.fat),
          });
        }

        const nextFoodChoices: FoodChoice[] = (Array.isArray(foods) ? foods : []).map(
          (food: GenericRecord): FoodChoice => ({
            id: food._id || food.id || '',
            name: food.name || food.title || 'Food',
            servingSize: String(food.metadata?.servingSize || '1 serving'),
            calories: finiteNumber(food.metadata?.calories),
            protein: finiteNumber(food.metadata?.protein),
            carbs: finiteNumber(food.metadata?.carbs),
            fat: finiteNumber(food.metadata?.fat),
          }),
        );

        return { targets: nextTargets, grouped, foodChoices: nextFoodChoices };
      }),
    []
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const diary = await fetchDiary();
      setTargets(diary.targets);
      setLogs(diary.grouped);
      setFoodChoices(diary.foodChoices);
      setLoadError(null);
    } catch {
      setLoadError('Your nutrition diary could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [fetchDiary]);

  useEffect(() => {
    let active = true;
    fetchDiary()
      .then((diary) => {
        if (!active) return;
        setTargets(diary.targets);
        setLogs(diary.grouped);
        setFoodChoices(diary.foodChoices);
        setLoadError(null);
      })
      .catch(() => {
        if (active) setLoadError('Your nutrition diary could not be loaded. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDiary]);

  const allLoggedFoods = useMemo(
    () => [...logs.breakfast, ...logs.lunch, ...logs.dinner, ...logs.snacks],
    [logs],
  );

  const totals = useMemo(
    () => ({
      calories: roundTo(allLoggedFoods.reduce((sum, item) => sum + item.calories, 0)),
      protein: roundTo(allLoggedFoods.reduce((sum, item) => sum + item.protein, 0)),
      carbs: roundTo(allLoggedFoods.reduce((sum, item) => sum + item.carbs, 0)),
      fat: roundTo(allLoggedFoods.reduce((sum, item) => sum + item.fat, 0)),
    }),
    [allLoggedFoods],
  );

  const summary = [
    {
      label: 'Calories Budget',
      icon: Flame,
      value: totals.calories,
      target: targets.calories,
      unit: 'kcal',
      decimals: 0,
    },
    {
      label: 'Protein Goal',
      icon: CheckCircle2,
      value: totals.protein,
      target: targets.protein,
      unit: 'g',
      decimals: 1,
    },
    {
      label: 'Carbohydrates',
      icon: Utensils,
      value: totals.carbs,
      target: targets.carbs,
      unit: 'g',
      decimals: 1,
    },
    {
      label: 'Healthy Fats',
      icon: Cookie,
      value: totals.fat,
      target: targets.fat,
      unit: 'g',
      decimals: 1,
    },
  ];

  const handleOpenAddFood = (cat: MealCategory) => {
    setActiveMealCategory(cat);
    setFoodName('');
    setPortion('1 serving');
    setCalories(200);
    setProtein(15);
    setCarbs(20);
    setFat(5);
    setModalOpen(true);
  };

  const applyFoodChoice = (choice: FoodChoice) => {
    setFoodName(choice.name);
    setPortion(choice.servingSize);
    setCalories(clampNumber(choice.calories, 5000));
    setProtein(clampNumber(choice.protein, 1000));
    setCarbs(clampNumber(choice.carbs, 1000));
    setFat(clampNumber(choice.fat, 1000));
  };

  const handleSaveFoodItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) {
      addNotification({ type: 'error', message: 'Please specify a food item name.' });
      return;
    }
    setSaving(true);
    try {
      const created = await userDataService.addNutritionLog({
        date: selectedDate,
        mealType: activeMealCategory,
        foodName: foodName.trim(),
        servings: 1,
        calories: clampNumber(calories, 5000),
        protein: clampNumber(protein, 1000),
        carbs: clampNumber(carbs, 1000),
        fat: clampNumber(fat, 1000),
      });
      if (!created?._id && !created?.id) throw new Error('Not persisted');
      await load();
      setModalOpen(false);
      addNotification({ type: 'success', message: `${foodName.trim()} logged to ${activeMealCategory}.` });
    } catch {
      addNotification({ type: 'error', message: 'The food entry could not be saved. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!id) return;
    setSaving(true);
    try {
      await userDataService.deleteNutritionLog(id);
      await load();
      addNotification({ type: 'info', message: 'Food entry removed from your nutrition diary.' });
    } catch {
      addNotification({ type: 'error', message: 'The food entry could not be removed.' });
    } finally {
      setSaving(false);
    }
  };

  const mealSections: { key: MealCategory; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
    { key: 'breakfast', label: 'Breakfast', icon: Coffee, desc: 'Energize your morning with complex carbs and protein' },
    { key: 'lunch', label: 'Lunch', icon: Sun, desc: 'Midday recovery fueling muscular endurance' },
    { key: 'dinner', label: 'Dinner', icon: Moon, desc: 'Nighttime nutrient replenishment and clean recovery' },
    { key: 'snacks', label: 'Snacks & Supplements', icon: Cookie, desc: 'Shakes, nuts, fruit and healthy bites' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Macronutrients & Diet
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Daily Nutrition Tracking</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Every entry is saved to your account. Targets come from your saved health calculator preferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#159B65]" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-bold px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D] focus:outline-none"
          />
        </div>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summary.map((item) => {
          const percent = item.target > 0 ? Math.round((item.value / item.target) * 100) : 0;
          const difference = roundTo(item.value - item.target, item.decimals);
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#4A5B53] uppercase">{item.label}</span>
                <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-[#26332D]">
                    {loading ? '—' : item.value.toFixed(item.decimals)}
                  </span>
                  <span className="text-xs text-[#4A5B53]">/ {item.target}{item.unit}</span>
                </div>
                <div className="w-full bg-[#F4F8F6] h-2.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-[#159B65] h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#4A5B53] mt-2">
                  {loading
                    ? 'Loading targets...'
                    : difference > 0
                      ? `${difference.toFixed(item.decimals)} ${item.unit} over target`
                      : `${Math.abs(difference).toFixed(item.decimals)} ${item.unit} remaining`}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-6">
        {mealSections.map((sec) => {
          const Icon = sec.icon;
          const items = logs[sec.key];
          const sectionCals = roundTo(items.reduce((sum, item) => sum + item.calories, 0));
          return (
            <div key={sec.key} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDE7E2]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#26332D]">{sec.label}</h3>
                      <span className="text-xs font-bold text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
                        {sectionCals} kcal
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5B53]">{sec.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/user/food-database"
                    className="px-3 py-2 rounded-xl text-xs font-bold text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                  >
                    Food Database
                  </Link>
                  <button
                    onClick={() => handleOpenAddFood(sec.key)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Log Food</span>
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-6 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#159B65]" /> Loading entries...
                </div>
              ) : items.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#4A5B53]">
                  No foods logged for {sec.label} yet.
                </div>
              ) : (
                <div className="divide-y divide-[#DDE7E2] pt-2">
                  {items.map((item) => (
                    <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F4F8F6] px-2 rounded-xl">
                      <div>
                        <p className="text-xs font-bold text-[#26332D]">{item.name}</p>
                        <p className="text-[11px] text-[#4A5B53]">{item.portion}</p>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-3 text-right">
                          <span className="font-bold text-[#26332D]">{roundTo(item.calories)} kcal</span>
                          <span className="text-[11px] text-[#159B65]">P: {roundTo(item.protein)}g</span>
                          <span className="text-[11px] text-[#159B65]">C: {roundTo(item.carbs)}g</span>
                          <span className="text-[11px] text-[#159B65]">F: {roundTo(item.fat)}g</span>
                        </div>
                        <button
                          onClick={() => void handleDeleteItem(item.id)}
                          disabled={saving}
                          className="p-1 text-[#26332D] hover:text-[#159B65] disabled:opacity-40"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D] capitalize">Log Food to {activeMealCategory}</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D] hover:bg-[#F4F8F6]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFoodItem} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Food Item Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scrambled Eggs with Avocado"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                />
              </div>

              {foodChoices.length > 0 && (
                <div className="p-3 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                  <p className="text-[11px] font-bold text-[#4A5B53] mb-2 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-[#159B65]" /> Choose from food database (includes your custom foods)
                  </p>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const choice = foodChoices.find((food) => food.id === e.target.value);
                      if (choice) applyFoodChoice(choice);
                    }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-white"
                  >
                    <option value="">Select a food to fill values...</option>
                    {foodChoices.map((food) => (
                      <option key={food.id} value={food.id}>{food.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Portion / Serving Size</label>
                <input
                  type="text"
                  value={portion}
                  onChange={(e) => setPortion(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Calories (kcal)', value: calories, setter: setCalories, max: 5000 },
                  { label: 'Protein (g)', value: protein, setter: setProtein, max: 1000 },
                  { label: 'Carbs (g)', value: carbs, setter: setCarbs, max: 1000 },
                  { label: 'Fats (g)', value: fat, setter: setFat, max: 1000 },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="text-xs font-bold text-[#4A5B53] block mb-1">{field.label}</label>
                    <input
                      type="number"
                      min="0"
                      max={field.max}
                      step="0.1"
                      value={field.value}
                      onChange={(e) => field.setter(clampNumber(Number(e.target.value), field.max))}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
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
                  className="px-5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NutritionTrackingPage;
