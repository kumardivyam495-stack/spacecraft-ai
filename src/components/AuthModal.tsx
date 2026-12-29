import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  logOut,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import type { UserProfile } from '../types/spacecraft';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  userEmail: string | null;
  profile: UserProfile | null;
  onSaveProfile: (patch: {
    displayName: string;
    preferredUnit: 'ft' | 'm';
    defaultBudgetInr: number;
  }) => Promise<void>;
}

type AuthTab = 'signin' | 'signup' | 'reset';

export function AuthModal({
  open,
  onClose,
  userEmail,
  profile,
  onSaveProfile,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Profile fields when authenticated
  const [displayName, setDisplayName] = useState('');
  const [preferredUnit, setPreferredUnit] = useState<'ft' | 'm'>('ft');
  const [defaultBudgetInr, setDefaultBudgetInr] = useState(250000);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPreferredUnit(profile.preferredUnit === 'm' ? 'm' : 'ft');
      setDefaultBudgetInr(profile.defaultBudgetInr || 250000);
    }
  }, [profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/password sign-in is not yet enabled in the Firebase console for this project. Please use Google Sign-In below.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Incorrect email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in popup was closed before completing.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (tab === 'signin') {
        await signInWithEmail(email.trim(), password);
        onClose();
      } else if (tab === 'signup') {
        const trimmedName = name.trim();
        await signUpWithEmail(email.trim(), password, trimmedName);
        if (trimmedName) {
          await onSaveProfile({
            displayName: trimmedName,
            preferredUnit,
            defaultBudgetInr: Math.max(10000, Number(defaultBudgetInr) || 250000),
          }).catch(() => {});
        }
        onClose();
      } else {
        await resetPassword(email.trim());
        setNotice('Password reset instructions sent if an account matches that email.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        preferredUnit,
        defaultBudgetInr: Math.max(25000, Number(defaultBudgetInr) || 250000),
      });
      setNotice('Profile preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181916]/55 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={userEmail ? 'Account and Profile Settings' : 'Sign in to SpaceCraft AI'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#F7F5F0] border border-[#DDD3C4] p-8 md:p-9 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-5 right-5 p-1.5 text-[#4B4F48] hover:text-[#20221F] cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {userEmail ? (
          <div>
            <p className="text-[13px] font-medium text-[#747D64] mb-1">
              Account Settings
            </p>
            <h2 className="font-editorial font-normal text-3xl tracking-[-0.015em] text-[#20221F] mb-1">
              Your Profile
            </h2>
            <p className="text-xs text-[#6E716A] mb-6">{userEmail}</p>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-[#20221F] mb-1.5">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#20221F]"
                />
              </div>

              <div>
                <label htmlFor="profile-unit" className="block text-xs font-medium text-[#20221F] mb-1.5">
                  Preferred Measurement Unit
                </label>
                <select
                  id="profile-unit"
                  value={preferredUnit}
                  onChange={(e) => setPreferredUnit(e.target.value === 'm' ? 'm' : 'ft')}
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#20221F]"
                >
                  <option value="ft">Feet (ft)</option>
                  <option value="m">Meters (m)</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-budget" className="block text-xs font-medium text-[#20221F] mb-1.5">
                  Default Target Budget (INR)
                </label>
                <input
                  id="profile-budget"
                  type="number"
                  min={10000}
                  step={5000}
                  value={defaultBudgetInr}
                  onChange={(e) => setDefaultBudgetInr(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm tabular-nums focus:outline-none focus:border-[#20221F]"
                />
              </div>

              {error && <p className="text-xs text-[#87312A]">{error}</p>}
              {notice && <p className="text-xs text-[#4F5A41]">{notice}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Preferences'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#DDD3C4]">
              <button
                type="button"
                onClick={async () => {
                  await logOut();
                  onClose();
                }}
                className="w-full py-2.5 border border-[#DDD3C4] text-sm font-medium text-[#4B4F48] hover:text-[#20221F] hover:border-[#20221F] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-[13px] font-medium text-[#747D64] mb-1">
              SpaceCraft AI
            </p>
            <h2 className="font-editorial font-normal text-3xl tracking-[-0.015em] text-[#20221F] mb-6">
              {tab === 'signin'
                ? 'Sign in to your studio'
                : tab === 'signup'
                  ? 'Create an account'
                  : 'Reset your password'}
            </h2>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors mb-5 cursor-pointer"
            >
              Continue with Google
            </button>

            <div className="flex items-center gap-3 mb-5">
              <span className="h-px flex-1 bg-[#DDD3C4]" />
              <span className="text-[11px] text-[#4B4F48]">or with email</span>
              <span className="h-px flex-1 bg-[#DDD3C4]" />
            </div>

            <div className="flex gap-4 border-b border-[#DDD3C4] mb-5 text-xs font-medium">
              {(['signin', 'signup', 'reset'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTab(mode);
                    setError(null);
                    setNotice(null);
                  }}
                  className={`pb-2.5 border-b cursor-pointer transition-colors ${
                    tab === mode
                      ? 'border-[#20221F] text-[#20221F]'
                      : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
                  }`}
                >
                  {mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Sign Up' : 'Reset'}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {tab === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#20221F] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#20221F]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#20221F] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#20221F]"
                />
              </div>

              {tab !== 'reset' && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-[#20221F] mb-1">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#20221F]"
                  />
                </div>
              )}

              {error && <p className="text-xs text-[#87312A]">{error}</p>}
              {notice && <p className="text-xs text-[#4F5A41]">{notice}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 border border-[#20221F] text-[#20221F] text-sm font-medium hover:bg-[#EAE4D9] transition-colors cursor-pointer"
              >
                {busy
                  ? 'Please wait...'
                  : tab === 'signin'
                    ? 'Sign In'
                    : tab === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
