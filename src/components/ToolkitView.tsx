import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FilePlus2,
  History,
  Layers,
  Mail,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ATSReport, HistoryEntry, Lang, ResumeDraft, SavedVersion, SectionKey } from '../types';
import { getCopy } from '../i18n/translations';
import { KEYWORD_LIBRARY, SECTION_EXAMPLES } from '../data/library';
import { generateCoverLetter } from '../engine/coverLetter';
import { copyToClipboard, downloadText, formatCleanFilename, randomId } from '../utils/helpers';
import { draftToPlainText } from '../engine/export';
import { extractPlainText } from '../engine/extract';
import { scoreCV } from '../engine/score';
import { deleteHistoryEntry, deleteVersion, saveVersion } from '../utils/storage';

export type ToolkitSubTab = 'cover' | 'versions' | 'library' | 'history';

interface ToolkitViewProps {
  lang: Lang;
  initialSubTab?: ToolkitSubTab;
  draft: ResumeDraft;
  report: ATSReport | null;
  jdText: string;
  versions: SavedVersion[];
  history: HistoryEntry[];
  onVersionsChange: (next: SavedVersion[]) => void;
  onHistoryChange: (next: HistoryEntry[]) => void;
  onLoadDraft: (draft: ResumeDraft, jd?: string) => void;
  onAddSkill: (skill: string) => void;
  onApplyExample: (section: SectionKey, text: string) => void;
}

