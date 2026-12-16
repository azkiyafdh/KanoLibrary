import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { DDC_SUGGESTIONS } from '../types/library';
import { LIBRARY_IMAGES, formatCurrencyIdr } from '../utils/helpers';

export const AboutPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { db } = useLibrary();
  const { content, policy } = db.settings;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Intro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-12 border-b border-[#DFD4B8]">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs uppercase tracking-widest text-[#668B4A] font-medium">
            {content.libraryName} · {content.tagline}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D2E22]">
            {t.aboutPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#5A4636] leading-relaxed max-w-prose">
            {lang === 'id' ? content.aboutIntroId : content.aboutIntroEn}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
            <div className="p-5 rounded-md border border-[#DFD4B8] bg-[#FCF9F0]">
              <h2 className="font-serif text-lg font-semibold text-[#3D2E22] mb-2">
                {t.aboutPage.vision}
              </h2>
              <p className="text-sm text-[#5A4636] leading-relaxed">
                {lang === 'id' ? content.visionId : content.visionEn}
              </p>
            </div>
            <div className="p-5 rounded-md border border-[#DFD4B8] bg-[#FCF9F0]">
              <h2 className="font-serif text-lg font-semibold text-[#3D2E22] mb-2">
                {t.aboutPage.mission}
              </h2>
              <p className="text-sm text-[#5A4636] leading-relaxed">
                {lang === 'id' ? content.missionId : content.missionEn}
              </p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-md overflow-hidden border border-[#DFD4B8] aspect-[4/3]">
            <img
              src={LIBRARY_IMAGES.aboutRoom}
              alt="Kano Library study room"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Live Borrowing Policy & Contact */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-[#3D2E22] mb-4">
            {t.aboutPage.policiesTitle}
          </h2>
          <dl className="divide-y divide-[#DFD4B8] border-y border-[#DFD4B8] bg-[#FCF9F0] rounded-md px-5">
            <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <dt className="text-[#7C6857]">{t.aboutPage.maxLoan}</dt>
              <dd className="font-mono font-semibold text-[#3D2E22] tabular-nums">
                {policy.maxBooksPerMember} {lang === 'id' ? 'buku' : 'books'}
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <dt className="text-[#7C6857]">{t.aboutPage.loanDuration}</dt>
              <dd className="font-mono font-semibold text-[#3D2E22] tabular-nums">
                {policy.loanPeriodDays} {lang === 'id' ? 'hari' : 'days'}
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <dt className="text-[#7C6857]">{t.aboutPage.renewalLimit}</dt>
              <dd className="font-mono font-semibold text-[#3D2E22] tabular-nums">
                {policy.maxRenewals}×
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <dt className="text-[#7C6857]">{t.aboutPage.overdueFine}</dt>
              <dd className="font-mono font-semibold text-[#3D2E22] tabular-nums">
                {formatCurrencyIdr(policy.finePerDayIdr)} / {lang === 'id' ? 'hari' : 'day'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-[#3D2E22] mb-4">
            {t.aboutPage.contactTitle}
          </h2>
          <div className="p-6 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] space-y-3 text-sm text-[#5A4636]">
            <p className="font-medium text-[#3D2E22]">{content.address}</p>
            <p>{lang === 'id' ? content.openingHoursId : content.openingHoursEn}</p>
            <p className="font-mono text-xs">{content.email}</p>
            <p className="font-mono text-xs">{content.phone}</p>
          </div>
        </div>
      </section>

      {/* DDC Guide */}
      <section>
        <h2 className="font-serif text-2xl font-semibold text-[#3D2E22] mb-4">
          {t.aboutPage.ddcGuideTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DDC_SUGGESTIONS.map((item) => {
            const cat = db.categories.find((c) => c.ddcRange === item.code);
            return (
              <Link
                key={item.code}
                to={cat ? `/catalog?category=${cat.id}` : `/catalog?q=${item.code}`}
                className="p-4 rounded-md border border-[#DFD4B8] bg-[#FCF9F0] hover:border-[#668B4A] transition-colors flex items-center justify-between gap-4"
              >
                <span className="text-sm font-medium text-[#3D2E22]">
                  {lang === 'id' ? item.labelId : item.labelEn}
                </span>
                <span className="font-mono text-xs text-[#668B4A] shrink-0">OPAC →</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
