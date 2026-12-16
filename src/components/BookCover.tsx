import React, { useState } from 'react';
import { Book } from '../types/library';
import { LIBRARY_IMAGES } from '../utils/helpers';

interface BookCoverProps {
  book: Book;
  authorName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const PHOTO_MAP: Partial<Record<Book['coverVariant'], string>> = {
  botanical_photo: LIBRARY_IMAGES.coverBotanical,
  science_photo: LIBRARY_IMAGES.coverScience,
  archipelago_photo: LIBRARY_IMAGES.coverArchipelago,
};

const CLOTH_STYLES: Record<
  string,
  { bg: string; text: string; accent: string; border: string; rule: string }
> = {
  olive_linen: {
    bg: 'bg-[#668B4A]',
    text: 'text-[#F8F1DC]',
    accent: 'text-[#E3EBD7]',
    border: 'border-[#52733A]',
    rule: 'bg-[#F8F1DC]/35',
  },
  brown_cloth: {
    bg: 'bg-[#5A4636]',
    text: 'text-[#F8F1DC]',
    accent: 'text-[#DFD4B8]',
    border: 'border-[#3D2E22]',
    rule: 'bg-[#F8F1DC]/30',
  },
  cream_archival: {
    bg: 'bg-[#F8F1DC]',
    text: 'text-[#3D2E22]',
    accent: 'text-[#668B4A]',
    border: 'border-[#D8CCB0]',
    rule: 'bg-[#5A4636]/25',
  },
  sage_editorial: {
    bg: 'bg-[#E9EFE0]',
    text: 'text-[#3D2E22]',
    accent: 'text-[#52733A]',
    border: 'border-[#C8D6B6]',
    rule: 'bg-[#668B4A]/35',
  },
  umber_classic: {
    bg: 'bg-[#46362A]',
    text: 'text-[#F8F1DC]',
    accent: 'text-[#B9CE9F]',
    border: 'border-[#33261D]',
    rule: 'bg-[#668B4A]/70',
  },
};

export const BookCover: React.FC<BookCoverProps> = ({
  book,
  authorName,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const photoSrc = book.customCoverDataUrl || PHOTO_MAP[book.coverVariant];
  const hasPhoto = Boolean(photoSrc) && !imgError;

  const sizeTitleClass =
    size === 'sm'
      ? 'text-xs leading-snug line-clamp-3'
      : size === 'lg'
      ? 'text-xl sm:text-2xl leading-tight line-clamp-4'
      : 'text-sm leading-snug line-clamp-3';

  const sizeAuthorClass =
    size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-xs' : 'text-[11px]';

  if (hasPhoto && photoSrc) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-[#DFD4B8] bg-[#EFE5C8] select-none ${className}`}
      >
        <img
          src={photoSrc}
          alt={book.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
        {/* Measured scrim for crisp editorial legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#2C2118]/90 via-[#2C2118]/30 to-transparent" />
        {/* Subtle book spine groove */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-[#F8F1DC]">
          <p className="font-mono text-[10px] tracking-wider text-[#E6DEC8]/90 mb-1 tabular-nums">
            DDC {book.ddcNumber}
          </p>
          <p className={`font-serif font-semibold text-[#F8F1DC] ${sizeTitleClass}`}>
            {book.title}
          </p>
          <p className={`mt-1 truncate text-[#E8DFC8] ${sizeAuthorClass}`}>{authorName}</p>
        </div>
      </div>
    );
  }

  const palette = CLOTH_STYLES[book.coverVariant] || CLOTH_STYLES.cream_archival;

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-sm border ${palette.border} ${palette.bg} ${palette.text} flex flex-col justify-between p-3.5 sm:p-5 select-none ${className}`}
    >
      {/* Left hardcover spine groove */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/15 via-black/5 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-2.5 w-px bg-white/15"
      />

      {/* Top archival classification header */}
      <div className="relative pl-1.5 flex items-center justify-between gap-2">
        <span className={`font-mono text-[10px] tracking-wider tabular-nums ${palette.accent}`}>
          {book.ddcNumber}
        </span>
        <span className={`font-mono text-[10px] tabular-nums opacity-75`}>
          {book.publicationYear}
        </span>
      </div>

      {/* Subtle geometric fine-press motif */}
      <div className="relative pl-1.5 my-auto py-2">
        <div className={`h-px w-8 mb-3 ${palette.rule}`} />
        <p className={`font-serif font-semibold ${sizeTitleClass}`}>{book.title}</p>
        {size === 'lg' && book.subtitle && (
          <p className="mt-2 text-xs opacity-80 line-clamp-2 leading-relaxed">
            {book.subtitle}
          </p>
        )}
      </div>

      {/* Bottom publisher/author colophon */}
      <div className="relative pl-1.5 pt-2">
        <div className={`h-px w-full mb-2 ${palette.rule}`} />
        <p className={`truncate font-medium ${sizeAuthorClass} opacity-90`}>{authorName}</p>
        <p className="font-mono text-[9px] tracking-widest opacity-65 mt-0.5">
          KANO PRESS ARCHIVE
        </p>
      </div>
    </div>
  );
};
