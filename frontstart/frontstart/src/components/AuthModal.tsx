import { useState } from 'react';
import toast from 'react-hot-toast';
import { loginUser, registerUser } from '../services/api';

export interface AuthUser {
  userId: number;
  fullName: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: AuthUser) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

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

      toast.success(mode === 'register' ? 'Account created' : 'Signed in');
      onAuthSuccess(user);
      setFullName('');
      setEmail('');
      setPassword('');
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
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-[380px] p-6 space-y-5 shadow-2xl">
        <div className="flex justify-between items-center">
          <h2 className="text-white text-lg font-semibold">
            {mode === 'login' ? 'Sign In to VALOREM' : 'Create Account'}
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            ✕
          </button>
        </div>

        <div className="flex bg-zinc-800 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-sm rounded-md ${
              mode === 'login' ? 'bg-white text-black font-medium' : 'text-zinc-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-sm rounded-md ${
              mode === 'register' ? 'bg-white text-black font-medium' : 'text-zinc-400'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full p-3 bg-zinc-800 text-white placeholder:text-zinc-500 rounded-lg text-sm border border-zinc-700"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 bg-zinc-800 text-white placeholder:text-zinc-500 rounded-lg text-sm border border-zinc-700"
          />

          <input
            type="password"
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="w-full p-3 bg-zinc-800 text-white placeholder:text-zinc-500 rounded-lg text-sm border border-zinc-700"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-white text-black py-3 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}