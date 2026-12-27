import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { userService } from '../../../services/userService';
import { authService } from '../../../services/authService';
import {
  KeyRound,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Clock,
  Globe,
  LogOut,
} from 'lucide-react';

interface SecuritySettings {
  twoFactorEnabled?: boolean;
  loginAlertsEnabled?: boolean;
  sessionTimeout?: string;
}

function securityFromUser(user: { metadata?: Record<string, unknown> } | null | undefined): SecuritySettings {
  const raw = user?.metadata?.security;
  return raw && typeof raw === 'object' ? (raw as SecuritySettings) : {};
}

function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as { response?: { data?: { message?: unknown } }; message?: unknown };
    if (typeof candidate.response?.data?.message === 'string') return candidate.response.data.message;
    if (typeof candidate.message === 'string' && candidate.message) return candidate.message;
  }
  return fallback;
}

export const AccountSecurityPage: React.FC = () => {
  const { user, setUser, clearAuth } = useAuthStore();
  const { addNotification } = useNotificationStore();
  const navigate = useNavigate();

  // Password change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Security preferences — persisted to the authenticated account's metadata.
  const securitySettings = securityFromUser(user);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(securitySettings.twoFactorEnabled));
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(securitySettings.loginAlertsEnabled ?? true);
  const [sessionTimeout, setSessionTimeout] = useState(securitySettings.sessionTimeout || '30m');
  const [securitySaving, setSecuritySaving] = useState(false);

  // Deletion modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const persistSecuritySettings = async (next: {
    twoFactorEnabled: boolean;
    loginAlertsEnabled: boolean;
    sessionTimeout: string;
  }) => {
    const userId = user?.id || user?._id;
    if (!userId) {
      addNotification({ type: 'error', message: 'Your account session is unavailable. Please sign in again.' });
      return;
    }
    setSecuritySaving(true);
    try {
      const updated = await userService.updateProfile(userId, {
        metadata: { ...(user?.metadata || {}), security: next },
      });
      if (updated) setUser(updated);
      addNotification({ type: 'success', message: 'Security preferences saved.' });
    } catch (err: unknown) {
      addNotification({
        type: 'error',
        message: errorMessage(err, 'Security preferences could not be saved.'),
      });
    } finally {
      setSecuritySaving(false);
    }
  };

  // Password Strength Calculator
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const strengthScore = getPasswordStrength(newPassword);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 8) {
      setPasswordStatus({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setPasswordLoading(true);
    try {
      const userId = user?.id || user?._id;
      if (!userId) {
        setPasswordStatus({ type: 'error', text: 'Your account session is unavailable. Please sign in again.' });
        return;
      }
      await userService.changePassword(userId, { oldPassword, newPassword });
      setPasswordStatus({ type: 'success', text: 'Password successfully changed!' });
      addNotification({ type: 'success', message: 'Account password updated successfully.' });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      const msg = errorMessage(err, 'Failed to update password.');
      setPasswordStatus({ type: 'error', text: msg });
      addNotification({ type: 'error', message: msg });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      addNotification({ type: 'error', message: 'Please type DELETE exactly to confirm.' });
      return;
    }
    const userId = user?.id || user?._id;
    if (!userId) {
      setDeleteError('Your account session is unavailable. Please sign in again.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await userService.deleteAccount(userId);
      clearAuth();
      navigate('/login');
    } catch (err: unknown) {
      setDeleteError(
        errorMessage(err, 'Account deletion failed. Your account is still active; please try again.'),
      );
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
          Security & Privacy
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Account Security</h1>
        <p className="text-sm text-[#4A5B53] mt-1">
          Manage password authentication, active device sessions, multi-factor settings, and data protection.
        </p>
      </div>

      {/* Change Password Card */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#26332D]">Change Password</h2>
            <p className="text-xs text-[#4A5B53]">Ensure your account uses a strong, unique password.</p>
          </div>
        </div>

        {passwordStatus && (
          <div
            className={`p-3.5 mb-4 rounded-xl flex items-center gap-2.5 text-xs font-semibold ${
              passwordStatus.type === 'success'
                ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                : 'bg-[#EBF7F1] text-[#26332D] border border-[#DDE7E2]'
            }`}
          >
            {passwordStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{passwordStatus.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Current Password</label>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current account password"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute right-3.5 top-2.5 text-[#4A5B53] hover:text-[#26332D]"
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters with upper, lower, numbers"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
            {newPassword && (
              <div className="mt-2 space-y-1">
                <div className="flex gap-1 h-1.5 w-full bg-[#F4F8F6] rounded-full overflow-hidden">
                  <div className={`h-full flex-1 ${strengthScore >= 1 ? 'bg-[#26332D]' : 'bg-transparent'}`} />
                  <div className={`h-full flex-1 ${strengthScore >= 2 ? 'bg-[#159B65]' : 'bg-transparent'}`} />
                  <div className={`h-full flex-1 ${strengthScore >= 3 ? 'bg-[#159B65]' : 'bg-transparent'}`} />
                  <div className={`h-full flex-1 ${strengthScore >= 4 ? 'bg-[#159B65]' : 'bg-transparent'}`} />
                </div>
                <span className="text-[10px] text-[#4A5B53]">
                  Strength:{' '}
                  {strengthScore === 4
                    ? 'Very Strong'
                    : strengthScore === 3
                    ? 'Good'
                    : strengthScore === 2
                    ? 'Fair'
                    : 'Weak'}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-[#4A5B53] block mb-1.5">Confirm New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-type new password"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>

          <button
            type="submit"
            disabled={passwordLoading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold shadow-xs hover:bg-[#159B65] transition-colors disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{passwordLoading ? 'Updating Password...' : 'Update Password'}</span>
          </button>
        </form>
      </div>

      {/* Security Preferences & Settings */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#26332D]">Security Preferences</h2>
          {securitySaving && <span className="text-[11px] text-[#4A5B53]">Saving...</span>}
        </div>
        <p className="text-[11px] text-[#4A5B53]">
          These choices are saved to your account record. Server-side enforcement of 2FA, login alerts and inactivity
          timeouts requires an external identity provider and is not active in this deployment.
        </p>

        <div className="divide-y divide-[#DDE7E2]">
          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#26332D]">Two-Factor Authentication preference</p>
              <p className="text-[11px] text-[#4A5B53]">Saved preference only — no verification code is issued by this backend.</p>
            </div>
            <button
              type="button"
              disabled={securitySaving}
              onClick={() => {
                const next = !twoFactorEnabled;
                setTwoFactorEnabled(next);
                void persistSecuritySettings({
                  twoFactorEnabled: next,
                  loginAlertsEnabled,
                  sessionTimeout,
                });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 disabled:opacity-50 ${
                twoFactorEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#26332D]">New Device Login Alerts preference</p>
              <p className="text-[11px] text-[#4A5B53]">Saved preference only — SMTP delivery is currently blocked by configuration.</p>
            </div>
            <button
              type="button"
              disabled={securitySaving}
              onClick={() => {
                const next = !loginAlertsEnabled;
                setLoginAlertsEnabled(next);
                void persistSecuritySettings({
                  twoFactorEnabled,
                  loginAlertsEnabled: next,
                  sessionTimeout,
                });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 disabled:opacity-50 ${
                loginAlertsEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  loginAlertsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#26332D]">Session timeout preference</p>
              <p className="text-[11px] text-[#4A5B53]">Saved preference only — sign out manually to end this session.</p>
            </div>
            <select
              value={sessionTimeout}
              disabled={securitySaving}
              onChange={(e) => {
                const next = e.target.value;
                setSessionTimeout(next);
                void persistSecuritySettings({ twoFactorEnabled, loginAlertsEnabled, sessionTimeout: next });
              }}
              className="text-xs px-3 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none disabled:opacity-50"
            >
              <option value="15m">15 Minutes</option>
              <option value="30m">30 Minutes</option>
              <option value="1h">1 Hour</option>
              <option value="never">Never (Stay signed in)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Current session — the backend does not expose a session registry or remote revocation. */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#26332D]">Current Session</h2>
            <p className="text-xs text-[#4A5B53]">The device used to open this page.</p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
            Active Now
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#26332D] truncate">{navigator.userAgent}</p>
              <span className="text-[10px] text-[#4A5B53] flex items-center gap-1 mt-1">
                <Clock className="w-3 h-3 text-[#159B65]" />
                <span>Signed in as {user?.email || 'this account'}</span>
              </span>
            </div>
          </div>
          <button
            onClick={() => void (async () => {
              await authService.logout();
              clearAuth();
              navigate('/login');
            })()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] text-xs font-bold transition-colors shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
        <p className="text-[11px] text-[#4A5B53]">
          Signing out revokes this session's refresh token on the server. Access tokens expire automatically
          and cannot be used to refresh a revoked session.
        </p>
      </div>

      {/* Danger Zone: Account Deletion Request */}
      <div className="bg-[#EBF7F1]/50 rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#26332D]" />
            <h3 className="text-base font-bold text-[#26332D]">Danger Zone — Delete Account</h3>
          </div>
          <p className="text-xs text-[#26332D] mt-1 max-w-xl">
            Permanently remove your account, profile biometrics, workout logs, nutritional records, and transformation photos. This action is irreversible.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#26332D] hover:bg-[#26332D] text-white text-xs font-bold shadow-sm transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span>Request Account Deletion</span>
        </button>
      </div>

      {/* Account Deletion Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-[#26332D]">Confirm Account Deletion</h3>
              <p className="text-xs text-[#4A5B53] mt-1">
                To confirm permanent deletion of your account and all associated workout/health data, please type <strong className="text-[#26332D]">DELETE</strong> below and enter your password.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">Confirmation</label>
                <input
                  type="text"
                  placeholder="Type DELETE"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] focus:outline-none focus:ring-2 focus:ring-[#DDE7E2]"
                />
              </div>

            </div>
            {deleteError && (
              <p className="text-[11px] font-semibold text-[#26332D] bg-[#F4F8F6] rounded-xl px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== 'DELETE' || deleting}
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 rounded-xl bg-[#26332D] hover:bg-[#26332D] text-white text-xs font-bold disabled:opacity-50 transition-colors"
              >
                {deleting ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountSecurityPage;