export const ToolkitView: React.FC<ToolkitViewProps> = ({
  lang,
  initialSubTab = 'cover',
  draft,
  report,
  jdText,
  versions,
  history,
  onVersionsChange,
  onHistoryChange,
  onLoadDraft,
  onAddSkill,
  onApplyExample,
}) => {
  const t = getCopy(lang);
  const [sub, setSub] = useState<ToolkitSubTab>(initialSubTab);

  // Cover letter state
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState(draft.headline || '');
  const [tone, setTone] = useState<'confident' | 'concise' | 'warm'>('confident');
  const [customJd, setCustomJd] = useState(jdText);
  const [letterText, setLetterText] = useState('');
  const [letterMatched, setLetterMatched] = useState<string[]>([]);

  // Version save state
  const [verLabel, setVerLabel] = useState('');
  const [verCompany, setVerCompany] = useState('');
  const [verTitle, setVerTitle] = useState('');

  // Library state
  const [activeField, setActiveField] = useState(KEYWORD_LIBRARY[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2400);
  };

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const handleGenerateLetter = () => {
    const res = generateCoverLetter({
      draft,
      fallbackCvText: report?.extraction.text || '',
      jdText: customJd || jdText,
      companyName: company,
      jobTitle: jobTitle || draft.headline,
      tone,
      lang,
    });
    setLetterText(res.text);
    setLetterMatched(res.matchedTerms);
    showNotice(lang === 'ar' ? 'تم توليد خطاب التقديم!' : 'Cover letter generated from your CV & JD.');
  };

  const handleSaveCurrentVersion = () => {
    const plain = draftToPlainText(draft);
    const ext = extractPlainText(plain, 'version.txt');
    const rep = scoreCV(ext, jdText);
    const cat = (id: string) => rep.categories.find(c => c.id === id)?.score ?? 0;

    const item: SavedVersion = {
      id: randomId(),
      label: verLabel.trim() || `${verTitle.trim() || draft.headline || 'Untitled CV'}${verCompany.trim() ? ` @ ${verCompany.trim()}` : ''}`,
      jobTitle: verTitle.trim() || draft.headline || 'General Role',
      company: verCompany.trim() || '—',
      jdText,
      draft: structuredClone(draft),
      score: rep.totalScore,
      parseability: cat('parseability'),
      keywordScore: cat('keywords'),
      structureScore: cat('structure'),
      experienceScore: cat('experience'),
      formattingScore: cat('formatting'),
      savedAt: new Date().toISOString(),
    };

    onVersionsChange(saveVersion(item));
    setVerLabel('');
    setVerCompany('');
    setVerTitle('');
    showNotice(lang === 'ar' ? 'اتحفظت النسخة بنجاح!' : 'CV version saved for comparison.');
  };

  const selectedPack = useMemo(
    () => KEYWORD_LIBRARY.find(f => f.id === activeField) || KEYWORD_LIBRARY[0],
    [activeField]
  );

  // Score trend (oldest -> newest) for SVG sparkline
  const trendPoints = useMemo(() => {
    const chrono = [...history].reverse();
    if (chrono.length === 0) return [];
    const w = 560;
    const h = 150;
    const padX = 24;
    const padY = 20;
    return chrono.map((item, i) => {
      const x = chrono.length === 1 ? w / 2 : padX + (i / (chrono.length - 1)) * (w - padX * 2);
      const y = h - padY - (Math.max(0, Math.min(100, item.score)) / 100) * (h - padY * 2);
      return { x, y, item };
    });
  }, [history]);

  const inputCls =
    'w-full min-h-[42px] rounded-xl surface-sub px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400';

  const subTabs: Array<{ id: ToolkitSubTab; icon: React.ComponentType<{ className?: string }>; en: string; ar: string }> = [
    { id: 'cover', icon: Mail, en: 'Cover Letter', ar: 'خطاب التقديم' },
    { id: 'versions', icon: Layers, en: `Versions (${versions.length})`, ar: `النسخ (${versions.length})` },
    { id: 'library', icon: BookOpen, en: 'Keywords & Examples', ar: 'المهارات والأمثلة' },
    { id: 'history', icon: History, en: `History (${history.length})`, ar: `السجل (${history.length})` },
  ];

  return (
    <div className="space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-7">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">{t.toolkitTitle}</h1>
        <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 max-w-2xl">{t.toolkitDesc}</p>

        <div className="mt-5 flex flex-wrap gap-1.5 p-1 rounded-xl surface-sub">
          {subTabs.map(({ id, icon: Icon, en, ar }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSub(id)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                sub === id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? ar : en}</span>
            </button>
          ))}
        </div>

        {notice && (
          <p className="mt-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">{notice}</p>
        )}
      </section>

      {/* 1. COVER LETTER GENERATOR */}
      {sub === 'cover' && (
        <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'مولّد خطاب تقديم مطابق للوظيفة' : 'Job-Matched Cover Letter Generator'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {lang === 'ar'
                ? 'بيستخدم خبراتك الفعلية من المنشئ مع الكلمات المتطابقة من إعلان الوظيفة.'
                : 'Built from your real Builder achievements and the matched keywords from your job description.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              className={inputCls}
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'المسمى الوظيفي' : 'Target job title'}
            />
            <input
              className={inputCls}
              value={company}
              onChange={e => setCompany(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم الشركة' : 'Company name'}
            />
            <select
              value={tone}
              onChange={e => setTone(e.target.value as 'confident' | 'concise' | 'warm')}
              className={inputCls}
            >
              <option value="confident">{lang === 'ar' ? 'نبرة واثقة واحترافية' : 'Tone: Confident'}</option>
              <option value="concise">{lang === 'ar' ? 'نبرة مختصرة ومباشرة' : 'Tone: Concise'}</option>
              <option value="warm">{lang === 'ar' ? 'نبرة ودودة ومتحمسة' : 'Tone: Warm & Enthusiastic'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'ar' ? 'إعلان الوظيفة (مشترك مع تبويب الوظيفة)' : 'Job description (shared with Job Match)'}
            </label>
            <textarea
              rows={4}
              value={customJd}
              onChange={e => setCustomJd(e.target.value)}
              placeholder={lang === 'ar' ? 'الزق إعلان الوظيفة هنا...' : 'Paste the job description here...'}
              className={`${inputCls} resize-y`}
            />
          </div>

          <button
            type="button"
            onClick={handleGenerateLetter}
            className="min-h-[44px] px-6 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm transition-colors"
          >
            {lang === 'ar' ? 'ولّد خطاب التقديم' : 'Generate Cover Letter'}
          </button>

          {letterText && (
            <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 dark:text-slate-300 tnum">
                  {letterText.split(/\s+/).filter(Boolean).length} {lang === 'ar' ? 'كلمة' : 'words'}
                  {letterMatched.length > 0 && ` · ${lang === 'ar' ? 'كلمات مستخدمة:' : 'Matched terms:'} ${letterMatched.join(', ')}`}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('cover', letterText)}
                    className="min-h-[38px] px-3.5 rounded-lg bg-slate-900 dark:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedId === 'cover' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'cover' ? t.copied : t.copy}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fn = formatCleanFilename(`${draft.fullName || 'Cover'}-Letter`, 'txt');
                      downloadText(letterText, fn, 'text/plain;charset=utf-8');
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>TXT</span>
                  </button>
                </div>
              </div>
              <textarea
                rows={12}
                value={letterText}
                onChange={e => setLetterText(e.target.value)}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="w-full rounded-xl surface-sub p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400"
              />
            </div>
          )}
        </section>
      )}

      {/* 2. SAVED CV VERSIONS (ONE PER JOB) + SCORE COMPARISON */}
      {sub === 'versions' && (
        <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'نسخ السي في المحفوظة لكل وظيفة' : 'Saved CV Versions — Score Comparison'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {lang === 'ar'
                ? 'احفظ نسخة من المنشئ لكل وظيفة بتقدم عليها، وقارن درجاتهم جنب بعض.'
                : 'Save a tailored snapshot from the Builder for each role you apply to and compare every score weight side by side.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              className={inputCls}
              value={verLabel}
              onChange={e => setVerLabel(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم النسخة (مثلاً: نجم)' : 'Version label'}
            />
            <input
              className={inputCls}
              value={verTitle}
              onChange={e => setVerTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'المسمى الوظيفي' : 'Target role'}
            />
            <input
              className={inputCls}
              value={verCompany}
              onChange={e => setVerCompany(e.target.value)}
              placeholder={lang === 'ar' ? 'الشركة' : 'Company'}
            />
            <button
              type="button"
              onClick={handleSaveCurrentVersion}
              className="min-h-[42px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{lang === 'ar' ? 'احفظ النسخة الحالية' : 'Save current draft'}</span>
            </button>
          </div>

          {versions.length === 0 ? (
            <div className="surface-sub rounded-xl p-6 text-center text-sm text-slate-600 dark:text-slate-300">
              {lang === 'ar'
                ? 'لسه مفيش نسخ محفوظة. عدّل السي في في المنشئ واضغط «احفظ النسخة الحالية» عشان تقارن بينها.'
                : 'No versions saved yet. Tailor your resume in the Builder and click "Save current draft" to start comparing.'}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl surface-sub">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="p-3 text-start font-semibold">{lang === 'ar' ? 'النسخة / الوظيفة' : 'Version / Role'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'قراءة (30)' : 'Parse (30)'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'كلمات (30)' : 'KW (30)'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'هيكلة (15)' : 'Struct (15)'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'خبرة (15)' : 'Exp (15)'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'تنسيق (10)' : 'Fmt (10)'}</th>
                    <th className="p-3 text-end font-semibold">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {versions.map(v => (
                    <tr key={v.id} className="hover:bg-slate-900/5 dark:hover:bg-white/5">
                      <td className="p-3">
                        <p className="font-bold text-slate-900 dark:text-white">{v.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {v.jobTitle} · {v.company} · {new Date(v.savedAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="p-3 text-end font-mono-ats font-extrabold text-teal-700 dark:text-amber-300">{v.score}</td>
                      <td className="p-3 text-end font-mono-ats">{v.parseability}</td>
                      <td className="p-3 text-end font-mono-ats">{v.keywordScore}</td>
                      <td className="p-3 text-end font-mono-ats">{v.structureScore}</td>
                      <td className="p-3 text-end font-mono-ats">{v.experienceScore}</td>
                      <td className="p-3 text-end font-mono-ats">{v.formattingScore}</td>
                      <td className="p-3 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onLoadDraft(structuredClone(v.draft), v.jdText)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 mr-1.5"
                        >
                          {lang === 'ar' ? 'فتح' : 'Load'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onVersionsChange(deleteVersion(v.id))}
                          className="min-h-[34px] px-2 rounded-lg text-slate-400 hover:text-rose-600 inline-flex items-center"
                          aria-label="Delete version"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 3. KEYWORD LIBRARY BY FIELD & READY EXAMPLES */}
      {sub === 'library' && (
        <div className="space-y-6">
          <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'مكتبة الكلمات المفتاحية حسب مجالك' : 'Keyword Library by Job Field'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {lang === 'ar' ? 'اختار مجالك واضغط على أي مهارة تضيفها فورًا لقسم المهارات.' : 'Pick your field and click any skill or tool you genuinely know to add it straight into your Builder.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {KEYWORD_LIBRARY.map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveField(f.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors border ${
                    activeField === f.id
                      ? 'bg-teal-700 text-white border-teal-700 dark:bg-amber-400 dark:text-slate-950 dark:border-amber-400'
                      : 'border-slate-300 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-amber-400'
                  }`}
                >
                  {lang === 'ar' ? f.nameAr : f.nameEn}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="surface-sub rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'ar' ? 'المهارات الأساسية' : 'Core Skills (tap to add)'}
                </h3>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {selectedPack.coreSkills.map(sk => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => {
                        onAddSkill(sk);
                        showNotice(`${sk} → Skills`);
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-slate-900/70 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{sk}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface-sub rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'ar' ? 'الأدوات والتقنيات' : 'Tools & Platforms (tap to add)'}
                </h3>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {selectedPack.tools.map(tl => (
                    <button
                      key={tl}
                      type="button"
                      onClick={() => {
                        onAddSkill(tl);
                        showNotice(`${tl} → Skills`);
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-slate-900/70 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{tl}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="surface-sub rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'ar' ? 'مثال ملخص مهني' : 'Sample Summary'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const txt = lang === 'ar' ? selectedPack.sampleSummaryAr : selectedPack.sampleSummaryEn;
                      onApplyExample('summary', txt);
                      showNotice(lang === 'ar' ? 'تم إرسال الملخص للمنشئ!' : 'Inserted into Builder Summary.');
                    }}
                    className="text-xs font-bold text-teal-700 dark:text-amber-300 hover:underline"
                  >
                    {lang === 'ar' ? 'استخدمه في المنشئ' : 'Use in Builder'}
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lang === 'ar' ? selectedPack.sampleSummaryAr : selectedPack.sampleSummaryEn}
                </p>
              </div>

              <div className="surface-sub rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'ar' ? 'مثال إنجاز بالأرقام' : 'Sample Quantified Bullet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('field-bullet', lang === 'ar' ? selectedPack.sampleBulletAr : selectedPack.sampleBulletEn)}
                    className="text-xs font-bold text-teal-700 dark:text-amber-300 hover:underline"
                  >
                    {copiedId === 'field-bullet' ? t.copied : t.copy}
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lang === 'ar' ? selectedPack.sampleBulletAr : selectedPack.sampleBulletEn}
                </p>
              </div>
            </div>
          </section>

          <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'أمثلة جاهزة لكل قسم في السي في' : 'Ready Examples for Every Section'}
            </h2>
            <div className="divide-y divide-slate-200/80 dark:divide-white/10">
              {(Object.entries(SECTION_EXAMPLES) as Array<[SectionKey, typeof SECTION_EXAMPLES.summary]>).map(([secKey, ex]) => {
                const body = lang === 'ar' ? ex.ar : ex.en;
                return (
                  <div key={secKey} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm font-bold text-slate-900 dark:text-white">
                        {lang === 'ar' ? ex.titleAr : ex.titleEn}
                      </strong>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyExample(secKey, body);
                            showNotice(`${lang === 'ar' ? ex.titleAr : ex.titleEn} → Builder`);
                          }}
                          className="text-xs font-bold text-teal-700 dark:text-amber-300 hover:underline"
                        >
                          {lang === 'ar' ? 'حطها في المنشئ' : 'Insert'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`sec-${secKey}`, body)}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                        >
                          {copiedId === `sec-${secKey}` ? t.copied : t.copy}
                        </button>
                      </div>
                    </div>
                    <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                      {body}
                    </pre>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 4. CHECK HISTORY & SCORE CHANGE OVER TIME */}
      {sub === 'history' && (
        <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'تطوّر درجتك عبر الفحوصات' : 'Score Progress Over Time'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {lang === 'ar' ? 'كل مرة بتفحص ملف جديد، بنسجّل الدرجة محليًا عشان تتابع التحسّن.' : 'Every CV check is saved locally so you can watch your ATS score climb as you iterate.'}
            </p>
          </div>

          {history.length === 0 ? (
            <div className="surface-sub rounded-xl p-6 text-center text-sm text-slate-600 dark:text-slate-300">
              {lang === 'ar' ? 'لسه مفيش فحوصات متسجلة. ابدأ بفحص أول سي في في تبويب ATS Check.' : 'No checks saved yet. Run your first check in ATS Check to start tracking progress.'}
            </div>
          ) : (
            <>
              <div className="surface-sub rounded-xl p-4 overflow-x-auto">
                <svg viewBox="0 0 560 150" className="w-full min-w-[280px] h-[150px]" role="img" aria-label="ATS score history chart">
                  {[0, 50, 100].map(val => {
                    const y = 130 - (val / 100) * 110;
                    return (
                      <g key={val}>
                        <line x1={24} y1={y} x2={536} y2={y} stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeDasharray="4 4" strokeWidth={1} />
                        <text x={4} y={y + 4} className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">{val}</text>
                      </g>
                    );
                  })}
                  {trendPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="currentColor"
                      className="text-teal-700 dark:text-amber-400"
                      strokeWidth={2.5}
                      points={trendPoints.map(p => `${p.x},${p.y}`).join(' ')}
                    />
                  )}
                  {trendPoints.map((p, idx) => (
                    <g key={p.item.id}>
                      <circle cx={p.x} cy={p.y} r={5} className="fill-teal-700 dark:fill-amber-400" />
                      <text x={p.x} y={Math.max(12, p.y - 10)} textAnchor="middle" className="fill-slate-900 dark:fill-white text-[10px] font-bold font-mono">
                        {p.item.score}
                      </text>
                      <text x={p.x} y={146} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
                        #{idx + 1}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {history.map((item, i) => {
                  const prev = history[i + 1];
                  const delta = prev ? item.score - prev.score : null;
                  return (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.fileName}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 tnum">
                          {new Date(item.analyzedAt).toLocaleString()} · {item.deductionCount} {lang === 'ar' ? 'ملاحظات' : 'deductions'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {delta !== null && (
                          <span className={`font-mono-ats text-xs font-bold ${delta > 0 ? 'text-emerald-700 dark:text-emerald-400' : delta < 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-500'}`}>
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                        <strong className="font-mono-ats text-sm text-teal-700 dark:text-amber-300">{item.score}/100</strong>
                        <button
                          type="button"
                          onClick={() => onHistoryChange(deleteHistoryEntry(item.id))}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                          aria-label="Delete history item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};
