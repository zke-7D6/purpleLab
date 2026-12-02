import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Login: React.FC = () => {
  const nav = useNavigate();
  const { login, demoLogin, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, pass);
      setLoading(false);
      nav('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.');
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      await demoLogin();
      setDemoLoading(false);
      nav('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1419] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="p-2 rounded-md bg-[#7c3aed]"><Shield className="w-5 h-5 text-white" /></div>
          <span className="font-semibold text-lg text-white">PurpleLab</span>
        </div>

        <h1 className="text-xl font-semibold text-white mb-1">Sign in</h1>
        <p className="text-sm text-slate-400 mb-6">Access the Purple Team training environment.</p>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-950/30 border border-red-800/40 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
            <input
              type="email"
              required
              placeholder="analyst@purplelab.local"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading || demoLoading}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 placeholder:text-slate-600 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={pass}
              onChange={e => setPass(e.target.value)}
              disabled={loading || demoLoading}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 placeholder:text-slate-600 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed] transition-colors"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={loading}
            disabled={demoLoading}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Sign in
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="flex-1 h-px bg-[#2d3748]" />
          <span className="text-[11px] text-slate-500 uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-[#2d3748]" />
        </div>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          isLoading={demoLoading}
          disabled={loading}
          onClick={handleDemo}
          icon={<Sparkles className="w-4 h-4 text-[#7c3aed]" />}
        >
          Demo Login (Quick Access)
        </Button>

        <p className="mt-6 text-center text-xs text-slate-500">
          New analyst? <Link to="/register" className="text-[#7c3aed] hover:underline">Create account</Link>
        </p>
        <div className="mt-4 p-3 rounded-md bg-[#1a1f2e] border border-[#2d3748] text-[11px] text-slate-400">
          Click <strong className="text-slate-200">Demo Login</strong> to explore all labs, attack simulations, logs, and Sigma detection rules immediately.
        </div>
      </div>
    </div>
  );
};
