import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { userDataService, finiteNumber } from '../../../services/userDataService';
import {
  Scale,
  Flame,
  Activity,
  Target,
  AlertTriangle,
  Save,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

const ACTIVITY_OPTIONS = [
  { key: 'sedentary', factor: 1.2, label: 'Sedentary', desc: 'Desk job, little exercise' },
  { key: 'light', factor: 1.375, label: 'Light', desc: '1-3 workout days/wk' },
  { key: 'moderate', factor: 1.55, label: 'Moderate', desc: '3-5 workout days/wk' },
  { key: 'heavy', factor: 1.725, label: 'Heavy', desc: '6-7 hard training days' },
  { key: 'athlete', factor: 1.9, label: 'Athlete', desc: '2x daily training / physical labor' },
];

type MacroSplit = 'balanced' | 'high_protein' | 'low_carb' | 'keto';
type GoalType = 'deficit' | 'maintain' | 'surplus';

function clamp(value: number, min: number, max: number, fallback: number): number {
  const parsed = finiteNumber(value, fallback);
  return Math.min(max, Math.max(min, parsed));
}

function activityFactor(level: string): number {
  return ACTIVITY_OPTIONS.find((option) => option.key === level)?.factor || 1.55;
}

export const HealthCalculatorsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [activeTab, setActiveTab] = useState<'bmi' | 'bmr' | 'tdee' | 'macros'>('bmi');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Common Biometrics Inputs — hydrated from this user's saved preferences.
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState(30);
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(75);
  const [activityLevel, setActivityLevel] = useState(1.55);
  const [goalType, setGoalType] = useState<GoalType>('maintain');
  const [macroSplit, setMacroSplit] = useState<MacroSplit>('high_protein');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const { preferences, profile } = await userDataService.loadPreferences();
        if (!active) return;
        const bio = preferences.biometrics;
        setGender(bio.gender === 'female' ? 'female' : 'male');
        setAge(clamp(finiteNumber(bio.age, 30), 14, 100, 30));
        setHeightCm(clamp(finiteNumber(bio.heightCm, finiteNumber(profile?.height, 175)), 100, 240, 175));
        setWeightKg(clamp(finiteNumber(bio.weightKg, finiteNumber(profile?.weight, 75)), 30, 300, 75));
        setActivityLevel(activityFactor(String(bio.activityLevel || 'moderate')));
        const goal = String(bio.goal || 'maintain');
        setGoalType(goal === 'deficit' || goal === 'surplus' ? goal : 'maintain');
        const split = String(preferences.macroSplit || 'high_protein');
        setMacroSplit(
          split === 'balanced' || split === 'low_carb' || split === 'keto' ? split : 'high_protein',
        );
        setSavedAt(preferences.calculatedTdee ? 'Saved targets loaded from your account.' : null);
        setLoadError(null);
      } catch {
        if (active) setLoadError('Your saved calculator settings could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // 1. BMI Calculation
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  const getBmiCategory = (val: number) => {
    if (val < 18.5) return { label: 'Underweight', color: 'text-[#159B65]', bg: 'bg-[#EBF7F1]', border: 'border-[#DDE7E2]' };
    if (val < 25) return { label: 'Normal Weight (Optimal)', color: 'text-[#159B65]', bg: 'bg-[#EBF7F1]', border: 'border-[#DDE7E2]' };
    if (val < 30) return { label: 'Overweight', color: 'text-[#159B65]', bg: 'bg-[#EBF7F1]', border: 'border-[#DDE7E2]' };
    return { label: 'Obese', color: 'text-[#26332D]', bg: 'bg-[#EBF7F1]', border: 'border-[#DDE7E2]' };
  };
  const bmiCategory = getBmiCategory(bmi);

  // 2. BMR Calculation (Mifflin-St Jeor formula)
  // Men: 10 × weight(kg) + 6.25 × height(cm) - 5 × age + 5
  // Women: 10 × weight(kg) + 6.25 × height(cm) - 5 × age - 161
  const bmr = Math.round(
    gender === 'male'
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161
  );

  // 3. TDEE Calculation (BMR * Activity Multiplier)
  const tdee = Math.round(bmr * activityLevel);

  // 4. Target Calories based on Goal
  const calorieTargets = {
    deficit: tdee - 500, // -500 kcal for 0.5kg/week fat loss
    maintain: tdee,
    surplus: tdee + 300, // +300 kcal for lean muscle bulk
  };
  const targetCalories = calorieTargets[goalType];

  // 5. Macro Distribution Calculation
  // high_protein: 40% C, 35% P, 25% F
  // balanced: 50% C, 25% P, 25% F
  // low_carb: 25% C, 40% P, 35% F
  // keto: 5% C, 25% P, 70% F
  const macroDistributions = {
    balanced: { c: 0.50, p: 0.25, f: 0.25 },
    high_protein: { c: 0.40, p: 0.35, f: 0.25 },
    low_carb: { c: 0.25, p: 0.40, f: 0.35 },
    keto: { c: 0.05, p: 0.25, f: 0.70 },
  };

  const selectedMacroRatio = macroDistributions[macroSplit];
  const targetProteinGrams = Math.round((targetCalories * selectedMacroRatio.p) / 4);
  const targetCarbsGrams = Math.round((targetCalories * selectedMacroRatio.c) / 4);
  const targetFatGrams = Math.round((targetCalories * selectedMacroRatio.f) / 9);

  const saveTargets = async () => {
    if (!user?.id) {
      addNotification({ type: 'error', message: 'You must be signed in to save your health targets.' });
      return;
    }
    setSaving(true);
    try {
      const activityKey = ACTIVITY_OPTIONS.find((option) => option.factor === activityLevel)?.key || 'moderate';
      await userDataService.savePreferences(user.id, {
        calorieTarget: targetCalories,
        proteinTarget: targetProteinGrams,
        carbsTarget: targetCarbsGrams,
        fatTarget: targetFatGrams,
        macroSplit,
        calculatedBmi: bmi,
        calculatedBmr: bmr,
        calculatedTdee: tdee,
        biometrics: {
          age,
          gender,
          heightCm,
          weightKg,
          activityLevel: activityKey,
          goal: goalType,
        },
      });
      setSavedAt(`Saved just now — ${targetCalories} kcal, ${targetProteinGrams}g protein.`);
      addNotification({
        type: 'success',
        message: 'Health targets saved. Nutrition, meal planner and dashboard now use these values.',
      });
    } catch (err: unknown) {
      const message =
        typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      addNotification({
        type: 'error',
        message: message || 'Your health targets could not be saved.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Evidence-Based Biometrics
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Health & Metabolic Calculators</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Calculate your Body Mass Index (BMI), Basal Metabolic Rate (BMR), Total Daily Energy Expenditure (TDEE), and tailored macro distributions.
          </p>
          {savedAt && <p className="text-[11px] text-[#159B65] font-semibold mt-2">{savedAt}</p>}
        </div>
        <button
          type="button"
          disabled={loading || saving}
          onClick={() => void saveTargets()}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save My Targets'}
        </button>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
          <button onClick={() => window.location.reload()} className="ml-auto font-bold text-[#159B65]">
            Reload
          </button>
        </div>
      )}

      {/* Prominent Medical Disclaimer Banner (Mandated Requirement) */}
      <div className="bg-[#EBF7F1]/80 border border-[#DDE7E2] rounded-3xl p-6 flex items-start gap-3.5 shadow-sm">
        <AlertTriangle className="w-5 h-5 text-[#159B65] shrink-0 mt-0.5" />
        <div className="text-xs text-[#159B65] leading-relaxed">
          <strong className="block text-sm font-bold text-[#159B65] mb-0.5">Important Health & Medical Disclaimer</strong>
          All formulas, calorie recommendations, and metabolic estimations provided on this platform are scientific estimations derived from the Mifflin-St Jeor and WHO epidemiological formulas. They are provided solely for educational and informational tracking purposes and <strong>do not constitute medical diagnoses, prescriptions, or clinical guidance</strong>. Always consult a qualified physician or registered dietitian before initiating any major caloric restriction, intense exercise regimen, or dietary supplementation.
        </div>
      </div>

      {/* Calculator Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-[#DDE7E2] overflow-x-auto">
        {([
          { id: 'bmi', label: 'BMI Calculator', icon: Scale },
          { id: 'bmr', label: 'BMR Calculator', icon: Flame },
          { id: 'tdee', label: 'TDEE & Calorie Needs', icon: Activity },
          { id: 'macros', label: 'Macro Split Optimizer', icon: Target },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                activeTab === tab.id
                  ? 'bg-[#159B65] text-white shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Parameters Shared Card */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Biometric Parameters Input</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female')}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Age (Years)</label>
            <input
              type="number"
              min="14"
              max="100"
              value={age}
              onChange={(e) => setAge(clamp(Number(e.target.value), 14, 100, 30))}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Height (cm)</label>
            <input
              type="number"
              min="100"
              max="240"
              value={heightCm}
              onChange={(e) => setHeightCm(clamp(Number(e.target.value), 100, 240, 175))}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              min="30"
              max="300"
              value={weightKg}
              onChange={(e) => setWeightKg(clamp(Number(e.target.value), 30, 300, 75))}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Calculator Result Panels */}
      {activeTab === 'bmi' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDE7E2]">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Body Mass Index Result</span>
              <h3 className="text-3xl font-black text-[#26332D] mt-1">{bmi} kg/m²</h3>
              <p className="text-xs text-[#4A5B53]">Formula: weight (kg) ÷ [height (m)]²</p>
            </div>
            <div className={`p-4 rounded-2xl border ${bmiCategory.bg} ${bmiCategory.border}`}>
              <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Category</span>
              <p className={`text-base font-extrabold ${bmiCategory.color}`}>{bmiCategory.label}</p>
            </div>
          </div>

          {/* BMI Ranges Scale */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#26332D]">WHO Standard BMI Spectrum</h4>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className={`p-3 rounded-xl border ${bmi < 18.5 ? 'bg-[#EBF7F1] border-[#DDE7E2] font-bold' : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53]'}`}>
                <span>&lt; 18.5</span>
                <span className="block text-[10px]">Underweight</span>
              </div>
              <div className={`p-3 rounded-xl border ${bmi >= 18.5 && bmi < 25 ? 'bg-[#EBF7F1] border-[#DDE7E2] font-bold text-[#159B65]' : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53]'}`}>
                <span>18.5 – 24.9</span>
                <span className="block text-[10px]">Normal Weight</span>
              </div>
              <div className={`p-3 rounded-xl border ${bmi >= 25 && bmi < 30 ? 'bg-[#EBF7F1] border-[#DDE7E2] font-bold text-[#159B65]' : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53]'}`}>
                <span>25.0 – 29.9</span>
                <span className="block text-[10px]">Overweight</span>
              </div>
              <div className={`p-3 rounded-xl border ${bmi >= 30 ? 'bg-[#EBF7F1] border-[#DDE7E2] font-bold text-[#26332D]' : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53]'}`}>
                <span>30.0+</span>
                <span className="block text-[10px]">Obese</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'bmr' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDE7E2]">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Basal Metabolic Rate</span>
              <h3 className="text-3xl font-black text-[#26332D] mt-1">{bmr} kcal/day</h3>
              <p className="text-xs text-[#4A5B53]">Mifflin-St Jeor Clinical Equation</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/20">
              <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Base Vital Energy</span>
              <p className="text-base font-extrabold text-[#159B65]">Resting Coma Burn</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#4A5B53] leading-relaxed">
            <h4 className="font-bold text-[#26332D] mb-1">What does BMR represent?</h4>
            Your Basal Metabolic Rate is the exact caloric energy your organs (brain, heart, liver, respiratory system) burn at total rest across 24 hours just to keep you alive. You should never consume below your BMR without physician supervision.
          </div>
        </div>
      )}

      {activeTab === 'tdee' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6">
          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-2">Select Your Physical Activity Level</label>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {ACTIVITY_OPTIONS.map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => setActivityLevel(lvl.factor)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    activityLevel === lvl.factor
                      ? 'border-[#159B65] bg-[#EBF7F1] shadow-xs'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] hover:bg-white'
                  }`}
                >
                  <p className={`text-xs font-bold ${activityLevel === lvl.factor ? 'text-[#159B65]' : 'text-[#26332D]'}`}>
                    {lvl.label}
                  </p>
                  <span className="text-[10px] text-[#4A5B53] block mt-1">{lvl.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Results Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-center">
              <span className="text-[10px] text-[#4A5B53] uppercase font-bold">Fat Loss Target (-500 kcal)</span>
              <p className="text-2xl font-black text-[#159B65] mt-1">{calorieTargets.deficit} kcal</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">Est. -0.5 kg fat / week</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/20 text-center">
              <span className="text-[10px] text-[#159B65] uppercase font-bold">Maintenance TDEE</span>
              <p className="text-2xl font-black text-[#159B65] mt-1">{tdee} kcal</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">Maintain current weight</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-center">
              <span className="text-[10px] text-[#4A5B53] uppercase font-bold">Lean Bulk (+300 kcal)</span>
              <p className="text-2xl font-black text-[#159B65] mt-1">{calorieTargets.surplus} kcal</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">Maximum muscle synthesis</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'macros' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6">
          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-2">Select Macronutrient Strategy</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([
                { id: 'high_protein', label: 'High Protein (40C / 35P / 25F)', desc: 'Optimal for muscle retention & satiety' },
                { id: 'balanced', label: 'Balanced (50C / 25P / 25F)', desc: 'WHO athletic dietary standard' },
                { id: 'low_carb', label: 'Low Carb (25C / 40P / 35F)', desc: 'Insulin-sensitive fat burn' },
                { id: 'keto', label: 'Ketogenic (5C / 25P / 70F)', desc: 'Ketosis & high fat adaptation' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMacroSplit(m.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    macroSplit === m.id
                      ? 'border-[#159B65] bg-[#EBF7F1] shadow-xs'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] hover:bg-white'
                  }`}
                >
                  <p className={`text-xs font-bold ${macroSplit === m.id ? 'text-[#159B65]' : 'text-[#26332D]'}`}>
                    {m.label}
                  </p>
                  <span className="text-[10px] text-[#4A5B53] block mt-1">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Macro Breakdown Grams */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-[#EBF7F1] border border-[#DDE7E2] text-center">
              <span className="text-[10px] font-bold text-[#159B65] uppercase">Target Protein</span>
              <p className="text-3xl font-black text-[#159B65] mt-1">{targetProteinGrams}g</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">
                {(targetProteinGrams / weightKg).toFixed(1)}g per kg bodyweight
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#EBF7F1] border border-[#DDE7E2] text-center">
              <span className="text-[10px] font-bold text-[#159B65] uppercase">Target Carbohydrates</span>
              <p className="text-3xl font-black text-[#159B65] mt-1">{targetCarbsGrams}g</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">Glycogen & athletic output</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#EBF7F1] border border-[#DDE7E2] text-center">
              <span className="text-[10px] font-bold text-[#159B65] uppercase">Target Healthy Fats</span>
              <p className="text-3xl font-black text-[#159B65] mt-1">{targetFatGrams}g</p>
              <span className="text-[10px] text-[#4A5B53] block mt-0.5">Endocrine & hormone synthesis</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthCalculatorsPage;
