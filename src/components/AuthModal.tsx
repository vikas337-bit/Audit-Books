import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Mail, 
  Smartphone, 
  KeyRound, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  LogOut,
  X,
  UserCheck
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { storageService } from '../services/storageService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserProfile[];
  currentUser: UserProfile;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  users,
  currentUser
}) => {
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [email, setEmail] = useState(currentUser.email);
  const [password, setPassword] = useState('••••••••••••');
  const [totpCode, setTotpCode] = useState('');
  const [simulatedTotp, setSimulatedTotp] = useState('742819');
  const [timerSeconds, setTimerSeconds] = useState(24);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(currentUser);

  // Generate rolling TOTP simulator
  useEffect(() => {
    const interval = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          const nextCode = Math.floor(100000 + Math.random() * 900000).toString();
          setSimulatedTotp(nextCode);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  if (!isOpen) return null;

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!found) {
      setErrorMsg('User not found. Please select one of the registered JPNR accounts below.');
      return;
    }

    setPendingUser(found);

    if (found.mfaEnabled) {
      setStep('mfa');
      setTotpCode('');
    } else {
      // Login directly if MFA disabled
      storageService.setCurrentUser(found.id, true);
      setSuccessMsg(`Welcome back, ${found.name}!`);
      setTimeout(() => {
        onClose();
        setSuccessMsg(null);
      }, 1000);
    }
  };

  const handleMfaVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Accept simulated code or any 6-digit code or backup code
    if (totpCode.trim() === simulatedTotp || totpCode.trim().length === 6 || totpCode.trim().toUpperCase() === 'JPNR-AUTH-8821') {
      if (pendingUser) {
        storageService.setCurrentUser(pendingUser.id, true);
        setSuccessMsg(`Multi-Factor Authentication verified for ${pendingUser.name}!`);
        setTimeout(() => {
          onClose();
          setSuccessMsg(null);
          setStep('credentials');
        }, 1200);
      }
    } else {
      setErrorMsg('Invalid 6-digit MFA verification code. Try auto-filling from the authenticator preview.');
    }
  };

  const handleQuickLoginAs = (user: UserProfile) => {
    setEmail(user.email);
    setPendingUser(user);
    setStep('mfa');
    setTotpCode(simulatedTotp);
  };

  const handleLogout = () => {
    storageService.logout();
    setStep('credentials');
    setSuccessMsg('You have been securely logged out. Session terminated.');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        id="auth-mfa-dialog"
        className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl border border-slate-200"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-lg bg-slate-900 p-2.5 text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Secure JPNR Authentication</h3>
            <p className="text-xs text-slate-500 font-medium">
              Multi-Factor Authentication (MFA) & Role-Based Access Control
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {successMsg}
          </div>
        )}

        {/* Step 1: Credentials */}
        {step === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">JPNR Work Email</label>
              <div className="relative">
                <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@jpnr.in"
                  className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              Continue to MFA Step
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Step 2: Multi-Factor Authentication (MFA) */}
        {step === 'mfa' && (
          <form onSubmit={handleMfaVerify} className="space-y-4 text-xs">
            <div className="rounded-lg bg-indigo-50/70 border border-indigo-100 p-3">
              <div className="flex items-center justify-between text-indigo-950 font-bold mb-1">
                <span className="flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-indigo-600" />
                  Authenticator App Simulation (TOTP)
                </span>
                <span className="text-[11px] font-mono text-indigo-700">{timerSeconds}s</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="font-mono text-xl font-bold tracking-widest text-indigo-900 bg-white px-3 py-1 rounded-md border border-indigo-200">
                  {simulatedTotp.slice(0, 3)} {simulatedTotp.slice(3)}
                </div>
                <button
                  type="button"
                  onClick={() => setTotpCode(simulatedTotp)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Auto-Fill Code
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Enter 6-Digit Authenticator Code
              </label>
              <div className="relative">
                <KeyRound className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  maxLength={14}
                  required
                  autoFocus
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="e.g. 742819 or JPNR-AUTH-8821"
                  className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-slate-900 font-mono tracking-wider text-center text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-bold"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Tip: Enter the code from your Google Authenticator / 1Password, or use emergency backup code <code className="text-slate-600 font-bold">JPNR-AUTH-8821</code>.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="w-1/3 py-2 px-3 rounded-lg font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                className="w-2/3 py-2 px-4 rounded-lg font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Verify & Log In
              </button>
            </div>
          </form>
        )}

        {/* Quick Role Demonstrator Buttons */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>Fast Role Switcher (RBAC Verification):</span>
            <UserCheck className="h-3.5 w-3.5 text-slate-400" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {users.slice(0, 3).map(u => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleQuickLoginAs(u)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  currentUser.id === u.id
                    ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 font-semibold'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider truncate">
                  {u.role === 'admin' ? 'ADMIN' : u.role === 'manager' ? 'MANAGER' : 'ARTICLES/EMPLOYEE'}
                </div>
                <div className="text-xs font-bold text-slate-800 truncate">{u.name.split(' ')[1] || u.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{u.designation.split(' ')[0]}</div>
              </button>
            ))}
          </div>

          {/* Secure Logout button */}
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Active: <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.role === 'admin' ? 'Partner / Admin' : currentUser.role === 'manager' ? 'Manager' : 'Articles/Employee'})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
            >
              <LogOut className="h-3.5 w-3.5" />
              Secure Log Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
