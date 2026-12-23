import type { HistoryEntry, Lang, LocalUser, ResumeDraft, SavedVersion, TemplateConfig, Theme } from '../types';
import { generateSalt, randomId, sha256WithSalt } from './helpers';

export const STORAGE_KEYS = {
  draft: 'cviwer_draft_v1',
  versions: 'cviwer_versions_v1',
  history: 'cviwer_history_v1',
  templates: 'cviwer_templates_v1',
  users: 'cviwer_users_v1',
  session: 'cviwer_session_v1',
  prefs: 'cviwer_prefs_v1',
  onboarded: 'cviwer_onboarded_v1',
} as const;

export const DEFAULT_TEMPLATES: TemplateConfig[] = [
  {
    id: 'classic-ats',
    nameEn: 'Classic Single Column',
    nameAr: 'كلاسيك عمود واحد',
    descEn: 'Centered header, serif elegance, universally parsed by every ATS.',
    descAr: 'رأس متمركز وخط رسمي هادئ، متوافق مع كل أنظمة الفلترة.',
    accent: '#1E293B',
    fontStyle: 'serif',
    headerAlign: 'center',
    sectionRule: 'underline',
    enabled: true,
  },
  {
    id: 'modern-ats',
    nameEn: 'Modern Clean',
    nameAr: 'مودرن نضيف',
    descEn: 'Crisp sans-serif typography, balanced hierarchy, zero clutter.',
    descAr: 'خط حديث مريح للعين وتقسيم واضح بدون أي زحمة.',
    accent: '#0F766E',
    fontStyle: 'sans',
    headerAlign: 'start',
    sectionRule: 'underline',
    enabled: true,
  },
  {
    id: 'executive-ats',
    nameEn: 'Executive Structured',
    nameAr: 'تنفيذي منظّم',
    descEn: 'Strong section rules built for leadership and senior roles.',
    descAr: 'فواصل واضحة ومناسبة للمناصب القيادية والسنيور.',
    accent: '#92400E',
    fontStyle: 'sans',
    headerAlign: 'start',
    sectionRule: 'caps',
    enabled: true,
  },
  {
    id: 'minimal-ats',
    nameEn: 'Minimalist Safe',
    nameAr: 'بسيط ومضمون',
    descEn: 'Pure whitespace and clean headings for maximum readability.',
    descAr: 'مساحات بيضا مريحة وعناوين صريحة لأعلى نسبة قراءة آلية.',
    accent: '#111827',
    fontStyle: 'sans',
    headerAlign: 'start',
    sectionRule: 'minimal',
    enabled: true,
  },
];

export const EMPTY_DRAFT: ResumeDraft = {
  templateId: 'modern-ats',
  dir: 'ltr',
  accent: '#0F766E',
  fontSize: 11,
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  summary: '',
  experience: [
    {
      id: 'exp-1',
      title: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      bullets: '',
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: '',
      school: '',
      startDate: '',
      endDate: '',
      gpa: '',
    },
  ],
  skills: '',
  projects: [],
  certifications: '',
  languages: '',
  sectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages'],
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable
  }
}

export function loadDraft(): ResumeDraft {
  const data = safeRead<Partial<ResumeDraft> | null>(STORAGE_KEYS.draft, null);
  if (!data) return structuredClone(EMPTY_DRAFT);
  return {
    ...structuredClone(EMPTY_DRAFT),
    ...data,
    experience: Array.isArray(data.experience) && data.experience.length ? data.experience : structuredClone(EMPTY_DRAFT.experience),
    education: Array.isArray(data.education) && data.education.length ? data.education : structuredClone(EMPTY_DRAFT.education),
    projects: Array.isArray(data.projects) ? data.projects : [],
    sectionOrder: Array.isArray(data.sectionOrder) && data.sectionOrder.length ? data.sectionOrder : [...EMPTY_DRAFT.sectionOrder],
  };
}

export function saveDraft(draft: ResumeDraft): void {
  safeWrite(STORAGE_KEYS.draft, draft);
}

// Saved CV Versions (one per job)
export function loadVersions(): SavedVersion[] {
  const list = safeRead<SavedVersion[]>(STORAGE_KEYS.versions, []);
  return Array.isArray(list) ? list : [];
}

export function saveVersion(version: SavedVersion): SavedVersion[] {
  const existing = loadVersions().filter(v => v.id !== version.id);
  const next = [version, ...existing].slice(0, 30);
  safeWrite(STORAGE_KEYS.versions, next);
  return next;
}

export function deleteVersion(id: string): SavedVersion[] {
  const next = loadVersions().filter(v => v.id !== id);
  safeWrite(STORAGE_KEYS.versions, next);
  return next;
}

export function loadHistory(): HistoryEntry[] {
  const list = safeRead<HistoryEntry[]>(STORAGE_KEYS.history, []);
  return Array.isArray(list) ? list : [];
}

