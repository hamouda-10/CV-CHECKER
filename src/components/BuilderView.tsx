import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FileText,
  Link2,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import type { Lang, ResumeDraft, SavedVersion, SectionKey, TemplateConfig } from '../types';
import { getCopy, SECTION_LABELS_UI } from '../i18n/translations';
import { draftToPlainText, exportDocx, exportTextPdf, exportTxt } from '../engine/export';
import { extractPlainText } from '../engine/extract';
import { scoreCV } from '../engine/score';
import { SAMPLE_DRAFT_AR, SAMPLE_DRAFT_EN } from '../engine/sampleFixtures';
import { EMPTY_DRAFT, saveVersion } from '../utils/storage';
import { buildShareUrl } from '../utils/share';
import { copyToClipboard, formatCleanFilename, randomId } from '../utils/helpers';
import { ResumePaper } from './ResumePaper';

interface BuilderViewProps {
  lang: Lang;
  draft: ResumeDraft;
  onChange: (next: ResumeDraft) => void;
  templates: TemplateConfig[];
  jdText: string;
  onVersionsChange: (next: SavedVersion[]) => void;
}

const ACTION_VERBS_EN = ['Built', 'Reduced', 'Increased', 'Led', 'Automated', 'Delivered', 'Optimized', 'Designed'];
const ACTION_VERBS_AR = ['بنيت', 'خفّضت', 'زودت', 'قدت', 'أتمتت', 'أطلقت', 'حسّنت', 'صممت'];

