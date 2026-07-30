import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, UserPlus } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Register: React.FC = () => {
  const nav = useNavigate();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await register(name, email, pass);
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
        <h1 className="text-xl font-semibold text-white mb-1">Create account</h1>
        <p className="text-sm text-slate-400 mb-6">Register as a security analyst.</p>
        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Full name</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <input type="password" required value={pass} onChange={e => setPass(e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading} icon={<UserPlus className="w-4 h-4" />}>Create account</Button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-500">Already registered? <Link to="/login" className="text-[#7c3aed] hover:underline">Sign in</Link></p>
      </div>
    </div>
  );
};
