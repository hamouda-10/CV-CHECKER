import React, { useState } from 'react';
import { Check, Copy, Mail, Plus } from 'lucide-react';
import type { ATSReport, KeywordMatchResult, Lang, ResumeDraft } from '../types';
import { getCopy } from '../i18n/translations';
import { matchJobDescription } from '../engine/keywords';
import { draftToPlainText } from '../engine/export';
import { SAMPLE_JDS } from '../engine/sampleFixtures';
import { copyToClipboard } from '../utils/helpers';
import { ScoreRing } from './ScoreRing';

interface JobMatchViewProps {
  lang: Lang;
  jdText: string;
  onJdChange: (val: string) => void;
  report: ATSReport | null;
  draft: ResumeDraft;
  onAddKeywordToDraft: (term: string) => void;
  onGoToCheck: () => void;
  onGoToCoverLetter: () => void;
}

export const JobMatchView: React.FC<JobMatchViewProps> = ({
  lang,
  jdText,
  onJdChange,
  report,
  draft,
  onAddKeywordToDraft,
  onGoToCheck,
  onGoToCoverLetter,
}) => {
  const t = getCopy(lang);
  const [source, setSource] = useState<'uploaded' | 'builder'>(report ? 'uploaded' : 'builder');
  const [result, setResult] = useState<KeywordMatchResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);

  const activeCvText = source === 'uploaded' && report ? report.extraction.text : draftToPlainText(draft);
  const hasCvText = activeCvText.trim().length > 20;

  const runMatch = (overrideJd?: string) => {
    const jd = overrideJd ?? jdText;
    if (!jd.trim() || !hasCvText) return;
    setResult(matchJobDescription(activeCvText, jd));
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    }
  };

  const handleAdd = (term: string) => {
    onAddKeywordToDraft(term);
    setAddedKey(term);
    setTimeout(() => setAddedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-7">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">{t.jdTitle}</h1>
        <p className="text-sm text-slate-700 dark:text-slate-200 mt-1.5 max-w-2xl">{t.jdDesc}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl surface-sub">
            <button
              type="button"
              onClick={() => setSource('uploaded')}
              disabled={!report}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                source === 'uploaded'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lang === 'ar' ? 'السي في المرفوع' : 'Checked CV'}
            </button>
            <button
              type="button"
              onClick={() => setSource('builder')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                source === 'builder'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lang === 'ar' ? 'سي في المنشئ' : 'Builder Draft'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onJdChange(SAMPLE_JDS.frontend);
                if (hasCvText) setResult(matchJobDescription(activeCvText, SAMPLE_JDS.frontend));
              }}
              className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600 dark:hover:border-amber-400 transition-colors"
            >
              {t.jdSampleFrontend}
            </button>
            <button
              type="button"
              onClick={() => {
                onJdChange(SAMPLE_JDS.data);
                if (hasCvText) setResult(matchJobDescription(activeCvText, SAMPLE_JDS.data));
              }}
              className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600 dark:hover:border-amber-400 transition-colors"
            >
              {t.jdSampleData}
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <textarea
            rows={6}
            value={jdText}
            onChange={e => onJdChange(e.target.value)}
            placeholder={t.jdPlaceholder}
            className="w-full rounded-xl surface-sub p-4 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400"
          />

          {!hasCvText && (
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 flex-wrap">
              <span>
                {lang === 'ar'
                  ? 'لسه مفيش سي في متسجل للمقارنة — ارفع واحد في تبويب الفحص أو املأ المنشئ.'
                  : 'No CV text loaded yet. Upload one in ATS Check or fill out your Builder draft.'}
              </span>
              <button type="button" onClick={onGoToCheck} className="font-bold underline">
                {lang === 'ar' ? 'روح لفحص ATS' : 'Go to ATS Check'}
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runMatch()}
              disabled={!jdText.trim() || !hasCvText}
              className="min-h-[44px] w-full sm:w-auto px-6 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 disabled:opacity-40 text-white dark:text-slate-950 font-bold text-sm transition-colors"
            >
              {t.jdRunBtn}
            </button>
            <button
              type="button"
              onClick={onGoToCoverLetter}
              disabled={!jdText.trim()}
              className="min-h-[44px] w-full sm:w-auto px-5 rounded-xl border border-slate-300 dark:border-white/20 disabled:opacity-40 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 hover:border-teal-600 dark:hover:border-amber-400 transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>{lang === 'ar' ? 'اكتب خطاب تقديم لنفس الوظيفة' : 'Generate Cover Letter'}</span>
            </button>
          </div>
        </div>
      </section>

      {result && (
        <>
          <section className="surface-card rounded-2xl p-5 sm:p-7">
            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-6 items-center">
              <div className="flex justify-center">
                <ScoreRing score={result.matchPercent} label={lang === 'ar' ? 'نسبة التطابق' : 'Match Score'} size={132} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="surface-sub rounded-xl p-4">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{t.jdMatched}</span>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tnum mt-1">{result.matched.length}</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed" dir="ltr">
                    {result.matched.map(m => m.term).join(' · ') || '—'}
                  </p>
                </div>

                <div className="surface-sub rounded-xl p-4">
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">{t.jdWeak}</span>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tnum mt-1">{result.weak.length}</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed" dir="ltr">
                    {result.weak.map(w => w.term).join(' · ') || '—'}
                  </p>
                </div>

                <div className="surface-sub rounded-xl p-4">
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">{t.jdMissing}</span>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tnum mt-1">{result.missing.length}</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed" dir="ltr">
                    {result.missing.map(m => m.term).join(' · ') || '—'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {result.weak.length > 0 && (
            <section className="surface-card rounded-2xl p-5 sm:p-7">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                {lang === 'ar' ? 'كلمات ضعيفة (ليه ضعيفة وإزاي تقويها)' : 'Weak keywords — reason & fix'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                {lang === 'ar'
                  ? 'الكلمات دي ظهرت بمرادف أو اختصار بس. استخدام الصيغة الدقيقة مرة واحدة بيحسّن ترتيبك.'
                  : 'These matched only indirectly. Using the exact job-posting term once improves ATS precision.'}
              </p>
              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {result.weak.map(item => (
                  <div key={item.term} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white" dir="ltr">
                        {item.term}{' '}
                        <span className="text-xs font-normal text-amber-700 dark:text-amber-300">· {item.kind} · weak</span>
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        <strong>{lang === 'ar' ? 'السبب:' : 'Reason:'}</strong> {item.reason}
                      </p>
                      {item.fix && (
                        <p className="text-xs text-teal-800 dark:text-amber-200">
                          <strong>{lang === 'ar' ? 'التصليح:' : 'Fix:'}</strong> {item.fix}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAdd(item.term)}
                      className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      {addedKey === item.term ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{addedKey === item.term ? (lang === 'ar' ? 'اتضافت' : 'Added') : (lang === 'ar' ? 'ضيف للمهارات' : 'Add exact term')}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.missing.length > 0 && (
            <section className="surface-card rounded-2xl p-5 sm:p-7">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                {lang === 'ar' ? 'إزاي تضيف الكلمات الناقصة بشكل طبيعي (من غير حشو)' : 'Missing keywords — reason, placement & natural rewrite'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
                {lang === 'ar'
                  ? 'ضيف بس المهارات اللي تعرفها بجد. إحنا بنقترحلك مكانها وجملة توضح النتيجة.'
                  : 'Only add skills you genuinely have. Each suggestion places the keyword inside real achievement context.'}
              </p>

              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {result.missing.map(item => {
                  const bullet = lang === 'ar' ? item.suggestedBulletAr : item.suggestedBulletEn;
                  return (
                    <div key={item.term} className="py-4 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm flex-wrap">
                          <strong className="font-bold text-slate-900 dark:text-white" dir="ltr">{item.term}</strong>
                          <span className="text-xs text-slate-600 dark:text-slate-400">
                            · {item.kind} · {item.importance}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAdd(item.term)}
                            className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center gap-1 transition-colors"
                          >
                            {addedKey === item.term ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Plus className="w-3.5 h-3.5" />}
                            <span>{addedKey === item.term ? (lang === 'ar' ? 'اتضافت' : 'Added') : (lang === 'ar' ? 'ضيف للمهارات' : 'Add to Skills')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.term, bullet)}
                            className="min-h-[38px] px-3 rounded-lg bg-slate-900/10 dark:bg-white/10 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1"
                          >
                            {copiedKey === item.term ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedKey === item.term ? t.copied : t.copy}</span>
                          </button>
                        </div>
                      </div>
                      {item.reason && (
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          <strong>{lang === 'ar' ? 'السبب:' : 'Reason:'}</strong> {item.reason}
                        </p>
                      )}
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        <strong>{t.jdWhereToAdd}:</strong> {item.whereToAdd}
                      </p>
                      <p className="text-xs sm:text-sm rounded-lg surface-sub p-3 text-slate-900 dark:text-slate-100">
                        {bullet}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
