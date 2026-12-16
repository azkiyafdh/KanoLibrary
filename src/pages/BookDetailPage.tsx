import React, { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Heart,
  BookmarkCheck,
  Clock,
  Lock,
  Download,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { BookCover } from '../components/BookCover';
import { BookCard } from '../components/BookCard';
import { canUserAccessDigitalFile, formatFileSize } from '../utils/helpers';
import { interpolate } from '../i18n/translations';
import { getDigitalBlob } from '../services/indexedDb';

export const BookDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const {
    db,
    currentUser,
    incrementBookView,
    requestBorrowBook,
    reserveBook,
    toggleFavorite,
    pushToast,
  } = useLibrary();

  const book = db.books.find((b) => b.id === id);

  useEffect(() => {
    if (book) {
      incrementBookView(book.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const relatedBooks = useMemo(() => {
    if (!book) return [];
    return db.books
      .filter(
        (other) =>
          other.id !== book.id &&
          (other.categoryIds.some((cid) => book.categoryIds.includes(cid)) ||
            other.subjectHeadings.some((s) => book.subjectHeadings.includes(s)))
      )
      .slice(0, 4);
  }, [book, db.books]);

  if (!book) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-semibold text-[#3D2E22]">
          {t.bookDetail.notFound}
        </h1>
        <Link
          to="/catalog"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.nav.catalog}</span>
        </Link>
      </div>
    );
  }

  const mainAuthor = db.authors.find((a) => a.id === book.mainAuthorId);
  const additionalAuthors = db.authors.filter((a) =>
    book.additionalAuthorIds.includes(a.id)
  );
  const publisher = db.publishers.find((p) => p.id === book.publisherId);
  const categories = db.categories.filter((c) => book.categoryIds.includes(c.id));
  const copies = db.physicalCopies.filter((c) => c.bookId === book.id);
  const availableCopies = copies.filter((c) => c.status === 'available');
  const digitalFiles = db.digitalFiles.filter((d) => d.bookId === book.id && d.active);

  const isFavorited = Boolean(
    currentUser &&
      db.favorites.some((f) => f.userId === currentUser.id && f.bookId === book.id)
  );

  const primaryAccessibleDigital = digitalFiles.find((df) =>
    canUserAccessDigitalFile(df.accessLevel, currentUser)
  );

  const handleDownloadFile = async (fileId: string) => {
    const df = digitalFiles.find((d) => d.id === fileId);
    if (!df || !df.allowDownload || !canUserAccessDigitalFile(df.accessLevel, currentUser)) {
      return;
    }
    const stored = await getDigitalBlob(df.indexedDbKey);
    if (!stored) {
      pushToast('error', t.reader.errorLoading);
      return;
    }
    const url = URL.createObjectURL(stored.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = df.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A4636] hover:text-[#668B4A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.common.back}</span>
        </button>
      </div>

      {/* Top Hero Split: Cover & Bibliographic Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-[#DFD4B8]">
        <div className="lg:col-span-4 max-w-xs mx-auto lg:max-w-none w-full">
          <BookCover book={book} authorName={mainAuthor?.name || '—'} size="lg" />
        </div>

        <div className="lg:col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#7C6857] mb-2">
              <span className="font-mono tabular-nums font-semibold text-[#668B4A]">
                DDC {book.ddcNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.collectionTypes[book.collectionType]}</span>
              <span aria-hidden="true">·</span>
              <span>{t.formats[book.formatSubtype]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{book.accessionNumber}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D2E22] leading-tight">
              {book.title}
            </h1>
            {book.subtitle && (
              <p className="mt-1.5 font-serif text-lg text-[#5A4636]">{book.subtitle}</p>
            )}
            <p className="mt-3 text-sm font-medium text-[#3D2E22]">
              {mainAuthor?.name}
              {additionalAuthors.length > 0 &&
                `, ${additionalAuthors.map((a) => a.name).join(', ')}`}
              <span className="font-normal text-[#7C6857]">
                {' '}
                — {publisher?.name} ({book.publicationYear})
              </span>
            </p>

            {/* Abstract */}
            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7C6857] mb-2">
                {t.bookDetail.abstract}
              </h2>
              <p className="text-sm sm:text-base text-[#5A4636] leading-relaxed max-w-prose">
                {book.abstract}
              </p>
            </div>

            {/* Action Buttons (Strictly Role & Permission Aware) */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {/* Digital Reading Action */}
              {primaryAccessibleDigital && (
                <Link
                  to={`/reader/${book.id}/${primaryAccessibleDigital.id}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{t.common.readOnline}</span>
                </Link>
              )}

              {/* Physical Borrow or Reserve */}
              {copies.length > 0 &&
                (currentUser ? (
                  availableCopies.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => requestBorrowBook(book.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#5A4636] text-[#FCF9F0] text-sm font-medium hover:bg-[#3D2E22] transition-colors whitespace-nowrap"
                    >
                      <BookmarkCheck className="h-4 w-4" />
                      <span>{t.common.borrowBook}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => reserveBook(book.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#5A4636] bg-[#FCF9F0] text-[#3D2E22] text-sm font-medium hover:bg-[#EFE5C8] transition-colors whitespace-nowrap"
                    >
                      <Clock className="h-4 w-4" />
                      <span>{t.common.reserveBook}</span>
                    </button>
                  )
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#5A4636] text-[#FCF9F0] text-sm font-medium hover:bg-[#3D2E22] transition-colors whitespace-nowrap"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{t.bookDetail.loginToBorrow}</span>
                  </Link>
                ))}

              {/* Favorites */}
              {currentUser && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(book.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md border text-sm font-medium transition-colors whitespace-nowrap ${
                    isFavorited
                      ? 'border-[#668B4A] bg-[#EBF1E4] text-[#3D2E22]'
                      : 'border-[#DFD4B8] bg-[#FCF9F0] text-[#5A4636] hover:bg-[#EFE5C8]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isFavorited ? 'fill-[#668B4A] text-[#668B4A]' : ''}`}
                  />
                  <span>
                    {isFavorited ? t.common.favorited : t.common.addToFavorites}
                  </span>
                </button>
              )}
            </div>

            {copies.length > 0 && (
              <p className="mt-4 text-xs text-[#7C6857]">
                <strong className="text-[#5A4636]">{t.bookDetail.policyNote}:</strong>{' '}
                {interpolate(t.bookDetail.policyDetail, {
                  max: db.settings.policy.maxBooksPerMember,
                  days: db.settings.policy.loanPeriodDays,
                  renewals: db.settings.policy.maxRenewals,
                })}
              </p>
            )}
          </div>

          {/* Categories & Subjects */}
          <div className="mt-8 pt-5 border-t border-[#DFD4B8] space-y-2 text-xs text-[#5A4636]">
            <div>
              <span className="font-semibold text-[#3D2E22]">{t.bookDetail.subjects}:</span>{' '}
              {book.subjectHeadings.join(' · ')}
            </div>
            <div>
              <span className="font-semibold text-[#3D2E22]">{t.bookDetail.keywords}:</span>{' '}
              {book.keywords.join(', ')}
            </div>
            {categories.length > 0 && (
              <div>
                <span className="font-semibold text-[#3D2E22]">
                  {t.opac.filterCategory}:
                </span>{' '}
                {categories
                  .map((c) => `${c.ddcRange} ${lang === 'id' ? c.nameId : c.nameEn}`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bibliographic Metadata & Holdings Grid */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Structured Bibliographic Metadata (AACR2 / MARC style dl) */}
        <div className="lg:col-span-5">
          <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
            {t.bookDetail.bibliographicInfo}
          </h2>
          <dl className="divide-y divide-[#DFD4B8] border-y border-[#DFD4B8] bg-[#FCF9F0] rounded-md px-5 text-sm">
            {[
              [t.bookDetail.mainAuthor, mainAuthor?.name || '—'],
              [
                t.bookDetail.additionalAuthors,
                additionalAuthors.length > 0
                  ? additionalAuthors.map((a) => a.name).join('; ')
                  : '—',
              ],
              [t.bookDetail.publisher, publisher?.name || '—'],
              [t.bookDetail.placeOfPublication, book.placeOfPublication],
              [t.bookDetail.publicationYear, String(book.publicationYear)],
              [t.bookDetail.edition, book.edition || '—'],
              [t.bookDetail.isbn, book.isbn],
              [t.bookDetail.physicalDescription, book.physicalDescription],
              [t.bookDetail.language, book.language],
              [t.bookDetail.ddcNumber, book.ddcNumber],
              [t.bookDetail.accessionNumber, book.accessionNumber],
            ].map(([label, value]) => (
              <div key={label} className="py-3 grid grid-cols-12 gap-2">
                <dt className="col-span-5 text-xs font-medium text-[#7C6857]">{label}</dt>
                <dd className="col-span-7 text-xs sm:text-sm text-[#3D2E22] font-medium break-words tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Physical Copies & Digital Files */}
        <div className="lg:col-span-7 space-y-10">
          {/* Physical Copies Inventory */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold text-[#3D2E22]">
                {t.bookDetail.physicalHoldings}
              </h2>
              <span className="text-xs font-mono text-[#7C6857] tabular-nums">
                {availableCopies.length}/{copies.length} {t.common.availableCopies}
              </span>
            </div>

            {copies.length === 0 ? (
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 text-sm text-[#7C6857]">
                {t.bookDetail.noPhysicalCopies}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-[#DFD4B8] bg-[#FCF9F0]">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#DFD4B8] text-[#7C6857] text-xs">
                      <th className="py-3 px-4 font-medium">{t.bookDetail.accessionNumber}</th>
                      <th className="py-3 px-4 font-medium">{t.bookDetail.barcode}</th>
                      <th className="py-3 px-4 font-medium">{t.bookDetail.shelfLocation}</th>
                      <th className="py-3 px-4 font-medium">{t.bookDetail.copyCondition}</th>
                      <th className="py-3 px-4 font-medium">{t.common.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE0C8]">
                    {copies.map((copy) => (
                      <tr key={copy.id} className="hover:bg-[#F8F1DC]/40">
                        <td className="py-3 px-4 font-mono text-xs text-[#3D2E22] tabular-nums">
                          {copy.accessionNumber}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#7C6857] tabular-nums">
                          {copy.barcode}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5A4636]">
                          {copy.shelfLocation}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5A4636]">
                          {t.condition[copy.condition]}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span
                            className={
                              copy.status === 'available'
                                ? 'text-[#52733A]'
                                : copy.status === 'borrowed'
                                ? 'text-[#9A5B25]'
                                : 'text-[#9E3B2E]'
                            }
                          >
                            {t.copyStatus[copy.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Digital Collection Files */}
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#3D2E22] mb-4">
              {t.bookDetail.digitalResources}
            </h2>
            {digitalFiles.length === 0 ? (
              <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 text-sm text-[#7C6857]">
                {t.bookDetail.noDigitalFiles}
              </div>
            ) : (
              <div className="divide-y divide-[#DFD4B8] rounded-md border border-[#DFD4B8] bg-[#FCF9F0]">
                {digitalFiles.map((df) => {
                  const permitted = canUserAccessDigitalFile(df.accessLevel, currentUser);
                  return (
                    <div
                      key={df.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#3D2E22] truncate">
                          {df.fileName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#7C6857]">
                          <span className="font-mono uppercase">{df.fileType}</span>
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
                          <span aria-hidden="true">·</span>
                          <span>
                            {df.allowDownload
                              ? t.bookDetail.downloadAllowed
                              : t.bookDetail.viewOnly}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {permitted ? (
                          <>
                            <Link
                              to={`/reader/${book.id}/${df.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] whitespace-nowrap"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>{t.common.readOnline}</span>
                            </Link>
                            {df.allowDownload && (
                              <button
                                type="button"
                                onClick={() => void handleDownloadFile(df.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#DFD4B8] text-xs font-medium text-[#5A4636] hover:bg-[#EFE5C8] whitespace-nowrap"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>{t.common.download}</span>
                              </button>
                            )}
                          </>
                        ) : df.accessLevel === 'member_only' ? (
                          <Link
                            to="/login"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#668B4A] text-xs font-medium text-[#52733A] hover:bg-[#EBF1E4] whitespace-nowrap"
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
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#DFD4B8]">
          <h2 className="font-serif text-2xl font-semibold text-[#3D2E22] mb-6">
            {t.bookDetail.relatedBooks}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedBooks.map((rel) => (
              <BookCard key={rel.id} book={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
