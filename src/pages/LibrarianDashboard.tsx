import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookCopy,
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  FilePlus2,
  FileText,
  FolderTree,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import {
  Book,
  BookCondition,
  DigitalAccessLevel,
  PhysicalCopyStatus,
} from '../types/library';
import { CatalogingForm } from '../components/CatalogingForm';
import { ReportsAnalytics } from '../components/ReportsAnalytics';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  daysOverdue,
  formatCurrencyIdr,
  formatDate,
  formatFileSize,
} from '../utils/helpers';

type LibTab =
  | 'overview'
  | 'collections'
  | 'cataloging'
  | 'authors'
  | 'publishers'
  | 'categories'
  | 'copies'
  | 'digital'
  | 'circulation'
  | 'reservations'
  | 'members'
  | 'reports';

export const LibrarianDashboard: React.FC = () => {
  const { lang, t } = useLanguage();
  const {
    db,
    deleteBook,
    addAuthor,
    updateAuthor,
    deleteAuthor,
    addPublisher,
    updatePublisher,
    deletePublisher,
    addCategory,
    updateCategory,
    deleteCategory,
    addPhysicalCopy,
    updatePhysicalCopy,
    deletePhysicalCopy,
    uploadDigitalFile,
    updateDigitalFile,
    deleteDigitalFile,
    approveBorrowRequest,
    rejectBorrowRequest,
    recordBookReturn,
    renewBorrowing,
    fulfillReservation,
    cancelReservation,
    sendMemberReminder,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<LibTab>('overview');
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    message: string;
    onConfirm: () => void;
  }>({ open: false, message: '', onConfirm: () => {} });

  // Collection table state
  const [bookSearch, setBookSearch] = useState('');
  const [bookTypeFilter, setBookTypeFilter] = useState('');
  const [bookPage, setBookPage] = useState(1);

  // Author form state
  const [autEditId, setAutEditId] = useState<string | null>(null);
  const [autName, setAutName] = useState('');
  const [autBirth, setAutBirth] = useState('');
  const [autNat, setAutNat] = useState('Indonesia');
  const [autBio, setAutBio] = useState('');

  // Publisher form state
  const [pubEditId, setPubEditId] = useState<string | null>(null);
  const [pubName, setPubName] = useState('');
  const [pubCity, setPubCity] = useState('');
  const [pubCountry, setPubCountry] = useState('Indonesia');
  const [pubWeb, setPubWeb] = useState('');
  const [pubYear, setPubYear] = useState('');

  // Category form state
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catDdc, setCatDdc] = useState('');
  const [catNameId, setCatNameId] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catDescId, setCatDescId] = useState('');
  const [catDescEn, setCatDescEn] = useState('');

  // Physical Copy form state
  const [copySearch, setCopySearch] = useState('');
  const [copyBookId, setCopyBookId] = useState(db.books[0]?.id || '');
  const [copyAcc, setCopyAcc] = useState('');
  const [copyBarcode, setCopyBarcode] = useState('');
  const [copyShelf, setCopyShelf] = useState('Rak A1 – Lt. 1');
  const [copyCondition, setCopyCondition] = useState<BookCondition>('good');
  const [copyStatus, setCopyStatus] = useState<PhysicalCopyStatus>('available');

  // Digital upload form state
  const [digBookId, setDigBookId] = useState(db.books[0]?.id || '');
  const [digFile, setDigFile] = useState<File | null>(null);
  const [digAccess, setDigAccess] = useState<DigitalAccessLevel>('public');
  const [digAllowDl, setDigAllowDl] = useState(true);
  const [digDesc, setDigDesc] = useState('');
  const [uploading, setUploading] = useState(false);

  // Circulation state
  const [circFilter, setCircFilter] = useState<'all' | 'pending' | 'active' | 'overdue' | 'history'>('all');
  const [selectedCopyByTx, setSelectedCopyByTx] = useState<Record<string, string>>({});

  // Member search
  const [memberSearch, setMemberSearch] = useState('');

  // KPI Metrics
  const kpis = useMemo(() => {
    const physicalTitles = db.books.filter(
      (b) => b.collectionType === 'physical' || b.collectionType === 'both'
    ).length;
    const digitalTitles = db.books.filter(
      (b) => b.collectionType === 'digital' || b.collectionType === 'both'
    ).length;
    const members = db.users.filter((u) => u.role === 'member').length;
    const activeLoans = db.borrowings.filter(
      (tx) => tx.status === 'borrowed' || tx.status === 'overdue'
    ).length;
    const pending = db.borrowings.filter((tx) => tx.status === 'pending').length;
    const overdue = db.borrowings.filter((tx) => tx.status === 'overdue').length;
    return {
      total: db.books.length,
      physicalTitles,
      digitalTitles,
      members,
      activeLoans,
      pending,
      overdue,
    };
  }, [db]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return db.books.filter((b) => {
      if (bookTypeFilter && b.collectionType !== bookTypeFilter) return false;
      if (!q) return true;
      const author = db.authors.find((a) => a.id === b.mainAuthorId);
      return (
        b.title.toLowerCase().includes(q) ||
        b.ddcNumber.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        (author?.name || '').toLowerCase().includes(q)
      );
    });
  }, [db.books, db.authors, bookSearch, bookTypeFilter]);

  const BOOKS_PER_PAGE = 10;
  const bookTotalPages = Math.max(1, Math.ceil(filteredBooks.length / BOOKS_PER_PAGE));
  const safeBookPage = Math.min(bookPage, bookTotalPages);
  const pagedBooks = filteredBooks.slice(
    (safeBookPage - 1) * BOOKS_PER_PAGE,
    safeBookPage * BOOKS_PER_PAGE
  );

  const filteredCopies = useMemo(() => {
    const q = copySearch.trim().toLowerCase();
    return db.physicalCopies.filter((c) => {
      if (!q) return true;
      const book = db.books.find((b) => b.id === c.bookId);
      return (
        c.accessionNumber.toLowerCase().includes(q) ||
        c.barcode.toLowerCase().includes(q) ||
        c.shelfLocation.toLowerCase().includes(q) ||
        (book?.title || '').toLowerCase().includes(q)
      );
    });
  }, [db.physicalCopies, db.books, copySearch]);

  const filteredBorrowings = useMemo(() => {
    return db.borrowings.filter((tx) => {
      if (circFilter === 'pending') return tx.status === 'pending';
      if (circFilter === 'active') return tx.status === 'borrowed' || tx.status === 'overdue';
      if (circFilter === 'overdue') return tx.status === 'overdue';
      if (circFilter === 'history') return tx.status === 'returned' || tx.status === 'rejected';
      return true;
    });
  }, [db.borrowings, circFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return db.users.filter((u) => {
      if (u.role !== 'member') return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.memberCode.toLowerCase().includes(q)
      );
    });
  }, [db.users, memberSearch]);

  const menu: { key: LibTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'overview', label: t.librarian.menuOverview, icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: 'collections', label: t.librarian.menuCollections, icon: <BookOpen className="h-4 w-4" /> },
    { key: 'cataloging', label: t.librarian.menuCataloging, icon: <FilePlus2 className="h-4 w-4" /> },
    { key: 'authors', label: t.librarian.menuAuthors, icon: <Users className="h-4 w-4" /> },
    { key: 'publishers', label: t.librarian.menuPublishers, icon: <Building2 className="h-4 w-4" /> },
    { key: 'categories', label: t.librarian.menuCategories, icon: <FolderTree className="h-4 w-4" /> },
    { key: 'copies', label: t.librarian.menuCopies, icon: <BookCopy className="h-4 w-4" /> },
    { key: 'digital', label: t.librarian.menuDigital, icon: <FileText className="h-4 w-4" /> },
    {
      key: 'circulation',
      label: t.librarian.menuCirculation,
      icon: <RefreshCw className="h-4 w-4" />,
      badge: kpis.pending + kpis.overdue,
    },
    {
      key: 'reservations',
      label: t.librarian.menuReservations,
      icon: <CalendarClock className="h-4 w-4" />,
      badge: db.reservations.filter((r) => r.status === 'active').length,
    },
    { key: 'members', label: t.librarian.menuMembers, icon: <Users className="h-4 w-4" /> },
    { key: 'reports', label: t.librarian.menuReports, icon: <BarChart3 className="h-4 w-4" /> },
  ];

  // Handlers
  const handleSaveAuthor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!autName.trim()) return;
    if (autEditId) {
      updateAuthor(autEditId, {
        name: autName.trim(),
        birthYear: autBirth.trim(),
        nationality: autNat.trim(),
        biography: autBio.trim(),
      });
    } else {
      addAuthor({
        name: autName.trim(),
        birthYear: autBirth.trim(),
        nationality: autNat.trim(),
        biography: autBio.trim(),
      });
    }
    setAutEditId(null);
    setAutName('');
    setAutBirth('');
    setAutNat('Indonesia');
    setAutBio('');
  };

  const handleSavePublisher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubName.trim()) return;
    if (pubEditId) {
      updatePublisher(pubEditId, {
        name: pubName.trim(),
        city: pubCity.trim(),
        country: pubCountry.trim(),
        website: pubWeb.trim(),
        foundedYear: pubYear.trim(),
      });
    } else {
      addPublisher({
        name: pubName.trim(),
        city: pubCity.trim(),
        country: pubCountry.trim(),
        website: pubWeb.trim(),
        foundedYear: pubYear.trim(),
      });
    }
    setPubEditId(null);
    setPubName('');
    setPubCity('');
    setPubCountry('Indonesia');
    setPubWeb('');
    setPubYear('');
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catDdc.trim() || !catNameId.trim()) return;
    const payload = {
      ddcRange: catDdc.trim(),
      nameId: catNameId.trim(),
      nameEn: catNameEn.trim() || catNameId.trim(),
      descriptionId: catDescId.trim(),
      descriptionEn: catDescEn.trim(),
    };
    if (catEditId) {
      updateCategory(catEditId, payload);
    } else {
      addCategory(payload);
    }
    setCatEditId(null);
    setCatDdc('');
    setCatNameId('');
    setCatNameEn('');
    setCatDescId('');
    setCatDescEn('');
  };

  const handleAddCopy = (e: React.FormEvent) => {
    e.preventDefault();
    const book = db.books.find((b) => b.id === copyBookId);
    if (!book) return;
    const res = addPhysicalCopy({
      bookId: book.id,
      accessionNumber: copyAcc.trim(),
      barcode: copyBarcode.trim(),
      shelfLocation: copyShelf.trim(),
      ddcNumber: book.ddcNumber,
      status: copyStatus,
      condition: copyCondition,
    });
    if (res.ok) {
      setCopyAcc('');
      setCopyBarcode('');
    }
  };

  const handleUploadDigital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!digFile || !digBookId) return;
    setUploading(true);
    const res = await uploadDigitalFile({
      bookId: digBookId,
      file: digFile,
      accessLevel: digAccess,
      allowDownload: digAllowDl,
      description: digDesc,
    });
    setUploading(false);
    if (res.ok) {
      setDigFile(null);
      setDigDesc('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 pb-5 border-b border-[#DFD4B8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#3D2E22]">
            {t.librarian.title}
          </h1>
          <p className="text-sm text-[#7C6857] mt-1">{t.librarian.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingBook(null);
            setActiveTab('cataloging');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>{t.librarian.addBook}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation (260px on desktop) */}
        <aside className="lg:col-span-3">
          <nav className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-2 space-y-0.5 sticky top-20">
            {menu.map((item) => (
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
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      activeTab === item.key ? 'text-[#FCF9F0]' : 'text-[#9E3B2E] font-semibold'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace Panel */}
        <div className="lg:col-span-9 min-w-0">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[
                  { label: t.librarian.kpiTotalCollections, value: kpis.total, tone: 'text-[#3D2E22]' },
                  { label: t.librarian.kpiPhysical, value: kpis.physicalTitles, tone: 'text-[#3D2E22]' },
                  { label: t.librarian.kpiDigital, value: kpis.digitalTitles, tone: 'text-[#668B4A]' },
                  { label: t.librarian.kpiMembers, value: kpis.members, tone: 'text-[#3D2E22]' },
                  { label: t.librarian.kpiActiveLoans, value: kpis.activeLoans, tone: 'text-[#52733A]' },
                  { label: t.librarian.kpiPending, value: kpis.pending, tone: 'text-[#8C5E1A]' },
                  { label: t.librarian.kpiOverdue, value: kpis.overdue, tone: 'text-[#9E3B2E]' },
                  { label: t.home.statsPhysical, value: db.physicalCopies.length, tone: 'text-[#3D2E22]' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-4"
                  >
                    <p className={`font-mono text-2xl font-semibold tabular-nums ${stat.tone}`}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-[#7C6857] mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Pending Requests Quick Action Box */}
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                    {t.librarian.kpiPending} ({kpis.pending})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setCircFilter('pending');
                      setActiveTab('circulation');
                    }}
                    className="text-xs font-medium text-[#668B4A] hover:underline"
                  >
                    {t.common.viewAll}
                  </button>
                </div>
                {kpis.pending === 0 ? (
                  <p className="text-sm text-[#7C6857]">{t.common.emptyState}</p>
                ) : (
                  <div className="divide-y divide-[#EAE0C8]">
                    {db.borrowings
                      .filter((tx) => tx.status === 'pending')
                      .map((tx) => {
                        const user = db.users.find((u) => u.id === tx.userId);
                        const book = db.books.find((b) => b.id === tx.bookId);
                        const availCopies = db.physicalCopies.filter(
                          (c) => c.bookId === tx.bookId && c.status === 'available'
                        );
                        const chosenCopy = selectedCopyByTx[tx.id] || availCopies[0]?.id || '';
                        return (
                          <div
                            key={tx.id}
                            className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#3D2E22] truncate">
                                {book?.title}
                              </p>
                              <p className="text-xs text-[#7C6857]">
                                {user?.fullName} ({user?.memberCode}) ·{' '}
                                {formatDate(tx.requestDate, lang)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <select
                                value={chosenCopy}
                                onChange={(e) =>
                                  setSelectedCopyByTx((prev) => ({
                                    ...prev,
                                    [tx.id]: e.target.value,
                                  }))
                                }
                                className="px-2.5 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22] font-mono"
                              >
                                {availCopies.length === 0 ? (
                                  <option value="">0 {t.common.availableCopies}</option>
                                ) : (
                                  availCopies.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.accessionNumber}
                                    </option>
                                  ))
                                )}
                              </select>
                              <button
                                type="button"
                                disabled={!chosenCopy}
                                onClick={() => approveBorrowRequest(tx.id, chosenCopy)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] disabled:opacity-40"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{t.librarian.approveLoan}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectBorrowRequest(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#DFD4B8] text-xs font-medium text-[#9E3B2E] hover:bg-[#FDF2F0]"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>{t.librarian.rejectLoan}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. COLLECTION MANAGEMENT */}
          {activeTab === 'collections' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.librarian.menuCollections} ({filteredBooks.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-[#7C6857] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={bookSearch}
                      onChange={(e) => {
                        setBookSearch(e.target.value);
                        setBookPage(1);
                      }}
                      placeholder={t.common.search}
                      className="pl-8 pr-3 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                    />
                  </div>
                  <select
                    value={bookTypeFilter}
                    onChange={(e) => {
                      setBookTypeFilter(e.target.value);
                      setBookPage(1);
                    }}
                    className="px-2.5 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                  >
                    <option value="">{t.common.all}</option>
                    <option value="physical">{t.collectionTypes.physical}</option>
                    <option value="digital">{t.collectionTypes.digital}</option>
                    <option value="both">{t.collectionTypes.both}</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                      <th className="py-2.5 pr-3 font-medium">DDC</th>
                      <th className="py-2.5 px-3 font-medium">{t.bookDetail.title}</th>
                      <th className="py-2.5 px-3 font-medium">{t.bookDetail.collectionType}</th>
                      <th className="py-2.5 px-3 font-medium">{t.common.year}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {pagedBooks.map((book) => {
                      const author = db.authors.find((a) => a.id === book.mainAuthorId);
                      return (
                        <tr key={book.id} className="hover:bg-[#F8F1DC]/40">
                          <td className="py-3 pr-3 font-mono text-xs text-[#668B4A] tabular-nums">
                            {book.ddcNumber}
                          </td>
                          <td className="py-3 px-3">
                            <Link
                              to={`/book/${book.id}`}
                              className="font-medium text-[#3D2E22] hover:text-[#668B4A] block"
                            >
                              {book.title}
                            </Link>
                            <span className="text-[11px] text-[#7C6857]">{author?.name}</span>
                          </td>
                          <td className="py-3 px-3 text-xs text-[#5A4636]">
                            {t.collectionTypes[book.collectionType]}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-[#7C6857] tabular-nums">
                            {book.publicationYear}
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBook(book);
                                setActiveTab('cataloging');
                              }}
                              aria-label={t.common.edit}
                              className="p-1.5 text-[#5A4636] hover:text-[#668B4A] mr-1"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  message: `${t.common.confirmDeleteMessage} ("${book.title}")`,
                                  onConfirm: () => {
                                    deleteBook(book.id);
                                    setConfirmState((s) => ({ ...s, open: false }));
                                  },
                                })
                              }
                              aria-label={t.common.delete}
                              className="p-1.5 text-[#9E3B2E] hover:opacity-75"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {bookTotalPages > 1 && (
                <div className="pt-3 border-t border-[#DFD4B8] flex items-center justify-between text-xs">
                  <span className="text-[#7C6857] tabular-nums">
                    {t.common.page} {safeBookPage} {t.common.of} {bookTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={safeBookPage <= 1}
                      onClick={() => setBookPage((p) => p - 1)}
                      className="px-3 py-1.5 rounded-md border border-[#DFD4B8] disabled:opacity-40"
                    >
                      {t.common.previous}
                    </button>
                    <button
                      type="button"
                      disabled={safeBookPage >= bookTotalPages}
                      onClick={() => setBookPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-md border border-[#DFD4B8] disabled:opacity-40"
                    >
                      {t.common.next}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. BIBLIOGRAPHIC CATALOGING */}
          {activeTab === 'cataloging' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-5">
                {editingBook ? t.librarian.editBook : t.librarian.addBook}
              </h2>
              <CatalogingForm
                key={editingBook?.id || 'new'}
                initialBook={editingBook}
                onSaved={() => {
                  setEditingBook(null);
                  setActiveTab('collections');
                }}
                onCancel={() => {
                  setEditingBook(null);
                  setActiveTab('collections');
                }}
              />
            </div>
          )}

          {/* 4. AUTHOR MANAGEMENT (AUTHORITY CONTROL) */}
          {activeTab === 'authors' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveAuthor}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {autEditId ? t.common.edit : t.librarian.addAuthor}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={autName}
                    onChange={(e) => setAutName(e.target.value)}
                    placeholder={`${t.bookDetail.mainAuthor} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={autBirth}
                    onChange={(e) => setAutBirth(e.target.value)}
                    placeholder={t.librarian.birthYear}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono"
                  />
                  <input
                    type="text"
                    value={autNat}
                    onChange={(e) => setAutNat(e.target.value)}
                    placeholder={t.librarian.nationality}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={autBio}
                  onChange={(e) => setAutBio(e.target.value)}
                  placeholder={t.librarian.biography}
                  className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                />
                <div className="flex justify-end gap-2">
                  {autEditId && (
                    <button
                      type="button"
                      onClick={() => {
                        setAutEditId(null);
                        setAutName('');
                        setAutBirth('');
                        setAutBio('');
                      }}
                      className="px-4 py-2 rounded-md border border-[#DFD4B8] text-xs font-medium"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A]"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                      <th className="py-2.5 pr-3 font-medium">{t.librarian.authorityCode}</th>
                      <th className="py-2.5 px-3 font-medium">{t.bookDetail.mainAuthor}</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.nationality}</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.linkedBooks}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {db.authors.map((a) => {
                      const linked = db.books.filter(
                        (b) => b.mainAuthorId === a.id || b.additionalAuthorIds.includes(a.id)
                      ).length;
                      return (
                        <tr key={a.id}>
                          <td className="py-2.5 pr-3 font-mono text-xs text-[#668B4A]">
                            {a.authorityCode}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#3D2E22]">{a.name}</td>
                          <td className="py-2.5 px-3 text-xs text-[#5A4636]">{a.nationality}</td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">{linked}</td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setAutEditId(a.id);
                                setAutName(a.name);
                                setAutBirth(a.birthYear || '');
                                setAutNat(a.nationality);
                                setAutBio(a.biography);
                              }}
                              className="p-1.5 text-[#5A4636] hover:text-[#668B4A] mr-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  message: `${t.common.confirmDeleteMessage} (${a.name})`,
                                  onConfirm: () => {
                                    deleteAuthor(a.id);
                                    setConfirmState((s) => ({ ...s, open: false }));
                                  },
                                })
                              }
                              className="p-1.5 text-[#9E3B2E]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. PUBLISHER MANAGEMENT */}
          {activeTab === 'publishers' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSavePublisher}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {pubEditId ? t.common.edit : t.librarian.addPublisher}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={pubName}
                    onChange={(e) => setPubName(e.target.value)}
                    placeholder={`${t.bookDetail.publisher} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    required
                    value={pubCity}
                    onChange={(e) => setPubCity(e.target.value)}
                    placeholder={`${t.librarian.city} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={pubCountry}
                    onChange={(e) => setPubCountry(e.target.value)}
                    placeholder={t.librarian.country}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pubWeb}
                    onChange={(e) => setPubWeb(e.target.value)}
                    placeholder={t.librarian.website}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={pubYear}
                    onChange={(e) => setPubYear(e.target.value)}
                    placeholder={t.librarian.foundedYear}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  {pubEditId && (
                    <button
                      type="button"
                      onClick={() => {
                        setPubEditId(null);
                        setPubName('');
                        setPubCity('');
                      }}
                      className="px-4 py-2 rounded-md border border-[#DFD4B8] text-xs font-medium"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A]"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                      <th className="py-2.5 pr-3 font-medium">{t.bookDetail.publisher}</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.city}</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.linkedBooks}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {db.publishers.map((p) => {
                      const linked = db.books.filter((b) => b.publisherId === p.id).length;
                      return (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-3 font-medium text-[#3D2E22]">{p.name}</td>
                          <td className="py-2.5 px-3 text-xs text-[#5A4636]">
                            {p.city}, {p.country}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">{linked}</td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setPubEditId(p.id);
                                setPubName(p.name);
                                setPubCity(p.city);
                                setPubCountry(p.country);
                                setPubWeb(p.website || '');
                                setPubYear(p.foundedYear || '');
                              }}
                              className="p-1.5 text-[#5A4636] hover:text-[#668B4A] mr-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  message: `${t.common.confirmDeleteMessage} (${p.name})`,
                                  onConfirm: () => {
                                    deletePublisher(p.id);
                                    setConfirmState((s) => ({ ...s, open: false }));
                                  },
                                })
                              }
                              className="p-1.5 text-[#9E3B2E]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. CATEGORY MANAGEMENT */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveCategory}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {catEditId ? t.common.edit : t.librarian.addCategory}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={catDdc}
                    onChange={(e) => setCatDdc(e.target.value)}
                    placeholder={`${t.librarian.ddcRange} (e.g. 000)`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    required
                    value={catNameId}
                    onChange={(e) => setCatNameId(e.target.value)}
                    placeholder={t.librarian.nameId}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder={t.librarian.nameEn}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={catDescId}
                    onChange={(e) => setCatDescId(e.target.value)}
                    placeholder={t.librarian.descId}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    value={catDescEn}
                    onChange={(e) => setCatDescEn(e.target.value)}
                    placeholder={t.librarian.descEn}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  {catEditId && (
                    <button
                      type="button"
                      onClick={() => {
                        setCatEditId(null);
                        setCatDdc('');
                        setCatNameId('');
                        setCatNameEn('');
                      }}
                      className="px-4 py-2 rounded-md border border-[#DFD4B8] text-xs font-medium"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A]"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                      <th className="py-2.5 pr-3 font-medium">DDC</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.nameId}</th>
                      <th className="py-2.5 px-3 font-medium">{t.librarian.nameEn}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {db.categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#668B4A] font-semibold">
                          {cat.ddcRange}
                        </td>
                        <td className="py-2.5 px-3 text-[#3D2E22] font-medium">{cat.nameId}</td>
                        <td className="py-2.5 px-3 text-[#5A4636]">{cat.nameEn}</td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setCatEditId(cat.id);
                              setCatDdc(cat.ddcRange);
                              setCatNameId(cat.nameId);
                              setCatNameEn(cat.nameEn);
                              setCatDescId(cat.descriptionId);
                              setCatDescEn(cat.descriptionEn);
                            }}
                            className="p-1.5 text-[#5A4636] hover:text-[#668B4A] mr-1"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                message: t.common.confirmDeleteMessage,
                                onConfirm: () => {
                                  deleteCategory(cat.id);
                                  setConfirmState((s) => ({ ...s, open: false }));
                                },
                              })
                            }
                            className="p-1.5 text-[#9E3B2E]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. PHYSICAL COPY MANAGEMENT */}
          {activeTab === 'copies' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddCopy}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {t.librarian.addCopy}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select
                    value={copyBookId}
                    onChange={(e) => setCopyBookId(e.target.value)}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  >
                    {db.books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.ddcNumber})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={copyShelf}
                    onChange={(e) => setCopyShelf(e.target.value)}
                    placeholder={t.bookDetail.shelfLocation}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={copyAcc}
                    onChange={(e) => setCopyAcc(e.target.value)}
                    placeholder={`${t.bookDetail.accessionNumber} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono text-[#3D2E22]"
                  />
                  <input
                    type="text"
                    required
                    value={copyBarcode}
                    onChange={(e) => setCopyBarcode(e.target.value)}
                    placeholder={`${t.bookDetail.barcode} *`}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm font-mono text-[#3D2E22]"
                  />
                  <select
                    value={copyCondition}
                    onChange={(e) => setCopyCondition(e.target.value as BookCondition)}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  >
                    {(['excellent', 'good', 'fair', 'damaged'] as BookCondition[]).map((c) => (
                      <option key={c} value={c}>
                        {t.condition[c]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={copyStatus}
                    onChange={(e) => setCopyStatus(e.target.value as PhysicalCopyStatus)}
                    className="px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                  >
                    {(['available', 'borrowed', 'reserved', 'maintenance', 'lost'] as PhysicalCopyStatus[]).map(
                      (s) => (
                        <option key={s} value={s}>
                          {t.copyStatus[s]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A]"
                  >
                    {t.librarian.addCopy}
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-serif text-base font-semibold text-[#3D2E22]">
                    {t.librarian.menuCopies} ({filteredCopies.length})
                  </h3>
                  <input
                    type="text"
                    value={copySearch}
                    onChange={(e) => setCopySearch(e.target.value)}
                    placeholder={t.common.search}
                    className="px-3 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                        <th className="py-2 pr-3 font-medium">{t.bookDetail.accessionNumber}</th>
                        <th className="py-2 px-3 font-medium">{t.bookDetail.title}</th>
                        <th className="py-2 px-3 font-medium">{t.bookDetail.shelfLocation}</th>
                        <th className="py-2 px-3 font-medium">{t.bookDetail.copyCondition}</th>
                        <th className="py-2 px-3 font-medium">{t.common.status}</th>
                        <th className="py-2 pl-3 font-medium text-right">{t.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE0C8]">
                      {filteredCopies.slice(0, 30).map((copy) => {
                        const book = db.books.find((b) => b.id === copy.bookId);
                        return (
                          <tr key={copy.id}>
                            <td className="py-2.5 pr-3 font-mono text-[#3D2E22] tabular-nums">
                              {copy.accessionNumber}
                              <div className="text-[10px] text-[#7C6857]">{copy.barcode}</div>
                            </td>
                            <td className="py-2.5 px-3 text-[#3D2E22] font-medium max-w-xs truncate">
                              {book?.title}
                            </td>
                            <td className="py-2.5 px-3 text-[#5A4636]">{copy.shelfLocation}</td>
                            <td className="py-2.5 px-3">
                              <select
                                value={copy.condition}
                                onChange={(e) =>
                                  updatePhysicalCopy(copy.id, {
                                    condition: e.target.value as BookCondition,
                                  })
                                }
                                className="px-2 py-1 rounded border border-[#DFD4B8] bg-white text-xs"
                              >
                                {(['excellent', 'good', 'fair', 'damaged'] as BookCondition[]).map(
                                  (c) => (
                                    <option key={c} value={c}>
                                      {t.condition[c]}
                                    </option>
                                  )
                                )}
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={copy.status}
                                onChange={(e) =>
                                  updatePhysicalCopy(copy.id, {
                                    status: e.target.value as PhysicalCopyStatus,
                                  })
                                }
                                className="px-2 py-1 rounded border border-[#DFD4B8] bg-white text-xs"
                              >
                                {(
                                  ['available', 'borrowed', 'reserved', 'maintenance', 'lost'] as PhysicalCopyStatus[]
                                ).map((s) => (
                                  <option key={s} value={s}>
                                    {t.copyStatus[s]}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    message: t.common.confirmDeleteMessage,
                                    onConfirm: () => {
                                      deletePhysicalCopy(copy.id);
                                      setConfirmState((s) => ({ ...s, open: false }));
                                    },
                                  })
                                }
                                className="p-1 text-[#9E3B2E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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

          {/* 8. DIGITAL RESOURCE MANAGEMENT (IndexedDB UPLOAD) */}
          {activeTab === 'digital' && (
            <div className="space-y-6">
              <form
                onSubmit={handleUploadDigital}
                className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4"
              >
                <h2 className="font-serif text-lg font-semibold text-[#3D2E22]">
                  {t.librarian.uploadDigital}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5A4636] mb-1">
                      {t.bookDetail.title}
                    </label>
                    <select
                      value={digBookId}
                      onChange={(e) => setDigBookId(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                    >
                      {db.books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5A4636] mb-1">
                      {t.bookDetail.accessPolicy}
                    </label>
                    <select
                      value={digAccess}
                      onChange={(e) => setDigAccess(e.target.value as DigitalAccessLevel)}
                      className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
                    >
                      <option value="public">{t.accessLevel.public}</option>
                      <option value="member_only">{t.accessLevel.member_only}</option>
                      <option value="restricted">{t.accessLevel.restricted}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4636] mb-1">
                    {t.librarian.uploadFileLabel} (.pdf, .epub)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.epub,application/pdf,application/epub+zip"
                    required
                    onChange={(e) => setDigFile(e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                  />
                  <p className="text-[11px] text-[#7C6857] mt-1">{t.librarian.uploadHint}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="flex items-center gap-2 text-xs text-[#3D2E22]">
                    <input
                      type="checkbox"
                      checked={digAllowDl}
                      onChange={(e) => setDigAllowDl(e.target.checked)}
                      className="accent-[#668B4A]"
                    />
                    <span>{t.bookDetail.downloadAllowed}</span>
                  </label>
                  <button
                    type="submit"
                    disabled={uploading || !digFile}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] disabled:opacity-40"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? t.common.saving : t.librarian.uploadDigital}</span>
                  </button>
                </div>
              </form>

              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                      <th className="py-2 pr-3 font-medium">{t.bookDetail.fileName}</th>
                      <th className="py-2 px-3 font-medium">{t.bookDetail.title}</th>
                      <th className="py-2 px-3 font-medium">{t.bookDetail.accessPolicy}</th>
                      <th className="py-2 px-3 font-medium">{t.common.download}</th>
                      <th className="py-2 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {db.digitalFiles.map((df) => {
                      const book = db.books.find((b) => b.id === df.bookId);
                      return (
                        <tr key={df.id}>
                          <td className="py-2.5 pr-3">
                            <p className="font-mono text-[#3D2E22]">{df.fileName}</p>
                            <p className="text-[10px] text-[#7C6857] uppercase tabular-nums">
                              {df.fileType} · {formatFileSize(df.fileSize)}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 text-[#3D2E22] font-medium max-w-[200px] truncate">
                            {book?.title}
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={df.accessLevel}
                              onChange={(e) =>
                                updateDigitalFile(df.id, {
                                  accessLevel: e.target.value as DigitalAccessLevel,
                                })
                              }
                              className="px-2 py-1 rounded border border-[#DFD4B8] bg-white text-xs"
                            >
                              <option value="public">{t.accessLevel.public}</option>
                              <option value="member_only">{t.accessLevel.member_only}</option>
                              <option value="restricted">{t.accessLevel.restricted}</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                updateDigitalFile(df.id, { allowDownload: !df.allowDownload })
                              }
                              className="text-xs font-medium text-[#52733A] hover:underline"
                            >
                              {df.allowDownload ? t.common.yes : t.common.no}
                            </button>
                          </td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <Link
                              to={`/reader/${df.bookId}/${df.id}`}
                              className="text-xs font-medium text-[#668B4A] hover:underline mr-3"
                            >
                              {t.common.readOnline}
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  message: t.common.confirmDeleteMessage,
                                  onConfirm: () => {
                                    void deleteDigitalFile(df.id);
                                    setConfirmState((s) => ({ ...s, open: false }));
                                  },
                                })
                              }
                              className="p-1 text-[#9E3B2E]"
                            >
                              <Trash2 className="h-3.5 w-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. CIRCULATION MANAGEMENT */}
          {activeTab === 'circulation' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.librarian.menuCirculation}
                </h2>
                <div className="flex flex-wrap gap-1 p-1 rounded-md border border-[#DFD4B8] bg-[#F8F1DC]">
                  {(
                    [
                      ['all', t.common.all],
                      ['pending', t.borrowStatus.pending],
                      ['active', t.borrowStatus.borrowed],
                      ['overdue', t.borrowStatus.overdue],
                      ['history', t.borrowStatus.returned],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCircFilter(key)}
                      className={`px-3 py-1 rounded-sm text-xs font-medium whitespace-nowrap ${
                        circFilter === key
                          ? 'bg-[#668B4A] text-[#FCF9F0]'
                          : 'text-[#5A4636] hover:text-[#3D2E22]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                      <th className="py-2.5 pr-3 font-medium">ID</th>
                      <th className="py-2.5 px-3 font-medium">{t.roles.member}</th>
                      <th className="py-2.5 px-3 font-medium">{t.bookDetail.title}</th>
                      <th className="py-2.5 px-3 font-medium">{t.common.status}</th>
                      <th className="py-2.5 px-3 font-medium">{t.member.upcomingDeadlines}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {filteredBorrowings.map((tx) => {
                      const user = db.users.find((u) => u.id === tx.userId);
                      const book = db.books.find((b) => b.id === tx.bookId);
                      const copy = db.physicalCopies.find((c) => c.id === tx.copyId);
                      const availCopies = db.physicalCopies.filter(
                        (c) => c.bookId === tx.bookId && c.status === 'available'
                      );
                      const chosenCopy = selectedCopyByTx[tx.id] || availCopies[0]?.id || '';
                      const late = tx.status === 'overdue' ? daysOverdue(tx.dueDate) : 0;

                      return (
                        <tr key={tx.id}>
                          <td className="py-3 pr-3 font-mono text-[#5A4636] tabular-nums">
                            {tx.transactionCode}
                          </td>
                          <td className="py-3 px-3 text-[#3D2E22] font-medium">
                            {user?.fullName}
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-[#3D2E22] font-medium max-w-[200px] truncate">
                              {book?.title}
                            </p>
                            {copy && (
                              <p className="font-mono text-[10px] text-[#7C6857]">
                                {copy.accessionNumber}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 font-medium">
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
                            {late > 0 && (
                              <div className="font-mono text-[10px] text-[#9E3B2E]">
                                {late}d · {formatCurrencyIdr(late * db.settings.policy.finePerDayIdr)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono text-[#5A4636] tabular-nums">
                            {tx.dueDate ? formatDate(tx.dueDate, lang) : formatDate(tx.requestDate, lang)}
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            {tx.status === 'pending' && (
                              <div className="inline-flex items-center gap-1.5">
                                <select
                                  value={chosenCopy}
                                  onChange={(e) =>
                                    setSelectedCopyByTx((prev) => ({
                                      ...prev,
                                      [tx.id]: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1 rounded border border-[#DFD4B8] bg-white text-[11px] font-mono"
                                >
                                  {availCopies.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.accessionNumber}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={!chosenCopy}
                                  onClick={() => approveBorrowRequest(tx.id, chosenCopy)}
                                  className="px-2.5 py-1 rounded bg-[#668B4A] text-[#FCF9F0] text-xs font-medium disabled:opacity-40"
                                >
                                  {t.librarian.approveLoan}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => rejectBorrowRequest(tx.id)}
                                  className="px-2.5 py-1 rounded border border-[#DFD4B8] text-[#9E3B2E] text-xs"
                                >
                                  {t.librarian.rejectLoan}
                                </button>
                              </div>
                            )}
                            {(tx.status === 'borrowed' || tx.status === 'overdue') && (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => recordBookReturn(tx.id)}
                                  className="px-2.5 py-1 rounded bg-[#5A4636] text-[#FCF9F0] text-xs font-medium hover:bg-[#3D2E22]"
                                >
                                  {t.librarian.recordReturn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => renewBorrowing(tx.id)}
                                  className="text-xs font-medium text-[#668B4A] hover:underline"
                                >
                                  {t.member.renewLoan}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 10. RESERVATION MANAGEMENT */}
          {activeTab === 'reservations' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
                {t.librarian.menuReservations}
              </h2>
              {db.reservations.length === 0 ? (
                <p className="text-sm text-[#7C6857]">{t.common.emptyState}</p>
              ) : (
                <div className="divide-y divide-[#EAE0C8]">
                  {db.reservations.map((res) => {
                    const user = db.users.find((u) => u.id === res.userId);
                    const book = db.books.find((b) => b.id === res.bookId);
                    return (
                      <div
                        key={res.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-medium text-sm text-[#3D2E22]">{book?.title}</p>
                          <p className="text-xs text-[#7C6857]">
                            {user?.fullName} ({user?.memberCode}) · {formatDate(res.createdAt, lang)} ·{' '}
                            <span className="font-medium text-[#5A4636]">
                              {t.reservationStatus[res.status]}
                            </span>
                          </p>
                        </div>
                        {res.status === 'active' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => fulfillReservation(res.id)}
                              className="px-3 py-1.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium"
                            >
                              {t.librarian.fulfillReservation}
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelReservation(res.id)}
                              className="px-3 py-1.5 rounded-md border border-[#DFD4B8] text-xs text-[#9E3B2E]"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 11. MEMBER DIRECTORY */}
          {activeTab === 'members' && (
            <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                  {t.librarian.menuMembers} ({filteredMembers.length})
                </h2>
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={t.common.search}
                  className="px-3 py-1.5 rounded-md border border-[#DFD4B8] bg-white text-xs text-[#3D2E22]"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857]">
                      <th className="py-2 pr-3 font-medium">{t.member.memberCode}</th>
                      <th className="py-2 px-3 font-medium">{t.auth.fullName}</th>
                      <th className="py-2 px-3 font-medium">{t.auth.institution}</th>
                      <th className="py-2 px-3 font-medium">{t.member.activeLoans}</th>
                      <th className="py-2 pl-3 font-medium text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {filteredMembers.map((m) => {
                      const activeCount = db.borrowings.filter(
                        (tx) =>
                          tx.userId === m.id &&
                          (tx.status === 'borrowed' || tx.status === 'overdue')
                      ).length;
                      const overdueCount = db.borrowings.filter(
                        (tx) => tx.userId === m.id && tx.status === 'overdue'
                      ).length;
                      return (
                        <tr key={m.id}>
                          <td className="py-2.5 pr-3 font-mono text-[#668B4A]">{m.memberCode}</td>
                          <td className="py-2.5 px-3">
                            <p className="font-medium text-[#3D2E22]">{m.fullName}</p>
                            <p className="text-[11px] text-[#7C6857]">{m.email}</p>
                          </td>
                          <td className="py-2.5 px-3 text-[#5A4636]">{m.institution || '—'}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            {activeCount}
                            {overdueCount > 0 && (
                              <span className="text-[#9E3B2E] ml-1.5">
                                ({overdueCount} {t.borrowStatus.overdue.toLowerCase()})
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                sendMemberReminder(
                                  m.id,
                                  'Pengingat Layanan Sirkulasi',
                                  'Library Circulation Reminder',
                                  'Mohon periksa tenggat pengembalian buku Anda di Dasbor Anggota Kano Library.',
                                  'Please review your upcoming return deadlines in your Kano Library Member Dashboard.'
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#668B4A] hover:underline"
                            >
                              <Send className="h-3 w-3" />
                              <span>{t.librarian.sendNotice}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. REPORTS & ANALYTICS */}
          {activeTab === 'reports' && <ReportsAnalytics />}
        </div>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
};
