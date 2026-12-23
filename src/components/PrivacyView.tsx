import React, { useState } from 'react';
import { Download, LogOut, ShieldCheck, Trash2, Upload } from 'lucide-react';
import type { HistoryEntry, Lang, LocalUser, ResumeDraft } from '../types';
import { getCopy } from '../i18n/translations';
import {
  deleteHistoryEntry,
  getSessionUserId,
  getStorageInventory,
  loadUsers,
  registerLocalUser,
  setSessionUserId,
  signInLocalUser,
  STORAGE_KEYS,
  wipeAllLocalData,
} from '../utils/storage';
import { downloadText } from '../utils/helpers';

interface PrivacyViewProps {
  lang: Lang;
  history: HistoryEntry[];
  draft: ResumeDraft;
  onHistoryChange: (next: HistoryEntry[]) => void;
  onImportBackup: (data: { draft?: ResumeDraft; history?: HistoryEntry[] }) => void;
  onFullWipe: () => void;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({
  lang,
  history,
  draft,
  onHistoryChange,
  onImportBackup,
  onFullWipe,
}) => {
  const t = getCopy(lang);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [notice, setNotice] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState('');

  const sessionId = getSessionUserId();
  const activeUser: LocalUser | undefined = sessionId ? loadUsers().find(u => u.id === sessionId) : undefined;
  const inventory = getStorageInventory();
  const totalBytes = inventory.reduce((s, it) => s + it.bytes, 0);

  const handleWipe = () => {
    if (!confirmWipe) {
      setConfirmWipe(true);
      setTimeout(() => setConfirmWipe(false), 5000);
      return;
    }
    wipeAllLocalData();
    onFullWipe();
    setConfirmWipe(false);
    setNotice(t.deletedToast);
  };

  const handleBackupExport = () => {
    const payload = { exportedAt: new Date().toISOString(), app: 'CViwer', draft, history };
    downloadText(JSON.stringify(payload, null, 2), 'CViwer-Backup.json', 'application/json;charset=utf-8');
    setNotice(lang === 'ar' ? 'تم تنزيل النسخة الاحتياطية.' : 'Backup JSON downloaded.');
  };

  const handleBackupImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as { draft?: ResumeDraft; history?: HistoryEntry[] };
      onImportBackup(parsed);
      setNotice(lang === 'ar' ? 'تم استرجاع النسخة الاحتياطية بنجاح.' : 'Backup restored successfully.');
    } catch {
      setNotice(lang === 'ar' ? 'الملف غير صالح.' : 'Invalid backup file.');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    if (authMode === 'register') {
      const res = await registerLocalUser(name, email, password);
      if (res.error === 'exists') setAuthErr(lang === 'ar' ? 'الإيميل ده متسجل بالفعل.' : 'Account already exists.');
      else if (res.error) setAuthErr(lang === 'ar' ? 'املأ الاسم وإيميل صحيح وباسورد ٦ حروف على الأقل.' : 'Enter name, valid email, and 6+ character password.');
      else {
        setName(''); setEmail(''); setPassword('');
        setNotice(lang === 'ar' ? 'تم إنشاء حسابك المحلي بنجاح.' : 'Local profile created.');
      }
    } else {
      const res = await signInLocalUser(email, password);
      if (res.error) setAuthErr(lang === 'ar' ? 'الإيميل أو الباسورد غلط.' : 'Invalid email or password.');
      else {
        setEmail(''); setPassword('');
        setNotice(lang === 'ar' ? 'أهلاً بيك تاني!' : 'Signed in locally.');
      }
    }
  };

  const inputCls =
    'w-full min-h-[44px] rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400';

