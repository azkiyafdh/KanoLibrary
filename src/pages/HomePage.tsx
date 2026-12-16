import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, BookOpen, FileText } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { LIBRARY_IMAGES } from '../utils/helpers';
import { BookCard } from '../components/BookCard';

export const HomePage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { db } = useLibrary();
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');

  const content = db.settings.content;

  const stats = useMemo(() => {
    const activeMembers = db.users.filter((u) => u.role === 'member' && u.active).length;
    return {
      totalBooks: db.books.length,
      physicalCopies: db.physicalCopies.length,
      digitalDocs: db.digitalFiles.filter((d) => d.active).length,
      members: activeMembers,
    };
  }, [db.books.length, db.physicalCopies.length, db.digitalFiles, db.users]);

  const featuredBooks = useMemo(
    () => db.books.filter((b) => b.featured).slice(0, 4),
    [db.books]
  );

  const popularBooks = useMemo(
    () =>
      [...db.books]
        .sort((a, b) => b.borrowCount * 3 + b.viewCount - (a.borrowCount * 3 + a.viewCount))
        .slice(0, 4),
    [db.books]
  );

  const recentBooks = useMemo(
    () =>
      [...db.books]
        .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime())
        .slice(0, 4),
    [db.books]
  );

  const digitalSpotlight = useMemo(
    () =>
      db.books
        .filter((b) => b.collectionType === 'digital' || b.collectionType === 'both')
        .slice(0, 4),
    [db.books]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-[#DFD4B8] bg-[#FCF9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-widest uppercase text-[#668B4A] mb-3">
                {t.home.heroEyebrow} · {content.tagline}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#3D2E22] leading-[1.12] tracking-tight">
                {lang === 'id' ? content.heroTitleId : content.heroTitleEn}
              </h1>
              <p className="mt-5 text-base text-[#5A4636] leading-relaxed max-w-xl">
                {lang === 'id' ? content.heroSubtitleId : content.heroSubtitleEn}
              </p>

              {/* OPAC Quick Search Bar */}
              <form onSubmit={handleHeroSearch} className="mt-7 max-w-xl">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search
                      aria-hidden="true"
                      className="h-4 w-4 text-[#7C6857] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder={t.common.searchPlaceholder}
                      aria-label={t.common.search}
                      className="w-full pl-10 pr-4 py-3 rounded-md border border-[#DFD4B8] bg-[#F8F1DC]/60 text-sm text-[#3D2E22] placeholder:text-[#7C6857] focus:bg-[#FCF9F0] focus:border-[#668B4A] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.home.quickSearchBtn}
                  </button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                <Link
                  to="/catalog"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#5A4636] hover:text-[#668B4A] transition-colors"
                >
                  <span>{t.common.exploreCollections}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-[#DFD4B8]" aria-hidden="true">
                  |
                </span>
                <Link
                  to="/digital"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#7C6857] hover:text-[#668B4A] transition-colors"
                >
                  <span>{t.nav.digital}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-md overflow-hidden border border-[#DFD4B8] bg-[#EFE5C8]">
                <img
                  src={LIBRARY_IMAGES.hero}
                  alt="Kano Library sunlit modern academic reading hall"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2C2118]/65 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-[#F8F1DC] flex items-end justify-between gap-4">
                  <p className="text-xs font-medium tracking-wide">
                    {t.home.openHoursLabel}:{' '}
                    {lang === 'id' ? content.openingHoursId : content.openingHoursEn}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 6. DYNAMIC LIBRARY STATISTICS STRIP (Full-Width 4-Column Row Below Split) */}
          <div className="mt-10 pt-8 border-t border-[#DFD4B8] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-3xl font-semibold text-[#3D2E22] tabular-nums">
                {stats.totalBooks}
              </p>
              <p className="text-xs text-[#7C6857] mt-1">{t.home.statsCollections}</p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#3D2E22] tabular-nums">
                {stats.physicalCopies}
              </p>
              <p className="text-xs text-[#7C6857] mt-1">{t.home.statsPhysical}</p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#668B4A] tabular-nums">
                {stats.digitalDocs}
              </p>
              <p className="text-xs text-[#7C6857] mt-1">{t.home.statsDigital}</p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#3D2E22] tabular-nums">
                {stats.members}
              </p>
              <p className="text-xs text-[#7C6857] mt-1">{t.home.statsMembers}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
              {t.home.featuredTitle}
            </h2>
            <p className="text-sm text-[#7C6857] mt-1.5">{t.home.featuredSubtitle}</p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#668B4A] hover:text-[#52733A] whitespace-nowrap shrink-0"
          >
            <span>{t.common.viewAll}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* 3. POPULAR BOOKS */}
      <section className="border-y border-[#DFD4B8] bg-[#FCF9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
                {t.home.popularTitle}
              </h2>
              <p className="text-sm text-[#7C6857] mt-1.5">{t.home.popularSubtitle}</p>
            </div>
            <Link
              to="/catalog?sort=popular"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#668B4A] hover:text-[#52733A] whitespace-nowrap shrink-0"
            >
              <span>{t.common.viewAll}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. DIGITAL COLLECTIONS SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
                {t.home.digitalTitle}
              </h2>
              <p className="text-sm text-[#5A4636] mt-3 leading-relaxed">
                {t.home.digitalSubtitle}
              </p>
              <div className="mt-6">
                <Link
                  to="/digital"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A] transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  <span>{t.home.digitalCta}</span>
                </Link>
              </div>
            </div>
            <div className="mt-8 rounded-md overflow-hidden border border-[#DFD4B8] aspect-[4/3]">
              <img
                src={LIBRARY_IMAGES.digitalArchive}
                alt="Digital archive tablet and reference volumes on oak table"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="divide-y divide-[#DFD4B8] border-y border-[#DFD4B8] bg-[#FCF9F0] rounded-md px-5">
              {digitalSpotlight.map((book) => {
                const author = db.authors.find((a) => a.id === book.mainAuthorId);
                const df = db.digitalFiles.find((d) => d.bookId === book.id && d.active);
                return (
                  <div
                    key={book.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C6857] mb-1">
                        <span className="font-mono tabular-nums text-[#5A4636]">
                          DDC {book.ddcNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t.formats[book.formatSubtype]}</span>
                        {df && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#52733A] font-medium">
                              {t.accessLevel[df.accessLevel]}
                            </span>
                          </>
                        )}
                      </div>
                      <Link
                        to={`/book/${book.id}`}
                        className="font-serif text-lg font-semibold text-[#3D2E22] hover:text-[#668B4A] transition-colors block truncate"
                      >
                        {book.title}
                      </Link>
                      <p className="text-xs text-[#7C6857] mt-0.5">
                        {author?.name} · {book.publicationYear}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {df && (
                        <Link
                          to={`/reader/${book.id}/${df.id}`}
                          className="px-3.5 py-2 rounded-md border border-[#668B4A] text-xs font-medium text-[#52733A] hover:bg-[#668B4A] hover:text-[#FCF9F0] transition-colors whitespace-nowrap"
                        >
                          {t.common.readOnline}
                        </Link>
                      )}
                      <Link
                        to={`/book/${book.id}`}
                        className="text-xs font-medium text-[#5A4636] hover:text-[#668B4A] whitespace-nowrap"
                      >
                        {t.common.viewDetail}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. RECENTLY ADDED BOOKS */}
      <section className="border-t border-[#DFD4B8] bg-[#FCF9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
                {t.home.recentTitle}
              </h2>
              <p className="text-sm text-[#7C6857] mt-1.5">{t.home.recentSubtitle}</p>
            </div>
            <Link
              to="/catalog?sort=recent"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#668B4A] hover:text-[#52733A] whitespace-nowrap shrink-0"
            >
              <span>{t.common.viewAll}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. ACADEMIC RESOURCES (DEWEY DECIMAL DIRECTORY) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
            {t.home.academicTitle}
          </h2>
          <p className="text-sm text-[#7C6857] mt-1.5">{t.home.academicSubtitle}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {db.categories.map((cat) => {
            const count = db.books.filter((b) => b.categoryIds.includes(cat.id)).length;
            return (
              <Link
                key={cat.id}
                to={`/catalog?category=${cat.id}`}
                className="group p-4 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] hover:border-[#668B4A] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-sm font-semibold text-[#668B4A] tabular-nums">
                      {cat.ddcRange}
                    </span>
                    <span className="font-mono text-xs text-[#7C6857] tabular-nums">
                      {count}
                    </span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#3D2E22] group-hover:text-[#668B4A] transition-colors">
                    {lang === 'id' ? cat.nameId : cat.nameEn}
                  </h3>
                  <p className="text-xs text-[#7C6857] mt-1.5 line-clamp-2 leading-relaxed">
                    {lang === 'id' ? cat.descriptionId : cat.descriptionEn}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 7. ABOUT KANO LIBRARY */}
      <section className="border-t border-[#DFD4B8] bg-[#FCF9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-md overflow-hidden border border-[#DFD4B8] aspect-[4/3]">
                <img
                  src={LIBRARY_IMAGES.aboutRoom}
                  alt="Quiet Kano Library study room with oak shelves and natural daylight"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3D2E22]">
                {t.home.aboutTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#5A4636] leading-relaxed">
                {lang === 'id' ? content.aboutIntroId : content.aboutIntroEn}
              </p>
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#DFD4B8]">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-1">
                    {t.aboutPage.vision}
                  </h3>
                  <p className="text-xs text-[#5A4636] leading-relaxed">
                    {lang === 'id' ? content.visionId : content.visionEn}
                  </p>
                </div>
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#3D2E22] mb-1">
                    {t.aboutPage.mission}
                  </h3>
                  <p className="text-xs text-[#5A4636] leading-relaxed">
                    {lang === 'id' ? content.missionId : content.missionEn}
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#5A4636] text-sm font-medium text-[#3D2E22] hover:bg-[#5A4636] hover:text-[#FCF9F0] transition-colors"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{t.home.aboutCta}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
