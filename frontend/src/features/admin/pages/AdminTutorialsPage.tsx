import React, { useState } from 'react';
import { CheckCircle2, ClipboardList, Loader2, Plus, Video, X } from 'lucide-react';
import TutorialLibrary from '../../tutorials/components/TutorialLibrary';
import {
  tutorialsService,
  TutorialAudience,
  TutorialRecord,
  TutorialStatus,
  TutorialWritePayload,
  tutorialId,
} from '../../../services/tutorialsService';
import { getErrorMessage } from '../../../utils/errorMessage';

type FormState = {
  title: string;
  description: string;
  category: string;
  videoUrl: string;
  audience: TutorialAudience;
  status: TutorialStatus;
};

const emptyForm = (audience: TutorialAudience): FormState => ({
  title: '',
  description: '',
  category: '',
  videoUrl: '',
  audience,
  status: audience === 'public' ? 'published' : 'approved',
});

const statusOptions = (audience: TutorialAudience): TutorialStatus[] =>
  audience === 'public' ? ['published', 'unpublished'] : ['approved', 'pending', 'rejected'];

const toForm = (tutorial: TutorialRecord): FormState => ({
  title: tutorial.title || '',
  description: tutorial.description || '',
  category: tutorial.category || '',
  // sourceUrl holds the original link; videoId remains the validated embed key.
  videoUrl: tutorial.sourceUrl || tutorial.videoId || '',
  audience: tutorial.audience,
  status: tutorial.status,
});

