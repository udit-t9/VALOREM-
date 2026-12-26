import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Mail, Lock, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import ValoremLogo from './ValoremLogo';
import { loginUser, registerUser } from '../services/api';
import type { AuthUser } from './AuthModal';
import type { Asset } from '../data';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser) => void;
  onClose: () => void;
  previewAssets?: Asset[];
}

const FALLBACK_TILES = [
  {
    title: 'Dubai Marina',
    change: 4.5,
    image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=600',
  },
  {
    title: 'Maldives Resort',
    change: 8.2,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600',
  },
  {
    title: 'NYC Loft',
    change: 6.8,
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600',
  },
  {
    title: 'Monaco Estate',
    change: 5.4,
    image: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=600',
  },
  {
    title: 'Bali Villa',
    change: -2.1,
    image: 'https://images.unsplash.com/photo-1613545325278-f24b0cae1224?w=600',
  },
  {
    title: 'Tokyo Apt',
    change: -1.2,
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600',
  },
];

export default function LoginPage({
  onAuthSuccess,
  onClose,
  previewAssets = [],
}: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tiles =
    previewAssets.length >= 4
      ? previewAssets.slice(0, 6).map((a) => ({
          title: a.title.split(' ').slice(0, 2).join(' '),
          change: a.change ?? 0,
          image: a.image,
        }))
      : FALLBACK_TILES;

  const featured = previewAssets[0] ?? {
    title: 'Dubai Marina Penthouse',
    image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=600',
    yield: 14.2,
    availableTokens: 800,
    totalTokens: 1000,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res =
        mode === 'register'
          ? await registerUser({ fullName, email, password })
          : await loginUser({ email, password });

      const { token, userId, fullName: name, email: userEmail, role } = res.data;
      const user: AuthUser = { userId, fullName: name, email: userEmail, role };

      localStorage.setItem('valorem_token', token);
      localStorage.setItem('valorem_user', JSON.stringify(user));

      toast.success(mode === 'register' ? 'Account created' : 'Welcome back to VALOREM');
      onAuthSuccess(user);
      onClose();
    } catch (err: any) {
      const msg =
        err.response?.data?.error ||
        (err.response?.data?.details
          ? Object.values(err.response.data.details).join(', ')
          : 'Authentication failed');
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05070b] text-white flex flex-col overflow-y-auto">
      {/* Top Navbar */}
      <header className="h-16 px-8 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-10">
          <ValoremLogo size={26} showWordmark />
          <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400">
            <button onClick={onClose} className="hover:text-white transition-colors">
              Marketplace
            </button>
            <button onClick={onClose} className="hover:text-white transition-colors">
              My Investments
            </button>
            <button onClick={onClose} className="hover:text-white transition-colors">
              List Property
            </button>
          </nav>
        </div>

        <button
          onClick={onClose}
          className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white border border-zinc-800 px-3 py-1.5 rounded-lg transition-colors"
        >
          <ArrowLeft size={14} /> Back to App
        </button>
      </header>

      {/* Main Split Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 max-w-[1440px] w-full mx-auto px-6 md:px-12 py-10 gap-10 items-center">
        {/* Left Auth Column */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full mx-auto space-y-6"
        >
          <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-lg">
            <ValoremLogo size={28} />
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl font-semibold tracking-tight text-white">
              {mode === 'login' ? 'Sign in to VALOREM' : 'Create your account'}
            </h1>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Access tokenized real estate, fine art, and luxury assets or list your property for fractional ownership.
            </p>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            {mode === 'register' && (
              <div className="relative">
                <UserIcon
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full bg-[#10141d] border border-zinc-800 focus:border-emerald-500/60 focus:outline-none rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-500 transition-colors"
                />
              </div>
            )}

            <div className="relative">
              <Mail
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[#10141d] border border-zinc-800 focus:border-emerald-500/60 focus:outline-none rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-500 transition-colors"
              />
            </div>

            <div className="relative">
              <Lock
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="password"
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-[#10141d] border border-zinc-800 focus:border-emerald-500/60 focus:outline-none rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-3.5 rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in with Email'
                : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs font-mono text-zinc-500">
            <div className="h-px flex-1 bg-zinc-800" />
            <span>OR</span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          <button
            type="button"
            onClick={() => toast('Google OAuth can be connected in a future phase')}
            className="w-full bg-[#10141d] hover:bg-[#171d29] border border-zinc-800 text-white py-3.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2.5"
          >
            <span className="text-base font-bold text-emerald-400">G</span>
            Continue with Google
          </button>

          <p className="text-center text-sm text-zinc-500">
            {mode === 'login' ? 'New to VALOREM?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-emerald-400 hover:text-emerald-300 font-medium"
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </motion.div>

        {/* Right Live Terminal Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="hidden lg:block relative rounded-3xl p-8 border border-emerald-500/15 overflow-hidden bg-[#060d0b]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(16,185,129,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.06) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        >
          {/* Floating Preview Window */}
          <div className="relative rounded-2xl bg-[#0a0f14]/95 border border-zinc-800 overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <ValoremLogo size={16} />
                <span className="text-xs font-bold tracking-[0.18em] text-white">
                  VALOREM
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </div>
            </div>

            <div className="p-4 grid grid-cols-3 gap-2.5">
              {tiles.map((t, i) => {
                const positive = t.change >= 0;
                return (
                  <div
                    key={i}
                    className={`relative h-28 rounded-xl overflow-hidden border ${
                      positive ? 'border-emerald-500/40' : 'border-rose-500/40'
                    }`}
                  >
                    <img
                      src={t.image}
                      alt={t.title}
                      className="w-full h-full object-cover opacity-55"
                    />
                    <div
                      className={`absolute inset-0 ${
                        positive
                          ? 'bg-gradient-to-t from-emerald-950/90 via-emerald-900/45 to-black/50'
                          : 'bg-gradient-to-t from-rose-950/90 via-rose-900/45 to-black/50'
                      }`}
                    />
                    <div className="absolute top-2.5 left-2.5 right-2.5">
                      <p className="text-[11px] font-medium text-white truncate">
                        {t.title}
                      </p>
                      <p
                        className={`text-[11px] font-mono ${
                          positive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {positive ? '+' : ''}
                        {t.change}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Overlapping Featured Property Card */}
          <div className="relative -mt-14 ml-2 mr-20 rounded-2xl bg-[#090d12]/95 border border-emerald-500/35 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-3.5 mb-3">
              <img
                src={featured.image}
                alt={featured.title}
                className="w-14 h-14 rounded-xl object-cover border border-emerald-500/30"
              />
              <div>
                <p className="text-sm font-semibold text-white">{featured.title}</p>
                <div className="flex items-center gap-3 mt-1 font-mono text-xs">
                  <span className="text-white">₹10,000</span>
                  <span className="text-emerald-400">+{featured.yield ?? 14.2}% APY</span>
                </div>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                  {featured.availableTokens ?? 800} / {featured.totalTokens ?? 1000} Tokens
                </p>
              </div>
            </div>

            <svg viewBox="0 0 320 64" className="w-full h-14">
              <defs>
                <linearGradient id="previewArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,54 L28,46 L52,50 L84,38 L112,42 L144,30 L176,34 L208,22 L240,26 L272,14 L300,18 L320,10 L320,64 L0,64 Z"
                fill="url(#previewArea)"
              />
              <polyline
                points="0,54 28,46 52,50 84,38 112,42 144,30 176,34 208,22 240,26 272,14 300,18 320,10"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
              />
            </svg>
          </div>
        </motion.div>
      </div>
    </div>
  );
}