import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, ArrowRight, Sparkles, AlertCircle, Server, Crosshair, Cpu, Grid3x3 } from 'lucide-react';
import { Button } from '../components/ui/Button';

const HIGHLIGHTS = [
  { icon: Server, title: '3 Isolated Lab Targets', desc: 'Juice Shop, DVWA, and WebGoat container telemetry with start/stop controls.' },
  { icon: Crosshair, title: '6 Multi-Phase Attack Scenarios', desc: 'SQLi, XSS, Hydra Brute Force, Traversal, IDOR, and JWT bypass.' },
  { icon: Cpu, title: 'Live Sigma Rule Engine', desc: 'Toggle YAML rules and observe real detection vs missed-alert behavior.' },
  { icon: Grid3x3, title: '14-Tactic MITRE ATT&CK', desc: 'Trace attack evidence chains directly to enterprise ATT&CK techniques.' },
];

export const Login: React.FC = () => {
  const nav = useNavigate();
  const { login, demoLogin, isAuthenticated, backendMode } = useAuth();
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
    <div className="min-h-screen bg-[#0f1419] flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left: Sign in form */}
        <div className="w-full max-w-sm mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-md bg-[#7c3aed]"><Shield className="w-5 h-5 text-white" /></div>
              <span className="font-semibold text-lg text-white">PurpleLab</span>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              backendMode === 'api'
                ? 'text-emerald-300 bg-emerald-950/30 border-emerald-700/40'
                : 'text-slate-400 bg-[#1a1f2e] border-[#2d3748]'
            }`}>
              {backendMode === 'api' ? 'Live API' : 'Sandbox Mode'}
            </span>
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
                placeholder="abhishek@purplelab.local"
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
        </div>

        {/* Right: Platform Showcase */}
        <div className="hidden lg:block panel p-6 space-y-5 bg-[#111827]/70">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#a78bfa]">Red + Blue Workbench</span>
            <h2 className="text-lg font-semibold text-white mt-1">Practice Attacks. Verify Detections.</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Launch realistic attack chains against vulnerable web targets, inspect Apache access logs, tune Sigma rules, and export assessment reports.
            </p>
          </div>

          <div className="space-y-3">
            {HIGHLIGHTS.map(item => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3 p-3 rounded-md bg-[#0f1419] border border-[#1e293b]">
                  <div className="p-1.5 rounded bg-[#7c3aed]/15 text-[#a78bfa] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-200">{item.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-slate-500 font-mono border-t border-[#1e293b] pt-3 flex items-center justify-between">
            <span>Demo: abhishek@purplelab.local</span>
            <span>Pass: purplelab123</span>
          </div>
        </div>
      </div>
    </div>
  );
};
