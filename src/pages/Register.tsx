import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, UserPlus, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Register: React.FC = () => {
  const nav = useNavigate();
  const { register, isAuthenticated } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(name, email, pass);
      setLoading(false);
      nav('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1419] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="p-2 rounded-md bg-[#7c3aed]"><Shield className="w-5 h-5 text-white" /></div>
          <span className="font-semibold text-lg text-white">PurpleLab</span>
        </div>
        <h1 className="text-xl font-semibold text-white mb-1">Create account</h1>
        <p className="text-sm text-slate-400 mb-6">Register as a security analyst.</p>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-950/30 border border-red-800/40 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Full name</label>
            <input
              type="text"
              required
              placeholder="Alex Rivera"
              value={name}
              onChange={e => setName(e.target.value)}
              disabled={loading}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 placeholder:text-slate-600 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
            <input
              type="email"
              required
              placeholder="analyst@purplelab.local"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 placeholder:text-slate-600 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={pass}
              onChange={e => setPass(e.target.value)}
              disabled={loading}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 placeholder:text-slate-600 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading} icon={<UserPlus className="w-4 h-4" />}>Create account</Button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-500">Already registered? <Link to="/login" className="text-[#7c3aed] hover:underline">Sign in</Link></p>
      </div>
    </div>
  );
};