export const BuilderView: React.FC<BuilderViewProps> = ({
  lang,
  draft,
  onChange,
  templates,
  jdText,
  onVersionsChange,
}) => {
  const t = getCopy(lang);
  const enabledTemplates = templates.filter(tpl => tpl.enabled);
  const activeTemplate = enabledTemplates.find(tpl => tpl.id === draft.templateId) || enabledTemplates[0] || templates[0];
  const [exportMsg, setExportMsg] = useState('');
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);

  const liveReport = useMemo(() => {
    const plain = draftToPlainText(draft);
    const ext = extractPlainText(plain, formatCleanFilename(draft.fullName, 'txt'));
    return scoreCV(ext, jdText);
  }, [draft, jdText]);

  const scoreCls =
    liveReport.totalScore >= 80
      ? 'text-emerald-700 dark:text-emerald-400'
      : liveReport.totalScore >= 55
      ? 'text-amber-700 dark:text-amber-300'
      : 'text-rose-700 dark:text-rose-400';

  const setField = <K extends keyof ResumeDraft>(key: K, val: ResumeDraft[K]) => {
    onChange({ ...draft, [key]: val });
  };

  const notify = (msg: string) => {
    setExportMsg(msg);
    setTimeout(() => setExportMsg(''), 2800);
  };

  const handleExportDocx = async () => {
    const fn = await exportDocx(draft);
    notify(`${lang === 'ar' ? 'تم تنزيل' : 'Downloaded'} ${fn}`);
  };

  const handleExportPdf = () => {
    const fn = exportTextPdf(draft);
    notify(`${lang === 'ar' ? 'افتح الطباعة واحفظ باسم' : 'Save as PDF:'} ${fn}`);
  };

  const handleExportTxt = () => {
    const fn = exportTxt(draft);
    notify(`${lang === 'ar' ? 'تم تنزيل' : 'Downloaded'} ${fn}`);
  };

  const handleSaveSnapshot = () => {
    const cat = (id: string) => liveReport.categories.find(c => c.id === id)?.score ?? 0;
    const item: SavedVersion = {
      id: randomId(),
      label: draft.headline.trim() || draft.fullName.trim() || (lang === 'ar' ? 'نسخة سي في' : 'CV Snapshot'),
      jobTitle: draft.headline.trim() || (lang === 'ar' ? 'عام' : 'General Role'),
      company: '—',
      jdText,
      draft: structuredClone(draft),
      score: liveReport.totalScore,
      parseability: cat('parseability'),
      keywordScore: cat('keywords'),
      structureScore: cat('structure'),
      experienceScore: cat('experience'),
      formattingScore: cat('formatting'),
      savedAt: new Date().toISOString(),
    };
    onVersionsChange(saveVersion(item));
    notify(lang === 'ar' ? 'اتحفظت نسخة جديدة في تبويب الأدوات!' : 'Version saved to Toolkit → Versions.');
  };

  const handleShareLink = async () => {
    const url = buildShareUrl(draft);
    const ok = await copyToClipboard(url);
    if (ok) {
      notify(lang === 'ar' ? 'اتنسخ لينك المشاركة (للقراءة فقط)!' : 'Read-only share link copied to clipboard!');
    } else {
      notify(url.slice(0, 48) + '…');
    }
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draft.sectionOrder.length) return;
    const copy = [...draft.sectionOrder];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setField('sectionOrder', copy);
  };

  const appendVerbToLastExp = (verb: string) => {
    const items = [...draft.experience];
    if (!items.length) return;
    const last = items[0];
    const line = `${verb} ${lang === 'ar' ? '[المهمة/النظام] وحققت [X]% نتيجة' : '[feature/process], improving [metric] by [X]%'}`;
    items[0] = {
      ...last,
      bullets: last.bullets.trim() ? `${last.bullets.trim()}\n${line}` : line,
    };
    setField('experience', items);
  };

  const inputCls =
    'w-full min-h-[42px] rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400';

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <section className="no-print rounded-2xl surface-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.liveScore}</p>
            <p className={`text-2xl font-extrabold tnum leading-tight ${scoreCls}`}>{liveReport.totalScore} / 100</p>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 max-w-xs">
            {liveReport.deductions[0]
              ? `${lang === 'ar' ? 'أولوية:' : 'Top tip:'} ${liveReport.deductions[0].what}`
              : (lang === 'ar' ? 'ممتاز! السي في متوافق مع ATS بالكامل.' : 'Great! Fully ATS-safe and clean.')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportDocx}
            className="min-h-[42px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportDocx}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap hover:border-teal-600 dark:hover:border-amber-400"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.exportPdf}</span>
          </button>
          <button
            type="button"
            onClick={handleExportTxt}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap hover:border-teal-600 dark:hover:border-amber-400"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t.exportTxt}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap hover:border-teal-600 dark:hover:border-amber-400"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>{t.saveVersionBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShareLink()}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap hover:border-teal-600 dark:hover:border-amber-400"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{t.shareLinkBtn}</span>
          </button>
        </div>
      </section>

      {exportMsg && (
        <p className="no-print text-xs font-semibold text-emerald-700 dark:text-emerald-400 px-1">{exportMsg}</p>
      )}

      {/* Mobile Edit / Preview Toggle */}
      <div className="no-print flex lg:hidden p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowPreviewMobile(false)}
          className={`flex-1 min-h-[42px] rounded-lg text-sm font-bold ${
            !showPreviewMobile ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {lang === 'ar' ? 'تعديل البيانات' : 'Edit'}
        </button>
        <button
          type="button"
          onClick={() => setShowPreviewMobile(true)}
          className={`flex-1 min-h-[42px] rounded-lg text-sm font-bold ${
            showPreviewMobile ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {lang === 'ar' ? 'معاينة A4' : 'Preview'}
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-5 items-start">
        {/* Form Column */}
        <div className={`no-print space-y-5 ${showPreviewMobile ? 'hidden lg:block' : 'block'}`}>
          {/* Template & Direction Controls */}
          <div className="rounded-2xl surface-card p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange(structuredClone(SAMPLE_DRAFT_EN))}
                className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.loadSampleEn}
              </button>
              <button
                type="button"
                onClick={() => onChange(structuredClone(SAMPLE_DRAFT_AR))}
                className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.loadSampleAr}
              </button>
              <button
                type="button"
                onClick={() => onChange(structuredClone(EMPTY_DRAFT))}
                className="min-h-[38px] px-3 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-semibold text-rose-700 dark:text-rose-400"
              >
                {t.clearBuilder}
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'قالب ATS (عمود واحد)' : 'ATS-Safe Template (Single Column)'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {enabledTemplates.map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onChange({ ...draft, templateId: tpl.id, accent: tpl.accent })}
                    className={`min-h-[42px] px-3 py-2 rounded-lg border text-start text-xs font-semibold transition-colors ${
                      draft.templateId === tpl.id
                        ? 'border-teal-700 bg-teal-50 text-teal-900 dark:border-amber-400 dark:bg-amber-400/10 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lang === 'ar' ? tpl.nameAr : tpl.nameEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.dirLabel}</span>
              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setField('dir', 'ltr')}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-bold ${
                    draft.dir === 'ltr' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300' : 'text-slate-500'
                  }`}
                >
                  EN · LTR
                </button>
                <button
                  type="button"
                  onClick={() => setField('dir', 'rtl')}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-bold ${
                    draft.dir === 'rtl' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300' : 'text-slate-500'
                  }`}
                >
                  عربي · RTL
                </button>
              </div>
            </div>
          </div>

          {/* Contact Block */}
          <div className="rounded-2xl surface-card p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'بيانات التواصل (جوه جسم الصفحة)' : 'Contact Block (In Document Body)'}
            </h2>
            <input className={inputCls} value={draft.fullName} onChange={e => setField('fullName', e.target.value)} placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'} />
            <input className={inputCls} value={draft.headline} onChange={e => setField('headline', e.target.value)} placeholder={lang === 'ar' ? 'المسمى الوظيفي' : 'Headline / Role'} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input className={inputCls} dir="ltr" value={draft.email} onChange={e => setField('email', e.target.value)} placeholder="email@example.com" />
              <input className={inputCls} dir="ltr" value={draft.phone} onChange={e => setField('phone', e.target.value)} placeholder="+20 100 000 0000" />
            </div>
            <input className={inputCls} value={draft.location} onChange={e => setField('location', e.target.value)} placeholder={lang === 'ar' ? 'المدينة، البلد' : 'City, Country'} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input className={inputCls} dir="ltr" value={draft.linkedin} onChange={e => setField('linkedin', e.target.value)} placeholder="linkedin.com/in/..." />
              <input className={inputCls} dir="ltr" value={draft.github} onChange={e => setField('github', e.target.value)} placeholder="github.com/..." />
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-2xl surface-card p-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">{SECTION_LABELS_UI[lang].summary}</h2>
            <textarea
              rows={3}
              className={inputCls}
              value={draft.summary}
              onChange={e => setField('summary', e.target.value)}
              placeholder={lang === 'ar' ? 'سطرين تلاتة يلخصوا خبرتك وأقوى نتيجة بالأرقام...' : '2–3 concise lines highlighting your role, core skills, and measurable impact...'}
            />
          </div>

          {/* Work Experience with Guided Action Verbs */}
          <div className="rounded-2xl surface-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">{SECTION_LABELS_UI[lang].experience}</h2>
              <button
                type="button"
                onClick={() =>
                  setField('experience', [
                    ...draft.experience,
                    { id: randomId(), title: '', company: '', location: '', startDate: '', endDate: '', bullets: '' },
                  ])
                }
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-teal-700 dark:text-amber-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة خبرة' : 'Add role'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'أفعال قوية تضيفها لنقطة إنجاز (مع رقم):' : 'Tap an action verb to insert a metrics-ready bullet:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(draft.dir === 'rtl' ? ACTION_VERBS_AR : ACTION_VERBS_EN).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => appendVerbToLastExp(v)}
                    className="min-h-[32px] px-2.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-100 dark:hover:bg-amber-400/20"
                  >
                    + {v}
                  </button>
                ))}
              </div>
            </div>

            {draft.experience.map((exp, idx) => (
              <div key={exp.id} className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{lang === 'ar' ? `خبرة ${idx + 1}` : `Role ${idx + 1}`}</span>
                  {draft.experience.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setField('experience', draft.experience.filter(x => x.id !== exp.id))}
                      className="text-rose-600 dark:text-rose-400 p-1"
                      aria-label="Remove role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  className={inputCls}
                  value={exp.title}
                  onChange={e => {
                    const next = [...draft.experience];
                    next[idx] = { ...exp, title: e.target.value };
                    setField('experience', next);
                  }}
                  placeholder={lang === 'ar' ? 'المسمى الوظيفي' : 'Job Title'}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={inputCls}
                    value={exp.company}
                    onChange={e => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setField('experience', next);
                    }}
                    placeholder={lang === 'ar' ? 'الشركة' : 'Company'}
                  />
                  <input
                    className={inputCls}
                    value={exp.location}
                    onChange={e => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, location: e.target.value };
                      setField('experience', next);
                    }}
                    placeholder={lang === 'ar' ? 'المكان' : 'Location'}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={inputCls}
                    dir="ltr"
                    value={exp.startDate}
                    onChange={e => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, startDate: e.target.value };
                      setField('experience', next);
                    }}
                    placeholder="MM/YYYY"
                  />
                  <input
                    className={inputCls}
                    dir="ltr"
                    value={exp.endDate}
                    onChange={e => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, endDate: e.target.value };
                      setField('experience', next);
                    }}
                    placeholder={lang === 'ar' ? 'الحالي / MM/YYYY' : 'Present'}
                  />
                </div>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={exp.bullets}
                  onChange={e => {
                    const next = [...draft.experience];
                    next[idx] = { ...exp, bullets: e.target.value };
                    setField('experience', next);
                  }}
                  placeholder={lang === 'ar' ? 'كل سطر نقطة إنجاز تبدأ بفعل قوي ونتيجة برقم...' : 'One achievement per line — start with a strong verb and include numbers (%, $, users)...'}
                />
              </div>
            ))}
          </div>

          {/* Education */}
          <div className="rounded-2xl surface-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">{SECTION_LABELS_UI[lang].education}</h2>
              <button
                type="button"
                onClick={() =>
                  setField('education', [
                    ...draft.education,
                    { id: randomId(), degree: '', school: '', startDate: '', endDate: '', gpa: '' },
                  ])
                }
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-teal-700 dark:text-amber-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة تعليم' : 'Add'}</span>
              </button>
            </div>
            {draft.education.map((edu, idx) => (
              <div key={edu.id} className="space-y-2 pt-2 first:pt-0 border-t first:border-t-0 border-slate-200 dark:border-slate-800">
                <input
                  className={inputCls}
                  value={edu.degree}
                  onChange={e => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setField('education', next);
                  }}
                  placeholder={lang === 'ar' ? 'الدرجة العلمية / التخصص' : 'Degree & Major'}
                />
                <input
                  className={inputCls}
                  value={edu.school}
                  onChange={e => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, school: e.target.value };
                    setField('education', next);
                  }}
                  placeholder={lang === 'ar' ? 'الجامعة' : 'University'}
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <input className={inputCls} dir="ltr" value={edu.startDate} onChange={e => {
                    const next = [...draft.education]; next[idx] = { ...edu, startDate: e.target.value }; setField('education', next);
                  }} placeholder="09/2018" />
                  <input className={inputCls} dir="ltr" value={edu.endDate} onChange={e => {
                    const next = [...draft.education]; next[idx] = { ...edu, endDate: e.target.value }; setField('education', next);
                  }} placeholder="06/2022" />
                  <input className={inputCls} dir="ltr" value={edu.gpa} onChange={e => {
                    const next = [...draft.education]; next[idx] = { ...edu, gpa: e.target.value }; setField('education', next);
                  }} placeholder="GPA" />
                </div>
              </div>
            ))}
          </div>

          {/* Skills, Projects, Certifications, Languages */}
          <div className="rounded-2xl surface-card p-4 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">{SECTION_LABELS_UI[lang].skills}</h2>
              <input className={inputCls} value={draft.skills} onChange={e => setField('skills', e.target.value)} placeholder="React, TypeScript, SQL, Git, Docker" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{SECTION_LABELS_UI[lang].projects}</h2>
                <button
                  type="button"
                  onClick={() =>
                    setField('projects', [
                      ...draft.projects,
                      { id: randomId(), name: '', tech: '', link: '', description: '' },
                    ])
                  }
                  className="text-xs font-bold text-teal-700 dark:text-amber-300 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'إضافة مشروع' : 'Add'}
                </button>
              </div>
              {draft.projects.map((p, idx) => (
                <div key={p.id} className="space-y-2 mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between gap-2">
                    <input className={inputCls} value={p.name} onChange={e => {
                      const next = [...draft.projects]; next[idx] = { ...p, name: e.target.value }; setField('projects', next);
                    }} placeholder={lang === 'ar' ? 'اسم المشروع' : 'Project name'} />
                    <button type="button" onClick={() => setField('projects', draft.projects.filter(x => x.id !== p.id))} className="text-rose-600 p-2" aria-label="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input className={inputCls} value={p.tech} onChange={e => {
                    const next = [...draft.projects]; next[idx] = { ...p, tech: e.target.value }; setField('projects', next);
                  }} placeholder="React, Node.js, PostgreSQL" />
                  <textarea rows={2} className={inputCls} value={p.description} onChange={e => {
                    const next = [...draft.projects]; next[idx] = { ...p, description: e.target.value }; setField('projects', next);
                  }} placeholder={lang === 'ar' ? 'وصف مختصر والنتيجة' : 'Short description & outcome'} />
                </div>
              ))}
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">{SECTION_LABELS_UI[lang].certifications}</h2>
              <textarea rows={2} className={inputCls} value={draft.certifications} onChange={e => setField('certifications', e.target.value)} placeholder={lang === 'ar' ? 'شهادة في كل سطر' : 'One certification per line'} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">{SECTION_LABELS_UI[lang].languages}</h2>
              <input className={inputCls} value={draft.languages} onChange={e => setField('languages', e.target.value)} placeholder={lang === 'ar' ? 'العربية (الأم), الإنجليزية (ممتاز)' : 'English (Fluent), Arabic (Native)'} />
            </div>
          </div>

          {/* Section Order */}
          <div className="rounded-2xl surface-card p-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'ترتيب الأقسام' : 'Section Order'}
            </h2>
            {draft.sectionOrder.map((key: SectionKey, i) => (
              <div key={key} className="flex items-center justify-between text-xs py-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">{SECTION_LABELS_UI[lang][key]}</span>
                <div className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => moveSection(i, -1)} className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={i === draft.sectionOrder.length - 1} onClick={() => moveSection(i, 1)} className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live A4 Preview Column */}
        <div className={`lg:sticky lg:top-20 ${showPreviewMobile ? 'block' : 'hidden lg:block'}`}>
          <div className="print-cv-target rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3 sm:p-6 overflow-x-auto">
            <ResumePaper draft={draft} template={activeTemplate} />
          </div>
        </div>
      </div>
    </div>
  );
};
