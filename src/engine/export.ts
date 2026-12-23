import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { ResumeDraft, SectionKey } from '../types';
import { formatCleanFilename, downloadBlob, downloadText } from '../utils/helpers';

const HEADING_MAP: Record<SectionKey, { en: string; ar: string }> = {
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

function splitItems(raw: string): string[] {
  return String(raw || '')
    .split(/[,،]/)
    .map(s => s.trim())
    .filter(Boolean);
}

export function draftToPlainText(draft: ResumeDraft): string {
  const isRtl = draft.dir === 'rtl';
  const lines: string[] = [];

  if (draft.fullName) lines.push(draft.fullName.trim());
  if (draft.headline) lines.push(draft.headline.trim());

  const contact = [draft.email, draft.phone, draft.location, draft.linkedin, draft.github]
    .map(s => String(s || '').trim())
    .filter(Boolean)
    .join(' | ');
  if (contact) lines.push(contact);
  lines.push('');

  for (const key of draft.sectionOrder) {
    const heading = isRtl ? HEADING_MAP[key].ar : HEADING_MAP[key].en;
    if (key === 'summary' && draft.summary.trim()) {
      lines.push(heading, draft.summary.trim(), '');
    } else if (key === 'experience') {
      const items = draft.experience.filter(e => e.title || e.company || e.bullets);
      if (!items.length) continue;
      lines.push(heading);
      for (const e of items) {
        const dates = [e.startDate, e.endDate].filter(Boolean).join(' - ');
        const header = [e.title, e.company, e.location, dates].filter(Boolean).join(' | ');
        if (header) lines.push(header);
        for (const b of cleanBullets(e.bullets)) lines.push(`• ${b}`);
        lines.push('');
      }
    } else if (key === 'education') {
      const items = draft.education.filter(e => e.degree || e.school);
      if (!items.length) continue;
      lines.push(heading);
      for (const e of items) {
        const dates = [e.startDate, e.endDate].filter(Boolean).join(' - ');
        lines.push([e.degree, e.school, dates, e.gpa ? `GPA: ${e.gpa}` : ''].filter(Boolean).join(' | '));
      }
      lines.push('');
    } else if (key === 'skills') {
      const items = splitItems(draft.skills);
      if (!items.length) continue;
      lines.push(heading, items.join(', '), '');
    } else if (key === 'projects') {
      const items = draft.projects.filter(p => p.name || p.description);
      if (!items.length) continue;
      lines.push(heading);
      for (const p of items) {
        lines.push(`• ${[p.name, p.tech, p.link].filter(Boolean).join(' — ')}${p.description ? ': ' + p.description : ''}`);
      }
      lines.push('');
    } else if (key === 'certifications') {
      const items = cleanBullets(draft.certifications);
      if (!items.length) continue;
      lines.push(heading, ...items.map(c => `• ${c}`), '');
    } else if (key === 'languages') {
      const items = splitItems(draft.languages);
      if (!items.length) continue;
      lines.push(heading, items.join(', '), '');
    }
  }

  return lines.join('\n').trim();
}

/**
 * Generates a genuinely ATS-safe, single-column DOCX document:
 * - Zero tables, zero columns, zero text boxes, zero images, zero headers/footers
 * - Standard font (Arial / Calibri)
 * - Native OOXML bidirectional (RTL) runs & paragraphs for Arabic resumes
 */
export async function buildDocxDocument(draft: ResumeDraft): Promise<Document> {
  const isRtl = draft.dir === 'rtl';
  const font = 'Arial';
  const accentHex = (draft.accent || '#0F766E').replace('#', '');
  const baseSize = Math.round((draft.fontSize || 11) * 2); // half-points
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const makeRun = (text: string, opts: { bold?: boolean; size?: number; color?: string } = {}) =>
    new TextRun({
      text,
      font,
      bold: opts.bold ?? false,
      size: opts.size ?? baseSize,
      color: opts.color ?? '111827',
      rightToLeft: isRtl,
    });

  const makeHeading = (key: SectionKey) =>
    new Paragraph({
      bidirectional: isRtl,
      alignment: align,
      spacing: { before: 220, after: 80 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex, space: 3 },
      },
      children: [
        makeRun(isRtl ? HEADING_MAP[key].ar : HEADING_MAP[key].en, {
          bold: true,
          size: baseSize + 3,
          color: accentHex,
        }),
      ],
    });

  const children: Paragraph[] = [];

  // Name & Headline directly inside main body (NOT in OOXML header!)
  if (draft.fullName.trim()) {
    children.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: draft.templateId === 'classic-ats' ? AlignmentType.CENTER : align,
        spacing: { after: 40 },
        children: [makeRun(draft.fullName.trim(), { bold: true, size: baseSize + 14, color: '0F172A' })],
      })
    );
  }
  if (draft.headline.trim()) {
    children.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: draft.templateId === 'classic-ats' ? AlignmentType.CENTER : align,
        spacing: { after: 60 },
        children: [makeRun(draft.headline.trim(), { bold: true, size: baseSize + 2, color: accentHex })],
      })
    );
  }

  const contact = [draft.email, draft.phone, draft.location, draft.linkedin, draft.github]
    .map(s => String(s || '').trim())
    .filter(Boolean)
    .join('  |  ');
  if (contact) {
    children.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: draft.templateId === 'classic-ats' ? AlignmentType.CENTER : align,
        spacing: { after: 140 },
        children: [makeRun(contact, { size: Math.max(18, baseSize - 2), color: '374151' })],
      })
    );
  }

  for (const key of draft.sectionOrder) {
    if (key === 'summary' && draft.summary.trim()) {
      children.push(makeHeading('summary'));
      children.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: align,
          spacing: { after: 80 },
          children: [makeRun(draft.summary.trim())],
        })
      );
    } else if (key === 'experience') {
      const items = draft.experience.filter(e => e.title || e.company || e.bullets);
      if (!items.length) continue;
      children.push(makeHeading('experience'));
      for (const e of items) {
        const dates = [e.startDate, e.endDate].filter(Boolean).join(' - ');
        const line = [e.title, e.company, e.location, dates].filter(Boolean).join(' | ');
        if (line) {
          children.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: align,
              spacing: { before: 100, after: 40 },
              children: [makeRun(line, { bold: true })],
            })
          );
        }
        for (const b of cleanBullets(e.bullets)) {
          children.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: align,
              spacing: { after: 35 },
              indent: isRtl ? { right: 260 } : { left: 260 },
              children: [makeRun(`• ${b}`)],
            })
          );
        }
      }
    } else if (key === 'education') {
      const items = draft.education.filter(e => e.degree || e.school);
      if (!items.length) continue;
      children.push(makeHeading('education'));
      for (const e of items) {
        const dates = [e.startDate, e.endDate].filter(Boolean).join(' - ');
        const line = [e.degree, e.school, dates, e.gpa ? `GPA: ${e.gpa}` : ''].filter(Boolean).join(' | ');
        children.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: align,
            spacing: { after: 50 },
            children: [makeRun(line)],
          })
        );
      }
    } else if (key === 'skills') {
      const items = splitItems(draft.skills);
      if (!items.length) continue;
      children.push(makeHeading('skills'));
      children.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: align,
          spacing: { after: 60 },
          children: [makeRun(items.join(', '))],
        })
      );
    } else if (key === 'projects') {
      const items = draft.projects.filter(p => p.name || p.description);
      if (!items.length) continue;
      children.push(makeHeading('projects'));
      for (const p of items) {
        const line = `${[p.name, p.tech, p.link].filter(Boolean).join(' — ')}${p.description ? ': ' + p.description : ''}`;
        children.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: align,
            spacing: { after: 45 },
            indent: isRtl ? { right: 240 } : { left: 240 },
            children: [makeRun(`• ${line}`)],
          })
        );
      }
    } else if (key === 'certifications') {
      const items = cleanBullets(draft.certifications);
      if (!items.length) continue;
      children.push(makeHeading('certifications'));
      for (const c of items) {
        children.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: align,
            spacing: { after: 40 },
            indent: isRtl ? { right: 240 } : { left: 240 },
            children: [makeRun(`• ${c}`)],
          })
        );
      }
    } else if (key === 'languages') {
      const items = splitItems(draft.languages);
      if (!items.length) continue;
      children.push(makeHeading('languages'));
      children.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: align,
          spacing: { after: 40 },
          children: [makeRun(items.join(', '))],
        })
      );
    }
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 820, right: 820 },
          },
        },
        children,
      },
    ],
  });
}