export function saveHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory()].slice(0, 25);
  safeWrite(STORAGE_KEYS.history, next);
  return next;
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const next = loadHistory().filter(e => e.id !== id);
  safeWrite(STORAGE_KEYS.history, next);
  return next;
}

export function loadTemplates(): TemplateConfig[] {
  const saved = safeRead<TemplateConfig[] | null>(STORAGE_KEYS.templates, null);
  if (!Array.isArray(saved) || !saved.length) return structuredClone(DEFAULT_TEMPLATES);
  return saved;
}

export function loadPrefs(): { lang: Lang; theme: Theme } {
  const p = safeRead<{ lang?: Lang; theme?: Theme }>(STORAGE_KEYS.prefs, {});
  return {
    lang: p.lang === 'ar' ? 'ar' : 'en',
    theme: p.theme === 'light' ? 'light' : 'dark',
  };
}

export function savePrefs(prefs: { lang: Lang; theme: Theme }): void {
  safeWrite(STORAGE_KEYS.prefs, prefs);
}

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.onboarded) === '1';
  } catch {
    return true;
  }
}

export function markOnboarded(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.onboarded, '1');
  } catch {
    // ignore
  }
}

// Optional Local Accounts (Client-side only, SHA-256 salted)
export function loadUsers(): LocalUser[] {
  const list = safeRead<LocalUser[]>(STORAGE_KEYS.users, []);
  return Array.isArray(list) ? list : [];
}

export function saveUsers(users: LocalUser[]): void {
  safeWrite(STORAGE_KEYS.users, users);
}

export function getSessionUserId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.session);
  } catch {
    return null;
  }
}

export function setSessionUserId(id: string | null): void {
  try {
    if (id) localStorage.setItem(STORAGE_KEYS.session, id);
    else localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // ignore
  }
}

export async function registerLocalUser(name: string, email: string, password: string): Promise<{ user?: LocalUser; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!name.trim() || !cleanEmail.includes('@') || password.length < 6) {
    return { error: 'invalid' };
  }
  const users = loadUsers();
  if (users.some(u => u.email === cleanEmail)) {
    return { error: 'exists' };
  }
  const salt = generateSalt();
  const passwordHash = await sha256WithSalt(password, salt);
  const now = new Date().toISOString();
  const user: LocalUser = {
    id: randomId(),
    name: name.trim(),
    email: cleanEmail,
    passwordHash,
    salt,
    createdAt: now,
    role: 'user',
    lastSyncAt: now,
  };
  saveUsers([...users, user]);
  setSessionUserId(user.id);
  return { user };
}

export async function signInLocalUser(email: string, password: string): Promise<{ user?: LocalUser; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const user = loadUsers().find(u => u.email === cleanEmail);
  if (!user) return { error: 'not_found' };
  const hash = await sha256WithSalt(password, user.salt);
  if (hash !== user.passwordHash) return { error: 'wrong_password' };
  user.lastSyncAt = new Date().toISOString();
  saveUsers(loadUsers().map(u => (u.id === user.id ? user : u)));
  setSessionUserId(user.id);
  return { user };
}

export function getStorageInventory(): Array<{ key: string; labelEn: string; labelAr: string; bytes: number }> {
  const labels: Record<string, [string, string]> = {
    [STORAGE_KEYS.draft]: ['Resume Builder Draft', 'مسودة السي في'],
    [STORAGE_KEYS.versions]: ['Saved Job CV Versions', 'نسخ السي في المحفوظة لكل وظيفة'],
    [STORAGE_KEYS.history]: ['Check History & Trend', 'سجل الفحوصات وتغيّر الدرجات'],
    [STORAGE_KEYS.templates]: ['Template Settings', 'إعدادات القوالب'],
    [STORAGE_KEYS.users]: ['Optional Local Account Profiles', 'الحسابات المحلية الاختيارية'],
    [STORAGE_KEYS.session]: ['Active Session ID', 'معرّف الجلسة الحالية'],
    [STORAGE_KEYS.prefs]: ['Language & Theme Preferences', 'إعدادات اللغة والمظهر'],
    [STORAGE_KEYS.onboarded]: ['Onboarding Completed Flag', 'حالة إتمام الجولة التعريفية'],
  };
  return Object.values(STORAGE_KEYS).map(key => {
    let bytes = 0;
    try {
      const val = localStorage.getItem(key);
      bytes = val ? new Blob([val]).size : 0;
    } catch {
      bytes = 0;
    }
    const [labelEn, labelAr] = labels[key] || [key, key];
    return { key, labelEn, labelAr, bytes };
  });
}

export function wipeAllLocalData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    // Also clean any legacy keys including removed admin lock key
    ['cv_draft_v1', 'cv_draft_v2', 'cv_history_v1', 'cv_history_v2', 'cviwer_admin_hash_v1'].forEach(k => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