const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export const AdminTutorialsPage: React.FC = () => {
  const [audience, setAudience] = useState<TutorialAudience>('public');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm('public'));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [rejecting, setRejecting] = useState<TutorialRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(audience));
    setFeedback(null);
    setShowForm(true);
  };

  const openEdit = (tutorial: TutorialRecord) => {
    setEditingId(tutorialId(tutorial));
    setForm(toForm(tutorial));
    setFeedback(null);
    setShowForm(true);
  };

  const changeForm = (key: keyof FormState, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value } as FormState;
      if (key === 'audience') {
        const nextAudience = value as TutorialAudience;
        next.status = nextAudience === 'public' ? 'published' : 'approved';
        next.category = '';
      }
      return next;
    });
    setFeedback(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.title.trim().length < 3 || form.category.trim().length < 2 || !form.videoUrl.trim()) {
      setFeedback({ type: 'error', message: 'Title, category and a YouTube link are required.' });
      return;
    }

    const payload: TutorialWritePayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      videoUrl: form.videoUrl.trim(),
      audience: form.audience,
      status: form.status,
    };

    setSaving(true);
    setFeedback(null);
    try {
      if (editingId) {
        await tutorialsService.update(editingId, payload);
        setFeedback({ type: 'success', message: 'Tutorial updated successfully.' });
      } else {
        await tutorialsService.create(payload);
        setFeedback({
          type: 'success',
          message: form.audience === 'public'
            ? `Public tutorial ${form.status === 'published' ? 'published' : 'saved as unpublished'}.`
            : 'Fitness tutorial added directly with the selected status.',
        });
      }
      setAudience(form.audience);
      setShowForm(false);
      setEditingId(null);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'The tutorial could not be saved.') });
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (tutorial: TutorialRecord) => {
    const id = tutorialId(tutorial);
    if (!id) return;
    try {
      await tutorialsService.update(id, {
        title: tutorial.title,
        description: tutorial.description,
        category: tutorial.category,
        videoUrl: tutorial.sourceUrl || tutorial.videoId,
        audience: 'public',
        status: tutorial.status === 'published' ? 'unpublished' : 'published',
      });
      setFeedback({
        type: 'success',
        message: tutorial.status === 'published' ? 'Tutorial unpublished.' : 'Tutorial published.',
      });
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'The visibility change could not be saved.') });
    }
  };

  const approve = async (tutorial: TutorialRecord) => {
    const id = tutorialId(tutorial);
    if (!id) return;
    try {
      await tutorialsService.review(id, 'approve');
      setFeedback({ type: 'success', message: 'Video approved and now visible to members.' });
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'The video could not be approved.') });
    }
  };

  const confirmReject = async () => {
    if (!rejecting) return;
    const id = tutorialId(rejecting);
    if (!id) return;
    setSaving(true);
    try {
      await tutorialsService.review(id, 'reject', rejectionReason.trim());
      setFeedback({ type: 'success', message: 'Submission rejected. The trainer can see the review note.' });
      setRejecting(null);
      setRejectionReason('');
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'The video could not be rejected.') });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tutorial: TutorialRecord) => {
    const id = tutorialId(tutorial);
    if (!id || !window.confirm(`Delete "${tutorial.title}"? This cannot be undone.`)) return;
    try {
      await tutorialsService.remove(id);
      setFeedback({ type: 'success', message: 'Tutorial deleted.' });
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'The tutorial could not be deleted.') });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF7F1] px-3 py-1 text-xs font-bold text-[#159B65]">
              <ClipboardList className="h-3.5 w-3.5" />
              Admin control
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#26332D] sm:text-3xl">Tutorial Management</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5B53]">
              Publish public how-to guides and review trainer-submitted fitness videos. Only published
              public tutorials and approved fitness videos are visible to the appropriate users.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#159B65] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#118052]"
          >
            <Plus className="h-4 w-4" /> Add tutorial
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-[#DDE7E2] pt-5">
          {(['public', 'fitness'] as TutorialAudience[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setAudience(option);
                setRefreshKey((key) => key + 1);
              }}
              aria-pressed={audience === option}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                audience === option
                  ? 'bg-[#159B65] text-white shadow-sm'
                  : 'bg-[#F4F8F6] text-[#4A5B53] hover:bg-[#EBF7F1]'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              {option === 'public' ? 'Public tutorials' : 'Fitness submissions'}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-[#159B65]/25 bg-[#EBF7F1] text-[#159B65]'
              : 'border-[#B42318]/20 bg-[#FDF0F0] text-[#B42318]'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />}
          {feedback.message}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={save}
          className="rounded-3xl border border-[#159B65]/25 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#26332D]">
              {editingId ? 'Edit tutorial' : 'Add a new tutorial'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-[#4A5B53] hover:bg-[#F4F8F6]"
              aria-label="Close tutorial form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Audience
              </span>
              <select
                value={form.audience}
                disabled={Boolean(editingId)}
                onChange={(event) => changeForm('audience', event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] disabled:opacity-60"
              >
                <option value="public">Public website</option>
                <option value="fitness">User dashboard (fitness)</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Status
              </span>
              <select
                value={form.status}
                onChange={(event) => changeForm('status', event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
              >
                {statusOptions(form.audience).map((option) => (
                  <option key={option} value={option}>{titleCase(option)}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Title
              </span>
              <input
                value={form.title}
                onChange={(event) => changeForm('title', event.target.value)}
                maxLength={160}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Category
              </span>
              <input
                value={form.category}
                onChange={(event) => changeForm('category', event.target.value)}
                list="admin-tutorial-categories"
                maxLength={80}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
              />
              <datalist id="admin-tutorial-categories">
                {(form.audience === 'public'
                  ? ['Getting Started', 'Registration', 'Login & Security', 'Forms & Tracking', 'Dashboards', 'Workouts', 'Nutrition', 'Bookings']
                  : ['Exercise Demonstration', 'Workout Guidance', 'Diet & Nutrition', 'Mobility & Recovery', 'Trainer Tips']
                ).map((option) => <option key={option} value={option} />)}
              </datalist>
            </label>

            <label className="block md:col-span-2">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                YouTube link or embed URL
              </span>
              <input
                type="url"
                value={form.videoUrl}
                onChange={(event) => changeForm('videoUrl', event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
              />
            </label>

            <label className="block md:col-span-2">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Description <span className="font-medium normal-case tracking-normal">(optional)</span>
              </span>
              <textarea
                value={form.description}
                onChange={(event) => changeForm('description', event.target.value)}
                rows={3}
                maxLength={2000}
                className="w-full resize-y rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#159B65] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#118052] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? 'Save changes' : 'Save tutorial'}
          </button>
        </form>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#26332D]/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E2] bg-white p-6 shadow-xl">
            <h2 className="text-base font-extrabold text-[#26332D]">Reject submission</h2>
            <p className="mt-1 text-xs text-[#4A5B53]">
              Add an optional note explaining what the trainer should change.
            </p>
            <textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Review note (optional)"
              className="mt-4 w-full resize-y rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D]"
            />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => { setRejecting(null); setRejectionReason(''); }}
                className="rounded-xl border border-[#DDE7E2] px-4 py-2 text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmReject}
                disabled={saving}
                className="rounded-xl bg-[#B42318] px-4 py-2 text-xs font-bold text-white hover:bg-[#991B1B] disabled:opacity-50"
              >
                {saving ? 'Rejecting...' : 'Reject video'}
              </button>
            </div>
          </div>
        </div>
      )}

      <TutorialLibrary
        audience={audience}
        mode="admin"
        refreshKey={refreshKey}
        emptyMessage={audience === 'public'
          ? 'No public tutorials have been added yet.'
          : 'No fitness submissions are available.'}
        onEdit={openEdit}
        onDelete={remove}
        onTogglePublish={togglePublish}
        onReview={(tutorial, decision) => {
          if (decision === 'approve') {
            void approve(tutorial);
          } else {
            setRejecting(tutorial);
            setRejectionReason('');
          }
        }}
      />
    </div>
  );
};

export default AdminTutorialsPage;