export async function exportDocx(draft: ResumeDraft): Promise<string> {
  const doc = await buildDocxDocument(draft);
  const blob = await Packer.toBlob(doc);
  const filename = formatCleanFilename(draft.fullName, 'docx');
  downloadBlob(blob, filename);
  return filename;
}

export async function exportDocxBuffer(draft: ResumeDraft): Promise<Uint8Array> {
  const doc = await buildDocxDocument(draft);
  const buf = await Packer.toArrayBuffer(doc);
  return new Uint8Array(buf);
}

export function exportTxt(draft: ResumeDraft): string {
  const filename = formatCleanFilename(draft.fullName, 'txt');
  downloadText(draftToPlainText(draft), filename, 'text/plain;charset=utf-8');
  return filename;
}

/**
 * Prints a clean vector text-based PDF (100% selectable, properly shaped Arabic RTL ligatures).
 * Sets document.title temporarily so the OS save dialog proposes Firstname-Lastname-CV.pdf.
 */
export function exportTextPdf(draft: ResumeDraft): string {
  const filename = formatCleanFilename(draft.fullName, 'pdf');
  const prevTitle = document.title;
  document.title = filename.replace(/\.pdf$/i, '');
  document.body.classList.add('printing-cv');

  const cleanup = () => {
    document.body.classList.remove('printing-cv');
    document.title = prevTitle;
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1200);
  }, 60);
  return filename;
}
