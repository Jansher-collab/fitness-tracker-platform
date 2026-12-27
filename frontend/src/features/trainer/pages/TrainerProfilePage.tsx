import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { trainerService } from '../../../services/trainerService';
import {
  User,
  Award,
  DollarSign,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Save,
  Plus,
  X,
  Share2,
  FileText,
  MapPin,
  Phone,
  Globe,
  Sparkles,
  RefreshCw,
  Camera,
} from 'lucide-react';

export const TrainerProfilePage: React.FC = () => {
  const { user, setUser } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Profile Form States
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+1 (512) 890-3411');
  const [location, setLocation] = useState('Austin, TX (Available Worldwide)');
  const [experienceYears, setExperienceYears] = useState<number>(8);
  const [hourlyRate, setHourlyRate] = useState<number>(65);

  // Dynamic tags
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [certifications, setCertifications] = useState<string[]>([]);
  const [newCertification, setNewCertification] = useState('');

  // Trainer record doc ID if exists
  const [trainerDocId, setTrainerDocId] = useState<string | undefined>(undefined);

  // Preview Mode
  const [previewTab, setPreviewTab] = useState<'editor' | 'preview'>('editor');

  const trainerId = user?.id || user?._id || '';

  const loadProfileData = useCallback(() => {
    Promise.all([
      trainerService.getProfile(),
      trainerService.getTrainerRecord(trainerId),
    ])
      .then(([userProfile, trainerRecord]) => {
        if (userProfile) {
          setFullName(userProfile.fullName || userProfile.name || '');
          setTitle(userProfile.title || 'CSCS - Strength & Hypertrophy Specialist');
          setDescription(
            userProfile.description ||
              userProfile.metadata?.bio ||
              'Elite Strength & Conditioning coach with extensive experience preparing collegiate athletes and dedicated lifters.'
          );
          setAvatar(userProfile.avatar || 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=200&auto=format&fit=crop&q=80');
          setEmail(userProfile.email || '');
        }

        if (trainerRecord) {
          setTrainerDocId(trainerRecord._id);
          const meta = trainerRecord.metadata || {};
          if (meta.specialties && Array.isArray(meta.specialties)) {
            setSpecialties(meta.specialties);
          } else {
            setSpecialties(['Hypertrophy Periodization', 'Biomechanics & Form', 'Strength Optimization', 'Olympic Lifting']);
          }

          if (meta.certifications && Array.isArray(meta.certifications)) {
            setCertifications(meta.certifications);
          } else {
            setCertifications([
              'CSCS - Certified Strength and Conditioning Specialist (NSCA)',
              'USA Weightlifting Level 2 Advanced Coach',
              'Precision Nutrition Level 1 (Pn1)',
            ]);
          }

          if (meta.experienceYears !== undefined) setExperienceYears(meta.experienceYears);
          if (meta.hourlyRate !== undefined) setHourlyRate(meta.hourlyRate);
          if (meta.phone) setPhone(meta.phone);
          if (meta.location) setLocation(meta.location);
        } else {
          // Defaults if no trainer record yet
          setSpecialties(['Hypertrophy Periodization', 'Biomechanics & Form', 'Strength Optimization', 'Olympic Lifting']);
          setCertifications([
            'CSCS - Certified Strength and Conditioning Specialist (NSCA)',
            'USA Weightlifting Level 2 Advanced Coach',
            'Precision Nutrition Level 1 (Pn1)',
          ]);
        }
      })
      .catch(() => setToast({ type: 'error', message: 'Failed to load trainer profile details.' }))
      .finally(() => setLoading(false));
  }, [trainerId]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Tag management
  const handleAddSpecialty = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newSpecialty.trim()) return;
    if (!specialties.includes(newSpecialty.trim())) {
      setSpecialties([...specialties, newSpecialty.trim()]);
    }
    setNewSpecialty('');
  };

  const handleRemoveSpecialty = (tag: string) => {
    setSpecialties(specialties.filter((s) => s !== tag));
  };

  const handleAddCertification = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newCertification.trim()) return;
    if (!certifications.includes(newCertification.trim())) {
      setCertifications([...certifications, newCertification.trim()]);
    }
    setNewCertification('');
  };

  const handleRemoveCertification = (cert: string) => {
    setCertifications(certifications.filter((c) => c !== cert));
  };

  // Save changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // 1. Update user account
      const updatedUser = await trainerService.updateProfile(trainerId, {
        fullName,
        name: fullName,
        title,
        description,
        avatar,
        metadata: {
          bio: description,
          specialties,
          experienceYears,
          hourlyRate,
          phone,
          location,
        },
      });

      // 2. Update or create trainer profile record
      const trainerRecordPayload = {
        name: fullName,
        title,
        description,
        userId: trainerId,
        trainerId,
        status: 'active',
        metadata: {
          specialties,
          certifications,
          experienceYears,
          hourlyRate,
          phone,
          location,
          verifiedStatus: user?.trainerStatus || 'approved',
          updatedAt: new Date().toISOString(),
        },
      };

      const savedRecord = await trainerService.saveTrainerRecord(trainerRecordPayload, trainerDocId);
      if (savedRecord && savedRecord._id) {
        setTrainerDocId(savedRecord._id);
      }

      // Update auth store with new profile information
      if (updatedUser) {
        setUser(updatedUser);
      }

      setToast({ type: 'success', message: 'Trainer profile saved and published successfully!' });
    } catch {
      setToast({ type: 'error', message: 'Failed to update trainer profile. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  // Export PDF Profile Dossier
  const handleExportDossier = () => {
    const sections = [
      {
        title: 'Professional Overview',
        lines: [
          `Coach: ${fullName}`,
          `Title: ${title}`,
          `Email: ${email}`,
          `Phone: ${phone}`,
          `Location: ${location}`,
          `Experience: ${experienceYears} Years Professional Athletic Coaching`,
          `Hourly Consultation Rate: $${hourlyRate}/hour`,
        ],
      },
      {
        title: 'Coaching Philosophy & Bio',
        lines: [description],
      },
      {
        title: 'Core Specialties',
        lines: specialties.map((s) => s),
      },
      {
        title: 'Accreditations & Certifications',
        lines: certifications.map((c) => c),
      },
    ];

    trainerService.exportToPDF(`${fullName.replace(/\s+/g, '_')}_Coach_Dossier`, sections);
    setToast({ type: 'success', message: 'Profile Dossier exported to PDF!' });
  };

  // Copy Public Booking Link
  const handleCopyLink = () => {
    const link = `${window.location.origin}/user/trainer-booking`;
    navigator.clipboard.writeText(link);
    setToast({ type: 'success', message: 'Public consultation booking link copied to clipboard!' });
  };

  if (loading) {
    return (
      <div className="p-12 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto" />
        <p className="text-xs font-semibold text-[#4A5B53]">Loading trainer profile & credentials...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-[#159B65] text-white border-[#DDE7E2]'
              : 'bg-[#26332D] text-white border-[#DDE7E2]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> Verified Coach Profile
            </span>
            <span className="text-xs text-[#4A5B53]">Publicly Visible to Clients</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
            Trainer Profile & Credentials
          </h1>
          <p className="text-sm text-[#4A5B53] mt-1 max-w-2xl">
            Manage your public bio, certifications, specialties, and consultation pricing seen by prospective clients on the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Tab switch between Editor & Client Preview */}
          <div className="flex p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
            <button
              onClick={() => setPreviewTab('editor')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                previewTab === 'editor'
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
            <button
              onClick={() => setPreviewTab('preview')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                previewTab === 'preview'
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Client View</span>
            </button>
          </div>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DDE7E2] bg-white text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Copy Booking Link</span>
          </button>

          <button
            onClick={handleExportDossier}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DDE7E2] bg-white text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <FileText className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Export Dossier (PDF)</span>
          </button>
        </div>
      </div>

      {previewTab === 'preview' ? (
        /* Client Preview Mode */
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-[#EBF7F1] border border-[#DDE7E2] flex items-center justify-between text-xs text-[#159B65] font-semibold">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              This is an exact interactive preview of how clients see your profile in the Trainer Booking Directory.
            </span>
            <button
              onClick={() => setPreviewTab('editor')}
              className="underline font-bold hover:text-[#159B65]"
            >
              Switch Back to Editor
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm p-8 max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-[#DDE7E2]">
              <img
                src={avatar}
                alt={fullName}
                className="w-28 h-28 rounded-2xl object-cover border-2 border-[#159B65] shadow-md shrink-0"
              />
              <div className="text-center sm:text-left flex-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-2xl font-black text-[#26332D]">{fullName}</h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Certified Coach
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#159B65] mt-1">{title}</p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#4A5B53] mt-2.5">
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-[#159B65]" /> {experienceYears} Years Experience
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-[#159B65]" /> ${hourlyRate} / Hour
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#159B65]" /> {location}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#4A5B53] mb-2">About Coach</h3>
              <p className="text-sm text-[#26332D] leading-relaxed bg-[#F4F8F6] p-4 rounded-xl border border-[#DDE7E2]">
                {description}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#4A5B53] mb-2.5">Specialties & Focus</h3>
              <div className="flex flex-wrap gap-2">
                {specialties.map((spec, i) => (
                  <span
                    key={i}
                    className="px-3.5 py-1.5 rounded-xl bg-[#EBF7F1] border border-[#DDE7E2] text-xs font-bold text-[#159B65]"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#4A5B53] mb-2.5">Certifications & Credentials</h3>
              <div className="space-y-2">
                {certifications.map((cert, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-semibold text-[#26332D]"
                  >
                    <Award className="w-4 h-4 text-[#159B65] shrink-0" />
                    <span>{cert}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Profile Editor Mode */
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Avatar & Basic Information */}
            <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-6">
              <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#159B65]" /> Profile Photo
              </h3>

              <div className="flex flex-col items-center text-center space-y-3">
                <div className="relative group">
                  <img
                    src={avatar}
                    alt={fullName}
                    className="w-32 h-32 rounded-2xl object-cover border-4 border-[#DDE7E2] shadow-md"
                  />
                  <div className="absolute inset-0 bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold cursor-pointer">
                    Change URL
                  </div>
                </div>

                <div className="w-full">
                  <label className="block text-left text-xs font-bold text-[#26332D] mb-1">
                    Photo Image URL
                  </label>
                  <input
                    type="url"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Hourly Consultation Rate ($ USD)
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="20"
                      max="500"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(parseInt(e.target.value) || 0)}
                      required
                      className="w-full pl-9 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>
                  <p className="text-[11px] text-[#4A5B53] mt-1">Recommended market standard: $50 - $120/hr</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Years of Coaching Experience
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(parseInt(e.target.value) || 0)}
                      required
                      className="w-full pl-9 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Location / Base Facility
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      required
                      className="w-full pl-9 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-medium text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-medium text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Columns: Bio, Specialties & Certifications */}
            <div className="lg:col-span-2 space-y-6">
              {/* Identity & Bio Card */}
              <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
                <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
                  <User className="w-4 h-4 text-[#159B65]" /> Professional Bio & Headline
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#26332D] mb-1">
                      Full Legal / Professional Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#26332D] mb-1">
                      Professional Title & Primary Credential
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      placeholder="e.g. CSCS - Strength & Hypertrophy Specialist"
                      className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-semibold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Coaching Philosophy & Athlete Experience (Public Bio)
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    placeholder="Describe your background, training philosophy, who you work best with, and what clients achieve..."
                    className="w-full p-3.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white resize-none"
                  />
                  <p className="text-[11px] text-[#4A5B53] mt-1">
                    This appears prominently on your consultation booking card and trainer directory profile.
                  </p>
                </div>
              </div>

              {/* Specialties Card */}
              <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
                  <h3 className="text-base font-bold text-[#26332D] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#159B65]" /> Coaching Specialties & Target Niches
                  </h3>
                  <span className="text-xs text-[#4A5B53]">{specialties.length} tags listed</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {specialties.map((spec) => (
                    <span
                      key={spec}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF7F1] border border-[#DDE7E2] text-xs font-bold text-[#159B65]"
                    >
                      {spec}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(spec)}
                        className="text-[#159B65] hover:text-[#26332D] ml-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSpecialty();
                      }
                    }}
                    placeholder="Add specialty (e.g. Kettlebell Mastery, Fat Loss, Powerlifting)..."
                    className="flex-1 px-3.5 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddSpecialty}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2] text-xs font-bold hover:bg-[#EBF7F1] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Certifications Card */}
              <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
                  <h3 className="text-base font-bold text-[#26332D] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#159B65]" /> Professional Certifications & Diplomas
                  </h3>
                  <span className="text-xs text-[#4A5B53]">{certifications.length} credentials</span>
                </div>

                <div className="space-y-2">
                  {certifications.map((cert) => (
                    <div
                      key={cert}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-semibold text-[#26332D]"
                    >
                      <div className="flex items-center gap-2.5">
                        <Award className="w-4 h-4 text-[#159B65] shrink-0" />
                        <span>{cert}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCertification(cert)}
                        className="text-[#4A5B53] hover:text-[#26332D] p-1 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCertification}
                    onChange={(e) => setNewCertification(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCertification();
                      }
                    }}
                    placeholder="Add certification (e.g. NASM-CPT, USAW Level 1, CSCS)..."
                    className="flex-1 px-3.5 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCertification}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2] text-xs font-bold hover:bg-[#EBF7F1] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Actions Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DDE7E2] shadow-md flex items-center justify-between">
            <div className="text-xs text-[#4A5B53]">
              Changes will immediately update your public consultation card and user booking schedule.
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={loadProfileData}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6] transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default TrainerProfilePage;
