import React, { useState } from 'react';
import { CheckCircle2, Clock3, Loader2, Plus, Video } from 'lucide-react';
import TutorialLibrary from '../../tutorials/components/TutorialLibrary';
import { tutorialsService, TutorialRecord } from '../../../services/tutorialsService';
import { getErrorMessage } from '../../../utils/errorMessage';

const CATEGORIES = [
  'Exercise Demonstration',
  'Workout Guidance',
  'Diet & Nutrition',
  'Mobility & Recovery',
  'Trainer Tips',
];

interface FormState {
  title: string;
  description: string;
  category: string;
  videoUrl: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  category: CATEGORIES[0],
  videoUrl: '',
};

export const TrainerTutorialsPage: React.FC = () => {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const update = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.title.trim().length < 3 || !form.category.trim() || !form.videoUrl.trim()) {
      setFeedback({ type: 'error', message: 'Add a title, category and YouTube link before submitting.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const created: TutorialRecord = await tutorialsService.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        videoUrl: form.videoUrl.trim(),
        audience: 'fitness',
      });
      setFeedback({
        type: 'success',
        message: `"${created.title}" was submitted and is pending admin approval.`,
      });
      setForm(EMPTY_FORM);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(err, 'The video submission could not be saved.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF7F1] px-3 py-1 text-xs font-bold text-[#159B65]">
          <Video className="h-3.5 w-3.5" />
          Share your expertise
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#26332D] sm:text-3xl">Submit Fitness Tutorials</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5B53]">
          Add exercise demonstrations, coaching guidance or nutrition videos. Every submission starts as
          <span className="mx-1 inline-flex items-center gap-1 rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[11px] font-bold text-[#9A6B00]">
            <Clock3 className="h-3 w-3" /> PENDING
          </span>
          and becomes visible to members only after admin approval.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm sm:p-8"
      >
        <h2 className="text-base font-extrabold text-[#26332D]">New video submission</h2>
        <p className="mt-1 text-xs text-[#4A5B53]">
          Paste a standard YouTube link, youtu.be link, shorts/live link or embed URL. Videos are embedded
          from YouTube; no video files are uploaded or stored.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              Video title
            </span>
            <input
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              maxLength={160}
              placeholder="e.g. Goblet squat technique breakdown"
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              Category
            </span>
            <select
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              YouTube link or embed URL
            </span>
            <input
              type="url"
              value={form.videoUrl}
              onChange={(event) => update('videoUrl', event.target.value)}
              placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              Description <span className="font-medium normal-case tracking-normal">(optional)</span>
            </span>
            <textarea
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="What will members learn from this video?"
              className="w-full resize-y rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
            />
          </label>
        </div>

        {feedback && (
          <p
            className={`mt-4 rounded-xl px-3 py-2 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'bg-[#EBF7F1] text-[#159B65]'
                : 'bg-[#FDF0F0] text-[#B42318]'
            }`}
            role="status"
          >
            {feedback.type === 'success' && <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />}
            {feedback.message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#159B65] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#118052] disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {saving ? 'Submitting...' : 'Submit for approval'}
        </button>
      </form>

      <div>
        <h2 className="mb-3 text-base font-extrabold text-[#26332D]">Your submissions</h2>
        <TutorialLibrary
          audience="fitness"
          mode="trainer"
          refreshKey={refreshKey}
          emptyMessage="You have not submitted any fitness videos yet."
        />
      </div>
    </div>
  );
};

export default TrainerTutorialsPage;
