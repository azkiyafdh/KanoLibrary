export type Language = 'id' | 'en';

export type UserRole = 'member' | 'librarian' | 'admin';

export interface User {
  id: string;
  memberCode: string;
  fullName: string;
  email: string;
  password: string; // Local academic demo only
  role: UserRole;
  active: boolean;
  phone: string;
  address: string;
  institution: string;
  bio: string;
  joinedAt: string;
  lastLoginAt?: string;
}

export interface Author {
  id: string;
  authorityCode: string;
  name: string;
  normalizedName: string;
  birthYear?: string;
  nationality: string;
  biography: string;
  createdAt: string;
}

export interface Publisher {
  id: string;
  name: string;
  city: string;
  country: string;
  website?: string;
  foundedYear?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  ddcRange: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
}

export type CollectionType = 'physical' | 'digital' | 'both';

export type FormatSubtype =
  | 'printed_book'
  | 'reference'
  | 'textbook'
  | 'magazine'
  | 'printed_journal'
  | 'ebook'
  | 'pdf_document'
  | 'digital_journal'
  | 'research_paper'
  | 'institutional_publication';

export type CoverVariant =
  | 'botanical_photo'
  | 'science_photo'
  | 'archipelago_photo'
  | 'olive_linen'
  | 'brown_cloth'
  | 'cream_archival'
  | 'sage_editorial'
  | 'umber_classic';

export interface Book {
  id: string;
  title: string;
  subtitle?: string;
  mainAuthorId: string;
  additionalAuthorIds: string[];
  publisherId: string;
  placeOfPublication: string;
  publicationYear: number;
  edition: string;
  isbn: string;
  physicalDescription: string;
  language: string;
  subjectHeadings: string[];
  keywords: string[];
  abstract: string;
  ddcNumber: string;
  accessionNumber: string;
  collectionType: CollectionType;
  formatSubtype: FormatSubtype;
  categoryIds: string[];
  coverVariant: CoverVariant;
  customCoverDataUrl?: string;
  featured: boolean;
  borrowCount: number;
  viewCount: number;
  addedAt: string;
}

export type PhysicalCopyStatus =
  | 'available'
  | 'borrowed'
  | 'reserved'
  | 'maintenance'
  | 'lost';

export type BookCondition = 'excellent' | 'good' | 'fair' | 'damaged';

export interface PhysicalCopy {
  id: string;
  bookId: string;
  accessionNumber: string;
  barcode: string;
  shelfLocation: string;
  ddcNumber: string;
  status: PhysicalCopyStatus;
  condition: BookCondition;
  notes?: string;
  createdAt: string;
}

export type DigitalAccessLevel = 'public' | 'member_only' | 'restricted';

export interface DigitalFile {
  id: string;
  bookId: string;
  fileName: string;
  fileType: 'pdf' | 'epub';
  mimeType: string;
  fileSize: number;
  accessLevel: DigitalAccessLevel;
  allowDownload: boolean;
  active: boolean;
  pageCount: number;
  indexedDbKey: string;
  uploadedBy: string;
  uploadedAt: string;
  description?: string;
}

export type BorrowingStatus =
  | 'pending'
  | 'borrowed'
  | 'returned'
  | 'rejected'
  | 'overdue';

export interface BorrowingTransaction {
  id: string;
  transactionCode: string;
  userId: string;
  bookId: string;
  copyId?: string;
  requestDate: string;
  approvedDate?: string;
  borrowDate?: string;
  dueDate?: string;
  returnDate?: string;
  status: BorrowingStatus;
  renewalsCount: number;
  approvedBy?: string;
  notes?: string;
}

export type ReservationStatus = 'active' | 'fulfilled' | 'cancelled' | 'expired';

export interface Reservation {
  id: string;
  userId: string;
  bookId: string;
  createdAt: string;
  expiresAt: string;
  status: ReservationStatus;
  notes?: string;
}

export interface Favorite {
  id: string;
  userId: string;
  bookId: string;
  createdAt: string;
}

export interface ReadingHistory {
  id: string;
  userId: string;
  bookId: string;
  digitalFileId: string;
  lastPage: number;
  totalPages: number;
  progressPercent: number;
  lastReadAt: string;
}

export type NotificationType = 'info' | 'success' | 'warning' | 'overdue';

export interface LibraryNotification {
  id: string;
  userId: string;
  titleId: string;
  titleEn: string;
  messageId: string;
  messageEn: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface BorrowingPolicy {
  maxBooksPerMember: number;
  loanPeriodDays: number;
  maxRenewals: number;
  finePerDayIdr: number;
  reservationHoldDays: number;
}

export interface WebsiteContent {
  libraryName: string;
  tagline: string;
  heroTitleId: string;
  heroTitleEn: string;
  heroSubtitleId: string;
  heroSubtitleEn: string;
  aboutIntroId: string;
  aboutIntroEn: string;
  visionId: string;
  visionEn: string;
  missionId: string;
  missionEn: string;
  openingHoursId: string;
  openingHoursEn: string;
  address: string;
  email: string;
  phone: string;
  announcementId: string;
  announcementEn: string;
  showAnnouncement: boolean;
}

export interface LibrarySettings {
  policy: BorrowingPolicy;
  content: WebsiteContent;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'guest';
  action: string;
  entity: string;
  entityId?: string;
  details: string;
}

export interface LibraryDatabase {
  version: number;
  users: User[];
  authors: Author[];
  publishers: Publisher[];
  categories: Category[];
  books: Book[];
  physicalCopies: PhysicalCopy[];
  digitalFiles: DigitalFile[];
  borrowings: BorrowingTransaction[];
  reservations: Reservation[];
  favorites: Favorite[];
  readingHistory: ReadingHistory[];
  notifications: LibraryNotification[];
  settings: LibrarySettings;
  auditLogs: AuditLog[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export const DDC_SUGGESTIONS = [
  { code: '000', labelId: '000 – Ilmu Komputer, Informasi & Karya Umum', labelEn: '000 – Computer Science, Information & General Works' },
  { code: '100', labelId: '100 – Filsafat & Psikologi', labelEn: '100 – Philosophy & Psychology' },
  { code: '200', labelId: '200 – Agama', labelEn: '200 – Religion' },
  { code: '300', labelId: '300 – Ilmu-Ilmu Sosial', labelEn: '300 – Social Sciences' },
  { code: '400', labelId: '400 – Bahasa', labelEn: '400 – Language' },
  { code: '500', labelId: '500 – Sains & Matematika', labelEn: '500 – Science & Mathematics' },
  { code: '600', labelId: '600 – Teknologi & Ilmu Terapan', labelEn: '600 – Technology & Applied Sciences' },
  { code: '700', labelId: '700 – Kesenian & Rekreasi', labelEn: '700 – Arts & Recreation' },
  { code: '800', labelId: '800 – Kesusastraan', labelEn: '800 – Literature' },
  { code: '900', labelId: '900 – Sejarah & Geografi', labelEn: '900 – History & Geography' },
] as const;
