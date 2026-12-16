import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, Menu, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';

interface LayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ children, hideFooter = false }) => {
  const { lang, setLang, t } = useLanguage();
  const { db, currentUser, logout, toasts, dismissToast } = useLibrary();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const content = db.settings.content;
  const announcement = lang === 'id' ? content.announcementId : content.announcementEn;

  const dashboardPath =
    currentUser?.role === 'admin'
      ? '/dashboard/admin'
      : currentUser?.role === 'librarian'
      ? '/dashboard/librarian'
      : '/dashboard/member';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
      isActive
        ? 'border-[#668B4A] text-[#3D2E22]'
        : 'border-transparent text-[#5A4636] hover:text-[#668B4A]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F1DC] text-[#5A4636]">
      {/* Optional CMS Announcement Ribbon */}
      {content.showAnnouncement && announcement && (
        <div className="bg-[#5A4636] text-[#F8F1DC] text-xs py-2 px-4 text-center">
          <div className="max-w-7xl mx-auto truncate">{announcement}</div>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#F8F1DC]/95 backdrop-blur-sm border-b border-[#DFD4B8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span className="h-8 w-8 rounded-sm bg-[#668B4A] text-[#F8F1DC] flex items-center justify-center transition-colors group-hover:bg-[#52733A]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="font-serif text-lg font-bold tracking-tight text-[#3D2E22]">
              {content.libraryName}
            </span>
          </Link>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7"
          >
            <NavLink to="/" end className={navLinkClass}>
              {t.nav.home}
            </NavLink>
            <NavLink to="/catalog" className={navLinkClass}>
              {t.nav.catalog}
            </NavLink>
            <NavLink to="/digital" className={navLinkClass}>
              {t.nav.digital}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t.nav.about}
            </NavLink>
          </nav>

          {/* Zone 3: Language Switcher + Account Action */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">
            <div
              role="group"
              aria-label="Language Switcher"
              className="flex items-center rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setLang('id')}
                className={`px-2.5 py-1 rounded-sm font-medium transition-colors whitespace-nowrap ${
                  lang === 'id'
                    ? 'bg-[#668B4A] text-[#FCF9F0]'
                    : 'text-[#5A4636] hover:text-[#3D2E22]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-sm font-medium transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#668B4A] text-[#FCF9F0]'
                    : 'text-[#5A4636] hover:text-[#3D2E22]'
                }`}
              >
                EN
              </button>
            </div>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <Link
                  to={dashboardPath}
                  className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors whitespace-nowrap shrink-0"
                >
                  {currentUser.role === 'admin'
                    ? t.nav.adminDashboard
                    : currentUser.role === 'librarian'
                    ? t.nav.librarianDashboard
                    : t.nav.memberDashboard}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.nav.logout}
                  aria-label={t.nav.logout}
                  className="p-2 rounded-md border border-[#DFD4B8] text-[#5A4636] hover:bg-[#EFE5C8] transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#5A4636] hover:text-[#668B4A] transition-colors whitespace-nowrap shrink-0 px-2 py-1"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'id' ? 'en' : 'id')}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-[#5A4636]"
            >
              {lang === 'id' ? 'EN' : 'ID'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={t.nav.menu}
              className="p-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-[#5A4636]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#DFD4B8] bg-[#FCF9F0] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-[#3D2E22] hover:text-[#668B4A]"
              >
                {t.nav.home}
              </Link>
              <Link
                to="/catalog"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-[#3D2E22] hover:text-[#668B4A]"
              >
                {t.nav.catalog}
              </Link>
              <Link
                to="/digital"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-[#3D2E22] hover:text-[#668B4A]"
              >
                {t.nav.digital}
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-[#3D2E22] hover:text-[#668B4A]"
              >
                {t.nav.about}
              </Link>
            </div>
            <div className="pt-3 border-t border-[#DFD4B8] flex flex-col gap-2">
              {currentUser ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium"
                  >
                    {t.nav.dashboard} ({currentUser.fullName})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 rounded-md border border-[#DFD4B8] text-sm font-medium text-[#5A4636]"
                  >
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-md border border-[#DFD4B8] text-sm font-medium text-[#5A4636]"
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium"
                  >
                    {t.nav.register}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-md ${
                toast.type === 'success'
                  ? 'bg-[#FCF9F0] border-[#668B4A] text-[#3D2E22]'
                  : toast.type === 'error'
                  ? 'bg-[#FCF9F0] border-[#9E3B2E] text-[#7A261B]'
                  : toast.type === 'warning'
                  ? 'bg-[#FCF9F0] border-[#B47829] text-[#6B4514]'
                  : 'bg-[#FCF9F0] border-[#5A4636] text-[#3D2E22]'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-[#668B4A] shrink-0 mt-0.5" />
              ) : toast.type === 'error' || toast.type === 'warning' ? (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <Info className="h-4 w-4 text-[#5A4636] shrink-0 mt-0.5" />
              )}
              <p className="flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t.common.close}
                className="text-[#7C6857] hover:text-[#3D2E22]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      {!hideFooter && (
        <footer className="border-t border-[#DFD4B8] bg-[#EFE5C8]/70 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#DFD4B8]">
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="h-7 w-7 rounded-sm bg-[#668B4A] text-[#F8F1DC] flex items-center justify-center">
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-serif text-lg font-bold text-[#3D2E22]">
                    {content.libraryName}
                  </span>
                </div>
                <p className="font-serif italic text-sm text-[#668B4A]">
                  {content.tagline}
                </p>
                <p className="text-sm text-[#5A4636] leading-relaxed max-w-md">
                  {lang === 'id' ? content.visionId : content.visionEn}
                </p>
              </div>

              <div className="md:col-span-3 space-y-2.5">
                <h4 className="font-serif text-sm font-semibold text-[#3D2E22]">
                  {t.nav.menu}
                </h4>
                <ul className="space-y-2 text-sm text-[#5A4636]">
                  <li>
                    <Link to="/" className="hover:text-[#668B4A] transition-colors">
                      {t.nav.home}
                    </Link>
                  </li>
                  <li>
                    <Link to="/catalog" className="hover:text-[#668B4A] transition-colors">
                      {t.nav.catalog}
                    </Link>
                  </li>
                  <li>
                    <Link to="/digital" className="hover:text-[#668B4A] transition-colors">
                      {t.nav.digital}
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="hover:text-[#668B4A] transition-colors">
                      {t.nav.about}
                    </Link>
                  </li>
                  <li>
                    <Link to="/staff/login" className="hover:text-[#668B4A] transition-colors">
                      {t.nav.staffPortal}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-2.5 text-sm text-[#5A4636]">
                <h4 className="font-serif text-sm font-semibold text-[#3D2E22]">
                  {t.aboutPage.contactTitle}
                </h4>
                <p>{content.address}</p>
                <p>{lang === 'id' ? content.openingHoursId : content.openingHoursEn}</p>
                <p>
                  {content.email} · {content.phone}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#7C6857]">
              <p>
                © {new Date().getFullYear()} {content.libraryName}. {content.tagline}
              </p>
              <div className="flex items-center gap-4">
                <Link to="/catalog" className="hover:text-[#3D2E22] transition-colors">
                  {t.nav.catalog}
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/about" className="hover:text-[#3D2E22] transition-colors">
                  {t.nav.about}
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/staff/login" className="hover:text-[#3D2E22] transition-colors">
                  {t.nav.staffPortal}
                </Link>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
