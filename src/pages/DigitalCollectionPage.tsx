import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Lock, BookOpen, FileText } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { DigitalAccessLevel } from '../types/library';
import { canUserAccessDigitalFile, formatFileSize } from '../utils/helpers';
import { BookCover } from '../components/BookCover';

export const DigitalCollectionPage: React.FC = () => {
  const { t } = useLanguage();
  const { db, currentUser } = useLibrary();
  const [query, setQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<'all' | DigitalAccessLevel>('all');

  const digitalEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.digitalFiles
      .filter((df) => df.active)
      .map((df) => {
        const book = db.books.find((b) => b.id === df.bookId);
        const author = book ? db.authors.find((a) => a.id === book.mainAuthorId) : undefined;
        return { df, book, author };
      })
      .filter(({ df, book, author }) => {
        if (!book) return false;
        if (accessFilter !== 'all' && df.accessLevel !== accessFilter) return false;
        if (q) {
          return (
            book.title.toLowerCase().includes(q) ||
            (author?.name || '').toLowerCase().includes(q) ||
            df.fileName.toLowerCase().includes(q) ||
            book.ddcNumber.toLowerCase().includes(q) ||
            book.subjectHeadings.some((s) => s.toLowerCase().includes(q))
          );
        }
        return true;
      });
  }, [db, query, accessFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#DFD4B8]">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D2E22]">
          {t.digitalPage.title}
        </h1>
        <p className="mt-2 text-sm text-[#5A4636] max-w-3xl leading-relaxed">
          {t.digitalPage.subtitle}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md border border-[#DFD4B8] bg-[#FCF9F0]">
          {(
            [
              { key: 'all', label: t.common.all },
              { key: 'public', label: t.digitalPage.publicDocs },
              { key: 'member_only', label: t.digitalPage.memberDocs },
              { key: 'restricted', label: t.digitalPage.restrictedDocs },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setAccessFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap ${
                accessFilter === tab.key
                  ? 'bg-[#668B4A] text-[#FCF9F0]'
                  : 'text-[#5A4636] hover:text-[#3D2E22]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            aria-hidden="true"
            className="h-4 w-4 text-[#7C6857] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="w-full pl-9 pr-3.5 py-2 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] text-sm text-[#3D2E22] placeholder:text-[#7C6857]"
          />
        </div>
      </div>

      {/* Digital Collection List */}
      {digitalEntries.length === 0 ? (
        <div className="mt-8 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-12 text-center text-sm text-[#7C6857]">
          {t.common.noResults}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {digitalEntries.map(({ df, book, author }) => {
            if (!book) return null;
            const permitted = canUserAccessDigitalFile(df.accessLevel, currentUser);
            return (
              <div
                key={df.id}
                className="flex gap-5 p-5 rounded-md border border-[#DFD4B8] bg-[#FCF9F0]"
              >
                <Link to={`/book/${book.id}`} className="w-24 sm:w-28 shrink-0">
                  <BookCover book={book} authorName={author?.name || '—'} size="sm" />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C6857] mb-1">
                      <span className="font-mono uppercase text-[#5A4636] font-medium">
                        {df.fileType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatFileSize(df.fileSize)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          df.accessLevel === 'public'
                            ? 'text-[#52733A]'
                            : df.accessLevel === 'member_only'
                            ? 'text-[#8C5E1A]'
                            : 'text-[#9E3B2E]'
                        }`}
                      >
                        {t.accessLevel[df.accessLevel]}
                      </span>
                    </div>

                    <Link
                      to={`/book/${book.id}`}
                      className="font-serif text-lg font-semibold text-[#3D2E22] hover:text-[#668B4A] transition-colors line-clamp-2"
                    >
                      {book.title}
                    </Link>
                    <p className="text-xs text-[#7C6857] mt-1">
                      {author?.name} · {book.publicationYear} · DDC {book.ddcNumber}
                    </p>
                    {df.description && (
                      <p className="text-xs text-[#5A4636] mt-2 line-clamp-2 leading-relaxed">
                        {df.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EAE0C8] flex flex-wrap items-center justify-between gap-2">
                    {permitted ? (
                      <Link
                        to={`/reader/${book.id}/${df.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] transition-colors whitespace-nowrap"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{t.digitalPage.openReader}</span>
                      </Link>
                    ) : df.accessLevel === 'member_only' ? (
                      <Link
                        to="/login"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#668B4A] text-xs font-medium text-[#52733A] hover:bg-[#EBF1E4] transition-colors whitespace-nowrap"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>{t.bookDetail.loginToRead}</span>
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#9E3B2E] font-medium">
                        <Lock className="h-3.5 w-3.5" />
                        <span>{t.bookDetail.restrictedNotice}</span>
                      </span>
                    )}

                    <Link
                      to={`/book/${book.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#5A4636] hover:text-[#668B4A] whitespace-nowrap"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{t.common.viewDetail}</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
