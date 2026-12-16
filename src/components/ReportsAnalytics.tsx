import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import {
  daysOverdue,
  exportToCsv,
  formatCurrencyIdr,
  formatDate,
} from '../utils/helpers';

const PIE_COLORS = ['#668B4A', '#5A4636', '#A0866B'];

export const ReportsAnalytics: React.FC = () => {
  const { lang, t } = useLanguage();
  const { db } = useLibrary();

  const collectionBreakdown = useMemo(() => {
    const physicalOnly = db.books.filter((b) => b.collectionType === 'physical').length;
    const digitalOnly = db.books.filter((b) => b.collectionType === 'digital').length;
    const both = db.books.filter((b) => b.collectionType === 'both').length;
    return [
      { name: t.collectionTypes.physical, value: physicalOnly },
      { name: t.collectionTypes.digital, value: digitalOnly },
      { name: t.collectionTypes.both, value: both },
    ];
  }, [db.books, t.collectionTypes]);

  const categoryData = useMemo(() => {
    return db.categories.map((cat) => ({
      code: cat.ddcRange,
      name: `${cat.ddcRange} ${lang === 'id' ? cat.nameId : cat.nameEn}`,
      count: db.books.filter((b) => b.categoryIds.includes(cat.id)).length,
    }));
  }, [db.categories, db.books, lang]);

  const monthlyData = useMemo(() => {
    const buckets: Record<string, { label: string; borrows: number; additions: number }> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
        month: 'short',
        year: '2-digit',
      }).format(d);
      buckets[key] = { label, borrows: 0, additions: 0 };
    }
    for (const tx of db.borrowings) {
      const key = (tx.borrowDate || tx.requestDate).slice(0, 7);
      if (buckets[key]) buckets[key].borrows += 1;
    }
    for (const b of db.books) {
      const key = b.addedAt.slice(0, 7);
      if (buckets[key]) buckets[key].additions += 1;
    }
    return Object.values(buckets);
  }, [db.borrowings, db.books, lang]);

  const mostBorrowedBooks = useMemo(() => {
    return [...db.books]
      .sort((a, b) => b.borrowCount - a.borrowCount)
      .slice(0, 6);
  }, [db.books]);

  const mostActiveMembers = useMemo(() => {
    const memberCounts = db.users
      .filter((u) => u.role === 'member')
      .map((member) => ({
        member,
        count: db.borrowings.filter((tx) => tx.userId === member.id).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    return memberCounts;
  }, [db.users, db.borrowings]);

  const overdueTransactions = useMemo(() => {
    return db.borrowings.filter((tx) => tx.status === 'overdue');
  }, [db.borrowings]);

  const handleExportCollections = () => {
    exportToCsv(
      'kano-library-collections.csv',
      ['ID', 'Title', 'Author', 'Publisher', 'Year', 'DDC', 'ISBN', 'Type', 'Format', 'Borrows', 'Views'],
      db.books.map((b) => [
        b.accessionNumber,
        b.title,
        db.authors.find((a) => a.id === b.mainAuthorId)?.name || '',
        db.publishers.find((p) => p.id === b.publisherId)?.name || '',
        b.publicationYear,
        b.ddcNumber,
        b.isbn,
        b.collectionType,
        b.formatSubtype,
        b.borrowCount,
        b.viewCount,
      ])
    );
  };

  const handleExportCirculation = () => {
    exportToCsv(
      'kano-library-circulation.csv',
      ['Code', 'Member', 'Book', 'Copy', 'Requested', 'Borrowed', 'Due Date', 'Returned', 'Status', 'Renewals'],
      db.borrowings.map((tx) => [
        tx.transactionCode,
        db.users.find((u) => u.id === tx.userId)?.fullName || tx.userId,
        db.books.find((b) => b.id === tx.bookId)?.title || tx.bookId,
        db.physicalCopies.find((c) => c.id === tx.copyId)?.accessionNumber || '',
        tx.requestDate.slice(0, 10),
        tx.borrowDate?.slice(0, 10) || '',
        tx.dueDate?.slice(0, 10) || '',
        tx.returnDate?.slice(0, 10) || '',
        tx.status,
        tx.renewalsCount,
      ])
    );
  };

  const handleExportOverdue = () => {
    exportToCsv(
      'kano-library-overdue.csv',
      ['Code', 'Member', 'Email', 'Book', 'Due Date', 'Days Overdue', 'Estimated Fine (IDR)'],
      overdueTransactions.map((tx) => {
        const user = db.users.find((u) => u.id === tx.userId);
        const book = db.books.find((b) => b.id === tx.bookId);
        const late = daysOverdue(tx.dueDate);
        return [
          tx.transactionCode,
          user?.fullName || '',
          user?.email || '',
          book?.title || '',
          tx.dueDate?.slice(0, 10) || '',
          late,
          late * db.settings.policy.finePerDayIdr,
        ];
      })
    );
  };

  const handleExportMembers = () => {
    exportToCsv(
      'kano-library-members.csv',
      ['Member Code', 'Full Name', 'Email', 'Role', 'Institution', 'Active', 'Joined'],
      db.users.map((u) => [
        u.memberCode,
        u.fullName,
        u.email,
        u.role,
        u.institution,
        u.active ? 'Active' : 'Inactive',
        u.joinedAt.slice(0, 10),
      ])
    );
  };

  return (
    <div className="space-y-8">
      {/* Header & CSV Export Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#DFD4B8]">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#3D2E22]">
            {t.reports.title}
          </h2>
          <p className="text-sm text-[#7C6857] mt-1">{t.reports.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCollections}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs font-medium text-[#5A4636] hover:bg-[#EFE5C8] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportCollectionCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCirculation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs font-medium text-[#5A4636] hover:bg-[#EFE5C8] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportCirculationCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleExportOverdue}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs font-medium text-[#5A4636] hover:bg-[#EFE5C8] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportOverdueCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleExportMembers}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#668B4A] text-xs font-medium text-[#FCF9F0] hover:bg-[#52733A] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.reports.exportMembersCsv}</span>
          </button>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
          <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
            {t.reports.collectionSummary}
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={collectionBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {collectionBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-[#5A4636]">
            {collectionBreakdown.map((item, idx) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: PIE_COLORS[idx] }}
                />
                <span>
                  {item.name}: <strong className="font-mono tabular-nums">{item.value}</strong>
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
          <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
            {t.reports.monthlyBorrowing} & {t.reports.collectionGrowth}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DAC0" />
                <XAxis dataKey="label" tick={{ fill: '#5A4636', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#5A4636', fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="borrows"
                  name={t.reports.borrowsCount}
                  stroke="#668B4A"
                  fill="#668B4A"
                  fillOpacity={0.22}
                />
                <Area
                  type="monotone"
                  dataKey="additions"
                  name={t.reports.collectionGrowth}
                  stroke="#5A4636"
                  fill="#5A4636"
                  fillOpacity={0.14}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Distribution Bar Chart */}
      <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
        <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
          {t.reports.categoryDistribution}
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DAC0" />
              <XAxis dataKey="code" tick={{ fill: '#5A4636', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#5A4636', fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name={t.home.statsCollections} fill="#668B4A" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables Row: Most Borrowed & Most Active Members */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
          <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
            {t.reports.mostBorrowed}
          </h3>
          <div className="divide-y divide-[#EAE0C8] text-sm">
            {mostBorrowedBooks.map((book) => (
              <div key={book.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-[#3D2E22] truncate">{book.title}</p>
                  <p className="text-xs text-[#7C6857] font-mono tabular-nums">
                    DDC {book.ddcNumber}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#668B4A] tabular-nums shrink-0">
                  {book.borrowCount}×
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
          <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
            {t.reports.mostActiveMembers}
          </h3>
          <div className="divide-y divide-[#EAE0C8] text-sm">
            {mostActiveMembers.map(({ member, count }) => (
              <div key={member.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-[#3D2E22] truncate">{member.fullName}</p>
                  <p className="text-xs text-[#7C6857] truncate">
                    {member.memberCode} · {member.institution}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#5A4636] tabular-nums shrink-0">
                  {count} {t.reports.borrowsCount.toLowerCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Overdue Transactions Table */}
      <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
        <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-4">
          {t.reports.overdueReport} ({overdueTransactions.length})
        </h3>
        {overdueTransactions.length === 0 ? (
          <p className="text-sm text-[#7C6857]">{t.common.emptyState}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                  <th className="py-2.5 pr-4 font-medium">ID</th>
                  <th className="py-2.5 px-4 font-medium">{t.roles.member}</th>
                  <th className="py-2.5 px-4 font-medium">{t.bookDetail.title}</th>
                  <th className="py-2.5 px-4 font-medium">{t.member.upcomingDeadlines}</th>
                  <th className="py-2.5 pl-4 font-medium text-right">{t.reports.estFine}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0C8]">
                {overdueTransactions.map((tx) => {
                  const user = db.users.find((u) => u.id === tx.userId);
                  const book = db.books.find((b) => b.id === tx.bookId);
                  const lateDays = daysOverdue(tx.dueDate);
                  return (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-[#5A4636] tabular-nums">
                        {tx.transactionCode}
                      </td>
                      <td className="py-2.5 px-4 text-[#3D2E22] font-medium">
                        {user?.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-[#5A4636]">{book?.title}</td>
                      <td className="py-2.5 px-4 text-[#9E3B2E] font-mono text-xs tabular-nums">
                        {formatDate(tx.dueDate, lang)} ({lateDays}d)
                      </td>
                      <td className="py-2.5 pl-4 text-right font-mono text-xs font-semibold text-[#9E3B2E] tabular-nums">
                        {formatCurrencyIdr(lateDays * db.settings.policy.finePerDayIdr)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
