import React, { useEffect, useMemo, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { userService } from '../../../services/userService';
import { userDataService } from '../../../services/userDataService';
import {
  Plus,
  Flame,
  Utensils,
  Copy,
  Trash2,
  Coffee,
  Sun,
  Moon,
  Cookie,
  RefreshCw,
  X,
  AlertCircle,
} from 'lucide-react';

interface PlannedFood {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
type DayPlan = Record<MealKey, PlannedFood[]>;
type WeeklyPlan = Record<string, DayPlan>;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_SLOTS: { key: MealKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'breakfast', label: 'Breakfast Slot', icon: Coffee },
  { key: 'lunch', label: 'Lunch Slot', icon: Sun },
  { key: 'dinner', label: 'Dinner Slot', icon: Moon },
  { key: 'snacks', label: 'Snacks & Supplements', icon: Cookie },
];

const emptyDay = (): DayPlan => ({ breakfast: [], lunch: [], dinner: [], snacks: [] });
const emptyWeek = (): WeeklyPlan =>
  DAYS.reduce((week, day) => ({ ...week, [day]: emptyDay() }), {} as WeeklyPlan);

interface FoodRecord {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  metadata?: {
    servingSize?: string;
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    [key: string]: unknown;
  };
}

interface MealPlanRecord {
  _id: string;
  name?: string;
  metadata?: {
    weeklyPlan?: WeeklyPlan;
    targetCalories?: number;
    proteinGrams?: number;
    carbsGrams?: number;
    fatGrams?: number;
    [key: string]: unknown;
  };
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const MealPlannerPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [activeDay, setActiveDay] = useState('Monday');
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>(emptyWeek);
  const [planId, setPlanId] = useState<string | null>(null);
  const [planMetadata, setPlanMetadata] = useState<Record<string, unknown>>({});
  const [targets, setTargets] = useState<{ calories: number; protein: number; carbs: number; fat: number } | null>(null);
  const [foods, setFoods] = useState<FoodRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [foodSearch, setFoodSearch] = useState('');
  const [pickerSlot, setPickerSlot] = useState<MealKey | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [plans, foodRecords, { preferences }] = await Promise.all([
          userService.getMealPlans({ limit: 50 }),
          userDataService.getFoods(),
          userDataService.loadPreferences(),
        ]);
        if (!active) return;

        setFoods((Array.isArray(foodRecords) ? foodRecords : []) as FoodRecord[]);
        const personalPlan = (Array.isArray(plans) ? plans : []).find(
          (plan: MealPlanRecord) => plan?.metadata?.weeklyPlan,
        ) as MealPlanRecord | undefined;

        if (personalPlan) {
          setPlanId(personalPlan._id);
          setPlanMetadata(personalPlan.metadata || {});
          setWeeklyPlan({ ...emptyWeek(), ...(personalPlan.metadata?.weeklyPlan || {}) });
          const meta = personalPlan.metadata || {};
          if (meta.targetCalories || meta.proteinGrams || meta.carbsGrams || meta.fatGrams) {
            setTargets({
              calories: asNumber(meta.targetCalories),
              protein: asNumber(meta.proteinGrams),
              carbs: asNumber(meta.carbsGrams),
              fat: asNumber(meta.fatGrams),
            });
          } else {
            // Fall back to the targets saved by the health calculators so the
            // planner stays in sync without writing duplicate diary entries.
            setTargets({
              calories: asNumber(preferences.calorieTarget, 2000),
              protein: asNumber(preferences.proteinTarget, 120),
              carbs: asNumber(preferences.carbsTarget, 220),
              fat: asNumber(preferences.fatTarget, 65),
            });
          }
        }
        setLoadError(null);
      } catch {
        if (active) setLoadError('Saved meal plans and the food database could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const currentPlan = weeklyPlan[activeDay] || emptyDay();

  const totals = useMemo(() => {
    const allFoods = MEAL_SLOTS.flatMap((slot) => currentPlan[slot.key] || []);
    return {
      calories: allFoods.reduce((sum, food) => sum + asNumber(food.calories), 0),
      protein: allFoods.reduce((sum, food) => sum + asNumber(food.protein), 0),
      carbs: allFoods.reduce((sum, food) => sum + asNumber(food.carbs), 0),
      fat: allFoods.reduce((sum, food) => sum + asNumber(food.fat), 0),
    };
  }, [currentPlan]);

  const filteredFoods = foods.filter((food) => {
    const label = food.name || food.title || '';
    return label.toLowerCase().includes(foodSearch.toLowerCase());
  });

  const persistPlan = async (nextPlan: WeeklyPlan) => {
    setSaving(true);
    try {
      const metadata = {
        ...planMetadata,
        weeklyPlan: nextPlan,
        ...(targets
          ? {
              targetCalories: targets.calories,
              proteinGrams: targets.protein,
              carbsGrams: targets.carbs,
              fatGrams: targets.fat,
            }
          : {}),
      };

      if (planId) {
        await userService.updateMealPlan(planId, { metadata });
      } else {
        const created = await userService.saveMealPlan({
          name: 'My Weekly Meal Plan',
          title: 'My Weekly Meal Plan',
          status: 'active',
          metadata,
        });
        if (created?._id) {
          setPlanId(created._id);
          setPlanMetadata(created.metadata || metadata);
        }
      }
      setLoadError(null);
    } catch {
      setLoadError('The meal plan could not be saved. Please try again.');
      addNotification({ type: 'error', message: 'The meal plan could not be saved. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const addFood = (slot: MealKey, food: FoodRecord) => {
    const item: PlannedFood = {
      name: food.name || food.title || 'Unnamed food',
      portion: food.metadata?.servingSize || '1 serving',
      calories: asNumber(food.metadata?.calories),
      protein: asNumber(food.metadata?.protein),
      carbs: asNumber(food.metadata?.carbs),
      fat: asNumber(food.metadata?.fat),
    };
    const nextPlan = {
      ...weeklyPlan,
      [activeDay]: {
        ...currentPlan,
        [slot]: [...(currentPlan[slot] || []), item],
      },
    };
    setWeeklyPlan(nextPlan);
    setPickerSlot(null);
    setFoodSearch('');
    addNotification({ type: 'success', message: `${item.name} added to ${slot}.` });
    void persistPlan(nextPlan);
  };

  const deleteFood = (slot: MealKey, index: number) => {
    const nextPlan = {
      ...weeklyPlan,
      [activeDay]: {
        ...currentPlan,
        [slot]: (currentPlan[slot] || []).filter((_, i) => i !== index),
      },
    };
    setWeeklyPlan(nextPlan);
    void persistPlan(nextPlan);
  };

  const copyToNextDay = () => {
    const nextDay = DAYS[(DAYS.indexOf(activeDay) + 1) % DAYS.length];
    const nextPlan = { ...weeklyPlan, [nextDay]: JSON.parse(JSON.stringify(currentPlan)) };
    setWeeklyPlan(nextPlan);
    addNotification({ type: 'success', message: `${activeDay} plan copied to ${nextDay}.` });
    void persistPlan(nextPlan);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Dietary Architecture
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Weekly Meal Planner</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Plan meals from the live food database. Changes are saved to your meal plan record.
          </p>
        </div>

        <button
          onClick={copyToNextDay}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#26332D] hover:bg-[#EBF7F1] transition-colors"
        >
          <Copy className="w-4 h-4 text-[#159B65]" />
          <span>Duplicate to Next Day</span>
        </button>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs font-medium text-[#26332D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Days Tabs Bar */}
      <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-[#DDE7E2] overflow-x-auto">
        {DAYS.map((day) => (
          <button
            key={day}
            onClick={() => {
              setActiveDay(day);
              setPickerSlot(null);
              setFoodSearch('');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              activeDay === day
                ? 'bg-[#159B65] text-white shadow-xs'
                : 'text-[#4A5B53] hover:text-[#26332D]'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Daily Planned Nutrition Summary */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-[#4A5B53] uppercase">
            {activeDay}'s Planned Nutrition
          </h2>
          {saving && (
            <span className="text-[10px] font-bold text-[#159B65] flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Saving...
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 bg-[#EBF7F1]/60 rounded-2xl border border-[#DDE7E2]">
            <span className="text-[10px] text-[#4A5B53] block">Calories</span>
            <span className="text-lg font-black text-[#159B65]">
              {totals.calories}{targets ? ` / ${targets.calories} kcal` : ' kcal'}
            </span>
          </div>
          <div className="p-3 bg-[#EBF7F1]/60 rounded-2xl border border-[#DDE7E2]">
            <span className="text-[10px] text-[#4A5B53] block">Protein</span>
            <span className="text-lg font-black text-[#159B65]">
              {totals.protein}g{targets ? ` / ${targets.protein}g` : ''}
            </span>
          </div>
          <div className="p-3 bg-[#EBF7F1]/60 rounded-2xl border border-[#DDE7E2]">
            <span className="text-[10px] text-[#4A5B53] block">Carbs</span>
            <span className="text-lg font-black text-[#159B65]">
              {totals.carbs}g{targets ? ` / ${targets.carbs}g` : ''}
            </span>
          </div>
          <div className="p-3 bg-[#EBF7F1]/60 rounded-2xl border border-[#DDE7E2]">
            <span className="text-[10px] text-[#4A5B53] block">Fats</span>
            <span className="text-lg font-black text-[#159B65]">
              {totals.fat}g{targets ? ` / ${targets.fat}g` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Meal Slots and Food Database */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          {MEAL_SLOTS.map((slot) => {
            const Icon = slot.icon;
            const items = currentPlan[slot.key] || [];
            const slotCals = items.reduce((sum, item) => sum + asNumber(item.calories), 0);

            return (
              <div key={slot.key} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#26332D]">{slot.label}</h3>
                      <span className="text-[10px] text-[#159B65] font-semibold">{slotCals} planned kcal</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setPickerSlot(slot.key);
                      setFoodSearch('');
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F4F8F6] text-xs font-bold text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-[#4A5B53] py-4 text-center">No meals planned for this slot.</p>
                ) : (
                  <div className="divide-y divide-[#DDE7E2] pt-1">
                    {items.map((food, idx) => (
                      <div
                        key={`${food.name}-${idx}`}
                        className="py-2.5 flex items-center justify-between text-xs hover:bg-[#F4F8F6] px-2 rounded-xl transition-colors"
                      >
                        <div>
                          <p className="font-bold text-[#26332D]">{food.name}</p>
                          <p className="text-[10px] text-[#4A5B53]">{food.portion}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[#26332D]">{food.calories} kcal</span>
                          <span className="text-[10px] text-[#159B65]">P: {food.protein}g</span>
                          <span className="text-[10px] text-[#159B65]">C: {food.carbs}g</span>
                          <span className="text-[10px] text-[#159B65]">F: {food.fat}g</span>
                          <button
                            onClick={() => deleteFood(slot.key, idx)}
                            className="p-1 text-[#26332D] hover:text-[#159B65]"
                            title="Remove food"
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

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Utensils className="w-4 h-4 text-[#159B65]" />
              <h3 className="text-sm font-bold text-[#26332D]">Food Database</h3>
            </div>
            <p className="text-xs text-[#4A5B53] leading-relaxed mb-4">
              Shared Admin foods and your own custom foods. Open a meal slot's Add button to plan a food here.
              Planned meals stay in this plan only and are not written to your nutrition diary, so diary totals are
              never double-counted.
            </p>
            {loading ? (
              <div className="py-6 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#159B65]" />
                Loading foods...
              </div>
            ) : filteredFoods.length === 0 ? (
              <div className="py-6 text-center">
                <Flame className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
                <p className="text-xs text-[#4A5B53]">No foods match your search.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {filteredFoods.map((food) => (
                  <div
                    key={food._id || food.id || food.name}
                    className="w-full text-left p-3 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]"
                  >
                    <p className="text-xs font-bold text-[#26332D]">{food.name || food.title}</p>
                    <p className="text-[10px] text-[#4A5B53] mt-0.5">
                      {food.metadata?.servingSize || '1 serving'} • {asNumber(food.metadata?.calories)} kcal •{' '}
                      {asNumber(food.metadata?.protein)}g protein
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Food Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#159B65]">
                  {activeDay} • {pickerSlot}
                </span>
                <h3 className="text-sm font-bold text-[#26332D] mt-0.5">Add Food</h3>
              </div>
              <button
                onClick={() => { setPickerSlot(null); setFoodSearch(''); }}
                className="p-1 text-[#26332D] hover:text-[#159B65]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3">
              <input
                type="text"
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                placeholder="Search the food database..."
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none text-xs"
              />

              {filteredFoods.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#4A5B53]">No foods match your search.</p>
              ) : (
                <div className="space-y-2">
                  {filteredFoods.map((food) => (
                    <button
                      key={food._id || food.id || food.name}
                      onClick={() => addFood(pickerSlot, food)}
                      className="w-full text-left p-3 rounded-xl border border-[#DDE7E2] hover:border-[#159B65] transition-colors"
                    >
                      <p className="text-xs font-bold text-[#26332D]">{food.name || food.title}</p>
                      <p className="text-[10px] text-[#4A5B53] mt-0.5">
                        {asNumber(food.metadata?.calories)} kcal • P {asNumber(food.metadata?.protein)}g • C{' '}
                        {asNumber(food.metadata?.carbs)}g • F {asNumber(food.metadata?.fat)}g
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MealPlannerPage;
