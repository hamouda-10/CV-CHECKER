import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Sparkles,
  Wrench,
  FileText,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import type { ATSReport, Deduction, ExtractionResult, Lang, ResumeDraft } from '../types';
import { getCopy } from '../i18n/translations';
import { extractPlainText, extractResumeFile } from '../engine/extract';
import { scoreCV } from '../engine/score';
import { applyFixToExtraction, extractionToCleanDraft } from '../engine/fixApply';
import { generateBrokenTwoColumnDocxFile, SAMPLE_DRAFT_AR } from '../engine/sampleFixtures';
import { draftToPlainText } from '../engine/export';
import { ScoreRing } from './ScoreRing';

interface AtsCheckViewProps {
  lang: Lang;
  report: ATSReport | null;
  jdText: string;
  onReportChange: (report: ATSReport | null, recordHistory?: boolean) => void;
  onOpenBuilderWithDraft: (draft: ResumeDraft) => void;
  onGoToMatch: () => void;
}

export const AtsCheckView: React.FC<AtsCheckViewProps> = ({
  lang,
  report,
  jdText,
  onReportChange,
  onOpenBuilderWithDraft,
  onGoToMatch,
}) => {
  const t = getCopy(lang);
  const isRtl = lang === 'ar';
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const runOnExtraction = (ext: ExtractionResult, recordHistory = true) => {
    const scored = scoreCV(ext, jdText);
    onReportChange(scored, recordHistory);
    setError('');
  };

  const handleFile = async (file: File) => {
    setBusy(true);
    setError('');
    try {
      const ext = await extractResumeFile(file);
      runOnExtraction(ext, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file.');
    } finally {
      setBusy(false);
    }
  };

  const handlePasteAnalyze = () => {
    if (pasteText.trim().length < 30) {
      setError(lang === 'ar' ? 'الصق نص سي في كامل الأول (٣٠ حرف على الأقل).' : 'Paste at least 30 characters of resume text.');
      return;
    }
    const ext = extractPlainText(pasteText, lang === 'ar' ? 'pasted-cv-ar.txt' : 'pasted-cv.txt');
    runOnExtraction(ext, true);
  };

  const handleLoadBrokenSample = async () => {
    setBusy(true);
    setError('');
    try {
      const file = await generateBrokenTwoColumnDocxFile();
      const ext = await extractResumeFile(file);
      runOnExtraction(ext, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build test fixture.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadCleanArSample = () => {
    const txt = draftToPlainText(SAMPLE_DRAFT_AR);
    const ext = extractPlainText(txt, 'Ahmed-Mahmoud-AR-CV.txt');
    runOnExtraction(ext, true);
  };

  const handleApplyOneClickFix = (deduction: Deduction) => {
    if (!report) return;
    if (deduction.fixType === 'open_builder_clean' || deduction.fixType === 'add_metrics_prompt') {
      onOpenBuilderWithDraft(extractionToCleanDraft(report.extraction));
      return;
    }
    const updatedExt = applyFixToExtraction(report.extraction, deduction);
    const updatedReport = scoreCV(updatedExt, jdText);
    onReportChange(updatedReport, false);
    showToast(t.fixApplied);
  };

  const handleFixAll = () => {
    if (!report) return;
    let curExt = report.extraction;
    const applied = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const rep = scoreCV(curExt, jdText);
      const nextFix = rep.deductions.find(
        d =>
          !applied.has(d.id) &&
          d.fixType !== 'open_builder_clean' &&
          d.fixType !== 'add_metrics_prompt' &&
          d.fixType !== 'add_missing_keywords'
      );
      if (!nextFix) break;
      applied.add(nextFix.id);
      curExt = applyFixToExtraction(curExt, nextFix);
    }
    const nextRep = scoreCV(curExt, jdText);
    onReportChange(nextRep, false);
    showToast(lang === 'ar' ? 'تم تطبيق كل التصليحات الفورية!' : 'All instant fixes applied — score updated.');
  };

  const sortedDeductions = React.useMemo(() => {
    if (!report) return [];
    return [...report.deductions].sort((a, b) => b.points - a.points);
  }, [report]);

  const projectedScore = React.useMemo(() => {
    if (!report) return 0;
    const totalRecoverable = report.deductions.reduce((sum, d) => sum + d.points, 0);
    return Math.min(100, report.totalScore + totalRecoverable);
  }, [report]);

  const projectedInstantScore = React.useMemo(() => {
    if (!report) return 0;
    const instantGain = report.deductions
      .filter(d => d.fixType !== 'open_builder_clean' && d.fixType !== 'add_metrics_prompt' && d.fixType !== 'add_missing_keywords')
      .reduce((sum, d) => sum + d.points, 0);
    return Math.min(100, report.totalScore + instantGain);
  }, [report]);

  return (
    <div className="space-y-6">
      {/* Focused Hero + Primary Action */}
      <section className="surface-card rounded-2xl p-5 sm:p-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-teal-700 dark:text-amber-300 mb-2">
            {t.heroKicker}
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight text-balance">
            {t.heroTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
            {t.heroDesc}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'file'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.fileToggle}
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'paste'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.pasteToggle}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadBrokenSample}
              disabled={busy}
              className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-amber-400 transition-colors"
            >
              {t.sampleBrokenBtn}
            </button>
            <button
              type="button"
              onClick={handleLoadCleanArSample}
              disabled={busy}
              className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-amber-400 transition-colors"
            >
              {t.sampleCleanArBtn}
            </button>
          </div>
        </div>

        {/* Upload / Paste Area */}
        <div className="mt-4">
          {mode === 'file' ? (
            <div
              onDragOver={e => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFile(f);
              }}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
              }}
              className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors ${
                dragOver
                  ? 'border-teal-600 bg-teal-50/70 dark:border-amber-400 dark:bg-amber-400/10'
                  : 'border-slate-300 dark:border-slate-700 hover:border-teal-600 dark:hover:border-amber-400 bg-slate-50/60 dark:bg-slate-900/50'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) void handleFile(f);
                  e.target.value = '';
                }}
              />
              <FileUp className="w-8 h-8 mx-auto text-teal-700 dark:text-amber-300 mb-3" />
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {busy ? t.analyzing : t.uploadTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.uploadHint}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={7}
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
                placeholder={lang === 'ar' ? 'الزق نص السي في بتاعك هنا...' : 'Paste your full resume text here...'}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-amber-400"
              />
              <button
                type="button"
                onClick={handlePasteAnalyze}
                className="min-h-[44px] w-full sm:w-auto px-6 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm transition-colors"
              >
                {t.analyzeBtn}
              </button>
            </div>
          )}

          {error && (
            <div className="mt-3 rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-sm text-rose-800 dark:text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {toast && (
            <div className="mt-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
        </div>
      </section>

      {/* Scan-Only Clear Warning */}
      {report?.extraction.isScanOnly && (
        <section className="rounded-2xl border border-rose-400 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-rose-900 dark:text-rose-100">{t.scanWarningTitle}</h2>
              <p className="text-sm text-rose-800 dark:text-rose-200 leading-relaxed">{t.scanWarningBody}</p>
              <button
                type="button"
                onClick={() => onOpenBuilderWithDraft(extractionToCleanDraft(report.extraction))}
                className="mt-2 min-h-[44px] px-5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-sm transition-colors"
              >
                {t.ctaBuild}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Results Dashboard */}
      {report && (
        <>
          {/* Score Breakdown Card (Exact Weights: 30 / 30 / 15 / 15 / 10) */}
          <section className="surface-card rounded-2xl p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.scoreTitle}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 break-all">
                  {report.extraction.fileName} · {report.extraction.fileType.toUpperCase()} · {report.parsed.wordCount} {lang === 'ar' ? 'كلمة' : 'words'} · {report.extraction.pageCount} {lang === 'ar' ? 'صفحة' : 'page(s)'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.deductions.some(d => d.fixType !== 'open_builder_clean' && d.fixType !== 'add_metrics_prompt' && d.fixType !== 'add_missing_keywords') && (
                  <button
                    type="button"
                    onClick={handleFixAll}
                    className="min-h-[42px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? `صلّح كل الفوري (→ ${projectedInstantScore})`
                        : `Apply instant fixes (→ ${projectedInstantScore})`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenBuilderWithDraft(extractionToCleanDraft(report.extraction))}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-white/20 text-slate-800 dark:text-slate-100 font-semibold text-xs hover:border-teal-600 dark:hover:border-amber-400 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'افتحه في المنشئ النظيف' : 'Open clean version in Builder'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onReportChange(null, false)}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300/80 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                  aria-label="Reset"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-[190px_1fr] gap-6 items-center">
              <div className="flex flex-col items-center gap-2">
                <ScoreRing
                  score={report.totalScore}
                  label={lang === 'ar' ? 'الدرجة الحالية' : 'Current Score'}
                  size={140}
                />
                {report.deductions.length > 0 && (
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 tnum text-center">
                    {t.projectedLabel}:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400 font-mono-ats">
                      {projectedScore}/100
                    </strong>{' '}
                    <span className="text-emerald-700 dark:text-emerald-400">
                      (+{projectedScore - report.totalScore})
                    </span>
                  </p>
                )}
              </div>

              <div className="space-y-3.5">
                {report.categories.map(cat => {
                  const pct = cat.max ? Math.round((cat.score / cat.max) * 100) : 0;
                  const barCls =
                    pct >= 80
                      ? 'bg-emerald-600 dark:bg-emerald-400'
                      : pct >= 55
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : 'bg-rose-600 dark:bg-rose-400';
                  return (
                    <div key={cat.id}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {lang === 'ar' ? cat.labelAr : cat.labelEn}{' '}
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400 tnum">
                            ({lang === 'ar' ? `الوزن ${cat.max}` : `weight ${cat.max}`})
                          </span>
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white tnum">
                          {cat.score} / {cat.max}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${barCls} transition-all duration-500`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Raise Your Score — Sorted by Biggest Gain First */}
          <section className="surface-card rounded-2xl p-5 sm:p-7">
            <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {t.raiseScoreTitle}{' '}
                  <span className="text-sm font-normal text-slate-500 dark:text-slate-400 tnum">
                    ({sortedDeductions.length})
                  </span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.raiseScoreSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={onGoToMatch}
                className="min-h-[40px] text-xs font-semibold text-teal-700 dark:text-amber-300 hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>{lang === 'ar' ? 'طابق مع إعلان وظيفة' : 'Match against a Job Description'}</span>
                {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>

            {sortedDeductions.length === 0 ? (
              <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 p-4 flex items-center gap-3 text-emerald-800 dark:text-emerald-200 text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{t.noDeductions}</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {sortedDeductions.map((d, idx) => (
                  <div key={d.id} className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono-ats text-xs font-bold text-slate-500 dark:text-slate-400">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="font-mono-ats text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          +{d.points} pts
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {t.categories[d.category]}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-xs text-slate-600 dark:text-slate-300">
                          <strong className="font-semibold text-slate-800 dark:text-slate-200">{t.whereLabel}:</strong> {d.where}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{d.what}</p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        <strong className="font-semibold text-slate-900 dark:text-slate-100">{t.whyLabel}:</strong> {d.why}
                      </p>
                      <p className="text-xs text-teal-800 dark:text-amber-200/90 leading-relaxed">
                        <strong className="font-semibold">{t.fixLabel}:</strong> {d.fixLabel} ({lang === 'ar' ? `يرجع +${d.points} نقطة` : `adds +${d.points} pts back`})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyOneClickFix(d)}
                      className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{d.fixLabel} (+{d.points})</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Side-by-Side: "What the ATS sees" vs Original Structure Signals */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.whatAtsSees}</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'ar' ? 'نص خام بدون صور أو جداول' : 'Raw text layer · images dropped'}
                </span>
              </div>
              <pre
                dir={report.parsed.arabicRatio > 45 ? 'rtl' : 'ltr'}
                className="font-mono-ats surface-sub flex-1 max-h-[420px] overflow-auto rounded-xl p-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words"
              >
                {report.extraction.text || (lang === 'ar' ? '(لا يوجد نص مستخرج — الملف قد يكون صورة)' : '(No selectable text layer extracted)')}
              </pre>
            </div>

            <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">{t.originalMeta}</h2>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الأعمدة' : 'Columns'}</dt>
                  <dd className="font-bold tnum text-slate-900 dark:text-white">{report.extraction.columnCount}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الجداول' : 'Tables'}</dt>
                  <dd className="font-bold tnum text-slate-900 dark:text-white">{report.extraction.tableCount}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الصور' : 'Images'}</dt>
                  <dd className="font-bold tnum text-slate-900 dark:text-white">{report.extraction.imageCount}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'مربعات نص' : 'Text Boxes'}</dt>
                  <dd className="font-bold tnum text-slate-900 dark:text-white">{report.extraction.textBoxCount}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الخطوط المكتشفة' : 'Fonts Detected'}</dt>
                  <dd className="font-medium text-xs text-slate-800 dark:text-slate-200 mt-0.5 break-words">
                    {report.extraction.fontsDetected.length ? report.extraction.fontsDetected.join(', ') : (lang === 'ar' ? 'نص عادي / قياسي' : 'Plain / System default')}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2.5 flex-1">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'ar' ? 'الحقول الأساسية المقروءة' : 'Parsed Contact & Sections'}
                </h3>
                <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                  <p><strong>{lang === 'ar' ? 'الاسم:' : 'Name:'}</strong> {report.parsed.contact.name || '—'}</p>
                  <p><strong>{lang === 'ar' ? 'الإيميل:' : 'Email:'}</strong> <span dir="ltr">{report.parsed.contact.email || '—'}</span> {report.parsed.contact.foundInHeaderOnly && <span className="text-rose-600 dark:text-rose-400 font-semibold">({lang === 'ar' ? 'في الهيدر فقط!' : 'header only!'})</span>}</p>
                  <p><strong>{lang === 'ar' ? 'الموبايل:' : 'Phone:'}</strong> <span dir="ltr">{report.parsed.contact.phone || '—'}</span></p>
                  <p><strong>{lang === 'ar' ? 'الخبرات:' : 'Experience items:'}</strong> <span className="tnum">{report.parsed.experience.length}</span> · <strong>{lang === 'ar' ? 'نقاط:' : 'Bullets:'}</strong> <span className="tnum">{report.parsed.bulletCount}</span></p>
                  <p><strong>{lang === 'ar' ? 'المهارات:' : 'Skills:'}</strong> <span className="tnum">{report.parsed.skills.length}</span></p>
                  {report.extraction.headerText && (
                    <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-2.5 text-amber-900 dark:text-amber-200">
                      <span className="font-bold">{lang === 'ar' ? 'نص جوه الهيدر (ممكن يتسقط):' : 'Header band text (often skipped):'}</span>{' '}
                      <span className="font-mono-ats" dir="ltr">{report.extraction.headerText}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
