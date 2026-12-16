import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuditLog,
  Author,
  Book,
  BorrowingPolicy,
  BorrowingTransaction,
  Category,
  DigitalAccessLevel,
  DigitalFile,
  LibraryDatabase,
  PhysicalCopy,
  Publisher,
  ToastMessage,
  User,
  UserRole,
  WebsiteContent,
} from '../types/library';
import { createInitialSeedDatabase } from '../services/seedData';
import {
  clearAllDigitalBlobs,
  deleteDigitalBlob,
  hasDigitalBlob,
  saveDigitalBlob,
} from '../services/indexedDb';
import { generateDemoPdfBlob } from '../services/pdfGenerator';
import {
  addDaysIso,
  daysFromNowIso,
  generateId,
  isPastDate,
  normalizeText,
} from '../utils/helpers';
import { useLanguage } from './LanguageContext';
import { interpolate } from '../i18n/translations';

const DB_STORAGE_KEY = 'kano_library_db_v1';
const SESSION_STORAGE_KEY = 'kano_library_session_v1';

interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface LibraryContextValue {
  db: LibraryDatabase;
  currentUser: User | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], message: string) => void;
  isSeedingFiles: boolean;

  // Auth
  login: (email: string, password: string, allowedRoles?: UserRole[]) => ActionResult<User>;
  registerMember: (input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    institution: string;
    address: string;
  }) => ActionResult<User>;
  logout: () => void;
  resetDemoPassword: (email: string, newPassword: string) => ActionResult;
  updateOwnProfile: (patch: {
    fullName: string;
    phone: string;
    address: string;
    institution: string;
    bio: string;
    password?: string;
  }) => ActionResult;

  // Books & Cataloging
  addBook: (book: Omit<Book, 'id' | 'borrowCount' | 'viewCount' | 'addedAt'>) => ActionResult<Book>;
  updateBook: (id: string, patch: Partial<Book>) => ActionResult;
  deleteBook: (id: string) => ActionResult;
  incrementBookView: (id: string) => void;

  // Authority Control: Authors & Publishers & Categories
  addAuthor: (input: Omit<Author, 'id' | 'authorityCode' | 'normalizedName' | 'createdAt'>) => ActionResult<Author>;
  updateAuthor: (id: string, patch: Partial<Author>) => ActionResult;
  deleteAuthor: (id: string) => ActionResult;

  addPublisher: (input: Omit<Publisher, 'id' | 'createdAt'>) => ActionResult<Publisher>;
  updatePublisher: (id: string, patch: Partial<Publisher>) => ActionResult;
  deletePublisher: (id: string) => ActionResult;

  addCategory: (input: Omit<Category, 'id'>) => ActionResult<Category>;
  updateCategory: (id: string, patch: Partial<Category>) => ActionResult;
  deleteCategory: (id: string) => ActionResult;

  // Physical Copies
  addPhysicalCopy: (input: Omit<PhysicalCopy, 'id' | 'createdAt'>) => ActionResult<PhysicalCopy>;
  updatePhysicalCopy: (id: string, patch: Partial<PhysicalCopy>) => ActionResult;
  deletePhysicalCopy: (id: string) => ActionResult;

  // Digital Resources (IndexedDB + Metadata)
  uploadDigitalFile: (input: {
    bookId: string;
    file: File;
    accessLevel: DigitalAccessLevel;
    allowDownload: boolean;
    description?: string;
  }) => Promise<ActionResult<DigitalFile>>;
  updateDigitalFile: (id: string, patch: Partial<DigitalFile>) => ActionResult;
  deleteDigitalFile: (id: string) => Promise<ActionResult>;

  // Circulation & Reservations
  requestBorrowBook: (bookId: string, notes?: string) => ActionResult<BorrowingTransaction>;
  cancelBorrowRequest: (txId: string) => ActionResult;
  approveBorrowRequest: (txId: string, copyId: string) => ActionResult;
  rejectBorrowRequest: (txId: string, reason?: string) => ActionResult;
  recordBookReturn: (txId: string) => ActionResult;
  renewBorrowing: (txId: string) => ActionResult;
  reserveBook: (bookId: string, notes?: string) => ActionResult;
  cancelReservation: (resId: string) => ActionResult;
  fulfillReservation: (resId: string) => ActionResult;

  // Member interactions
  toggleFavorite: (bookId: string) => ActionResult<boolean>;
  recordReadingProgress: (bookId: string, digitalFileId: string, page: number, totalPages: number) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendMemberReminder: (userId: string, titleId: string, titleEn: string, msgId: string, msgEn: string) => void;

  // Admin: Users, Policies, CMS, Backup, Reset
  adminCreateUser: (input: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    phone: string;
    institution: string;
    address: string;
  }) => ActionResult<User>;
  adminUpdateUser: (id: string, patch: Partial<User>) => ActionResult;
  updateBorrowingPolicy: (policy: BorrowingPolicy) => ActionResult;
  updateWebsiteContent: (content: WebsiteContent) => ActionResult;
  importDatabaseJson: (jsonText: string) => ActionResult;
  resetDemoData: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | undefined>(undefined);

function applyAutomaticOverdueCheck(database: LibraryDatabase): LibraryDatabase {
  let changed = false;
  const borrowings = database.borrowings.map((tx) => {
    if (tx.status === 'borrowed' && isPastDate(tx.dueDate)) {
      changed = true;
      return { ...tx, status: 'overdue' as const };
    }
    return tx;
  });
  return changed ? { ...database, borrowings } : database;
}

