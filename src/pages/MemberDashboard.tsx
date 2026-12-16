import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookMarked,
  BookOpen,
  Clock,
  Heart,
  LayoutDashboard,
  RefreshCw,
  User as UserIcon,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import {
  daysOverdue,
  daysUntilDue,
  formatCurrencyIdr,
  formatDate,
} from '../utils/helpers';
import { interpolate } from '../i18n/translations';
import { BookCard } from '../components/BookCard';

type MemberTab =
  | 'overview'
  | 'loans'
  | 'reservations'
  | 'favorites'
  | 'history'
  | 'notifications'
  | 'profile';

export const MemberDashboard: React.FC = () => {
  const { lang, t } = useLanguage();
  const {
    db,
    currentUser,
    renewBorrowing,
    cancelBorrowRequest,
    cancelReservation,
    markNotificationRead,
    markAllNotificationsRead,
    updateOwnProfile,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<MemberTab>('overview');

  // Profile form state
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [institution, setInstitution] = useState(currentUser?.institution || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [newPassword, setNewPassword] = useState('');

  const myBorrowings = useMemo(
    () =>
      db.borrowings
        .filter((tx) => tx.userId === currentUser?.id)
        .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()),
    [db.borrowings, currentUser?.id]
  );

  const activeLoans = myBorrowings.filter(
    (tx) => tx.status === 'borrowed' || tx.status === 'overdue'
  );
  const pendingRequests = myBorrowings.filter((tx) => tx.status === 'pending');
  const overdueLoans = myBorrowings.filter((tx) => tx.status === 'overdue');

  const myReservations = useMemo(
    () => db.reservations.filter((r) => r.userId === currentUser?.id),
    [db.reservations, currentUser?.id]
  );

  const myFavoriteBooks = useMemo(() => {
    const favIds = new Set(
      db.favorites.filter((f) => f.userId === currentUser?.id).map((f) => f.bookId)
    );
    return db.books.filter((b) => favIds.has(b.id));
  }, [db.favorites, db.books, currentUser?.id]);

  const myReadingHistory = useMemo(
    () =>
      db.readingHistory
        .filter((r) => r.userId === currentUser?.id)
        .sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime()),
    [db.readingHistory, currentUser?.id]
  );

  const myNotifications = useMemo(
    () =>
      db.notifications
        .filter((n) => n.userId === currentUser?.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [db.notifications, currentUser?.id]
  );

  const unreadCount = myNotifications.filter((n) => !n.read).length;

  if (!currentUser) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwnProfile({
      fullName,
      phone,
      institution,
      address,
      bio,
      password: newPassword.trim() ? newPassword.trim() : undefined,
    });
    setNewPassword('');
  };

  const navItems: { key: MemberTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'overview', label: t.member.tabOverview, icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      key: 'loans',
      label: t.member.tabLoans,
      icon: <BookMarked className="h-4 w-4" />,
      count: activeLoans.length + pendingRequests.length,
    },
    {
      key: 'reservations',
      label: t.member.tabReservations,
      icon: <Clock className="h-4 w-4" />,
      count: myReservations.filter((r) => r.status === 'active').length,
    },
    {
      key: 'favorites',
      label: t.member.tabFavorites,
      icon: <Heart className="h-4 w-4" />,
      count: myFavoriteBooks.length,
    },
    { key: 'history', label: t.member.tabHistory, icon: <BookOpen className="h-4 w-4" /> },
    {
      key: 'notifications',
      label: t.member.tabNotifications,
      icon: <Bell className="h-4 w-4" />,
      count: unreadCount,
    },
    { key: 'profile', label: t.member.tabProfile, icon: <UserIcon className="h-4 w-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
            <p className="font-mono text-xs text-[#668B4A] font-medium tabular-nums">
              {currentUser.memberCode}
            </p>
            <h1 className="font-serif text-xl font-bold text-[#3D2E22] mt-1">
              {currentUser.fullName}
            </h1>
            <p className="text-xs text-[#7C6857] mt-0.5">{currentUser.institution || currentUser.email}</p>
            <p className="text-[11px] text-[#7C6857] mt-3 pt-3 border-t border-[#EAE0C8]">
              {t.roles[currentUser.role]} · {t.member.joinedSince}{' '}
              {formatDate(currentUser.joinedAt, lang)}
            </p>
          </div>

          <nav className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-2 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors text-left ${
                  activeTab === item.key
                    ? 'bg-[#668B4A] text-[#FCF9F0]'
                    : 'text-[#5A4636] hover:bg-[#EFE5C8]/70'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      activeTab === item.key ? 'text-[#FCF9F0]' : 'text-[#7C6857]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <>
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
                <p className="text-xs uppercase tracking-wider text-[#668B4A] font-medium">
                  {t.member.title}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2E22] mt-1">
                  {t.member.welcome}, {currentUser.fullName}
                </h2>
                <div className="mt-6 pt-5 border-t border-[#DFD4B8] grid grid-cols-2 sm:grid-cols-4 gap-5">
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#3D2E22] tabular-nums">
                      {activeLoans.length}
                    </p>
                    <p className="text-xs text-[#7C6857] mt-0.5">{t.member.activeLoans}</p>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#668B4A] tabular-nums">
                      {pendingRequests.length}
                    </p>
                    <p className="text-xs text-[#7C6857] mt-0.5">{t.member.pendingRequests}</p>
                  </div>
                  <div>
                    <p
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        overdueLoans.length > 0 ? 'text-[#9E3B2E]' : 'text-[#3D2E22]'
                      }`}
                    >
                      {overdueLoans.length}
                    </p>
                    <p className="text-xs text-[#7C6857] mt-0.5">{t.member.overdueBooks}</p>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#3D2E22] tabular-nums">
                      {myFavoriteBooks.length}
                    </p>
                    <p className="text-xs text-[#7C6857] mt-0.5">{t.member.savedFavorites}</p>
                  </div>
                </div>
              </div>

              {/* Upcoming Deadlines */}
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-serif text-lg font-semibold text-[#3D2E22]">
                    {t.member.upcomingDeadlines}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('loans')}
                    className="text-xs font-medium text-[#668B4A] hover:underline"
                  >
                    {t.common.viewAll}
                  </button>
                </div>
                {activeLoans.length === 0 ? (
                  <p className="text-sm text-[#7C6857]">{t.member.noActiveLoans}</p>
                ) : (
                  <div className="divide-y divide-[#EAE0C8]">
                    {activeLoans.map((tx) => {
                      const book = db.books.find((b) => b.id === tx.bookId);
                      const copy = db.physicalCopies.find((c) => c.id === tx.copyId);
                      const late = daysOverdue(tx.dueDate);
                      const remaining = daysUntilDue(tx.dueDate);
                      return (
                        <div
                          key={tx.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/book/${tx.bookId}`}
                              className="font-serif font-semibold text-[#3D2E22] hover:text-[#668B4A] block truncate"
                            >
                              {book?.title}
                            </Link>
                            <p className="text-xs text-[#7C6857] font-mono tabular-nums mt-0.5">
                              {copy?.accessionNumber} · {formatDate(tx.dueDate, lang)}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {late > 0 ? (
                              <span className="text-xs font-semibold text-[#9E3B2E]">
                                {interpolate(t.member.overdueByDays, { days: late })} ·{' '}
                                {formatCurrencyIdr(late * db.settings.policy.finePerDayIdr)}
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-[#52733A]">
                                {interpolate(t.member.dueInDays, { days: Math.max(0, remaining) })}
                              </span>
                            )}
                            {tx.renewalsCount < db.settings.policy.maxRenewals && (
                              <button
                                type="button"
                                onClick={() => renewBorrowing(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#668B4A] text-xs font-medium text-[#52733A] hover:bg-[#668B4A] hover:text-[#FCF9F0] transition-colors whitespace-nowrap"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>{t.member.renewLoan}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'loans' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
                {t.member.tabLoans}
              </h2>
              {myBorrowings.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm text-[#7C6857]">{t.member.noActiveLoans}</p>
                  <Link
                    to="/catalog"
                    className="inline-block px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium"
                  >
                    {t.common.exploreCollections}
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                        <th className="py-2.5 pr-4 font-medium">ID</th>
                        <th className="py-2.5 px-3 font-medium">{t.bookDetail.title}</th>
                        <th className="py-2.5 px-3 font-medium">{t.common.status}</th>
                        <th className="py-2.5 px-3 font-medium">{t.member.upcomingDeadlines}</th>
                        <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE0C8]">
                      {myBorrowings.map((tx) => {
                        const book = db.books.find((b) => b.id === tx.bookId);
                        return (
                          <tr key={tx.id}>
                            <td className="py-3 pr-4 font-mono text-xs text-[#5A4636] tabular-nums">
                              {tx.transactionCode}
                            </td>
                            <td className="py-3 px-3">
                              <Link
                                to={`/book/${tx.bookId}`}
                                className="font-medium text-[#3D2E22] hover:text-[#668B4A]"
                              >
                                {book?.title}
                              </Link>
                              <p className="text-[11px] text-[#7C6857] mt-0.5">
                                {interpolate(t.member.renewedCount, {
                                  count: tx.renewalsCount,
                                  max: db.settings.policy.maxRenewals,
                                })}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-xs font-medium">
                              <span
                                className={
                                  tx.status === 'overdue'
                                    ? 'text-[#9E3B2E]'
                                    : tx.status === 'borrowed'
                                    ? 'text-[#52733A]'
                                    : tx.status === 'pending'
                                    ? 'text-[#8C5E1A]'
                                    : 'text-[#7C6857]'
                                }
                              >
                                {t.borrowStatus[tx.status]}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-xs text-[#5A4636] tabular-nums">
                              {tx.dueDate ? formatDate(tx.dueDate, lang) : formatDate(tx.requestDate, lang)}
                            </td>
                            <td className="py-3 pl-3 text-right">
                              {tx.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => cancelBorrowRequest(tx.id)}
                                  className="text-xs font-medium text-[#9E3B2E] hover:underline whitespace-nowrap"
                                >
                                  {t.member.cancelRequest}
                                </button>
                              )}
                              {(tx.status === 'borrowed' || tx.status === 'overdue') &&
                                tx.renewalsCount < db.settings.policy.maxRenewals && (
                                  <button
                                    type="button"
                                    onClick={() => renewBorrowing(tx.id)}
                                    className="text-xs font-medium text-[#668B4A] hover:underline whitespace-nowrap"
                                  >
                                    {t.member.renewLoan}
                                  </button>
                                )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reservations' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
                {t.member.tabReservations}
              </h2>
              {myReservations.length === 0 ? (
                <p className="text-sm text-[#7C6857]">{t.member.noReservations}</p>
              ) : (
                <div className="divide-y divide-[#EAE0C8]">
                  {myReservations.map((res) => {
                    const book = db.books.find((b) => b.id === res.bookId);
                    return (
                      <div
                        key={res.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <Link
                            to={`/book/${res.bookId}`}
                            className="font-serif font-semibold text-[#3D2E22] hover:text-[#668B4A]"
                          >
                            {book?.title}
                          </Link>
                          <p className="text-xs text-[#7C6857] mt-0.5">
                            {formatDate(res.createdAt, lang)} ·{' '}
                            <span className="font-medium text-[#5A4636]">
                              {t.reservationStatus[res.status]}
                            </span>
                          </p>
                        </div>
                        {res.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => cancelReservation(res.id)}
                            className="text-xs font-medium text-[#9E3B2E] hover:underline self-start sm:self-center"
                          >
                            {t.member.cancelReservation}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'favorites' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
                {t.member.tabFavorites}
              </h2>
              {myFavoriteBooks.length === 0 ? (
                <p className="text-sm text-[#7C6857]">{t.member.noFavorites}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {myFavoriteBooks.map((book) => (
                    <BookCard key={book.id} book={book} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
                {t.member.tabHistory}
              </h2>
              {myReadingHistory.length === 0 ? (
                <p className="text-sm text-[#7C6857]">{t.member.noReadingHistory}</p>
              ) : (
                <div className="divide-y divide-[#EAE0C8]">
                  {myReadingHistory.map((item) => {
                    const book = db.books.find((b) => b.id === item.bookId);
                    return (
                      <div
                        key={item.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/book/${item.bookId}`}
                            className="font-serif font-semibold text-[#3D2E22] hover:text-[#668B4A] block truncate"
                          >
                            {book?.title}
                          </Link>
                          <p className="text-xs text-[#7C6857] mt-0.5 tabular-nums">
                            {t.reader.pageLabel} {item.lastPage}/{item.totalPages} ({item.progressPercent}%) ·{' '}
                            {formatDate(item.lastReadAt, lang)}
                          </p>
                          <div className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-[#EFE5C8] overflow-hidden">
                            <div
                              className="h-full bg-[#668B4A]"
                              style={{ width: `${item.progressPercent}%` }}
                            />
                          </div>
                        </div>
                        <Link
                          to={`/reader/${item.bookId}/${item.digitalFileId}`}
                          className="px-3.5 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] whitespace-nowrap self-start sm:self-center"
                        >
                          {t.member.continueReading}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.member.tabNotifications}
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-[#668B4A] hover:underline"
                  >
                    {t.member.markAllRead}
                  </button>
                )}
              </div>
              {myNotifications.length === 0 ? (
                <p className="text-sm text-[#7C6857]">{t.member.noNotifications}</p>
              ) : (
                <div className="divide-y divide-[#EAE0C8]">
                  {myNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={`py-3.5 cursor-pointer ${
                        n.read ? 'opacity-75' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            n.type === 'overdue' ? 'text-[#9E3B2E]' : 'text-[#3D2E22]'
                          }`}
                        >
                          {lang === 'id' ? n.titleId : n.titleEn}
                        </p>
                        <span className="text-[11px] font-mono text-[#7C6857] tabular-nums">
                          {formatDate(n.createdAt, lang)}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A4636] mt-1 leading-relaxed">
                        {lang === 'id' ? n.messageId : n.messageEn}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-1">
                {t.member.tabProfile}
              </h2>
              <p className="text-xs text-[#7C6857] mb-6">{t.member.roleReadOnlyNote}</p>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5A4636] mb-1">
                      {t.auth.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5A4636] mb-1">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      disabled
                      value={currentUser.email}
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#EFE5C8]/60 text-sm text-[#7C6857]"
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
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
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
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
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
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.member.bio}
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.auth.newPassword} ({t.common.optional})
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
                >
                  {t.member.updateProfile}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
