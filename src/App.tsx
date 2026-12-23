import React, { useEffect, useState } from 'react';
import { Briefcase, FileSearch, FileText, Globe, Moon, ShieldCheck, Sun, Target } from 'lucide-react';
import type { ATSReport, HistoryEntry, Lang, ResumeDraft, SavedVersion, SectionKey, TabId, TemplateConfig, Theme } from './types';
import { getCopy } from './i18n/translations';
import {
  EMPTY_DRAFT,
  isOnboarded,
  loadDraft,
  loadHistory,
  loadPrefs,
  loadTemplates,
  loadVersions,
  markOnboarded,
  saveDraft,
  saveHistoryEntry,
  savePrefs,
} from './utils/storage';
import { decodeShareDraftFromHash } from './utils/share';
import { randomId } from './utils/helpers';
import workspaceBg from './assets/images/cviwer_workspace_bg_1797986940293.jpg';
import { OnboardingModal } from './components/OnboardingModal';
import { AtsCheckView } from './components/AtsCheckView';
import { JobMatchView } from './components/JobMatchView';
import { BuilderView } from './components/BuilderView';
import { ToolkitView, type ToolkitSubTab } from './components/ToolkitView';
import { PrivacyView } from './components/PrivacyView';
import { ShareView } from './components/ShareView';

const NAV_ITEMS: Array<{ id: TabId; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'check', icon: FileSearch },
  { id: 'match', icon: Target },
  { id: 'build', icon: FileText },
  { id: 'toolkit', icon: Briefcase },
  { id: 'privacy', icon: ShieldCheck },
];