function loadDatabase(): LibraryDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LibraryDatabase;
      if (parsed && Array.isArray(parsed.books) && Array.isArray(parsed.users)) {
        return applyAutomaticOverdueCheck(parsed);
      }
    }
  } catch {
    // Fall back to seed data
  }
  return applyAutomaticOverdueCheck(createInitialSeedDatabase());
}

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useLanguage();
  const [db, setDb] = useState<LibraryDatabase>(() => loadDatabase());
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSeedingFiles, setIsSeedingFiles] = useState<boolean>(false);

  const currentUser = db.users.find((u) => u.id === sessionUserId && u.active) || null;

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateId('tst');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Persist DB to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      pushToast('error', t.feedback.storageError);
    }
  }, [db, pushToast, t.feedback.storageError]);

  // Persist Session ID
  useEffect(() => {
    try {
      if (sessionUserId) {
        localStorage.setItem(SESSION_STORAGE_KEY, sessionUserId);
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [sessionUserId]);

  // Ensure seeded digital PDFs exist in IndexedDB so Built-in PDF Reader works immediately
  const ensureSeededPdfsInIndexedDb = useCallback(async (database: LibraryDatabase) => {
    setIsSeedingFiles(true);
    try {
      for (const df of database.digitalFiles) {
        if (!df.indexedDbKey.startsWith('pdf_seed_')) continue;
        const exists = await hasDigitalBlob(df.indexedDbKey);
        if (!exists) {
          const book = database.books.find((b) => b.id === df.bookId);
          if (!book) continue;
          const author = database.authors.find((a) => a.id === book.mainAuthorId);
          const publisher = database.publishers.find((p) => p.id === book.publisherId);
          const { blob } = generateDemoPdfBlob({
            title: book.title,
            author: author?.name || 'Kano Library Author',
            publisher: publisher?.name || 'Kano Institutional Press',
            year: book.publicationYear,
            ddc: book.ddcNumber,
            isbn: book.isbn,
            abstract: book.abstract,
            subjects: book.subjectHeadings,
            language: book.language,
          });
          await saveDigitalBlob(df.indexedDbKey, blob, df.fileName, 'application/pdf');
        }
      }
    } catch {
      // IndexedDB unavailable in private mode; reader handles fallback gracefully
    } finally {
      setIsSeedingFiles(false);
    }
  }, []);

  useEffect(() => {
    void ensureSeededPdfsInIndexedDb(db);
    // Run on mount only; resetDemoData explicitly re-runs it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendAudit = useCallback(
    (
      prev: LibraryDatabase,
      action: string,
      entity: string,
      details: string,
      entityId?: string,
      actorOverride?: User
    ): AuditLog[] => {
      const actor = actorOverride || prev.users.find((u) => u.id === sessionUserId);
      const entry: AuditLog = {
        id: generateId('log'),
        timestamp: new Date().toISOString(),
        actorId: actor?.id || 'guest',
        actorName: actor?.fullName || 'Guest',
        actorRole: actor?.role || 'guest',
        action,
        entity,
        entityId,
        details,
      };
      return [entry, ...prev.auditLogs].slice(0, 250);
    },
    [sessionUserId]
  );

  // ---------------- AUTH ----------------
  const login = useCallback(
    (email: string, password: string, allowedRoles?: UserRole[]): ActionResult<User> => {
      const normEmail = normalizeText(email);
      const found = db.users.find(
        (u) => normalizeText(u.email) === normEmail && u.password === password
      );
      if (!found) {
        return { ok: false, error: t.auth.invalidCredentials };
      }
      if (!found.active) {
        return { ok: false, error: t.auth.accountInactive };
      }
      if (allowedRoles && !allowedRoles.includes(found.role)) {
        const errorMsg =
          found.role === 'member'
            ? t.auth.useMemberLoginError
            : t.auth.useStaffPortalError;
        return { ok: false, error: errorMsg };
      }
      setSessionUserId(found.id);
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === found.id ? { ...u, lastLoginAt: new Date().toISOString() } : u
        ),
        auditLogs: appendAudit(
          prev,
          'LOGIN',
          'User',
          `${found.fullName} (${found.role}) signed in.`,
          found.id,
          found
        ),
      }));
      pushToast('success', t.auth.loginSuccess);
      return { ok: true, data: found };
    },
    [db.users, t.auth, appendAudit, pushToast]
  );

  const registerMember = useCallback(
    (input: {
      fullName: string;
      email: string;
      password: string;
      phone: string;
      institution: string;
      address: string;
    }): ActionResult<User> => {
      const normEmail = normalizeText(input.email);
      if (db.users.some((u) => normalizeText(u.email) === normEmail)) {
        return { ok: false, error: t.auth.emailExists };
      }
      const nextNum = db.users.filter((u) => u.role === 'member').length + 1;
      const newUser: User = {
        id: generateId('usr'),
        memberCode: `KANO-MEM-${String(nextNum).padStart(3, '0')}`,
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        password: input.password,
        role: 'member', // Strict security rule: public registration ALWAYS creates member
        active: true,
        phone: input.phone.trim(),
        institution: input.institution.trim(),
        address: input.address.trim(),
        bio: '',
        joinedAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        notifications: [
          {
            id: generateId('ntf'),
            userId: newUser.id,
            titleId: 'Selamat Datang di Kano Library',
            titleEn: 'Welcome to Kano Library',
            messageId: `Akun anggota Anda (${newUser.memberCode}) telah aktif. Anda dapat meminjam hingga ${prev.settings.policy.maxBooksPerMember} buku sekaligus.`,
            messageEn: `Your member account (${newUser.memberCode}) is active. You may borrow up to ${prev.settings.policy.maxBooksPerMember} books at a time.`,
            type: 'success',
            read: false,
            createdAt: new Date().toISOString(),
            link: '/catalog',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'REGISTER_MEMBER',
          'User',
          `New member registered: ${newUser.fullName} (${newUser.email})`,
          newUser.id,
          newUser
        ),
      }));
      setSessionUserId(newUser.id);
      pushToast('success', t.auth.registerSuccess);
      return { ok: true, data: newUser };
    },
    [db.users, t.auth, appendAudit, pushToast]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      setDb((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'LOGOUT',
          'User',
          `${currentUser.fullName} signed out.`,
          currentUser.id,
          currentUser
        ),
      }));
    }
    setSessionUserId(null);
    pushToast('info', t.auth.logoutSuccess);
  }, [currentUser, appendAudit, pushToast, t.auth.logoutSuccess]);

  const resetDemoPassword = useCallback(
    (email: string, newPassword: string): ActionResult => {
      const normEmail = normalizeText(email);
      const found = db.users.find((u) => normalizeText(u.email) === normEmail);
      if (!found) return { ok: false, error: t.auth.emailNotFound };
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === found.id ? { ...u, password: newPassword } : u
        ),
        auditLogs: appendAudit(
          prev,
          'PASSWORD_RESET_DEMO',
          'User',
          `Local demo password reset for ${found.email}`,
          found.id,
          found
        ),
      }));
      pushToast('success', t.auth.resetSuccess);
      return { ok: true };
    },
    [db.users, t.auth, appendAudit, pushToast]
  );

  const updateOwnProfile = useCallback(
    (patch: {
      fullName: string;
      phone: string;
      address: string;
      institution: string;
      bio: string;
      password?: string;
    }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Unauthorized' };
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                fullName: patch.fullName.trim(),
                phone: patch.phone.trim(),
                address: patch.address.trim(),
                institution: patch.institution.trim(),
                bio: patch.bio.trim(),
                password: patch.password && patch.password.length >= 6 ? patch.password : u.password,
                // Role is intentionally NOT modifiable here
              }
            : u
        ),
        auditLogs: appendAudit(
          prev,
          'UPDATE_PROFILE',
          'User',
          `${currentUser.fullName} updated personal profile.`,
          currentUser.id
        ),
      }));
      pushToast('success', t.feedback.profileUpdated);
      return { ok: true };
    },
    [currentUser, appendAudit, pushToast, t.feedback.profileUpdated]
  );

  // ---------------- BOOKS & CATALOGING ----------------
  const addBook = useCallback(
    (bookInput: Omit<Book, 'id' | 'borrowCount' | 'viewCount' | 'addedAt'>): ActionResult<Book> => {
      const newBook: Book = {
        ...bookInput,
        id: generateId('bk'),
        borrowCount: 0,
        viewCount: 0,
        addedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        books: [newBook, ...prev.books],
        auditLogs: appendAudit(
          prev,
          'CREATE_BOOK',
          'Book',
          `Cataloged "${newBook.title}" (DDC ${newBook.ddcNumber})`,
          newBook.id
        ),
      }));
      pushToast('success', t.feedback.bookAdded);
      return { ok: true, data: newBook };
    },
    [appendAudit, pushToast, t.feedback.bookAdded]
  );

  const updateBook = useCallback(
    (id: string, patch: Partial<Book>): ActionResult => {
      setDb((prev) => ({
        ...prev,
        books: prev.books.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        auditLogs: appendAudit(
          prev,
          'UPDATE_BOOK',
          'Book',
          `Updated bibliographic record "${patch.title || id}"`,
          id
        ),
      }));
      pushToast('success', t.feedback.bookUpdated);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.bookUpdated]
  );

  const deleteBook = useCallback(
    (id: string): ActionResult => {
      const target = db.books.find((b) => b.id === id);
      const relatedDigital = db.digitalFiles.filter((d) => d.bookId === id);
      relatedDigital.forEach((d) => {
        void deleteDigitalBlob(d.indexedDbKey);
      });
      setDb((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== id),
        physicalCopies: prev.physicalCopies.filter((c) => c.bookId !== id),
        digitalFiles: prev.digitalFiles.filter((d) => d.bookId !== id),
        favorites: prev.favorites.filter((f) => f.bookId !== id),
        reservations: prev.reservations.filter((r) => r.bookId !== id),
        auditLogs: appendAudit(
          prev,
          'DELETE_BOOK',
          'Book',
          `Deleted book "${target?.title || id}" and linked items.`,
          id
        ),
      }));
      pushToast('success', t.feedback.bookDeleted);
      return { ok: true };
    },
    [db.books, db.digitalFiles, appendAudit, pushToast, t.feedback.bookDeleted]
  );

  const incrementBookView = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      books: prev.books.map((b) => (b.id === id ? { ...b, viewCount: b.viewCount + 1 } : b)),
    }));
  }, []);

  // ---------------- AUTHORITY CONTROL: AUTHORS ----------------
  const addAuthor = useCallback(
    (input: Omit<Author, 'id' | 'authorityCode' | 'normalizedName' | 'createdAt'>): ActionResult<Author> => {
      const norm = normalizeText(input.name);
      if (db.authors.some((a) => a.normalizedName === norm)) {
        pushToast('error', t.feedback.authorDuplicate);
        return { ok: false, error: t.feedback.authorDuplicate };
      }
      const nextCode = `AUTH-${String(db.authors.length + 1).padStart(4, '0')}`;
      const newAuthor: Author = {
        ...input,
        id: generateId('aut'),
        authorityCode: nextCode,
        normalizedName: norm,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        authors: [...prev.authors, newAuthor],
        auditLogs: appendAudit(
          prev,
          'CREATE_AUTHOR',
          'Author',
          `Added authority record: ${newAuthor.name} (${newAuthor.authorityCode})`,
          newAuthor.id
        ),
      }));
      pushToast('success', t.feedback.authorAdded);
      return { ok: true, data: newAuthor };
    },
    [db.authors, appendAudit, pushToast, t.feedback]
  );

  const updateAuthor = useCallback(
    (id: string, patch: Partial<Author>): ActionResult => {
      if (patch.name) {
        const norm = normalizeText(patch.name);
        if (db.authors.some((a) => a.id !== id && a.normalizedName === norm)) {
          pushToast('error', t.feedback.authorDuplicate);
          return { ok: false, error: t.feedback.authorDuplicate };
        }
      }
      setDb((prev) => ({
        ...prev,
        authors: prev.authors.map((a) =>
          a.id === id
            ? {
                ...a,
                ...patch,
                normalizedName: patch.name ? normalizeText(patch.name) : a.normalizedName,
              }
            : a
        ),
        auditLogs: appendAudit(prev, 'UPDATE_AUTHOR', 'Author', `Updated author ${patch.name || id}`, id),
      }));
      pushToast('success', t.feedback.authorUpdated);
      return { ok: true };
    },
    [db.authors, appendAudit, pushToast, t.feedback]
  );

  const deleteAuthor = useCallback(
    (id: string): ActionResult => {
      const inUse = db.books.some(
        (b) => b.mainAuthorId === id || b.additionalAuthorIds.includes(id)
      );
      if (inUse) {
        pushToast('error', t.feedback.authorInUse);
        return { ok: false, error: t.feedback.authorInUse };
      }
      setDb((prev) => ({
        ...prev,
        authors: prev.authors.filter((a) => a.id !== id),
        auditLogs: appendAudit(prev, 'DELETE_AUTHOR', 'Author', `Deleted author ${id}`, id),
      }));
      pushToast('success', t.feedback.authorDeleted);
      return { ok: true };
    },
    [db.books, appendAudit, pushToast, t.feedback]
  );

  // ---------------- AUTHORITY CONTROL: PUBLISHERS ----------------
  const addPublisher = useCallback(
    (input: Omit<Publisher, 'id' | 'createdAt'>): ActionResult<Publisher> => {
      const norm = normalizeText(input.name);
      if (db.publishers.some((p) => normalizeText(p.name) === norm)) {
        pushToast('error', t.feedback.publisherDuplicate);
        return { ok: false, error: t.feedback.publisherDuplicate };
      }
      const newPub: Publisher = {
        ...input,
        id: generateId('pub'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        publishers: [...prev.publishers, newPub],
        auditLogs: appendAudit(prev, 'CREATE_PUBLISHER', 'Publisher', `Added publisher: ${newPub.name}`, newPub.id),
      }));
      pushToast('success', t.feedback.publisherAdded);
      return { ok: true, data: newPub };
    },
    [db.publishers, appendAudit, pushToast, t.feedback]
  );

  const updatePublisher = useCallback(
    (id: string, patch: Partial<Publisher>): ActionResult => {
      setDb((prev) => ({
        ...prev,
        publishers: prev.publishers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        auditLogs: appendAudit(prev, 'UPDATE_PUBLISHER', 'Publisher', `Updated publisher ${patch.name || id}`, id),
      }));
      pushToast('success', t.feedback.publisherUpdated);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.publisherUpdated]
  );

  const deletePublisher = useCallback(
    (id: string): ActionResult => {
      if (db.books.some((b) => b.publisherId === id)) {
        pushToast('error', t.feedback.publisherInUse);
        return { ok: false, error: t.feedback.publisherInUse };
      }
      setDb((prev) => ({
        ...prev,
        publishers: prev.publishers.filter((p) => p.id !== id),
        auditLogs: appendAudit(prev, 'DELETE_PUBLISHER', 'Publisher', `Deleted publisher ${id}`, id),
      }));
      pushToast('success', t.feedback.publisherDeleted);
      return { ok: true };
    },
    [db.books, appendAudit, pushToast, t.feedback]
  );

  // ---------------- CATEGORIES ----------------
  const addCategory = useCallback(
    (input: Omit<Category, 'id'>): ActionResult<Category> => {
      const cat: Category = { ...input, id: generateId('cat') };
      setDb((prev) => ({
        ...prev,
        categories: [...prev.categories, cat],
        auditLogs: appendAudit(prev, 'CREATE_CATEGORY', 'Category', `Created category ${cat.ddcRange} - ${cat.nameId}`, cat.id),
      }));
      pushToast('success', t.feedback.categoryAdded);
      return { ok: true, data: cat };
    },
    [appendAudit, pushToast, t.feedback.categoryAdded]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>): ActionResult => {
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        auditLogs: appendAudit(prev, 'UPDATE_CATEGORY', 'Category', `Updated category ${id}`, id),
      }));
      pushToast('success', t.feedback.categoryUpdated);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.categoryUpdated]
  );

  const deleteCategory = useCallback(
    (id: string): ActionResult => {
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
        books: prev.books.map((b) => ({
          ...b,
          categoryIds: b.categoryIds.filter((cid) => cid !== id),
        })),
        auditLogs: appendAudit(prev, 'DELETE_CATEGORY', 'Category', `Deleted category ${id}`, id),
      }));
      pushToast('success', t.feedback.categoryDeleted);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.categoryDeleted]
  );

  // ---------------- PHYSICAL COPIES ----------------
  const addPhysicalCopy = useCallback(
    (input: Omit<PhysicalCopy, 'id' | 'createdAt'>): ActionResult<PhysicalCopy> => {
      const dup = db.physicalCopies.some(
        (c) =>
          normalizeText(c.accessionNumber) === normalizeText(input.accessionNumber) ||
          normalizeText(c.barcode) === normalizeText(input.barcode)
      );
      if (dup) {
        pushToast('error', t.feedback.copyDuplicate);
        return { ok: false, error: t.feedback.copyDuplicate };
      }
      const copy: PhysicalCopy = {
        ...input,
        id: generateId('cpy'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        physicalCopies: [copy, ...prev.physicalCopies],
        auditLogs: appendAudit(
          prev,
          'CREATE_COPY',
          'PhysicalCopy',
          `Added physical copy ${copy.accessionNumber} (${copy.shelfLocation})`,
          copy.id
        ),
      }));
      pushToast('success', t.feedback.copyAdded);
      return { ok: true, data: copy };
    },
    [db.physicalCopies, appendAudit, pushToast, t.feedback]
  );

  const updatePhysicalCopy = useCallback(
    (id: string, patch: Partial<PhysicalCopy>): ActionResult => {
      setDb((prev) => ({
        ...prev,
        physicalCopies: prev.physicalCopies.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        auditLogs: appendAudit(prev, 'UPDATE_COPY', 'PhysicalCopy', `Updated copy ${id}`, id),
      }));
      pushToast('success', t.feedback.copyUpdated);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.copyUpdated]
  );

  const deletePhysicalCopy = useCallback(
    (id: string): ActionResult => {
      setDb((prev) => ({
        ...prev,
        physicalCopies: prev.physicalCopies.filter((c) => c.id !== id),
        auditLogs: appendAudit(prev, 'DELETE_COPY', 'PhysicalCopy', `Deleted copy ${id}`, id),
      }));
      pushToast('success', t.feedback.copyDeleted);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.copyDeleted]
  );

  // ---------------- DIGITAL FILES (IndexedDB) ----------------
  const uploadDigitalFile = useCallback(
    async (input: {
      bookId: string;
      file: File;
      accessLevel: DigitalAccessLevel;
      allowDownload: boolean;
      description?: string;
    }): Promise<ActionResult<DigitalFile>> => {
      try {
        const ext = input.file.name.toLowerCase().endsWith('.epub') ? 'epub' : 'pdf';
        const key = generateId('digblob');
        await saveDigitalBlob(
          key,
          input.file,
          input.file.name,
          input.file.type || (ext === 'epub' ? 'application/epub+zip' : 'application/pdf')
        );
        const digitalRecord: DigitalFile = {
          id: generateId('dig'),
          bookId: input.bookId,
          fileName: input.file.name,
          fileType: ext,
          mimeType: input.file.type || (ext === 'epub' ? 'application/epub+zip' : 'application/pdf'),
          fileSize: input.file.size,
          accessLevel: input.accessLevel,
          allowDownload: input.allowDownload,
          active: true,
          pageCount: ext === 'pdf' ? 1 : 1,
          indexedDbKey: key,
          uploadedBy: currentUser?.id || 'usr_lib_01',
          uploadedAt: new Date().toISOString(),
          description: input.description?.trim(),
        };
        setDb((prev) => ({
          ...prev,
          digitalFiles: [digitalRecord, ...prev.digitalFiles],
          // Ensure parent book reflects digital availability
          books: prev.books.map((b) =>
            b.id === input.bookId && b.collectionType === 'physical'
              ? { ...b, collectionType: 'both' }
              : b
          ),
          auditLogs: appendAudit(
            prev,
            'UPLOAD_DIGITAL',
            'DigitalFile',
            `Uploaded ${digitalRecord.fileName} (${digitalRecord.accessLevel})`,
            digitalRecord.id
          ),
        }));
        pushToast('success', t.feedback.digitalUploaded);
        return { ok: true, data: digitalRecord };
      } catch {
        pushToast('error', t.feedback.storageError);
        return { ok: false, error: t.feedback.storageError };
      }
    },
    [currentUser?.id, appendAudit, pushToast, t.feedback]
  );

  const updateDigitalFile = useCallback(
    (id: string, patch: Partial<DigitalFile>): ActionResult => {
      setDb((prev) => ({
        ...prev,
        digitalFiles: prev.digitalFiles.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        auditLogs: appendAudit(prev, 'UPDATE_DIGITAL', 'DigitalFile', `Updated digital file ${id}`, id),
      }));
      pushToast('success', t.feedback.digitalUpdated);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.digitalUpdated]
  );

  const deleteDigitalFile = useCallback(
    async (id: string): Promise<ActionResult> => {
      const target = db.digitalFiles.find((d) => d.id === id);
      if (target) {
        try {
          await deleteDigitalBlob(target.indexedDbKey);
        } catch {
          // ignore
        }
      }
      setDb((prev) => ({
        ...prev,
        digitalFiles: prev.digitalFiles.filter((d) => d.id !== id),
        auditLogs: appendAudit(
          prev,
          'DELETE_DIGITAL',
          'DigitalFile',
          `Deleted digital file ${target?.fileName || id}`,
          id
        ),
      }));
      pushToast('success', t.feedback.digitalDeleted);
      return { ok: true };
    },
    [db.digitalFiles, appendAudit, pushToast, t.feedback.digitalDeleted]
  );

  // ---------------- CIRCULATION & RESERVATIONS ----------------
  const requestBorrowBook = useCallback(
    (bookId: string, notes?: string): ActionResult<BorrowingTransaction> => {
      if (!currentUser) return { ok: false, error: 'Login required' };
      const availableCopies = db.physicalCopies.filter(
        (c) => c.bookId === bookId && c.status === 'available'
      );
      if (availableCopies.length === 0) {
        pushToast('warning', t.feedback.borrowNoCopy);
        return { ok: false, error: t.feedback.borrowNoCopy };
      }
      const userActiveBorrows = db.borrowings.filter(
        (tx) =>
          tx.userId === currentUser.id &&
          (tx.status === 'pending' || tx.status === 'borrowed' || tx.status === 'overdue')
      );
      if (userActiveBorrows.some((tx) => tx.bookId === bookId)) {
        pushToast('warning', t.feedback.borrowAlreadyActive);
        return { ok: false, error: t.feedback.borrowAlreadyActive };
      }
      const maxAllowed = db.settings.policy.maxBooksPerMember;
      if (userActiveBorrows.length >= maxAllowed) {
        const msg = interpolate(t.feedback.borrowLimitReached, { max: maxAllowed });
        pushToast('error', msg);
        return { ok: false, error: msg };
      }
      const book = db.books.find((b) => b.id === bookId);
      const tx: BorrowingTransaction = {
        id: generateId('trx'),
        transactionCode: `CIR-${new Date().getFullYear()}-${String(db.borrowings.length + 101).padStart(4, '0')}`,
        userId: currentUser.id,
        bookId,
        requestDate: new Date().toISOString(),
        status: 'pending',
        renewalsCount: 0,
        notes: notes?.trim(),
      };
      const librarians = db.users.filter((u) => u.role === 'librarian' && u.active);
      setDb((prev) => ({
        ...prev,
        borrowings: [tx, ...prev.borrowings],
        notifications: [
          ...librarians.map((lib) => ({
            id: generateId('ntf'),
            userId: lib.id,
            titleId: 'Permintaan Peminjaman Baru',
            titleEn: 'New Borrowing Request',
            messageId: `${currentUser.fullName} mengajukan peminjaman "${book?.title || bookId}".`,
            messageEn: `${currentUser.fullName} requested to borrow "${book?.title || bookId}".`,
            type: 'info' as const,
            read: false,
            createdAt: new Date().toISOString(),
            link: '/dashboard/librarian',
          })),
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'REQUEST_BORROW',
          'BorrowingTransaction',
          `${currentUser.fullName} requested "${book?.title || bookId}"`,
          tx.id
        ),
      }));
      pushToast('success', t.feedback.borrowRequested);
      return { ok: true, data: tx };
    },
    [currentUser, db, appendAudit, pushToast, t.feedback]
  );

  const cancelBorrowRequest = useCallback(
    (txId: string): ActionResult => {
      setDb((prev) => ({
        ...prev,
        borrowings: prev.borrowings.filter((tx) => !(tx.id === txId && tx.status === 'pending')),
        auditLogs: appendAudit(prev, 'CANCEL_BORROW_REQUEST', 'BorrowingTransaction', `Cancelled pending request ${txId}`, txId),
      }));
      pushToast('info', t.feedback.reservationCancelled);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.reservationCancelled]
  );

  const approveBorrowRequest = useCallback(
    (txId: string, copyId: string): ActionResult => {
      const tx = db.borrowings.find((item) => item.id === txId);
      const copy = db.physicalCopies.find((c) => c.id === copyId && c.status === 'available');
      if (!tx || !copy) {
        pushToast('error', t.feedback.borrowNoCopy);
        return { ok: false, error: t.feedback.borrowNoCopy };
      }
      const nowIso = new Date().toISOString();
      const dueIso = daysFromNowIso(db.settings.policy.loanPeriodDays);
      const book = db.books.find((b) => b.id === tx.bookId);
      setDb((prev) => ({
        ...prev,
        borrowings: prev.borrowings.map((item) =>
          item.id === txId
            ? {
                ...item,
                copyId: copy.id,
                approvedDate: nowIso,
                borrowDate: nowIso,
                dueDate: dueIso,
                status: 'borrowed',
                approvedBy: currentUser?.id,
              }
            : item
        ),
        physicalCopies: prev.physicalCopies.map((c) =>
          c.id === copy.id ? { ...c, status: 'borrowed' } : c
        ),
        books: prev.books.map((b) =>
          b.id === tx.bookId ? { ...b, borrowCount: b.borrowCount + 1 } : b
        ),
        notifications: [
          {
            id: generateId('ntf'),
            userId: tx.userId,
            titleId: 'Peminjaman Disetujui',
            titleEn: 'Borrowing Approved',
            messageId: `Peminjaman "${book?.title || tx.bookId}" (${copy.accessionNumber}) disetujui. Harap kembalikan sebelum ${dueIso.slice(0, 10)}.`,
            messageEn: `Your loan for "${book?.title || tx.bookId}" (${copy.accessionNumber}) is approved. Due on ${dueIso.slice(0, 10)}.`,
            type: 'success',
            read: false,
            createdAt: nowIso,
            link: '/dashboard/member',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'APPROVE_BORROW',
          'BorrowingTransaction',
          `Approved ${tx.transactionCode} assigning copy ${copy.accessionNumber}`,
          txId
        ),
      }));
      pushToast('success', t.feedback.borrowApproved);
      return { ok: true };
    },
    [db, currentUser?.id, appendAudit, pushToast, t.feedback]
  );

  const rejectBorrowRequest = useCallback(
    (txId: string, reason?: string): ActionResult => {
      const tx = db.borrowings.find((item) => item.id === txId);
      if (!tx) return { ok: false };
      const book = db.books.find((b) => b.id === tx.bookId);
      setDb((prev) => ({
        ...prev,
        borrowings: prev.borrowings.map((item) =>
          item.id === txId
            ? { ...item, status: 'rejected', notes: reason || item.notes }
            : item
        ),
        notifications: [
          {
            id: generateId('ntf'),
            userId: tx.userId,
            titleId: 'Permintaan Peminjaman Ditolak',
            titleEn: 'Borrowing Request Declined',
            messageId: `Permintaan peminjaman "${book?.title || tx.bookId}" ditolak.${reason ? ` Alasan: ${reason}` : ''}`,
            messageEn: `Your borrowing request for "${book?.title || tx.bookId}" was declined.${reason ? ` Reason: ${reason}` : ''}`,
            type: 'warning',
            read: false,
            createdAt: new Date().toISOString(),
            link: '/dashboard/member',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'REJECT_BORROW',
          'BorrowingTransaction',
          `Rejected ${tx.transactionCode}${reason ? ` (${reason})` : ''}`,
          txId
        ),
      }));
      pushToast('info', t.feedback.borrowRejected);
      return { ok: true };
    },
    [db.borrowings, db.books, appendAudit, pushToast, t.feedback.borrowRejected]
  );

  const recordBookReturn = useCallback(
    (txId: string): ActionResult => {
      const tx = db.borrowings.find((item) => item.id === txId);
      if (!tx) return { ok: false };
      const nowIso = new Date().toISOString();
      const book = db.books.find((b) => b.id === tx.bookId);
      setDb((prev) => ({
        ...prev,
        borrowings: prev.borrowings.map((item) =>
          item.id === txId ? { ...item, status: 'returned', returnDate: nowIso } : item
        ),
        physicalCopies: prev.physicalCopies.map((c) =>
          c.id === tx.copyId ? { ...c, status: 'available' } : c
        ),
        notifications: [
          {
            id: generateId('ntf'),
            userId: tx.userId,
            titleId: 'Pengembalian Tercatat',
            titleEn: 'Book Return Recorded',
            messageId: `Terima kasih telah mengembalikan "${book?.title || tx.bookId}".`,
            messageEn: `Thank you for returning "${book?.title || tx.bookId}".`,
            type: 'success',
            read: false,
            createdAt: nowIso,
            link: '/dashboard/member',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'RETURN_BOOK',
          'BorrowingTransaction',
          `Recorded return for ${tx.transactionCode}`,
          txId
        ),
      }));
      pushToast('success', t.feedback.borrowReturned);
      return { ok: true };
    },
    [db.borrowings, db.books, appendAudit, pushToast, t.feedback.borrowReturned]
  );

  const renewBorrowing = useCallback(
    (txId: string): ActionResult => {
      const tx = db.borrowings.find((item) => item.id === txId);
      if (!tx || !tx.dueDate) return { ok: false };
      const maxRenew = db.settings.policy.maxRenewals;
      if (tx.renewalsCount >= maxRenew) {
        const msg = interpolate(t.feedback.renewLimitReached, { max: maxRenew });
        pushToast('warning', msg);
        return { ok: false, error: msg };
      }
      const baseDate = isPastDate(tx.dueDate) ? new Date().toISOString() : tx.dueDate;
      const nextDue = addDaysIso(baseDate, db.settings.policy.loanPeriodDays);
      setDb((prev) => ({
        ...prev,
        borrowings: prev.borrowings.map((item) =>
          item.id === txId
            ? {
                ...item,
                dueDate: nextDue,
                status: 'borrowed',
                renewalsCount: item.renewalsCount + 1,
              }
            : item
        ),
        auditLogs: appendAudit(
          prev,
          'RENEW_LOAN',
          'BorrowingTransaction',
          `Renewed ${tx.transactionCode} until ${nextDue.slice(0, 10)}`,
          txId
        ),
      }));
      pushToast('success', t.feedback.borrowRenewed);
      return { ok: true };
    },
    [db.borrowings, db.settings.policy, appendAudit, pushToast, t.feedback]
  );

  const reserveBook = useCallback(
    (bookId: string, notes?: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Login required' };
      const dup = db.reservations.some(
        (r) => r.userId === currentUser.id && r.bookId === bookId && r.status === 'active'
      );
      if (dup) {
        pushToast('warning', t.feedback.reservedDuplicate);
        return { ok: false, error: t.feedback.reservedDuplicate };
      }
      const book = db.books.find((b) => b.id === bookId);
      const newRes = {
        id: generateId('res'),
        userId: currentUser.id,
        bookId,
        createdAt: new Date().toISOString(),
        expiresAt: daysFromNowIso(db.settings.policy.reservationHoldDays + 4),
        status: 'active' as const,
        notes: notes?.trim(),
      };
      setDb((prev) => ({
        ...prev,
        reservations: [newRes, ...prev.reservations],
        auditLogs: appendAudit(
          prev,
          'CREATE_RESERVATION',
          'Reservation',
          `${currentUser.fullName} reserved "${book?.title || bookId}"`,
          newRes.id
        ),
      }));
      pushToast('success', t.feedback.reservedSuccess);
      return { ok: true };
    },
    [currentUser, db, appendAudit, pushToast, t.feedback]
  );

  const cancelReservation = useCallback(
    (resId: string): ActionResult => {
      setDb((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === resId ? { ...r, status: 'cancelled' } : r
        ),
        auditLogs: appendAudit(prev, 'CANCEL_RESERVATION', 'Reservation', `Cancelled reservation ${resId}`, resId),
      }));
      pushToast('info', t.feedback.reservationCancelled);
      return { ok: true };
    },
    [appendAudit, pushToast, t.feedback.reservationCancelled]
  );

  const fulfillReservation = useCallback(
    (resId: string): ActionResult => {
      const res = db.reservations.find((r) => r.id === resId);
      if (!res) return { ok: false };
      const book = db.books.find((b) => b.id === res.bookId);
      setDb((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === resId ? { ...r, status: 'fulfilled' } : r
        ),
        notifications: [
          {
            id: generateId('ntf'),
            userId: res.userId,
            titleId: 'Reservasi Buku Tersedia',
            titleEn: 'Reserved Book Ready',
            messageId: `Buku yang Anda reservasi "${book?.title || res.bookId}" kini siap diambil atau dipinjam.`,
            messageEn: `Your reserved book "${book?.title || res.bookId}" is now ready for borrowing.`,
            type: 'success',
            read: false,
            createdAt: new Date().toISOString(),
            link: `/book/${res.bookId}`,
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'FULFILL_RESERVATION', 'Reservation', `Fulfilled reservation ${resId}`, resId),
      }));
      pushToast('success', t.feedback.reservationFulfilled);
      return { ok: true };
    },
    [db.reservations, db.books, appendAudit, pushToast, t.feedback.reservationFulfilled]
  );

  // ---------------- FAVORITES, READING HISTORY & NOTIFICATIONS ----------------
  const toggleFavorite = useCallback(
    (bookId: string): ActionResult<boolean> => {
      if (!currentUser) return { ok: false, error: 'Login required' };
      const existing = db.favorites.find(
        (f) => f.userId === currentUser.id && f.bookId === bookId
      );
      if (existing) {
        setDb((prev) => ({
          ...prev,
          favorites: prev.favorites.filter((f) => f.id !== existing.id),
        }));
        pushToast('info', t.feedback.favoriteRemoved);
        return { ok: true, data: false };
      }
      setDb((prev) => ({
        ...prev,
        favorites: [
          {
            id: generateId('fav'),
            userId: currentUser.id,
            bookId,
            createdAt: new Date().toISOString(),
          },
          ...prev.favorites,
        ],
      }));
      pushToast('success', t.feedback.favoriteAdded);
      return { ok: true, data: true };
    },
    [currentUser, db.favorites, pushToast, t.feedback]
  );

  const recordReadingProgress = useCallback(
    (bookId: string, digitalFileId: string, page: number, totalPages: number) => {
      if (!currentUser) return;
      const pct = totalPages > 0 ? Math.min(100, Math.round((page / totalPages) * 100)) : 100;
      setDb((prev) => {
        const existing = prev.readingHistory.find(
          (r) => r.userId === currentUser.id && r.digitalFileId === digitalFileId
        );
        if (existing) {
          return {
            ...prev,
            readingHistory: prev.readingHistory.map((r) =>
              r.id === existing.id
                ? {
                    ...r,
                    lastPage: page,
                    totalPages,
                    progressPercent: pct,
                    lastReadAt: new Date().toISOString(),
                  }
                : r
            ),
          };
        }
        return {
          ...prev,
          readingHistory: [
            {
              id: generateId('rd'),
              userId: currentUser.id,
              bookId,
              digitalFileId,
              lastPage: page,
              totalPages,
              progressPercent: pct,
              lastReadAt: new Date().toISOString(),
            },
            ...prev.readingHistory,
          ],
        };
      });
    },
    [currentUser]
  );

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  }, [currentUser]);

  const sendMemberReminder = useCallback(
    (userId: string, titleId: string, titleEn: string, messageId: string, messageEn: string) => {
      setDb((prev) => ({
        ...prev,
        notifications: [
          {
            id: generateId('ntf'),
            userId,
            titleId,
            titleEn,
            messageId,
            messageEn,
            type: 'warning',
            read: false,
            createdAt: new Date().toISOString(),
            link: '/dashboard/member',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'SEND_NOTIFICATION', 'Notification', `Sent reminder to user ${userId}`, userId),
      }));
      pushToast('success', t.feedback.noticeSent);
    },
    [appendAudit, pushToast, t.feedback.noticeSent]
  );

  // ---------------- ADMIN CONTROLS ----------------
  const adminCreateUser = useCallback(
    (input: {
      fullName: string;
      email: string;
      password: string;
      role: UserRole;
      phone: string;
      institution: string;
      address: string;
    }): ActionResult<User> => {
      if (currentUser?.role !== 'admin') return { ok: false, error: 'Administrator access required.' };
      if (db.users.some((u) => normalizeText(u.email) === normalizeText(input.email))) {
        pushToast('error', t.auth.emailExists);
        return { ok: false, error: t.auth.emailExists };
      }
      const prefix = input.role === 'admin' ? 'ADM' : input.role === 'librarian' ? 'LIB' : 'MEM';
      const count = db.users.filter((u) => u.role === input.role).length + 1;
      const user: User = {
        id: generateId('usr'),
        memberCode: `KANO-${prefix}-${String(count).padStart(3, '0')}`,
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        password: input.password,
        role: input.role,
        active: true,
        phone: input.phone.trim(),
        institution: input.institution.trim(),
        address: input.address.trim(),
        bio: '',
        joinedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        users: [user, ...prev.users],
        auditLogs: appendAudit(
          prev,
          'ADMIN_CREATE_USER',
          'User',
          `Created ${user.role} account for ${user.fullName} (${user.email})`,
          user.id
        ),
      }));
      pushToast('success', t.feedback.userCreated);
      return { ok: true, data: user };
    },
    [currentUser, db.users, appendAudit, pushToast, t.auth.emailExists, t.feedback.userCreated]
  );

  const adminUpdateUser = useCallback(
    (id: string, patch: Partial<User>): ActionResult => {
      if (currentUser?.role !== 'admin') return { ok: false, error: 'Administrator access required.' };
      if (id === currentUser.id) {
        if ((patch.role && patch.role !== currentUser.role) || patch.active === false) {
          pushToast('error', t.admin.cannotModifySelf);
          return { ok: false, error: t.admin.cannotModifySelf };
        }
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        auditLogs: appendAudit(
          prev,
          'ADMIN_UPDATE_USER',
          'User',
          `Updated user ${id} (${Object.keys(patch).join(', ')})`,
          id
        ),
      }));
      pushToast('success', t.feedback.userUpdated);
      return { ok: true };
    },
    [currentUser, appendAudit, pushToast, t.admin.cannotModifySelf, t.feedback.userUpdated]
  );

  const updateBorrowingPolicy = useCallback(
    (policy: BorrowingPolicy): ActionResult => {
      if (currentUser?.role !== 'admin') return { ok: false };
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, policy },
        auditLogs: appendAudit(
          prev,
          'UPDATE_POLICY',
          'LibrarySettings',
          `Updated policy: max ${policy.maxBooksPerMember} books, ${policy.loanPeriodDays} days, ${policy.maxRenewals} renewals`
        ),
      }));
      pushToast('success', t.admin.policySaved);
      return { ok: true };
    },
    [currentUser, appendAudit, pushToast, t.admin.policySaved]
  );

  const updateWebsiteContent = useCallback(
    (content: WebsiteContent): ActionResult => {
      if (currentUser?.role !== 'admin') return { ok: false };
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, content },
        auditLogs: appendAudit(prev, 'UPDATE_CMS', 'WebsiteContent', 'Updated website public content & CMS settings.'),
      }));
      pushToast('success', t.admin.contentSaved);
      return { ok: true };
    },
    [currentUser, appendAudit, pushToast, t.admin.contentSaved]
  );

  const importDatabaseJson = useCallback(
    (jsonText: string): ActionResult => {
      try {
        const parsed = JSON.parse(jsonText) as LibraryDatabase;
        if (!parsed || !Array.isArray(parsed.books) || !Array.isArray(parsed.users) || !parsed.settings) {
          pushToast('error', t.feedback.backupInvalid);
          return { ok: false, error: t.feedback.backupInvalid };
        }
        const checked = applyAutomaticOverdueCheck(parsed);
        setDb({
          ...checked,
          auditLogs: appendAudit(checked, 'IMPORT_BACKUP', 'Database', 'Imported JSON backup archive.'),
        });
        void ensureSeededPdfsInIndexedDb(checked);
        pushToast('success', t.feedback.backupImported);
        return { ok: true };
      } catch {
        pushToast('error', t.feedback.backupInvalid);
        return { ok: false, error: t.feedback.backupInvalid };
      }
    },
    [appendAudit, ensureSeededPdfsInIndexedDb, pushToast, t.feedback]
  );

  const resetDemoData = useCallback(async () => {
    try {
      await clearAllDigitalBlobs();
    } catch {
      // ignore
    }
    const fresh = applyAutomaticOverdueCheck(createInitialSeedDatabase());
    setDb(fresh);
    // Keep current admin logged in if they were the default admin
    if (sessionUserId && !fresh.users.some((u) => u.id === sessionUserId)) {
      setSessionUserId(null);
    }
    await ensureSeededPdfsInIndexedDb(fresh);
    pushToast('success', t.feedback.demoResetDone);
  }, [ensureSeededPdfsInIndexedDb, pushToast, sessionUserId, t.feedback.demoResetDone]);

  return (
    <LibraryContext.Provider
      value={{
        db,
        currentUser,
        toasts,
        dismissToast,
        pushToast,
        isSeedingFiles,
        login,
        registerMember,
        logout,
        resetDemoPassword,
        updateOwnProfile,
        addBook,
        updateBook,
        deleteBook,
        incrementBookView,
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
        requestBorrowBook,
        cancelBorrowRequest,
        approveBorrowRequest,
        rejectBorrowRequest,
        recordBookReturn,
        renewBorrowing,
        reserveBook,
        cancelReservation,
        fulfillReservation,
        toggleFavorite,
        recordReadingProgress,
        markNotificationRead,
        markAllNotificationsRead,
        sendMemberReminder,
        adminCreateUser,
        adminUpdateUser,
        updateBorrowingPolicy,
        updateWebsiteContent,
        importDatabaseJson,
        resetDemoData,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
