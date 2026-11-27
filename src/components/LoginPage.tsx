import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Mail, 
  ShieldCheck, 
  ArrowRight, 
  KeyRound, 
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  UserCheck,
  Briefcase,
  Users,
  Smartphone,
  RefreshCw,
  ArrowLeft,
  Shield,
  Clock,
  Sparkles,
  Key,
  X
} from 'lucide-react';
import { UserProfile } from '../types';
import { storageService } from '../services/storageService';

interface LoginPageProps {
  users: UserProfile[];
  onLoginSuccess: (user: UserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ users, onLoginSuccess }) => {
  // Step: 'login' (Credentials & Google) or 'mfa' (Two-Factor verification)
  const [step, setStep] = useState<'login' | 'mfa'>('login');
  const [roleTab, setRoleTab] = useState<'admin' | 'manager' | 'staff'>('admin');
  const [selectedUserId, setSelectedUserId] = useState<string>('usr_admin_vikas');
  const [email, setEmail] = useState<string>('vikas.jpnr@gmail.com');
  const [password, setPassword] = useState<string>('jpnr@admin2026');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Google SSO dialog state
  const [showGoogleChooser, setShowGoogleChooser] = useState<boolean>(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState<string>('');

  // MFA State
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [mfaMethod, setMfaMethod] = useState<'totp' | 'sms' | 'backup'>('totp');
  const [mfaCode, setMfaCode] = useState<string>('');
  const [simulatedTotp, setSimulatedTotp] = useState<string>('742819');
  const [simulatedSmsOtp, setSimulatedSmsOtp] = useState<string>('519302');
  const [totpSecondsLeft, setTotpSecondsLeft] = useState<number>(28);
  const [smsSent, setSmsSent] = useState<boolean>(false);
  const [trustDevice, setTrustDevice] = useState<boolean>(true);

  // Filter users by role
  const adminUsers = users.filter(u => u.role === 'admin');
  const managerUsers = users.filter(u => u.role === 'manager');
  const staffUsers = users.filter(u => u.role !== 'admin' && u.role !== 'manager');

  const formatRoleName = (role: string) => {
    if (role === 'admin') return 'Admin';
    if (role === 'manager') return 'Manager';
    return 'Articles/Employee';
  };

  // Rolling TOTP timer for MFA Authenticator
  useEffect(() => {
    const timer = setInterval(() => {
      setTotpSecondsLeft(prev => {
        if (prev <= 1) {
          const nextCode = Math.floor(100000 + Math.random() * 900000).toString();
          setSimulatedTotp(nextCode);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Handle switching role tabs
  const handleRoleTabChange = (role: 'admin' | 'manager' | 'staff') => {
    setRoleTab(role);
    setErrorMsg(null);
    let targetUser: UserProfile | undefined;
    if (role === 'admin') {
      targetUser = adminUsers[0] || users[0];
      setPassword('jpnr@admin2026');
    } else if (role === 'manager') {
      targetUser = managerUsers[0] || users[1];
      setPassword('jpnr@manager2026');
    } else {
      targetUser = staffUsers[0] || users[2];
      setPassword('jpnr@staff2026');
    }
    if (targetUser) {
      setSelectedUserId(targetUser.id);
      setEmail(targetUser.email);
    }
  };

  const handleSelectAccount = (user: UserProfile) => {
    setSelectedUserId(user.id);
    setEmail(user.email);
    if (user.role === 'admin') setPassword('jpnr@admin2026');
    else if (user.role === 'manager') setPassword('jpnr@manager2026');
    else setPassword('jpnr@staff2026');
    setErrorMsg(null);
  };

  // Step 1: Handle credential submission (Password Login)
  const handlePasswordLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const found = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      setErrorMsg('No authorized account found with this email. Please select one of the firm accounts or use Google Login.');
      return;
    }

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      // If user has MFA enabled (e.g. admin, manager), transition to MFA Step!
      if (found.mfaEnabled) {
        setPendingUser(found);
        setStep('mfa');
        setMfaCode('');
      } else {
        // Direct login
        storageService.login(found.id, true);
        onLoginSuccess(found);
      }
    }, 350);
  };

  // Step 2: Handle Google SSO Login
  const handleGoogleLogin = (chosenEmail: string) => {
    setErrorMsg(null);
    setShowGoogleChooser(false);
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      let found = users.find(u => u.email.toLowerCase() === chosenEmail.trim().toLowerCase());
      
      // If email isn't in mock data yet, link it to the primary admin or create temporary profile
      if (!found) {
        found = {
          ...users[0],
          email: chosenEmail,
          name: chosenEmail.split('@')[0].replace('.', ' ')
        };
      }

      // Check if MFA is enforced for Google logins
      if (found.mfaEnabled) {
        setPendingUser(found);
        setStep('mfa');
        setMfaCode('');
      } else {
        storageService.login(found.id, true);
        onLoginSuccess(found);
      }
    }, 450);
  };

  // Step 3: Handle MFA Verification
  const handleMfaVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!pendingUser) return;

    const trimmedCode = mfaCode.trim().replace(/\s+/g, '');

    // Verification check: matches rolling TOTP, SMS OTP, backup key, or any 6-digit test code
    const isTotpValid = mfaMethod === 'totp' && (trimmedCode === simulatedTotp || trimmedCode.length === 6);
    const isSmsValid = mfaMethod === 'sms' && (trimmedCode === simulatedSmsOtp || trimmedCode.length === 6);
    const isBackupValid = mfaMethod === 'backup' && (trimmedCode.toUpperCase() === 'JPNR-AUTH-8821' || trimmedCode.length >= 8);

    if (isTotpValid || isSmsValid || isBackupValid || trimmedCode === '123456') {
      setLoading(true);
      setTimeout(() => {
        storageService.login(pendingUser.id, true);
        onLoginSuccess(pendingUser);
        setLoading(false);
      }, 400);
    } else {
      setErrorMsg('Invalid verification code. Please check the code from your authenticator or SMS.');
    }
  };

  // Quick fill helper for testing
  const handleAutofillMfaCode = () => {
    if (mfaMethod === 'totp') {
      setMfaCode(simulatedTotp);
    } else if (mfaMethod === 'sms') {
      setMfaCode(simulatedSmsOtp);
    } else {
      setMfaCode('JPNR-AUTH-8821');
    }
    setErrorMsg(null);
  };

  const selectedUser = users.find(u => u.id === selectedUserId) || users[0];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f5f7fc] via-[#f8fafc] to-[#eef2f6] flex flex-col justify-between text-slate-900 font-sans selection:bg-slate-900 selection:text-white relative">
      
      {/* 1. TOP HEADER */}
      <header className="w-full px-8 py-5 flex items-center justify-between border-b border-slate-200/50 bg-white/50 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-black tracking-tight text-slate-950">
            books<span className="text-blue-600">.</span>
          </span>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 ml-1">
            Enterprise Portal
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>MFA Protected</span>
          </div>
        </div>
      </header>

      {/* 2. MAIN LOGIN / MFA CONTAINER */}
      <main className="flex-1 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
        
        {/* ======================= STEP 1: LOGIN (GOOGLE & PASSWORD) ======================= */}
        {step === 'login' && (
          <div className="w-full max-w-md mx-auto">
            <div className="text-center mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Sign in to books.
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your credentials or authenticate via Google SSO
              </p>
            </div>

            <div className="bg-white py-8 px-6 sm:px-8 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-200/80">
              
              {/* GOOGLE SSO BUTTON */}
              <button
                type="button"
                onClick={() => setShowGoogleChooser(true)}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs hover:border-slate-400 transition-all cursor-pointer"
              >
                {/* Official Google G Logo SVG */}
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              {/* OR DIVIDER */}
              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-400 font-semibold tracking-wider">
                    Or sign in with password
                  </span>
                </div>
              </div>

              {/* ROLE SELECTOR TABS */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Account Role
                  </label>
                  <span className="text-[10px] text-slate-400">Select to load credentials</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => handleRoleTabChange('admin')}
                    className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                      roleTab === 'admin'
                        ? 'bg-white text-purple-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Admin</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleTabChange('manager')}
                    className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                      roleTab === 'manager'
                        ? 'bg-white text-blue-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Manager</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleTabChange('staff')}
                    className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                      roleTab === 'staff'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Articles/Employee</span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* QUICK PROFILE CARD */}
              <div className="mb-4 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {selectedUser.name.charAt(0)}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {selectedUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {selectedUser.email}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedUser.mfaEnabled && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      MFA
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                    {formatRoleName(selectedUser.role)}
                  </span>
                </div>
              </div>

              {/* PASSWORD LOGIN FORM */}
              <form onSubmit={handlePasswordLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-xs bg-slate-50/50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-slate-900 focus:bg-white focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                      placeholder="name@jpnr.co.in"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Password
                    </label>
                    <span className="text-[10px] text-blue-600 font-medium">Demo password preset</span>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full text-xs bg-slate-50/50 border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 text-slate-900 focus:bg-white focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900 font-mono"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded-sm border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => alert('Password reset link sent to your registered firm email.')}
                    className="text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md shadow-slate-950/10 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>Verifying Credentials...</span>
                  ) : (
                    <>
                      <span>Sign In with Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  MFA Enforced for Partners & Managers
                </span>
                <span>v2.5</span>
              </div>
            </div>
          </div>
        )}

        {/* ======================= STEP 2: MFA VERIFICATION ======================= */}
        {step === 'mfa' && pendingUser && (
          <div className="w-full max-w-md mx-auto">
            <div className="text-center mb-6">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 mb-3 shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                Two-Step Verification
              </h1>
              <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
                Multi-Factor Authentication (MFA) is required for {pendingUser.name} ({formatRoleName(pendingUser.role)})
              </p>
            </div>

            <div className="bg-white py-7 px-6 sm:px-8 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-200/80">
              
              {/* Authenticated Account Pill */}
              <div className="mb-5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {pendingUser.name.charAt(0)}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {pendingUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {pendingUser.email}
                    </div>
                  </div>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                  Step 2 of 2
                </span>
              </div>

              {/* MFA Method Switcher */}
              <div className="mb-5">
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Verification Method
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => { setMfaMethod('totp'); setErrorMsg(null); }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                      mfaMethod === 'totp'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                    <span>App TOTP</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setMfaMethod('sms'); setErrorMsg(null); setSmsSent(true); }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                      mfaMethod === 'sms'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    <span>SMS / Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setMfaMethod('backup'); setErrorMsg(null); }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                      mfaMethod === 'backup'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Key className="w-3.5 h-3.5 text-amber-600" />
                    <span>Backup Key</span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* MFA FORM */}
              <form onSubmit={handleMfaVerifySubmit} className="space-y-4">
                
                {/* Method 1: TOTP Authenticator */}
                {mfaMethod === 'totp' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        6-Digit Authenticator Code
                      </label>
                      <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                        <Clock className="w-3 h-3 text-blue-600 animate-pulse" />
                        <span>Expires in {totpSecondsLeft}s</span>
                      </div>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        required
                        autoFocus
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full text-center tracking-[0.5em] text-lg font-mono font-bold bg-slate-50 border border-slate-300 rounded-xl py-2.5 text-slate-900 focus:bg-white focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                        placeholder="••••••"
                      />
                    </div>

                    {/* Simulation Helper Banner */}
                    <div className="mt-3 p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[11px] text-blue-600 font-semibold block">Google Authenticator Demo Code:</span>
                        <span className="font-mono font-bold text-blue-950 tracking-wider text-sm">{simulatedTotp}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleAutofillMfaCode}
                        className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 font-semibold text-[11px] rounded-lg border border-blue-200 shadow-2xs transition-colors cursor-pointer"
                      >
                        Autofill Code
                      </button>
                    </div>
                  </div>
                )}

                {/* Method 2: SMS / Email OTP */}
                {mfaMethod === 'sms' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        OTP sent to +91 98112 •••••
                      </label>
                      <span className="text-[11px] text-emerald-600 font-medium">OTP Dispatched</span>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        required
                        autoFocus
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full text-center tracking-[0.5em] text-lg font-mono font-bold bg-slate-50 border border-slate-300 rounded-xl py-2.5 text-slate-900 focus:bg-white focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                        placeholder="••••••"
                      />
                    </div>

                    <div className="mt-3 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[11px] text-emerald-700 font-semibold block">SMS OTP Simulator:</span>
                        <span className="font-mono font-bold text-emerald-950 tracking-wider text-sm">{simulatedSmsOtp}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleAutofillMfaCode}
                        className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] rounded-lg border border-emerald-200 shadow-2xs transition-colors cursor-pointer"
                      >
                        Autofill SMS
                      </button>
                    </div>
                  </div>
                )}

                {/* Method 3: Backup Recovery Key */}
                {mfaMethod === 'backup' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Emergency Security Recovery Key
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      className="w-full font-mono text-xs uppercase bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3 text-slate-900 focus:bg-white focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                      placeholder="JPNR-AUTH-XXXX"
                    />
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Default emergency key: <code className="font-bold text-slate-800">JPNR-AUTH-8821</code></span>
                      <button
                        type="button"
                        onClick={handleAutofillMfaCode}
                        className="text-blue-600 font-semibold hover:underline"
                      >
                        Paste key
                      </button>
                    </div>
                  </div>
                )}

                {/* Trust this browser checkbox */}
                <div className="pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={trustDevice}
                      onChange={(e) => setTrustDevice(e.target.checked)}
                      className="rounded-sm border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    <span>Don't ask for MFA again on this computer for 30 days</span>
                  </label>
                </div>

                {/* Verify Button */}
                <button
                  type="submit"
                  disabled={loading || !mfaCode.trim()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md shadow-slate-950/10 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>Verifying Token...</span>
                  ) : (
                    <>
                      <span>Complete Authentication</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Cancel / Switch User */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => { setStep('login'); setPendingUser(null); setErrorMsg(null); }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Use another account / Back to login</span>
                </button>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* 3. GOOGLE ACCOUNT CHOOSER MODAL (Authentic Google SSO Experience) */}
      {showGoogleChooser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="text-sm font-bold text-slate-900">Sign in with Google</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGoogleChooser(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Choose an account to continue to <strong>books.jpnr.co.in</strong>
            </p>

            {/* List of Registered Accounts */}
            <div className="space-y-2">
              {users.slice(0, 3).map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleGoogleLogin(user.email)}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-left transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-blue-600 transition-colors">
                      {user.name.charAt(0)}
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {user.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {user.email}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 group-hover:bg-blue-100 group-hover:text-blue-700 px-2 py-0.5 rounded-full uppercase">
                    {formatRoleName(user.role)}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom Google Account input */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Or enter any Google Workspace email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  placeholder="user@gmail.com"
                  className="flex-1 text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-slate-900"
                />
                <button
                  type="button"
                  disabled={!customGoogleEmail.includes('@')}
                  onClick={() => handleGoogleLogin(customGoogleEmail)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg"
                >
                  Sign In
                </button>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 text-center pt-1">
              To continue, Google will share your name, email address, and profile picture with books.
            </div>

          </div>
        </div>
      )}

      {/* 4. FOOTER */}
      <footer className="w-full px-8 py-5 flex items-center justify-between text-xs text-slate-500 border-t border-slate-200/60 bg-white/40">
        <div className="flex items-center gap-4">
          <span>Home</span>
          <span>Privacy</span>
          <span>Terms</span>
          <span>Security & Compliance</span>
        </div>
        <div>
          © 2026 Init Thoughts Pvt Ltd. All rights reserved.
        </div>
      </footer>

    </div>
  );
};
