import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';

export const LoginPage: React.FC = () => {
  const { t } = useLanguage();
  const { login } = useLibrary();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(email, password, ['member']);
    if (!res.ok || !res.data) {
      setError(res.error || t.auth.invalidCredentials);
      return;
    }
    navigate('/dashboard/member');
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-7 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#668B4A] mb-4">
          <span className="h-8 w-8 rounded-sm bg-[#668B4A] text-[#F8F1DC] flex items-center justify-center">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="font-serif font-bold text-base text-[#3D2E22]">
            {t.brand.name}
          </span>
        </div>

        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2E22]">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#7C6857] leading-relaxed">
          {t.auth.loginSubtitle}
        </p>

        {error && (
          <div className="mt-5 rounded-md border border-[#9E3B2E] bg-[#FDF2F0] px-4 py-3 text-xs text-[#7A261B] leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-[#5A4636]">
                {t.auth.password}
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#668B4A] hover:underline"
              >
                {t.auth.forgotLink}
              </Link>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors"
          >
            {t.auth.loginBtn}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-[#EAE0C8] text-xs text-[#7C6857] text-center">
          {t.auth.noAccount}{' '}
          <Link to="/register" className="font-semibold text-[#668B4A] hover:underline">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
};

export const StaffLoginPage: React.FC = () => {
  const { t } = useLanguage();
  const { login } = useLibrary();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(email, password, ['librarian', 'admin']);
    if (!res.ok || !res.data) {
      setError(res.error || t.auth.invalidCredentials);
      return;
    }
    navigate(res.data.role === 'admin' ? '/dashboard/admin' : '/dashboard/librarian');
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-md border border-[#5A4636]/30 bg-[#FCF9F0] overflow-hidden">
        {/* Distinct Earth Brown Staff Header */}
        <div className="bg-[#5A4636] text-[#F8F1DC] px-7 py-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#DFD4B8] mb-1.5">
            <ShieldCheck className="h-4 w-4 text-[#B7CE9E]" />
            <span>{t.auth.staffPortalLabel}</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#F8F1DC]">
            {t.auth.staffLoginTitle}
          </h1>
          <p className="mt-1 text-xs text-[#E8DFC8] leading-relaxed">
            {t.auth.staffLoginSubtitle}
          </p>
        </div>

        <div className="p-7 sm:p-8">
          {error && (
            <div className="mb-5 rounded-md border border-[#9E3B2E] bg-[#FDF2F0] px-4 py-3 text-xs text-[#7A261B] leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.email}
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staf@kanolibrary.id"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.password}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-md bg-[#5A4636] text-[#FCF9F0] text-sm font-medium hover:bg-[#3D2E22] transition-colors"
            >
              {t.auth.staffLoginBtn}
            </button>
          </form>

          <p className="mt-5 text-[11px] text-[#7C6857] leading-relaxed">
            {t.auth.staffPortalHint}
          </p>

          <div className="mt-6 pt-5 border-t border-[#EAE0C8] flex items-center justify-between text-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[#5A4636] hover:text-[#668B4A] font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.auth.backToHome}</span>
            </Link>
            <Link
              to="/login"
              className="text-[#668B4A] hover:underline font-medium"
            >
              {t.auth.backToMemberLogin}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t } = useLanguage();
  const { registerMember } = useLibrary();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(t.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      return;
    }
    const res = registerMember({
      fullName,
      email,
      password,
      phone,
      institution,
      address,
    });
    if (!res.ok) {
      setError(res.error || 'Error');
      return;
    }
    navigate('/dashboard/member');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 sm:p-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2E22]">
          {t.auth.registerTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#7C6857]">{t.auth.registerSubtitle}</p>

        {error && (
          <div className="mt-4 rounded-md border border-[#9E3B2E] bg-[#FDF2F0] px-4 py-3 text-xs text-[#7A261B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.fullName} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.email} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.phone}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.institution}
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.auth.address}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.password} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.confirmPassword} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors"
          >
            {t.auth.registerBtn}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-[#EAE0C8] text-xs text-[#7C6857] text-center">
          {t.auth.hasAccount}{' '}
          <Link to="/login" className="font-semibold text-[#668B4A] hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { t } = useLanguage();
  const { resetDemoPassword } = useLibrary();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError(t.auth.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      return;
    }
    const res = resetDemoPassword(email, newPassword);
    if (!res.ok) {
      setError(res.error || t.auth.emailNotFound);
      return;
    }
    setDone(true);
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-7 sm:p-8">
        <h1 className="font-serif text-2xl font-bold text-[#3D2E22]">
          {t.auth.forgotTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#7C6857] leading-relaxed">
          {t.auth.forgotSubtitle}
        </p>

        {done ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-md border border-[#668B4A] bg-[#EBF1E4] p-4 text-sm text-[#3D2E22] flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#668B4A] shrink-0 mt-0.5" />
              <span>{t.auth.resetSuccess}</span>
            </div>
            <Link
              to="/login"
              className="block w-full text-center py-2.5 px-4 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
            >
              {t.auth.loginBtn}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-md border border-[#9E3B2E] bg-[#FDF2F0] px-4 py-3 text-xs text-[#7A261B]">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.newPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4636] mb-1">
                {t.auth.confirmPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
            >
              {t.auth.resetPasswordBtn}
            </button>
            <div className="text-center">
              <Link to="/login" className="text-xs font-medium text-[#668B4A] hover:underline">
                {t.common.back}
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
