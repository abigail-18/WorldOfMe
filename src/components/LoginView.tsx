import React, { useState } from 'react';
import { Heart, KeyRound, Loader2, Lock, Sparkles, UserPlus } from 'lucide-react';
import { apiRequest, setAuthToken } from '../api/client.ts';
import type { AuthUser } from '../types.ts';
import { ImageWithFallback, inputClass, labelClass, primaryBtnClass } from './ScrapbookUI.tsx';

export function LoginView({
  userCount,
  onAuthenticated,
}: {
  userCount: number;
  hasEnvPassword?: boolean;
  onAuthenticated: (user: AuthUser) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(() => (userCount === 0 ? 'register' : 'login'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = username.trim();
    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    if (mode === 'register') {
      if (password.length < 6) {
        setError('Please choose a passkey with at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Your passkeys do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your diary passkey.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const data = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ username: cleanName, password }),
      });
      setAuthToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlock your diary.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 paper-grain">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 bg-ivory border border-rose/30 rounded-3xl overflow-hidden card-3d">
        {/* Left: Scrapbook Keepsake Cover */}
        <div className="relative bg-linen p-8 flex flex-col justify-between min-h-[280px]">
          <div className="relative bg-white p-3 pb-5 border border-sand/80 polaroid-shadow rotate-[-1.5deg] max-w-[290px] mx-auto my-auto">
            <div
              aria-hidden="true"
              className="washi-tape w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-[2px]"
            />
            <div className="aspect-square overflow-hidden bg-linen">
              <ImageWithFallback
                src="/src/assets/images/wish_pressed_flowers_1796217877023.jpg"
                alt="Pressed cosmos flowers and wax-sealed envelope"
              />
            </div>
            <p className="font-display italic text-xl text-espresso mt-3 text-center">
              kept safe with love ♡
            </p>
          </div>
          <div className="text-center mt-6 space-y-1">
            <p className="text-xs font-medium text-espresso/85">
              A personal digital diary for anyone
            </p>
            <p className="text-[11px] text-cocoa">
              Every name has its own private journal, mood calendar &amp; keepsakes
            </p>
          </div>
        </div>

        {/* Right: Multi-user Unlock / Create Diary Form */}
        <div className="p-7 sm:p-10 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-rose-deep mb-2">
            {mode === 'register' ? (
              <Sparkles className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>
              {mode === 'register' ? 'Start your own private diary' : 'Private personal sanctuary'}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-wide">
            WORLD OF ME
          </h1>
          <p className="text-sm text-cocoa mt-2 leading-relaxed">
            {mode === 'register'
              ? 'Enter your name and a secret passkey to create your very own personal scrapbook & diary.'
              : 'Enter your name and passkey to open your personal diary, mood calendar, and saved memories.'}
          </p>

          {/* Cute Mode Switcher */}
          <div
            role="tablist"
            aria-label="Diary access mode"
            className="mt-5 grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-linen border border-sand"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-espresso shadow-[0_2px_0_0_#E6C5C9] border border-rose/30'
                  : 'text-cocoa hover:text-espresso'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-rose-deep" />
              <span>Unlock Diary</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-espresso shadow-[0_2px_0_0_#E6C5C9] border border-rose/30'
                  : 'text-cocoa hover:text-espresso'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-rose-deep" />
              <span>New Diary</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className={labelClass} htmlFor="auth-username">
                Your Name
              </label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputClass}
                placeholder="e.g. Clara, Maya, Abigail..."
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="auth-password">
                {mode === 'register' ? 'Create Passkey (min 6 characters)' : 'Your Passkey'}
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="Enter passkey"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className={labelClass} htmlFor="auth-confirm">
                  Confirm Passkey
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Re-enter passkey"
                  autoComplete="new-password"
                  required
                />
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-rose-deep bg-blush/60 border border-rose/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className={`${primaryBtnClass} w-full py-2.5`}>
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Heart className="w-4 h-4" />
              )}
              <span>
                {mode === 'register' ? 'Create & Open My Diary ♡' : 'Unlock My Diary ♡'}
              </span>
            </button>
          </form>

          <p className="text-xs text-cocoa text-center mt-4">
            {mode === 'login' ? (
              <>
                First time here?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-medium text-rose-deep hover:underline cursor-pointer"
                >
                  Create your own diary ♡
                </button>
              </>
            ) : (
              <>
                Already created a diary?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-rose-deep hover:underline cursor-pointer"
                >
                  Sign in with your name
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
