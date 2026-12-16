import React from 'react';
import { Link } from 'react-router-dom';
import { Book } from '../types/library';
import { useLibrary } from '../context/LibraryContext';
import { useLanguage } from '../context/LanguageContext';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  layout?: 'grid' | 'list';
}

export const BookCard: React.FC<BookCardProps> = ({ book, layout = 'grid' }) => {
  const { db } = useLibrary();
  const { t } = useLanguage();

  const author = db.authors.find((a) => a.id === book.mainAuthorId);
  const publisher = db.publishers.find((p) => p.id === book.publisherId);
  const copies = db.physicalCopies.filter((c) => c.bookId === book.id);
  const availableCount = copies.filter((c) => c.status === 'available').length;
  const digitalFiles = db.digitalFiles.filter((d) => d.bookId === book.id && d.active);

  const authorName = author?.name || '—';

  const availabilityText =
    book.collectionType === 'digital'
      ? digitalFiles.length > 0
        ? t.accessLevel[digitalFiles[0].accessLevel]
        : t.collectionTypes.digital
      : availableCount > 0
      ? `${availableCount}/${copies.length} ${t.common.availableCopies}`
      : copies.length > 0
      ? t.copyStatus.borrowed
      : t.collectionTypes[book.collectionType];

  const isAvailable =
    book.collectionType === 'digital' ? digitalFiles.length > 0 : availableCount > 0;

  if (layout === 'list') {
    return (
      <Link
        to={`/book/${book.id}`}
        className="group flex flex-col sm:flex-row gap-5 p-5 bg-[#FCF9F0] border border-[#DFD4B8] rounded-md hover:border-[#668B4A] transition-colors"
      >
        <div className="w-28 sm:w-32 shrink-0">
          <BookCover book={book} authorName={authorName} size="sm" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7C6857] mb-1.5">
              <span className="font-mono tabular-nums text-[#5A4636] font-medium">
                DDC {book.ddcNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.collectionTypes[book.collectionType]}</span>
              <span aria-hidden="true">·</span>
              <span>{t.formats[book.formatSubtype]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{book.publicationYear}</span>
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#3D2E22] group-hover:text-[#668B4A] transition-colors">
              {book.title}
            </h3>
            <p className="text-sm text-[#5A4636] mt-0.5">
              {authorName}
              {publisher ? ` — ${publisher.name}` : ''}
            </p>
            <p className="text-sm text-[#7C6857] mt-2 line-clamp-2 leading-relaxed">
              {book.abstract}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#E8DEC5] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span
              className={`font-medium ${
                isAvailable ? 'text-[#52733A]' : 'text-[#9A5B25]'
              }`}
            >
              {availabilityText}
            </span>
            <span className="font-mono text-[#7C6857] tabular-nums">{book.isbn}</span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/book/${book.id}`}
      className="group flex flex-col bg-[#FCF9F0] border border-[#DFD4B8] rounded-md p-4 hover:border-[#668B4A] transition-colors"
    >
      <div className="mb-3.5 transition-transform duration-200 group-hover:-translate-y-0.5">
        <BookCover book={book} authorName={authorName} size="md" />
      </div>
      <div className="flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-[11px] text-[#7C6857] mb-1 truncate">
          <span className="font-mono tabular-nums">{book.ddcNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{t.collectionTypes[book.collectionType]}</span>
        </div>
        <h3 className="font-serif text-base font-semibold text-[#3D2E22] leading-snug line-clamp-2 group-hover:text-[#668B4A] transition-colors">
          {book.title}
        </h3>
        <p className="text-xs text-[#7C6857] mt-1 truncate">{authorName}</p>
        <div className="mt-auto pt-3 border-t border-[#EAE0C8] flex items-center justify-between gap-2 text-xs">
          <span
            className={`font-medium truncate ${
              isAvailable ? 'text-[#52733A]' : 'text-[#9A5B25]'
            }`}
          >
            {availabilityText}
          </span>
          <span className="font-mono text-[11px] text-[#7C6857] tabular-nums shrink-0">
            {book.publicationYear}
          </span>
        </div>
      </div>
    </Link>
  );
};
