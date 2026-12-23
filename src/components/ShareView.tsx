import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Printer } from 'lucide-react';
import type { Lang, ResumeDraft, TemplateConfig } from '../types';
import { exportDocx, exportTextPdf } from '../engine/export';
import { copyToClipboard } from '../utils/helpers';
import { ResumePaper } from './ResumePaper';

interface ShareViewProps {
  lang: Lang;
  draft: ResumeDraft;
  template: TemplateConfig;
  onExit: () => void;
  onCloneToBuilder: (draft: ResumeDraft) => void;
}

export const ShareView: React.FC<ShareViewProps> = ({
  lang,
  draft,
  template,
  onExit,
  onCloneToBuilder,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print app-chrome surface-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-teal-700 dark:text-amber-300">
            {lang === 'ar' ? 'معاينة رابط مشاركة (للقراءة فقط)' : 'Read-only shared CV link'}
          </p>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
            {draft.fullName || 'CV'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? (lang === 'ar' ? 'اتنسخ الرابط' : 'Link copied') : (lang === 'ar' ? 'نسخ الرابط' : 'Copy link')}</span>
          </button>
          <button
            type="button"
            onClick={() => void exportDocx(draft)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DOCX</span>
          </button>
          <button
            type="button"
            onClick={() => exportTextPdf(draft)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => onCloneToBuilder(draft)}
            className="min-h-[40px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-bold"
          >
            {lang === 'ar' ? 'انسخها لمنشئي' : 'Edit copy in Builder'}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'رجوع' : 'Back'}</span>
          </button>
        </div>
      </div>

      <div className="print-cv-target rounded-2xl overflow-x-auto pb-4">
        <ResumePaper draft={draft} template={template} />
      </div>
    </div>
  );
};
