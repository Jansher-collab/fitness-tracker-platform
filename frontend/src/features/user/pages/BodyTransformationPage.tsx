import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { useAuthStore } from '../../../store/authStore';
import {
  Image as ImageIcon,
  Plus,
  Shield,
  Lock,
  ArrowRight,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Trash2,
  X,
  Upload,
  Save,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  finiteNumber,
  localDateKey,
  roundTo,
  userDataService,
  type GenericRecord,
} from '../../../services/userDataService';

interface MilestonePhoto {
  id: string;
  milestone: string;
  date: string;
  weight: number;
  waist: number;
  bodyFat: number;
  imageUrl: string;
  notes: string;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function normalizeMilestone(record: GenericRecord): MilestonePhoto {
  const metadata = record.metadata || {};
  return {
    id: String(record._id || record.id || ''),
    milestone: String(metadata.milestone || record.title || 'Transformation milestone'),
    date: String(metadata.date || '').slice(0, 10),
    weight: finiteNumber(metadata.weight, 0),
    waist: finiteNumber(metadata.waist ?? metadata.waistCm, 0),
    bodyFat: finiteNumber(metadata.bodyFat ?? metadata.bodyFatPercentage, 0),
    imageUrl: String(metadata.imageUrl || ''),
    notes: String(metadata.notes || ''),
  };
}

function isTransformation(record: GenericRecord): boolean {
  return Boolean(record.metadata?.recordType === 'transformation' && record.metadata?.imageUrl);
}

function dayValue(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year || 1970, (month || 1) - 1, day || 1);
}

function errorMessage(error: unknown, fallback: string): string {
  const details = error as { response?: { data?: { message?: string } } } | null | undefined;
  return details?.response?.data?.message || fallback;
}

async function fetchMilestoneData(saved: { beforeId?: string; afterId?: string }): Promise<{
  milestones: MilestonePhoto[];
  beforeId: string;
  afterId: string;
}> {
  const records = await userDataService.getProgressRecords('transformation');
  const sorted = records
    .filter(isTransformation)
    .map(normalizeMilestone)
    .filter((item) => item.id && item.imageUrl)
    .sort((a, b) => a.date.localeCompare(b.date));
  const fallbackBefore = sorted[0]?.id || '';
  const fallbackAfter = sorted[sorted.length - 1]?.id || '';
  return {
    milestones: sorted,
    beforeId: sorted.some((item) => item.id === saved.beforeId) ? (saved.beforeId ?? fallbackBefore) : fallbackBefore,
    afterId: sorted.some((item) => item.id === saved.afterId) ? (saved.afterId ?? fallbackAfter) : fallbackAfter,
  };
}

