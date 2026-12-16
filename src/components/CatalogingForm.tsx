import React, { useState } from 'react';
import {
  Book,
  CollectionType,
  CoverVariant,
  DDC_SUGGESTIONS,
  FormatSubtype,
} from '../types/library';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';

interface CatalogingFormProps {
  initialBook?: Book | null;
  onSaved: () => void;
  onCancel?: () => void;
}

const COVER_VARIANTS: CoverVariant[] = [
  'olive_linen',
  'brown_cloth',
  'cream_archival',
  'sage_editorial',
  'umber_classic',
  'botanical_photo',
  'science_photo',
  'archipelago_photo',
];

export const CatalogingForm: React.FC<CatalogingFormProps> = ({
  initialBook,
  onSaved,
  onCancel,
}) => {
  const { lang, t } = useLanguage();
  const { db, addBook, updateBook } = useLibrary();

  const [title, setTitle] = useState(initialBook?.title || '');
  const [subtitle, setSubtitle] = useState(initialBook?.subtitle || '');
  const [mainAuthorId, setMainAuthorId] = useState(
    initialBook?.mainAuthorId || db.authors[0]?.id || ''
  );
  const [additionalAuthorIds, setAdditionalAuthorIds] = useState<string[]>(
    initialBook?.additionalAuthorIds || []
  );
  const [publisherId, setPublisherId] = useState(
    initialBook?.publisherId || db.publishers[0]?.id || ''
  );
  const [placeOfPublication, setPlaceOfPublication] = useState(
    initialBook?.placeOfPublication || 'Yogyakarta'
  );
  const [publicationYear, setPublicationYear] = useState(
    initialBook?.publicationYear || new Date().getFullYear()
  );
  const [edition, setEdition] = useState(initialBook?.edition || 'Edisi Pertama');
  const [isbn, setIsbn] = useState(initialBook?.isbn || '');
  const [physicalDescription, setPhysicalDescription] = useState(
    initialBook?.physicalDescription || 'x, 240 hlm. ; 23 cm'
  );
  const [languageField, setLanguageField] = useState(
    initialBook?.language || 'Bahasa Indonesia'
  );
  const [ddcNumber, setDdcNumber] = useState(initialBook?.ddcNumber || '020');
  const [accessionNumber, setAccessionNumber] = useState(
    initialBook?.accessionNumber ||
      `KN-${new Date().getFullYear()}-${String(db.books.length + 1).padStart(4, '0')}`
  );
  const [collectionType, setCollectionType] = useState<CollectionType>(
    initialBook?.collectionType || 'physical'
  );
  const [formatSubtype, setFormatSubtype] = useState<FormatSubtype>(
    initialBook?.formatSubtype || 'printed_book'
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(
    initialBook?.categoryIds || (db.categories[0] ? [db.categories[0].id] : [])
  );
  const [subjectsText, setSubjectsText] = useState(
    initialBook?.subjectHeadings.join(', ') || ''
  );
  const [keywordsText, setKeywordsText] = useState(
    initialBook?.keywords.join(', ') || ''
  );
  const [abstractText, setAbstractText] = useState(initialBook?.abstract || '');
  const [coverVariant, setCoverVariant] = useState<CoverVariant>(
    initialBook?.coverVariant || 'olive_linen'
  );
  const [featured, setFeatured] = useState(initialBook?.featured || false);

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const toggleAdditionalAuthor = (id: string) => {
    setAdditionalAuthorIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      mainAuthorId,
      additionalAuthorIds: additionalAuthorIds.filter((id) => id !== mainAuthorId),
      publisherId,
      placeOfPublication: placeOfPublication.trim(),
      publicationYear: Number(publicationYear) || new Date().getFullYear(),
      edition: edition.trim(),
      isbn: isbn.trim(),
      physicalDescription: physicalDescription.trim(),
      language: languageField.trim(),
      ddcNumber: ddcNumber.trim(),
      accessionNumber: accessionNumber.trim(),
      collectionType,
      formatSubtype,
      categoryIds: categoryIds.length > 0 ? categoryIds : [db.categories[0]?.id || 'cat_000'],
      subjectHeadings: subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      keywords: keywordsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      abstract: abstractText.trim(),
      coverVariant,
      featured,
    };

    if (initialBook) {
      updateBook(initialBook.id, payload);
    } else {
      addBook(payload);
    }
    onSaved();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.title} *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.subtitle}
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
      </div>

      {/* Authority-Controlled Authors & Publisher */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.mainAuthor} *
          </label>
          <select
            required
            value={mainAuthorId}
            onChange={(e) => setMainAuthorId(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          >
            {db.authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.authorityCode})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.publisher} *
          </label>
          <select
            required
            value={publisherId}
            onChange={(e) => setPublisherId(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          >
            {db.publishers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.city})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Publication & Identification Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.placeOfPublication}
          </label>
          <input
            type="text"
            value={placeOfPublication}
            onChange={(e) => setPlaceOfPublication(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.publicationYear} *
          </label>
          <input
            type="number"
            required
            min={1800}
            max={2100}
            value={publicationYear}
            onChange={(e) => setPublicationYear(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.edition}
          </label>
          <input
            type="text"
            value={edition}
            onChange={(e) => setEdition(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.isbn} *
          </label>
          <input
            type="text"
            required
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            placeholder="978-602-..."
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono"
          />
        </div>
      </div>

      {/* DDC Classification & Accession */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.ddcNumber} *
          </label>
          <input
            type="text"
            required
            value={ddcNumber}
            onChange={(e) => setDdcNumber(e.target.value)}
            placeholder="025.04"
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.librarian.ddcSuggestions}
          </label>
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) setDdcNumber(e.target.value);
            }}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-[#F8F1DC]/60 text-xs text-[#3D2E22]"
          >
            <option value="">— {t.librarian.ddcSuggestions} —</option>
            {DDC_SUGGESTIONS.map((s) => (
              <option key={s.code} value={s.code}>
                {lang === 'id' ? s.labelId : s.labelEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.accessionNumber} *
          </label>
          <input
            type="text"
            required
            value={accessionNumber}
            onChange={(e) => setAccessionNumber(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22] font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.collectionType}
          </label>
          <select
            value={collectionType}
            onChange={(e) => setCollectionType(e.target.value as CollectionType)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          >
            <option value="physical">{t.collectionTypes.physical}</option>
            <option value="digital">{t.collectionTypes.digital}</option>
            <option value="both">{t.collectionTypes.both}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.formatSubtype}
          </label>
          <select
            value={formatSubtype}
            onChange={(e) => setFormatSubtype(e.target.value as FormatSubtype)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          >
            {(Object.keys(t.formats) as FormatSubtype[]).map((f) => (
              <option key={f} value={f}>
                {t.formats[f]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.librarian.coverStyle}
          </label>
          <select
            value={coverVariant}
            onChange={(e) => setCoverVariant(e.target.value as CoverVariant)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          >
            {COVER_VARIANTS.map((cv) => (
              <option key={cv} value={cv}>
                {cv.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.physicalDescription}
          </label>
          <input
            type="text"
            value={physicalDescription}
            onChange={(e) => setPhysicalDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.language}
          </label>
          <input
            type="text"
            value={languageField}
            onChange={(e) => setLanguageField(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
      </div>

      {/* Categories & Additional Authors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1.5">
            {t.opac.filterCategory}
          </label>
          <div className="max-h-36 overflow-y-auto rounded-md border border-[#DFD4B8] bg-white p-2.5 space-y-1.5">
            {db.categories.map((cat) => (
              <label key={cat.id} className="flex items-center gap-2 text-xs text-[#3D2E22]">
                <input
                  type="checkbox"
                  checked={categoryIds.includes(cat.id)}
                  onChange={() => toggleCategory(cat.id)}
                  className="accent-[#668B4A]"
                />
                <span>
                  {cat.ddcRange} — {lang === 'id' ? cat.nameId : cat.nameEn}
                </span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1.5">
            {t.bookDetail.additionalAuthors}
          </label>
          <div className="max-h-36 overflow-y-auto rounded-md border border-[#DFD4B8] bg-white p-2.5 space-y-1.5">
            {db.authors
              .filter((a) => a.id !== mainAuthorId)
              .map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-xs text-[#3D2E22]">
                  <input
                    type="checkbox"
                    checked={additionalAuthorIds.includes(a.id)}
                    onChange={() => toggleAdditionalAuthor(a.id)}
                    className="accent-[#668B4A]"
                  />
                  <span>{a.name}</span>
                </label>
              ))}
          </div>
        </div>
      </div>

      {/* Subjects & Keywords */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.subjects} (comma-separated)
          </label>
          <input
            type="text"
            value={subjectsText}
            onChange={(e) => setSubjectsText(e.target.value)}
            placeholder="Ilmu Perpustakaan, Katalogisasi, DDC"
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A4636] mb-1">
            {t.bookDetail.keywords} (comma-separated)
          </label>
          <input
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="opac, bibliografi, metadata"
            className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#5A4636] mb-1">
          {t.bookDetail.abstract} *
        </label>
        <textarea
          rows={3}
          required
          value={abstractText}
          onChange={(e) => setAbstractText(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-[#DFD4B8] bg-white text-sm text-[#3D2E22]"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-[#3D2E22]">
        <input
          type="checkbox"
          checked={featured}
          onChange={(e) => setFeatured(e.target.checked)}
          className="accent-[#668B4A]"
        />
        <span>{t.librarian.featuredToggle}</span>
      </label>

      <div className="pt-3 border-t border-[#DFD4B8] flex items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-md border border-[#DFD4B8] text-sm font-medium text-[#5A4636] hover:bg-[#EFE5C8]"
          >
            {t.common.cancel}
          </button>
        )}
        <button
          type="submit"
          className="px-5 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
        >
          {t.common.save}
        </button>
      </div>
    </form>
  );
};