  return (
    <div className="space-y-6">
      {/* Transparency & Delete Everything */}
      <section className="rounded-2xl surface-card p-5 sm:p-7">
        <div className="flex items-start gap-3 mb-4">
          <ShieldCheck className="w-6 h-6 text-teal-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{t.privacyTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.privacyDesc}</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="p-3 text-start font-semibold">{lang === 'ar' ? 'البيانات' : 'Stored Item'}</th>
                <th className="p-3 text-start font-semibold">{lang === 'ar' ? 'المكان' : 'Location'}</th>
                <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'الحجم' : 'Size'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inventory.map(row => (
                <tr key={row.key}>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{lang === 'ar' ? row.labelAr : row.labelEn}</td>
                  <td className="p-3 font-mono-ats text-xs text-slate-500 dark:text-slate-400" dir="ltr">localStorage['{row.key}']</td>
                  <td className="p-3 text-end font-mono-ats text-xs text-slate-600 dark:text-slate-300">{row.bytes} B</td>
                </tr>
              ))}
              <tr className="bg-slate-50 dark:bg-slate-900/60 font-bold">
                <td className="p-3" colSpan={2}>{lang === 'ar' ? 'الإجمالي على جهازك' : 'Total on this device'}</td>
                <td className="p-3 text-end font-mono-ats text-xs">{totalBytes} B</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleWipe}
            className={`min-h-[44px] px-5 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
              confirmWipe
                ? 'bg-rose-700 text-white'
                : 'border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>{confirmWipe ? t.deleteAllConfirm : t.deleteAllBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleBackupExport}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تنزيل نسخة JSON' : 'Export JSON backup'}</span>
          </button>

          <label className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{lang === 'ar' ? 'استيراد نسخة JSON' : 'Import JSON backup'}</span>
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) void handleBackupImport(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {notice && <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">{notice}</p>}
      </section>

      {/* Optional Local Account */}
      <section className="rounded-2xl surface-card p-5 sm:p-7">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.syncTitle}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 mb-5">{t.syncDesc}</p>

        {activeUser ? (
          <div className="rounded-xl surface-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">{activeUser.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{activeUser.email}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {lang === 'ar' ? 'مخزن محليًا (كلمة السر مشفّرة SHA-256 + salt)' : 'Stored locally (password hashed with SHA-256 + salt)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSessionUserId(null);
                setNotice(lang === 'ar' ? 'تم تسجيل الخروج.' : 'Signed out.');
              }}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تسجيل خروج' : 'Sign out'}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={e => void handleAuth(e)} className="max-w-md space-y-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setAuthMode('register')} className={`min-h-[36px] px-3 rounded-lg text-xs font-bold ${authMode === 'register' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300' : 'text-slate-500'}`}>
                {lang === 'ar' ? 'حساب جديد' : 'Create profile'}
              </button>
              <button type="button" onClick={() => setAuthMode('signin')} className={`min-h-[36px] px-3 rounded-lg text-xs font-bold ${authMode === 'signin' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300' : 'text-slate-500'}`}>
                {lang === 'ar' ? 'دخول' : 'Sign in'}
              </button>
            </div>
            {authMode === 'register' && (
              <input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder={lang === 'ar' ? 'اسمك' : 'Full name'} required />
            )}
            <input className={inputCls} dir="ltr" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com" required />
            <input className={inputCls} dir="ltr" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={lang === 'ar' ? 'باسورد (٦ حروف على الأقل)' : 'Password (6+ chars)'} required />
            {authErr && <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{authErr}</p>}
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm">
              {authMode === 'register' ? (lang === 'ar' ? 'إنشاء حساب محلي' : 'Create local profile') : (lang === 'ar' ? 'تسجيل دخول' : 'Sign in')}
            </button>
          </form>
        )}
      </section>

      {/* Check History */}
      <section className="rounded-2xl surface-card p-5 sm:p-7">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
          {lang === 'ar' ? `سجل الفحوصات (${history.length})` : `Recent Checks (${history.length})`}
        </h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? 'مفيش فحوصات متسجلة لسه.' : 'No resume checks saved yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {history.map(item => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.fileName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tnum">
                    {new Date(item.analyzedAt).toLocaleString()} · {item.deductionCount} {lang === 'ar' ? 'ملاحظات' : 'deductions'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <strong className="font-mono-ats text-sm text-teal-700 dark:text-amber-300">{item.score}/100</strong>
                  <button
                    type="button"
                    onClick={() => onHistoryChange(deleteHistoryEntry(item.id))}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                    aria-label="Delete history item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