export const App: React.FC = () => {
  const initialPrefs = loadPrefs();
  const [lang, setLang] = useState<Lang>(initialPrefs.lang);
  const [theme, setTheme] = useState<Theme>(initialPrefs.theme);
  const [tab, setTab] = useState<TabId>('check');
  const [toolkitSub, setToolkitSub] = useState<ToolkitSubTab>('cover');
  const [toolkitKey, setToolkitKey] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !isOnboarded());
  const [sharedDraft, setSharedDraft] = useState<ResumeDraft | null>(() => decodeShareDraftFromHash());

  const [draft, setDraft] = useState<ResumeDraft>(() => loadDraft());
  const [templates] = useState<TemplateConfig[]>(() => loadTemplates());
  const [versions, setVersions] = useState<SavedVersion[]>(() => loadVersions());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [jdText, setJdText] = useState('');
  const [report, setReport] = useState<ATSReport | null>(null);

  const t = getCopy(lang);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    html.classList.toggle('dark', theme === 'dark');
    savePrefs({ lang, theme });
  }, [lang, theme]);

  useEffect(() => {
    const onHash = () => setSharedDraft(decodeShareDraftFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleDraftChange = (next: ResumeDraft) => {
    setDraft(next);
    saveDraft(next);
  };

  const handleReportChange = (next: ATSReport | null, recordHistory = false) => {
    setReport(next);
    if (next && recordHistory) {
      const cat = (id: string) => next.categories.find(c => c.id === id)?.score ?? 0;
      const entry: HistoryEntry = {
        id: randomId(),
        fileName: next.extraction.fileName,
        score: next.totalScore,
        parseability: cat('parseability'),
        keywordScore: cat('keywords'),
        structureScore: cat('structure'),
        experienceScore: cat('experience'),
        formattingScore: cat('formatting'),
        deductionCount: next.deductions.length,
        analyzedAt: next.analyzedAt,
        rawText: next.extraction.text.slice(0, 12000),
        jdText: jdText.slice(0, 5000),
      };
      setHistory(saveHistoryEntry(entry));
    }
  };

  const handleAddKeywordToDraft = (term: string) => {
    const existing = draft.skills
      .split(/[,،]/)
      .map(s => s.trim())
      .filter(Boolean);
    if (!existing.some(s => s.toLowerCase() === term.toLowerCase())) {
      handleDraftChange({ ...draft, skills: [...existing, term].join(', ') });
    }
  };

  const handleApplyExample = (section: SectionKey, text: string) => {
    if (section === 'summary') {
      handleDraftChange({ ...draft, summary: text });
    } else if (section === 'skills') {
      handleDraftChange({ ...draft, skills: text });
    } else if (section === 'certifications') {
      handleDraftChange({ ...draft, certifications: text });
    } else if (section === 'languages') {
      handleDraftChange({ ...draft, languages: text });
    } else if (section === 'experience') {
      const exps = [...draft.experience];
      if (!exps.length) return;
      exps[0] = { ...exps[0], bullets: exps[0].bullets.trim() ? `${exps[0].bullets.trim()}\n${text}` : text };
      handleDraftChange({ ...draft, experience: exps });
    } else if (section === 'education') {
      const edus = [...draft.education];
      if (!edus.length) return;
      edus[0] = { ...edus[0], degree: text };
      handleDraftChange({ ...draft, education: edus });
    } else if (section === 'projects') {
      handleDraftChange({
        ...draft,
        projects: [
          ...draft.projects,
          { id: randomId(), name: text.split('—')[0]?.trim() || text, tech: '', link: '', description: text },
        ],
      });
    }
    setTab('build');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFullWipe = () => {
    setDraft(structuredClone(EMPTY_DRAFT));
    setVersions([]);
    setHistory([]);
    setReport(null);
    setJdText('');
  };

  const handleImportBackup = (data: { draft?: ResumeDraft; history?: HistoryEntry[] }) => {
    if (data.draft) handleDraftChange(data.draft);
    if (Array.isArray(data.history)) {
      let cur = loadHistory();
      for (const item of data.history.slice(0, 15).reverse()) {
        if (item?.id && !cur.some(x => x.id === item.id)) {
          cur = saveHistoryEntry(item);
        }
      }
      setHistory(cur);
    }
  };

  const activeShareTemplate =
    (sharedDraft && templates.find(tpl => tpl.id === sharedDraft.templateId)) || templates[0];

  return (
    <div className="relative min-h-[100svh] overflow-x-hidden flex flex-col text-slate-900 dark:text-slate-100">
      {/* Full-Site Background Photo + Measured Contrast Scrim (stays visible on 360px phone & desktop, dark & light) */}
      <div className="site-bg-layer fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
        <img
          src={workspaceBg}
          alt=""
          className="w-full h-full object-cover object-center scale-[1.01]"
        />
        <div className="site-bg-scrim absolute inset-0" />
      </div>

      {/* Top Bar (3-zone contract, <= 56px tall on mobile) */}
      <header className="app-chrome no-print sticky top-0 z-30 h-14 bg-white/80 dark:bg-[#0B0F17]/78 backdrop-blur-md border-b border-slate-200/70 dark:border-white/10">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => {
              if (sharedDraft) {
                window.history.replaceState(null, '', window.location.pathname);
                setSharedDraft(null);
              }
              setTab('check');
            }}
            className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {NAV_ITEMS.map(({ id }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (sharedDraft) {
                    window.history.replaceState(null, '', window.location.pathname);
                    setSharedDraft(null);
                  }
                  setTab(id);
                }}
                className={`text-sm font-semibold py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  !sharedDraft && tab === id
                    ? 'border-teal-700 text-teal-800 dark:border-amber-400 dark:text-amber-300'
                    : 'border-transparent text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {t.nav[id]}
              </button>
            ))}
          </nav>

          {/* Zone 3: Language + Theme compact controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang(l => (l === 'en' ? 'ar' : 'en'))}
              className="min-h-[38px] px-2.5 rounded-lg bg-white/60 dark:bg-white/10 border border-slate-300/80 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center gap-1 whitespace-nowrap"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'مصري' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme(th => (th === 'dark' ? 'light' : 'dark'))}
              className="min-h-[38px] min-w-[38px] rounded-lg bg-white/60 dark:bg-white/10 border border-slate-300/80 dark:border-white/15 text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-amber-400 flex items-center justify-center"
              aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-5 pb-24 md:pb-12">
        {sharedDraft ? (
          <ShareView
            lang={lang}
            draft={sharedDraft}
            template={activeShareTemplate}
            onExit={() => {
              window.history.replaceState(null, '', window.location.pathname);
              setSharedDraft(null);
            }}
            onCloneToBuilder={cloned => {
              handleDraftChange(structuredClone(cloned));
              window.history.replaceState(null, '', window.location.pathname);
              setSharedDraft(null);
              setTab('build');
            }}
          />
        ) : (
          <>
            {tab === 'check' && (
              <AtsCheckView
                lang={lang}
                report={report}
                jdText={jdText}
                onReportChange={handleReportChange}
                onOpenBuilderWithDraft={nextDraft => {
                  handleDraftChange(nextDraft);
                  setTab('build');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onGoToMatch={() => {
                  setTab('match');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {tab === 'match' && (
              <JobMatchView
                lang={lang}
                jdText={jdText}
                onJdChange={setJdText}
                report={report}
                draft={draft}
                onAddKeywordToDraft={handleAddKeywordToDraft}
                onGoToCheck={() => setTab('check')}
                onGoToCoverLetter={() => {
                  setToolkitSub('cover');
                  setToolkitKey(k => k + 1);
                  setTab('toolkit');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {tab === 'build' && (
              <BuilderView
                lang={lang}
                draft={draft}
                onChange={handleDraftChange}
                templates={templates}
                jdText={jdText}
                onVersionsChange={setVersions}
              />
            )}

            {tab === 'toolkit' && (
              <ToolkitView
                key={toolkitKey}
                lang={lang}
                initialSubTab={toolkitSub}
                draft={draft}
                report={report}
                jdText={jdText}
                versions={versions}
                history={history}
                onVersionsChange={setVersions}
                onHistoryChange={setHistory}
                onLoadDraft={(nextDraft, nextJd) => {
                  handleDraftChange(nextDraft);
                  if (typeof nextJd === 'string') setJdText(nextJd);
                  setTab('build');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onAddSkill={handleAddKeywordToDraft}
                onApplyExample={handleApplyExample}
              />
            )}

            {tab === 'privacy' && (
              <PrivacyView
                lang={lang}
                history={history}
                draft={draft}
                onHistoryChange={setHistory}
                onImportBackup={handleImportBackup}
                onFullWipe={handleFullWipe}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="app-chrome no-print hidden md:block border-t border-slate-200/60 dark:border-white/10 bg-white/60 dark:bg-[#0B0F17]/65 backdrop-blur-md py-4">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
          <span>CViwer — {lang === 'ar' ? 'فحص وبناء السي في بمعايير ATS' : 'ATS Resume Check & Builder'}</span>
          <span>{lang === 'ar' ? 'كل البيانات بتتحفظ محليًا على جهازك فقط · مفيش لوحة أدمن' : 'All processing runs locally in your browser · No login wall'}</span>
        </div>
      </footer>

      {/* Mobile Bottom Nav (44px+ touch targets, 60px tall <= 15% of mobile viewport) */}
      <nav
        className="app-chrome no-print md:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-t border-slate-200/70 dark:border-white/10 grid grid-cols-5"
        aria-label="Mobile Navigation"
      >
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const active = !sharedDraft && tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (sharedDraft) {
                  window.history.replaceState(null, '', window.location.pathname);
                  setSharedDraft(null);
                }
                setTab(id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-bold transition-colors ${
                active
                  ? 'text-teal-700 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[66px]">{t.nav[id]}</span>
            </button>
          );
        })}
      </nav>

      {/* First-time 3-step Onboarding */}
      {showOnboarding && !sharedDraft && (
        <OnboardingModal
          lang={lang}
          onComplete={() => {
            markOnboarded();
            setShowOnboarding(false);
          }}
        />
      )}
    </div>
  );
};
export default App;
