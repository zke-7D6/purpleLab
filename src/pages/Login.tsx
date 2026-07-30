import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Login: React.FC = () => {
  const nav = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('abhishek@purplelab.local');
  const [pass, setPass] = useState('password');
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await login(email, pass);
    nav('/');
    setLoading(false);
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

        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed] transition-colors" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <input type="password" required value={pass} onChange={e => setPass(e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed] transition-colors" />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading} icon={<ArrowRight className="w-4 h-4" />}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          New analyst? <Link to="/register" className="text-[#7c3aed] hover:underline">Create account</Link>
        </p>
        <div className="mt-4 p-3 rounded-md bg-[#1a1f2e] border border-[#2d3748] text-[11px] text-slate-500">
          Demo: credentials are pre-filled. Click sign in to access all modules.
        </div>
      </div>
    </div>
  );
};
