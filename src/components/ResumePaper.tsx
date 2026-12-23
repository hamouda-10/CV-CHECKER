import React from 'react';
import type { ResumeDraft, SectionKey, TemplateConfig } from '../types';

interface ResumePaperProps {
  draft: ResumeDraft;
  template: TemplateConfig;
}

const HEADINGS: Record<SectionKey, { en: string; ar: string }> = {
  summary: { en: 'Summary', ar: 'الملخص المهني' },
  experience: { en: 'Work Experience', ar: 'الخبرة العملية' },
  education: { en: 'Education', ar: 'التعليم' },
  skills: { en: 'Skills', ar: 'المهارات' },
  projects: { en: 'Projects', ar: 'المشاريع' },
  certifications: { en: 'Certifications', ar: 'الشهادات' },
  languages: { en: 'Languages', ar: 'اللغات' },
};

function cleanBullets(raw: string): string[] {
  return String(raw || '')
    .split(/\r?\n/)
    .map(l => l.replace(/^[\s\-•*▪●▸►]+/, '').trim())
    .filter(Boolean);
}

function splitList(raw: string): string[] {
  return String(raw || '')
    .split(/[,،]/)
    .map(s => s.trim())
    .filter(Boolean);
}

export const ResumePaper: React.FC<ResumePaperProps> = ({ draft, template }) => {
  const isRtl = draft.dir === 'rtl';
  const accent = draft.accent || template.accent || '#0F766E';
  const fontFamily =
    isRtl
      ? "'Cairo', 'Arial', sans-serif"
      : template.fontStyle === 'serif'
      ? "Georgia, 'Times New Roman', serif"
      : "'Plus Jakarta Sans', 'Calibri', 'Arial', sans-serif";

  const contactItems = [draft.email, draft.phone, draft.location, draft.linkedin, draft.github]
    .map(s => s.trim())
    .filter(Boolean);

  const headingStyle: React.CSSProperties =
    template.sectionRule === 'minimal'
      ? { color: '#111827', borderBottom: 'none', fontWeight: 800, marginBottom: '6px' }
      : template.sectionRule === 'caps'
      ? {
          color: accent,
          borderBottom: `1.5px solid ${accent}`,
          paddingBottom: '4px',
          letterSpacing: isRtl ? '0' : '0.06em',
          textTransform: isRtl ? 'none' : 'uppercase',
          marginBottom: '8px',
        }
      : {
          color: accent,
          borderBottom: '1px solid #cbd5e1',
          paddingBottom: '4px',
          marginBottom: '8px',
        };

  const renderSection = (key: SectionKey) => {
    const label = isRtl ? HEADINGS[key].ar : HEADINGS[key].en;

    if (key === 'summary' && draft.summary.trim()) {
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <p className="text-[0.95em] text-slate-800 whitespace-pre-line">{draft.summary.trim()}</p>
        </section>
      );
    }

    if (key === 'experience') {
      const items = draft.experience.filter(e => e.title || e.company || e.bullets);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <div className="space-y-3">
            {items.map(exp => {
              const dates = [exp.startDate, exp.endDate].filter(Boolean).join(' - ');
              const bullets = cleanBullets(exp.bullets);
              return (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <div>
                      <strong className="font-bold text-slate-900">{exp.title || (isRtl ? 'المسمى الوظيفي' : 'Job Title')}</strong>
                      {exp.company && <span className="text-slate-600"> — {exp.company}</span>}
                      {exp.location && <span className="text-slate-500 text-[0.9em]"> · {exp.location}</span>}
                    </div>
                    {dates && <span className="text-[0.86em] text-slate-600 tnum">{dates}</span>}
                  </div>
                  {bullets.length > 0 && (
                    <ul className="mt-1 list-disc ps-5 space-y-0.5 text-[0.94em] text-slate-800">
                      {bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (key === 'education') {
      const items = draft.education.filter(e => e.degree || e.school);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <div className="space-y-1.5">
            {items.map(edu => {
              const dates = [edu.startDate, edu.endDate].filter(Boolean).join(' - ');
              return (
                <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <div>
                    <strong className="font-bold text-slate-900">{edu.degree}</strong>
                    {edu.school && <span className="text-slate-600"> — {edu.school}</span>}
                    {edu.gpa && <span className="text-slate-500 text-[0.9em]"> ({isRtl ? 'المعدل' : 'GPA'}: {edu.gpa})</span>}
                  </div>
                  {dates && <span className="text-[0.86em] text-slate-600 tnum">{dates}</span>}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (key === 'skills') {
      const items = splitList(draft.skills);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <p className="text-[0.94em] text-slate-800">{items.join(' · ')}</p>
        </section>
      );
    }

    if (key === 'projects') {
      const items = draft.projects.filter(p => p.name || p.description);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <div className="space-y-2">
            {items.map(p => (
              <div key={p.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <strong className="font-bold text-slate-900">{p.name}</strong>
                  {p.tech && <span className="text-[0.85em] text-slate-500">{p.tech}</span>}
                </div>
                {p.description && <p className="text-[0.93em] text-slate-800">{p.description}</p>}
                {p.link && <p className="text-[0.84em] text-slate-500" dir="ltr">{p.link}</p>}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'certifications') {
      const items = cleanBullets(draft.certifications);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <ul className="list-disc ps-5 space-y-0.5 text-[0.94em] text-slate-800">
            {items.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === 'languages') {
      const items = splitList(draft.languages);
      if (!items.length) return null;
      return (
        <section key={key} className="mt-4">
          <h2 className="text-[13px] font-bold" style={headingStyle}>{label}</h2>
          <p className="text-[0.94em] text-slate-800">{items.join(' · ')}</p>
        </section>
      );
    }

    return null;
  };

  return (
    <article
      className="cv-paper"
      dir={draft.dir}
      style={{ fontFamily, fontSize: `${draft.fontSize || 11}pt` }}
    >
      <header
        className={`pb-3 ${template.headerAlign === 'center' ? 'text-center' : 'text-start'}`}
        style={{ borderBottom: `2px solid ${accent}` }}
      >
        <h1 className="text-[22pt] font-extrabold leading-tight text-slate-950 m-0">
          {draft.fullName.trim() || (isRtl ? 'الاسم الكامل' : 'Full Name')}
        </h1>
        {draft.headline.trim() && (
          <div className="text-[1.05em] font-semibold mt-0.5" style={{ color: accent }}>
            {draft.headline.trim()}
          </div>
        )}
        {contactItems.length > 0 && (
          <div className="text-[0.86em] text-slate-600 mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5" style={{ justifyContent: template.headerAlign === 'center' ? 'center' : 'flex-start' }}>
            {contactItems.map((item, i) => (
              <span key={i} className="inline-flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                <span dir={/@|\+|linkedin|github/i.test(item) ? 'ltr' : undefined}>{item}</span>
              </span>
            ))}
          </div>
        )}
      </header>

      {draft.sectionOrder.map(renderSection)}
    </article>
  );
};
