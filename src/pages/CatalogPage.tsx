import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, LayoutGrid, List, RotateCcw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { CollectionType, FormatSubtype } from '../types/library';
import { BookCard } from '../components/BookCard';

type SearchField =
  | 'all'
  | 'title'
  | 'author'
  | 'isbn'
  | 'subject'
  | 'publisher'
  | 'keywords'
  | 'ddc';

type SortOption = 'newest' | 'recent' | 'popular' | 'title_asc' | 'title_desc';
type AvailFilter = 'all' | 'available' | 'digital_public';

const PAGE_SIZE = 12;

export const CatalogPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { db } = useLibrary();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [searchField, setSearchField] = useState<SearchField>('all');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [collectionType, setCollectionType] = useState<'' | CollectionType>(
    (searchParams.get('type') as CollectionType) || ''
  );
  const [formatSubtype, setFormatSubtype] = useState<'' | FormatSubtype>('');
  const [yearFilter, setYearFilter] = useState('');
  const [availability, setAvailability] = useState<AvailFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'recent'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const paramQ = searchParams.get('q');
    const paramCat = searchParams.get('category');
    const paramSort = searchParams.get('sort') as SortOption | null;
    if (paramQ !== null) setQuery(paramQ);
    if (paramCat !== null) setCategoryId(paramCat);
    if (paramSort) setSortBy(paramSort);
  }, [searchParams]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(db.books.map((b) => b.publicationYear))).sort(
      (a, b) => b - a
    );
    return years;
  }, [db.books]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = db.books.filter((book) => {
      const mainAuthor = db.authors.find((a) => a.id === book.mainAuthorId);
      const addAuthors = db.authors.filter((a) => book.additionalAuthorIds.includes(a.id));
      const allAuthorNames = [mainAuthor?.name || '', ...addAuthors.map((a) => a.name)].join(' ');
      const publisher = db.publishers.find((p) => p.id === book.publisherId);

      // Text search matching selected OPAC field
      if (q) {
        const matchField = (field: SearchField): boolean => {
          switch (field) {
            case 'title':
              return (
                book.title.toLowerCase().includes(q) ||
                (book.subtitle || '').toLowerCase().includes(q)
              );
            case 'author':
              return allAuthorNames.toLowerCase().includes(q);
            case 'isbn':
              return book.isbn.toLowerCase().includes(q);
            case 'subject':
              return book.subjectHeadings.some((s) => s.toLowerCase().includes(q));
            case 'publisher':
              return (publisher?.name || '').toLowerCase().includes(q);
            case 'keywords':
              return (
                book.keywords.some((k) => k.toLowerCase().includes(q)) ||
                book.abstract.toLowerCase().includes(q)
              );
            case 'ddc':
              return book.ddcNumber.toLowerCase().includes(q);
            case 'all':
            default:
              return (
                book.title.toLowerCase().includes(q) ||
                (book.subtitle || '').toLowerCase().includes(q) ||
                allAuthorNames.toLowerCase().includes(q) ||
                book.isbn.toLowerCase().includes(q) ||
                (publisher?.name || '').toLowerCase().includes(q) ||
                book.ddcNumber.toLowerCase().includes(q) ||
                book.accessionNumber.toLowerCase().includes(q) ||
                book.subjectHeadings.some((s) => s.toLowerCase().includes(q)) ||
                book.keywords.some((k) => k.toLowerCase().includes(q))
              );
          }
        };
        if (!matchField(searchField)) return false;
      }

      if (categoryId && !book.categoryIds.includes(categoryId)) return false;
      if (collectionType && book.collectionType !== collectionType) return false;
      if (formatSubtype && book.formatSubtype !== formatSubtype) return false;
      if (yearFilter && String(book.publicationYear) !== yearFilter) return false;

      if (availability === 'available') {
        const hasAvailCopy = db.physicalCopies.some(
          (c) => c.bookId === book.id && c.status === 'available'
        );
        const hasActiveDigital = db.digitalFiles.some(
          (d) => d.bookId === book.id && d.active && d.accessLevel !== 'restricted'
        );
        if (!hasAvailCopy && !hasActiveDigital) return false;
      } else if (availability === 'digital_public') {
        const hasPublicDigital = db.digitalFiles.some(
          (d) => d.bookId === book.id && d.active && d.accessLevel === 'public'
        );
        if (!hasPublicDigital) return false;
      }

      return true;
    });

    return matched.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.publicationYear - a.publicationYear || a.title.localeCompare(b.title);
        case 'popular':
          return b.borrowCount * 3 + b.viewCount - (a.borrowCount * 3 + a.viewCount);
        case 'title_asc':
          return a.title.localeCompare(b.title);
        case 'title_desc':
          return b.title.localeCompare(a.title);
        case 'recent':
        default:
          return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
      }
    });
  }, [
    db,
    query,
    searchField,
    categoryId,
    collectionType,
    formatSubtype,
    yearFilter,
    availability,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBooks = filteredBooks.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetAll = () => {
    setQuery('');
    setSearchField('all');
    setCategoryId('');
    setCollectionType('');
    setFormatSubtype('');
    setYearFilter('');
    setAvailability('all');
    setSortBy('recent');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="pb-6 border-b border-[#DFD4B8]">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D2E22]">
          {t.opac.title}
        </h1>
        <p className="mt-2 text-sm text-[#5A4636] max-w-3xl leading-relaxed">
          {t.opac.subtitle}
        </p>
      </div>

      {/* OPAC Search & Filter Panel */}
      <div className="mt-6 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.searchField}
            </label>
            <select
              value={searchField}
              onChange={(e) => {
                setSearchField(e.target.value as SearchField);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-md border border-[#DFD4B8] bg-[#F8F1DC]/50 text-sm text-[#3D2E22]"
            >
              <option value="all">{t.opac.fieldAll}</option>
              <option value="title">{t.opac.fieldTitle}</option>
              <option value="author">{t.opac.fieldAuthor}</option>
              <option value="isbn">{t.opac.fieldIsbn}</option>
              <option value="subject">{t.opac.fieldSubject}</option>
              <option value="publisher">{t.opac.fieldPublisher}</option>
              <option value="keywords">{t.opac.fieldKeywords}</option>
              <option value="ddc">{t.opac.fieldDdc}</option>
            </select>
          </div>
          <div className="md:col-span-9">
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.common.search}
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="h-4 w-4 text-[#7C6857] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t.common.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#DFD4B8] bg-[#F8F1DC]/50 text-sm text-[#3D2E22] placeholder:text-[#7C6857] focus:bg-[#FCF9F0] focus:border-[#668B4A]"
              />
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#EAE0C8]">
          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.filterCategory}
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22]"
            >
              <option value="">{t.common.all}</option>
              {db.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.ddcRange} — {lang === 'id' ? cat.nameId : cat.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.filterCollectionType}
            </label>
            <select
              value={collectionType}
              onChange={(e) => {
                setCollectionType(e.target.value as '' | CollectionType);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22]"
            >
              <option value="">{t.common.all}</option>
              <option value="physical">{t.collectionTypes.physical}</option>
              <option value="digital">{t.collectionTypes.digital}</option>
              <option value="both">{t.collectionTypes.both}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.filterFormat}
            </label>
            <select
              value={formatSubtype}
              onChange={(e) => {
                setFormatSubtype(e.target.value as '' | FormatSubtype);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22]"
            >
              <option value="">{t.common.all}</option>
              {(Object.keys(t.formats) as FormatSubtype[]).map((fmt) => (
                <option key={fmt} value={fmt}>
                  {t.formats[fmt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.filterYear}
            </label>
            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22] tabular-nums"
            >
              <option value="">{t.common.all}</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4636] mb-1">
              {t.opac.filterAvailability}
            </label>
            <select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as AvailFilter);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22]"
            >
              <option value="all">{t.opac.availAll}</option>
              <option value="available">{t.opac.availAvailable}</option>
              <option value="digital_public">{t.opac.availDigitalPublic}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Toolbar */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-sm text-[#5A4636]">
          <span>
            {t.opac.showingResults}{' '}
            <strong className="font-mono tabular-nums text-[#3D2E22]">
              {filteredBooks.length}
            </strong>{' '}
            {t.opac.titlesFound}
          </span>
          {(query || categoryId || collectionType || formatSubtype || yearFilter || availability !== 'all') && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#668B4A] hover:text-[#52733A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.common.resetFilters}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="opac-sort" className="text-xs text-[#7C6857] whitespace-nowrap">
              {t.opac.sortBy}:
            </label>
            <select
              id="opac-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs text-[#3D2E22]"
            >
              <option value="recent">{t.opac.sortRecent}</option>
              <option value="newest">{t.opac.sortNewest}</option>
              <option value="popular">{t.opac.sortPopular}</option>
              <option value="title_asc">{t.opac.sortTitleAsc}</option>
              <option value="title_desc">{t.opac.sortTitleDesc}</option>
            </select>
          </div>

          <div className="flex items-center rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label={t.opac.gridView}
              className={`p-1.5 rounded-sm transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#668B4A] text-[#FCF9F0]'
                  : 'text-[#5A4636] hover:text-[#3D2E22]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label={t.opac.listView}
              className={`p-1.5 rounded-sm transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#668B4A] text-[#FCF9F0]'
                  : 'text-[#5A4636] hover:text-[#3D2E22]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Display */}
      {paginatedBooks.length === 0 ? (
        <div className="mt-8 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-12 text-center">
          <p className="font-serif text-lg text-[#3D2E22]">{t.common.noResults}</p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-4 px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
          >
            {t.common.resetFilters}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {paginatedBooks.map((book) => (
            <BookCard key={book.id} book={book} layout="grid" />
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {paginatedBooks.map((book) => (
            <BookCard key={book.id} book={book} layout="list" />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-between border-t border-[#DFD4B8] pt-6">
          <p className="text-xs text-[#7C6857] tabular-nums">
            {t.common.page} {safePage} {t.common.of} {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs font-medium text-[#5A4636] disabled:opacity-40 hover:bg-[#EFE5C8]"
            >
              {t.common.previous}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-xs font-medium text-[#5A4636] disabled:opacity-40 hover:bg-[#EFE5C8]"
            >
              {t.common.next}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
