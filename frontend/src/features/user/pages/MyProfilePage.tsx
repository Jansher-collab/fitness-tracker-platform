import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { userService } from '../../../services/userService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Scale,
  Ruler,
  Check,
  Save,
  Camera,
  ShieldCheck,
  AlertCircle,
  Upload,
  X,
} from 'lucide-react';

const FITNESS_GOALS_OPTIONS = [
  'Weight Loss',
  'Muscle Building',
  'Endurance',
  'Strength Training',
  'Flexibility & Mobility',
  'Healthy Aging',
  'Cardiovascular Health',
];

const errorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as { response?: { data?: { message?: string } }; message?: string };
    return candidate.response?.data?.message || candidate.message || fallback;
  }
  return fallback;
};

export const MyProfilePage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [email] = useState(user?.email || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
  );
  const [height, setHeight] = useState(user?.height ? String(user.height) : '');
  const [weight, setWeight] = useState(user?.weight ? String(user.weight) : '');
  const [fitnessLevel, setFitnessLevel] = useState(user?.fitnessLevel || '');
  const [selectedGoals, setSelectedGoals] = useState<string[]>(user?.fitnessGoals || []);
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [bio, setBio] = useState(user?.metadata?.bio || '');
  const [phone, setPhone] = useState(user?.metadata?.phone || '');
  const [city, setCity] = useState(user?.metadata?.city || '');

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Hydrate from the authoritative account record, then sync on any store refresh.
  useEffect(() => {
    let active = true;
    userService
      .getCurrentProfile()
      .then((profile) => {
        if (active && profile) setUser(profile);
      })
      .catch((err: unknown) => {
        if (active) {
          setStatusMessage({
            type: 'error',
            text: getErrorMessage(err, 'Could not load your profile from the server.'),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [setUser]);

  // Re-sync the form when the logged-in user record changes (adjust state during render).
  const [previousUser, setPreviousUser] = useState(user);
  if (user !== previousUser) {
    setPreviousUser(user);
    if (user) {
      setFullName(user.fullName || user.name || '');
      setGender(user.gender || '');
      setDateOfBirth(user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '');
      setHeight(user.height ? String(user.height) : '');
      setWeight(user.weight ? String(user.weight) : '');
      setFitnessLevel(user.fitnessLevel || '');
      setSelectedGoals(user.fitnessGoals || []);
      setAvatar(user.avatar || '');
      setBio(user.metadata?.bio || '');
      setPhone(user.metadata?.phone || '');
      setCity(user.metadata?.city || '');
    }
  }

  const toggleGoal = (goal: string) => {
    if (selectedGoals.includes(goal)) {
      if (selectedGoals.length > 1) {
        setSelectedGoals(selectedGoals.filter((g) => g !== goal));
      }
    } else {
      setSelectedGoals([...selectedGoals, goal]);
    }
  };

  useEffect(() => {
    return () => {
      if (uploadPreview) URL.revokeObjectURL(uploadPreview);
    };
  }, [uploadPreview]);

  const pickAvatar = (file?: File | null) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setAvatarError('Choose a JPG, PNG, WEBP or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Avatar images must be 5 MB or smaller.');
      return;
    }
    setAvatarError(null);
    setSelectedFile(file);
    setUploadPreview(URL.createObjectURL(file));
    setUploadProgress(0);
  };

  const handleAvatarUpload = async () => {
    const userId = user?.id || user?._id;
    if (!userId || !selectedFile) return;
    setUploading(true);
    setUploadProgress(0);
    setAvatarError(null);
    try {
      const updatedUser = await userService.uploadAvatar(userId, selectedFile, setUploadProgress);
      if (!updatedUser?.avatar) throw new Error('The upload did not return a saved image.');
      setAvatar(updatedUser.avatar);
      setUser(updatedUser);
      setSelectedFile(null);
      setUploadPreview(null);
      setStatusMessage({ type: 'success', text: 'Profile photo uploaded and saved.' });
      addNotification({ type: 'success', message: 'Your profile photo has been updated.' });
    } catch (err: unknown) {
      const msg = errorMessage(err, 'The avatar could not be uploaded.');
      setAvatarError(msg);
      addNotification({ type: 'error', message: msg });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = user?.id || user?._id;
    if (!userId) {
      setStatusMessage({ type: 'error', text: 'Your account session is unavailable. Please sign in again.' });
      return;
    }
    setSaving(true);
    setStatusMessage(null);

    try {
      const payload = {
        fullName: fullName.trim(),
        name: fullName.trim(),
        gender,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
        ...(height ? { height: Number(height) } : {}),
        ...(weight ? { weight: Number(weight) } : {}),
        fitnessLevel,
        fitnessGoals: selectedGoals,
        avatar,
        metadata: {
          bio,
          phone,
          city,
        },
      };

      const updatedUser = await userService.updateProfile(userId, payload);
      if (!updatedUser) {
        throw new Error('The server did not return the updated profile.');
      }
      setUser(updatedUser);

      setStatusMessage({ type: 'success', text: 'Profile updated successfully!' });
      addNotification({ type: 'success', message: 'Your profile details have been saved.' });
    } catch (err: unknown) {
      const msg = errorMessage(err, 'Failed to update profile.');
      setStatusMessage({ type: 'error', text: msg });
      addNotification({ type: 'error', message: msg });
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
            Account Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">My Profile</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Manage your personal biometric information, fitness level, goals and profile avatar.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EBF7F1] border border-[#DDE7E2] text-xs font-semibold text-[#159B65]">
          <ShieldCheck className="w-4 h-4 text-[#159B65]" />
          <span>Email Verified</span>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold ${
            statusMessage.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
              : 'bg-[#EBF7F1] text-[#26332D] border border-[#DDE7E2]'
          }`}
        >
          {statusMessage.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Avatar Section */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <h2 className="text-base font-bold text-[#26332D] mb-4">Profile Avatar</h2>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative group">
              {uploadPreview || avatar ? (
                <img
                  src={uploadPreview || avatar}
                  alt="Profile Avatar"
                  className="w-24 h-24 rounded-full object-cover border-4 border-[#EBF7F1] shadow-md"
                />
              ) : (
                <div className="w-24 h-24 rounded-full border-4 border-[#EBF7F1] shadow-md bg-[#EBF7F1] flex items-center justify-center text-2xl font-bold text-[#159B65]">
                  {(fullName || email || '?').trim().charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  pickAvatar(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs font-bold text-[#26332D]"
                >
                  <Upload className="w-4 h-4 text-[#159B65]" /> Choose photo
                </button>
                {selectedFile && (
                  <>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => void handleAvatarUpload()}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                    >
                      {uploading ? `Uploading ${uploadProgress}%` : 'Upload & Save'}
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => {
                        setSelectedFile(null);
                        setUploadPreview(null);
                        setAvatarError(null);
                      }}
                      className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53]"
                      title="Cancel photo selection"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
              {uploading && (
                <div className="w-full bg-[#F4F8F6] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#159B65] h-full transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
              {avatarError && (
                <p className="text-[11px] font-semibold text-[#26332D] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-[#159B65]" /> {avatarError}
                </p>
              )}
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Or use an image URL</label>
                <input
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
              <p className="text-[11px] text-[#4A5B53]">
                Uploaded images are stored on the server and saved to your account. Leave empty to show initials.
              </p>
            </div>
          </div>
        </div>

        {/* Personal Details */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#26332D]">Personal Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-[#4A5B53] cursor-not-allowed"
                />
              </div>
              <span className="text-[10px] text-[#4A5B53] mt-1 block">Email address cannot be changed directly.</span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Location / City</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Austin, TX"
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Bio / Fitness Philosophy</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about your fitness background and ambitions..."
              className="w-full text-xs p-3.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
        </div>

        {/* Biometrics & Demographics */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#26332D]">Biometrics & Health Metrics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer Not to Say</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Date of Birth</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Height (cm)</label>
              <div className="relative">
                <Ruler className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="number"
                  min="100"
                  max="250"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Weight (kg)</label>
              <div className="relative">
                <Scale className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Fitness Level & Goals */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#26332D]">Fitness Level & Primary Goals</h2>

          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-2">Current Fitness Level</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'beginner', label: 'Beginner', desc: '0 - 6 months experience' },
                { id: 'intermediate', label: 'Intermediate', desc: '6 months - 2 years' },
                { id: 'advanced', label: 'Advanced', desc: '2 - 5+ years intense training' },
                { id: 'athlete', label: 'Athlete', desc: 'Competitive performance' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setFitnessLevel(lvl.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    fitnessLevel === lvl.id
                      ? 'border-[#159B65] bg-[#EBF7F1] shadow-xs'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] hover:bg-white'
                  }`}
                >
                  <p className={`text-xs font-bold ${fitnessLevel === lvl.id ? 'text-[#159B65]' : 'text-[#26332D]'}`}>
                    {lvl.label}
                  </p>
                  <p className="text-[10px] text-[#4A5B53] mt-1">{lvl.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-2">Target Fitness Goals (Multi-Select)</label>
            <div className="flex flex-wrap gap-2.5">
              {FITNESS_GOALS_OPTIONS.map((g) => {
                const active = selectedGoals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGoal(g)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#159B65] text-white shadow-xs'
                        : 'bg-[#F4F8F6] border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-white'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{g}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : 'Save & Update Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default MyProfilePage;