export const BodyTransformationPage: React.FC = () => {
  const { addNotification } = useNotificationStore();
  const user = useAuthStore((state) => state.user);

  const [modalOpen, setModalOpen] = useState(false);
  const [milestones, setMilestones] = useState<MilestonePhoto[]>([]);
  const [beforeId, setBeforeId] = useState('');
  const [afterId, setAfterId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const objectUrlsRef = useRef<string[]>([]);

  const [milestoneTag, setMilestoneTag] = useState('');
  const [date, setDate] = useState(localDateKey());
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const timeout = window.setTimeout(() => setPreviewUrl(objectUrl), 0);
    return () => {
      window.clearTimeout(timeout);
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const savedComparison = user?.metadata?.settings?.transformationComparison;

  const loadMilestones = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMilestoneData(savedComparison || {});
      setMilestones(data.milestones);
      setBeforeId(data.beforeId);
      setAfterId(data.afterId);
    } catch (loadError) {
      setError(errorMessage(loadError, 'Transformation milestones could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [savedComparison]);

  useEffect(() => {
    let active = true;
    fetchMilestoneData(savedComparison || {})
      .then((data) => {
        if (!active) return;
        setMilestones(data.milestones);
        setBeforeId(data.beforeId);
        setAfterId(data.afterId);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(errorMessage(loadError, 'Transformation milestones could not be loaded.'));
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [savedComparison]);

  useEffect(() => {
    const privateUrls = [...new Set(milestones.map((item) => item.imageUrl).filter((url) => url.startsWith('/api/v1/uploads/')))];
    privateUrls.forEach((url) => {
      if (imageUrls[url]) return;
      void userDataService
        .loadPrivateImage(url)
        .then((objectUrl) => {
          objectUrlsRef.current.push(objectUrl);
          setImageUrls((current) => ({ ...current, [url]: objectUrl }));
        })
        .catch(() => {
          setImageUrls((current) => ({ ...current, [url]: '' }));
        });
    });
  }, [milestones, imageUrls]);

  const beforePhoto = useMemo(
    () => milestones.find((item) => item.id === beforeId) || milestones[0],
    [milestones, beforeId]
  );
  const afterPhoto = useMemo(
    () => milestones.find((item) => item.id === afterId) || milestones[milestones.length - 1],
    [milestones, afterId]
  );

  const deltas = useMemo(() => {
    if (!beforePhoto || !afterPhoto) return null;
    return {
      weight: roundTo(afterPhoto.weight - beforePhoto.weight, 1),
      waist: roundTo(afterPhoto.waist - beforePhoto.waist, 1),
      bodyFat: roundTo(afterPhoto.bodyFat - beforePhoto.bodyFat, 1),
      days: Math.max(0, Math.round((dayValue(afterPhoto.date) - dayValue(beforePhoto.date)) / 86_400_000)),
    };
  }, [beforePhoto, afterPhoto]);

  const openModal = () => {
    setMilestoneTag('');
    setDate(localDateKey());
    setWeight('');
    setWaist('');
    setBodyFat('');
    setNotes('');
    setFile(null);
    setPreviewUrl('');
    setUploadProgress(0);
    setModalOpen(true);
  };

  const persistComparison = async (nextBefore: string, nextAfter: string) => {
    if (!user?.id) return;
    try {
      await userDataService.saveSettingsBundle(user.id, {}, {
        transformationComparison: { beforeId: nextBefore, afterId: nextAfter },
      });
    } catch (saveError) {
      addNotification({
        type: 'error',
        message: errorMessage(saveError, 'The comparison selection could not be saved.'),
      });
    }
  };

  const handleSelectBefore = (id: string) => {
    setBeforeId(id);
    void persistComparison(id, afterId);
  };

  const handleSelectAfter = (id: string) => {
    setAfterId(id);
    void persistComparison(beforeId, id);
  };

  const handleSaveMilestone = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      addNotification({ type: 'error', message: 'Choose a photo to upload.' });
      return;
    }
    if (!IMAGE_TYPES.includes(file.type)) {
      addNotification({ type: 'error', message: 'Only JPG, PNG, WEBP or GIF images are allowed.' });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      addNotification({ type: 'error', message: 'The image must be 10 MB or smaller.' });
      return;
    }

    setSaving(true);
    setUploadProgress(0);
    try {
      const imageUrl = await userDataService.uploadPrivateImage(file, setUploadProgress);
      const created = await userDataService.createProgressRecord({
        name: 'Transformation milestone',
        title: milestoneTag.trim(),
        description: 'Private physique transformation milestone',
        status: 'active',
        metadata: {
          recordType: 'transformation',
          milestone: milestoneTag.trim(),
          date,
          weight: Number(weight),
          waist: Number(waist),
          bodyFat: Number(bodyFat) || undefined,
          notes: notes.trim(),
          imageUrl,
        },
      });
      addNotification({ type: 'success', message: 'Transformation milestone saved privately.' });
      setModalOpen(false);
      await loadMilestones();
      if (!beforeId && created?._id) {
        await persistComparison(String(created._id), String(created._id));
      }
    } catch (saveError) {
      addNotification({
        type: 'error',
        message: errorMessage(saveError, 'The milestone could not be saved.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteMilestone = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userDataService.deleteProgressRecord(deleteTarget.id);
      addNotification({ type: 'success', message: 'Milestone deleted.' });
      setDeleteTarget(null);
      await loadMilestones();
    } catch (deleteError) {
      addNotification({
        type: 'error',
        message: errorMessage(deleteError, 'The milestone could not be deleted.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const imageSource = (url: string) =>
    imageUrls[url] || (url.startsWith('/api/v1/uploads/') ? '' : url);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Visual Milestones
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Body Transformation Timeline</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Compare your own uploaded progress photos with saved biometric measurements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadMilestones()}
            title="Reload milestones"
            className="p-3 rounded-2xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={openModal}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65]"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Transformation Photo</span>
          </button>
        </div>
      </div>

      <div className="bg-[#EBF7F1]/70 border border-[#DDE7E2] rounded-3xl p-5 flex items-start gap-3.5 shadow-sm">
        <Shield className="w-5 h-5 text-[#159B65] shrink-0 mt-0.5" />
        <div className="text-xs text-[#4A5B53] leading-relaxed">
          <strong className="block text-sm font-bold text-[#159B65] mb-0.5 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Private photo storage
          </strong>
          Uploaded photos are stored outside the public uploads folder and served only to your authenticated account. No sample or hard-coded photos are shown.
        </div>
      </div>

      {error && (
        <div className="bg-white border border-[#DDE7E2] text-[#26332D] rounded-2xl p-4 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</span>
          <button onClick={() => void loadMilestones()} className="text-xs font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          Loading your private milestonesâ€¦
        </div>
      ) : milestones.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          No transformation milestones yet. Upload your first private before/after photo.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6 min-w-0">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#DDE7E2]">
              <div>
                <h2 className="text-lg font-bold text-[#26332D]">Side-by-Side Comparison</h2>
                <p className="text-xs text-[#4A5B53]">Your selection is saved to your account.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#4A5B53]">Compare:</span>
                <select
                  value={beforeId}
                  onChange={(event) => handleSelectBefore(event.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] font-bold max-w-full"
                >
                  {milestones.map((item) => (
                    <option key={item.id} value={item.id}>Before: {item.milestone}</option>
                  ))}
                </select>
                <ArrowRight className="w-3.5 h-3.5 text-[#4A5B53]" />
                <select
                  value={afterId}
                  onChange={(event) => handleSelectAfter(event.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] font-bold max-w-full"
                >
                  {milestones.map((item) => (
                    <option key={item.id} value={item.id}>After: {item.milestone}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { label: 'Before', item: beforePhoto, tone: 'text-[#4A5B53]', badge: 'bg-[#F4F8F6]' },
                { label: 'After', item: afterPhoto, tone: 'text-[#159B65]', badge: 'bg-[#EBF7F1]' },
              ].map(({ label, item, tone, badge }) => (
                <div className="space-y-3 min-w-0" key={label}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${badge} ${tone}`}>
                      {label}: {item?.milestone || 'â€”'}
                    </span>
                    <span className="text-xs text-[#4A5B53] flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {item?.date || 'â€”'}
                    </span>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-[#DDE7E2] bg-[#F4F8F6] aspect-[4/5] relative">
                    {item && imageSource(item.imageUrl) ? (
                      <img
                        src={imageSource(item.imageUrl)}
                        alt={`${label} ${item.milestone}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#4A5B53]">
                        Image unavailable
                      </div>
                    )}
                    {item && (
                      <div className="absolute bottom-3 left-3 bg-[#26332D]/80 backdrop-blur-md px-3 py-1.5 rounded-xl text-white text-xs font-bold">
                        {item.weight} kg â€¢ {item.waist} cm â€¢ {item.bodyFat || 'â€”'}% BF
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#DDE7E2] text-center">
              <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Weight Delta</span>
                <span className="text-lg font-black text-[#159B65] mt-1 block">
                  {deltas ? `${deltas.weight > 0 ? '+' : ''}${deltas.weight} kg` : 'â€”'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Waist Delta</span>
                <span className="text-lg font-black text-[#159B65] mt-1 block">
                  {deltas ? `${deltas.waist > 0 ? '+' : ''}${deltas.waist} cm` : 'â€”'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Body-Fat Delta</span>
                <span className="text-lg font-black text-[#159B65] mt-1 block">
                  {deltas ? `${deltas.bodyFat > 0 ? '+' : ''}${deltas.bodyFat} pts` : 'â€”'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] uppercase block font-bold">Elapsed Days</span>
                <span className="text-lg font-black text-[#26332D] mt-1 block flex items-center justify-center gap-1">
                  {deltas ? (
                    <>
                      {deltas.days}
                      {deltas.days > 0 ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                    </>
                  ) : 'â€”'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#26332D]">Transformation Timeline Archive</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {milestones.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex flex-col justify-between">
                  <div>
                    {imageSource(item.imageUrl) ? (
                      <img src={imageSource(item.imageUrl)} alt={item.milestone} className="w-full h-44 rounded-xl object-cover border border-[#DDE7E2] mb-3" />
                    ) : (
                      <div className="w-full h-44 rounded-xl border border-[#DDE7E2] mb-3 flex items-center justify-center text-xs text-[#4A5B53]">
                        Image unavailable
                      </div>
                    )}
                    <h3 className="text-sm font-bold text-[#26332D]">{item.milestone}</h3>
                    <p className="text-[11px] text-[#4A5B53] mt-0.5">{item.date}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#159B65] mt-2">
                      <span>{item.weight} kg</span><span>â€¢</span>
                      <span>{item.waist} cm waist</span><span>â€¢</span>
                      <span>{item.bodyFat || 'â€”'}% BF</span>
                    </div>
                    <p className="text-[11px] text-[#4A5B53] mt-2 line-clamp-2 leading-relaxed">{item.notes || 'â€”'}</p>
                  </div>
                  <button
                    onClick={() => setDeleteTarget({ id: item.id, label: item.milestone })}
                    className="mt-3 self-end p-1.5 text-[#26332D] hover:text-[#26332D] rounded-lg hover:bg-white transition-colors"
                    title="Delete milestone"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D]">Add Transformation Milestone</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Milestone Tag</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Day 90, 3-Month Checkpoint"
                  value={milestoneTag}
                  onChange={(event) => setMilestoneTag(event.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Date</label>
                  <input
                    type="date"
                    required
                    max={localDateKey()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={weight}
                    onChange={(event) => setWeight(event.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={waist}
                    onChange={(event) => setWaist(event.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Body Fat (%) â€” optional</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={bodyFat}
                  onChange={(event) => setBodyFat(event.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Progress Photo</label>
                <label className="flex items-center justify-center gap-2 w-full px-3 py-3 rounded-xl border border-dashed border-[#159B65] bg-[#F4F8F6] text-xs font-bold text-[#159B65] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {file ? file.name : 'Choose JPG, PNG, WEBP or GIF (max 10 MB)'}
                  <input
                    type="file"
                    accept={IMAGE_TYPES.join(',')}
                    className="hidden"
                    onChange={(event) => {
                      setFile(event.target.files?.[0] || null);
                      setPreviewUrl('');
                    }}
                  />
                </label>
                {previewUrl && <img src={previewUrl} alt="Upload preview" className="mt-2 w-full h-32 object-cover rounded-xl border border-[#DDE7E2]" />}
                {saving && (
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#F4F8F6] overflow-hidden">
                    <div className="h-full bg-[#159B65] transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Progress Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Lighting, posture, how your strength felt..."
                  className="w-full text-xs p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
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
                  className="px-5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] disabled:opacity-60 flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Uploadingâ€¦' : 'Save Milestone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete transformation milestone?"
        description={`â€œ${deleteTarget?.label || 'This milestone'}â€ and its saved photo reference will be permanently removed.`}
        tone="danger"
        confirmLabel="Delete Milestone"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteMilestone}
      />
    </div>
  );
};

export default BodyTransformationPage;
