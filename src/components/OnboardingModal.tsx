import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileSearch, FileText, X } from 'lucide-react';
import type { Lang } from '../types';
import { getCopy } from '../i18n/translations';

interface OnboardingModalProps {
  lang: Lang;
  onComplete: () => void;
}

const STEP_ICONS = [FileSearch, CheckCircle2, FileText];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ lang, onComplete }) => {
  const [step, setStep] = useState(0);
  const t = getCopy(lang);
  const current = t.onboarding[step];
  const Icon = STEP_ICONS[step];
  const isLast = step === t.onboarding.length - 1;
  const isRtl = lang === 'ar';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <div className="w-full max-w-md rounded-2xl surface-card p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-1.5">
            {t.onboarding.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step
                    ? 'w-7 bg-teal-600 dark:bg-amber-400'
                    : 'w-2 bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            aria-label={t.skip}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-amber-400/10 text-teal-700 dark:text-amber-300 flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 text-balance">
          {current.title}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 mb-8">
          {current.body}
        </p>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[44px] px-4 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {t.skip}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? onComplete() : setStep(s => s + 1))}
            className="min-h-[44px] px-6 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <span>{isLast ? t.startNow : t.next}</span>
            {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
