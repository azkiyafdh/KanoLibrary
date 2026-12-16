import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Database,
  Download,
  FileEdit,
  History,
  RotateCcw,
  Settings,
  ShieldCheck,
  Upload,
  Users,
  BookOpen,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { BorrowingPolicy, UserRole, WebsiteContent } from '../types/library';
import { ReportsAnalytics } from '../components/ReportsAnalytics';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { downloadJson, formatDateTime } from '../utils/helpers';

type AdminTab = 'overview' | 'users' | 'policy' | 'content' | 'audit' | 'data';

export const AdminDashboard: React.FC = () => {
  const { lang, t } = useLanguage();
  const {
    db,
    currentUser,
    adminCreateUser,
    adminUpdateUser,
    updateBorrowingPolicy,
    updateWebsiteContent,
    importDatabaseJson,
    resetDemoData,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Create user form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('librarian');
  const [newPhone, setNewPhone] = useState('');
  const [newInst, setNewInst] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Policy form
  const [policyForm, setPolicyForm] = useState<BorrowingPolicy>(db.settings.policy);

  // CMS Content form
  const [contentForm, setContentForm] = useState<WebsiteContent>(db.settings.content);

  // Audit filter
  const [auditSearch, setAuditSearch] = useState('');

  if (!currentUser) return null;

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminCreateUser({
      fullName: newName,
      email: newEmail,
      password: newPass,
      role: newRole,
      phone: newPhone,
      institution: newInst,
      address: newAddr,
    });
    if (res.ok) {
      setNewName('');
      setNewEmail('');
      setNewPass('');
      setNewPhone('');
      setNewInst('');
      setNewAddr('');
    }
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    updateBorrowingPolicy({
      maxBooksPerMember: Math.max(1, Number(policyForm.maxBooksPerMember)),
      loanPeriodDays: Math.max(1, Number(policyForm.loanPeriodDays)),
      maxRenewals: Math.max(0, Number(policyForm.maxRenewals)),
      finePerDayIdr: Math.max(0, Number(policyForm.finePerDayIdr)),
      reservationHoldDays: Math.max(1, Number(policyForm.reservationHoldDays)),
    });
  };

  const handleSaveContent = (e: React.FormEvent) => {
    e.preventDefault();
    updateWebsiteContent(contentForm);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importDatabaseJson(text);
    if (res.ok) {
      // Refresh local form state after import
      window.location.reload();
    }
    e.target.value = '';
  };

  const filteredUsers = db.users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.memberCode.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const filteredLogs = db.auditLogs.filter((log) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      log.actorName.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.entity.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q)
    );
  });

  const navItems: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: t.admin.menuOverview, icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'users', label: t.admin.menuUsers, icon: <Users className="h-4 w-4" /> },
    { key: 'policy', label: t.admin.menuPolicy, icon: <Settings className="h-4 w-4" /> },
    { key: 'content', label: t.admin.menuContent, icon: <FileEdit className="h-4 w-4" /> },
    { key: 'audit', label: t.admin.menuAudit, icon: <History className="h-4 w-4" /> },
    { key: 'data', label: t.admin.menuData, icon: <Database className="h-4 w-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 pb-5 border-b border-[#DFD4B8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#668B4A] font-medium flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.roles.admin}</span>
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#3D2E22] mt-1">
            {t.admin.title}
          </h1>
          <p className="text-sm text-[#7C6857] mt-1">{t.admin.subtitle}</p>
        </div>
        <Link
          to="/dashboard/librarian"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#5A4636] bg-[#FCF9F0] text-sm font-medium text-[#3D2E22] hover:bg-[#5A4636] hover:text-[#FCF9F0] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <BookOpen className="h-4 w-4" />
          <span>{t.admin.openLibrarianTools}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-2 space-y-1 sticky top-20">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors text-left ${
                  activeTab === item.key
                    ? 'bg-[#668B4A] text-[#FCF9F0]'
                    : 'text-[#5A4636] hover:bg-[#EFE5C8]/70'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 min-w-0 space-y-6">
          {/* 1. OVERVIEW & SYSTEM STATISTICS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-4">
                  <p className="font-mono text-2xl font-semibold text-[#3D2E22] tabular-nums">
                    {db.users.length}
                  </p>
                  <p className="text-xs text-[#7C6857] mt-1">{t.admin.menuUsers}</p>
                </div>
                <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-4">
                  <p className="font-mono text-2xl font-semibold text-[#668B4A] tabular-nums">
                    {db.books.length}
                  </p>
                  <p className="text-xs text-[#7C6857] mt-1">{t.home.statsCollections}</p>
                </div>
                <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-4">
                  <p className="font-mono text-2xl font-semibold text-[#3D2E22] tabular-nums">
                    {db.borrowings.length}
                  </p>
                  <p className="text-xs text-[#7C6857] mt-1">{t.librarian.menuCirculation}</p>
                </div>
                <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-4">
                  <p className="font-mono text-2xl font-semibold text-[#3D2E22] tabular-nums">
                    {db.auditLogs.length}
                  </p>
                  <p className="text-xs text-[#7C6857] mt-1">{t.admin.menuAudit}</p>
                </div>
              </div>
              <ReportsAnalytics />
            </div>
          )}

          {/* 2. USER & ROLE MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateUser}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {t.admin.addUser}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={`${t.auth.fullName} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder={`${t.auth.email} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder={`${t.auth.password} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  >
                    <option value="member">{t.roles.member}</option>
                    <option value="librarian">{t.roles.librarian}</option>
                    <option value="admin">{t.roles.admin}</option>
                  </select>
                  <input
                    type="text"
                    value={newInst}
                    onChange={(e) => setNewInst(e.target.value)}
                    placeholder={t.auth.institution}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder={t.auth.phone}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={newAddr}
                    onChange={(e) => setNewAddr(e.target.value)}
                    placeholder={t.auth.address}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A]"
                  >
                    {t.admin.addUser}
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-serif text-lg font-semibold text-[#3D2E22]">
                    {t.admin.menuUsers} ({filteredUsers.length})
                  </h3>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={t.common.search}
                    className="px-3 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                        <th className="py-2 pr-3 font-medium">ID</th>
                        <th className="py-2 px-3 font-medium">{t.auth.fullName}</th>
                        <th className="py-2 px-3 font-medium">Role</th>
                        <th className="py-2 px-3 font-medium">{t.common.status}</th>
                        <th className="py-2 pl-3 font-medium text-right">{t.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE0C8]">
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === currentUser.id;
                        return (
                          <tr key={u.id}>
                            <td className="py-2.5 pr-3 font-mono text-[#668B4A]">
                              {u.memberCode}
                            </td>
                            <td className="py-2.5 px-3">
                              <p className="font-medium text-[#3D2E22]">{u.fullName}</p>
                              <p className="text-[11px] text-[#7C6857]">{u.email}</p>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                disabled={isSelf}
                                value={u.role}
                                onChange={(e) =>
                                  adminUpdateUser(u.id, { role: e.target.value as UserRole })
                                }
                                className="px-2 py-1 rounded border border-[#DFD4B8] bg-white text-xs disabled:opacity-50"
                              >
                                <option value="member">{t.roles.member}</option>
                                <option value="librarian">{t.roles.librarian}</option>
                                <option value="admin">{t.roles.admin}</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 font-medium">
                              <span className={u.active ? 'text-[#52733A]' : 'text-[#9E3B2E]'}>
                                {u.active ? t.admin.activeLabel : t.admin.inactiveLabel}
                              </span>
                            </td>
                            <td className="py-2.5 pl-3 text-right">
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => adminUpdateUser(u.id, { active: !u.active })}
                                className={`text-xs font-medium hover:underline disabled:opacity-40 ${
                                  u.active ? 'text-[#9E3B2E]' : 'text-[#52733A]'
                                }`}
                              >
                                {u.active ? t.admin.deactivate : t.admin.activate}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. BORROWING POLICY CONFIGURATION */}
          {activeTab === 'policy' && (
            <form
              onSubmit={handleSavePolicy}
              className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 space-y-5 max-w-2xl"
            >
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                {t.admin.menuPolicy}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.maxBooksLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={policyForm.maxBooksPerMember}
                    onChange={(e) =>
                      setPolicyForm((p) => ({
                        ...p,
                        maxBooksPerMember: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.loanDaysLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={policyForm.loanPeriodDays}
                    onChange={(e) =>
                      setPolicyForm((p) => ({
                        ...p,
                        loanPeriodDays: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.maxRenewalsLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={policyForm.maxRenewals}
                    onChange={(e) =>
                      setPolicyForm((p) => ({
                        ...p,
                        maxRenewals: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.finePerDayLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={policyForm.finePerDayIdr}
                    onChange={(e) =>
                      setPolicyForm((p) => ({
                        ...p,
                        finePerDayIdr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.reservationHoldLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={policyForm.reservationHoldDays}
                    onChange={(e) =>
                      setPolicyForm((p) => ({
                        ...p,
                        reservationHoldDays: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
              >
                {t.common.save}
              </button>
            </form>
          )}

          {/* 4. WEBSITE CONTENT MANAGEMENT (CMS) */}
          {activeTab === 'content' && (
            <form
              onSubmit={handleSaveContent}
              className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 space-y-5"
            >
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                {t.admin.menuContent}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHeroTitleId}
                  </label>
                  <input
                    type="text"
                    value={contentForm.heroTitleId}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, heroTitleId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHeroTitleEn}
                  </label>
                  <input
                    type="text"
                    value={contentForm.heroTitleEn}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, heroTitleEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHeroSubId}
                  </label>
                  <textarea
                    rows={2}
                    value={contentForm.heroSubtitleId}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, heroSubtitleId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHeroSubEn}
                  </label>
                  <textarea
                    rows={2}
                    value={contentForm.heroSubtitleEn}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, heroSubtitleEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsAboutId}
                  </label>
                  <textarea
                    rows={3}
                    value={contentForm.aboutIntroId}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, aboutIntroId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsAboutEn}
                  </label>
                  <textarea
                    rows={3}
                    value={contentForm.aboutIntroEn}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, aboutIntroEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHoursId}
                  </label>
                  <input
                    type="text"
                    value={contentForm.openingHoursId}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, openingHoursId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsHoursEn}
                  </label>
                  <input
                    type="text"
                    value={contentForm.openingHoursEn}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, openingHoursEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsAnnouncementId}
                  </label>
                  <input
                    type="text"
                    value={contentForm.announcementId}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, announcementId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.admin.cmsAnnouncementEn}
                  </label>
                  <input
                    type="text"
                    value={contentForm.announcementEn}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, announcementEn: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.auth.address}
                  </label>
                  <input
                    type="text"
                    value={contentForm.address}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, address: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.auth.email}
                  </label>
                  <input
                    type="text"
                    value={contentForm.email}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, email: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.auth.phone}
                  </label>
                  <input
                    type="text"
                    value={contentForm.phone}
                    onChange={(e) =>
                      setContentForm((c) => ({ ...c, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#3D2E22]">
                <input
                  type="checkbox"
                  checked={contentForm.showAnnouncement}
                  onChange={(e) =>
                    setContentForm((c) => ({ ...c, showAnnouncement: e.target.checked }))
                  }
                  className="accent-[#668B4A]"
                />
                <span>{t.admin.cmsShowAnnouncement}</span>
              </label>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
              >
                {t.common.save}
              </button>
            </form>
          )}

          {/* 5. AUDIT LOGS */}
          {activeTab === 'audit' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.admin.menuAudit} ({filteredLogs.length})
                </h2>
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder={t.common.search}
                  className="px-3 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                      <th className="py-2 pr-3 font-medium">{t.admin.auditTime}</th>
                      <th className="py-2 px-3 font-medium">{t.admin.auditActor}</th>
                      <th className="py-2 px-3 font-medium">{t.admin.auditAction}</th>
                      <th className="py-2 pl-3 font-medium">{t.admin.auditDetails}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {filteredLogs.slice(0, 60).map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-[#7C6857] whitespace-nowrap tabular-nums">
                          {formatDateTime(log.timestamp, lang)}
                        </td>
                        <td className="py-2.5 px-3 text-[#3D2E22] font-medium whitespace-nowrap">
                          {log.actorName}{' '}
                          <span className="text-[10px] text-[#7C6857]">
                            ({t.roles[log.actorRole]})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#668B4A] whitespace-nowrap">
                          {log.action}
                        </td>
                        <td className="py-2.5 pl-3 text-[#5A4636]">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. DATA BACKUP, RESTORE & DEMO RESET */}
          {activeTab === 'data' && (
            <div className="space-y-6">
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.admin.backupTitle}
                </h2>
                <p className="text-sm text-[#5A4636] leading-relaxed">
                  {t.admin.backupDesc}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      downloadJson(
                        `kano-library-backup-${new Date().toISOString().slice(0, 10)}.json`,
                        db
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
                  >
                    <Download className="h-4 w-4" />
                    <span>{t.admin.exportBackup}</span>
                  </button>

                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#5A4636] text-sm font-medium text-[#3D2E22] hover:bg-[#EFE5C8] cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>{t.admin.importBackup}</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportJson}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-md border border-[#9E3B2E]/40 bg-[#FCF9F0] p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold text-[#7A261B]">
                  {t.admin.resetDemoTitle}
                </h2>
                <p className="text-sm text-[#5A4636] leading-relaxed">
                  {t.admin.resetDemoDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#9E3B2E] text-[#FCF9F0] text-sm font-medium hover:bg-[#822E23]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.admin.resetDemoBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title={t.admin.resetDemoTitle}
        message={t.admin.resetDemoConfirm}
        confirmLabel={t.admin.resetDemoBtn}
        onConfirm={() => {
          setConfirmResetOpen(false);
          void resetDemoData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
