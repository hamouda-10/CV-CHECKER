import type { ExtractionResult, ParsedCV, ParsedEducation, ParsedExperience, SectionKey } from '../types';
import { normalizeArabic } from '../utils/helpers';

const STANDARD_HEADERS: Record<SectionKey, string[]> = {
  summary: ['summary', 'professional summary', 'executive summary', 'profile', 'objective', 'about', 'الملخص', 'الملخص المهني', 'ملخص', 'نبذة', 'نبذة عني', 'الهدف الوظيفي'],
  experience: ['work experience', 'experience', 'professional experience', 'employment', 'employment history', 'الخبرة', 'الخبرات', 'الخبرة العملية', 'التاريخ الوظيفي'],
  education: ['education', 'academic background', 'qualifications', 'التعليم', 'المؤهل', 'المؤهلات العلمية', 'الدراسة'],
  skills: ['skills', 'technical skills', 'core skills', 'key skills', 'technologies', 'المهارات', 'المهارات التقنية', 'مهارات'],
  projects: ['projects', 'key projects', 'selected projects', 'المشاريع', 'أبرز المشاريع'],
  certifications: ['certifications', 'certificates', 'licenses', 'courses', 'training', 'الشهادات', 'الشهادات المهنية', 'الدورات', 'الدورات التدريبية'],
  languages: ['languages', 'language skills', 'اللغات'],
};

const NON_STANDARD_ALIASES: Array<{ re: RegExp; suggested: string }> = [
  { re: /^(my story|about me|who i am|bio|رحلتي|حكايتي|مين أنا|تعريف عني|كلمتين عني)$/i, suggested: 'Summary' },
  { re: /^(career journey|where i worked|gig history|work stuff|مسيرتي|شغلي|رحلة عملي|أماكن عملت بها)$/i, suggested: 'Work Experience' },
  { re: /^(superpowers|toolbox|arsenal|what i know|tech stack|قدراتي|أسلحتي|اللي بعرفه)$/i, suggested: 'Skills' },
  { re: /^(schooling|studies|learning|my studies|دراستي|الشهادة)$/i, suggested: 'Education' },
  { re: /^(cool stuff|side projects|things i built|أعمالي|حاجات بنيتها)$/i, suggested: 'Projects' },
];

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]{2,}/;
const PHONE_CANDIDATE_RE = /(?:\+|00)?\d[\d\s().-]{7,18}\d/g;
const LINK_RE = /(https?:\/\/[^\s,;|]+|www\.[^\s,;|]+|linkedin\.com\/[^\s,;|]+|github\.com\/[^\s,;|]+|gitlab\.com\/[^\s,;|]+)/gi;

function extractPhone(text: string): string {
  const hits = text.match(PHONE_CANDIDATE_RE) || [];
  for (const h of hits) {
    const trimmed = h.trim();
    if (/^(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}$/.test(trimmed)) continue;
    const digits = trimmed.replace(/\D/g, '');
    if (trimmed.startsWith('+') || trimmed.startsWith('00') ? digits.length >= 9 : digits.length >= 10) {
      return trimmed;
    }
  }
  return '';
}

const DATE_MMYYYY = /\b(?:0?[1-9]|1[0-2])[\/-](?:19|20)\d{2}\b/;
const DATE_MONYYYY = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)[a-z]*\s*,?\s*(?:19|20)\d{2}\b/i;
const DATE_YEAR_ONLY = /\b(?:19|20)\d{2}\b/;
const NUMBER_RE = /(?:[0-9٠-٩]+(?:[.,][0-9٠-٩]+)?)\s*(%|٪|x|\$|k\b|m\b|egp|usd|sar|users?|clients?|hours?|days?|months?|مستخدم|عميل|ساعة|يوم|شهر|جنيه|ريال|دولار)?/i;

const ACTION_VERBS_RE = /^(led|managed|built|developed|engineered|designed|improved|reduced|increased|launched|delivered|created|implemented|optimized|architected|automated|resolved|analyzed|accelerated|mentored|migrated|deployed|coordinated|supervised|spearheaded|streamlined|بنيت|طورت|طوّرت|صممت|صمّمت|أنشأت|انشأت|نفذت|نفّذت|حسنت|حسّنت|خفضت|خفّضت|رفعت|زدت|سرعت|سرّعت|قللت|قلّلت|أتمتت|اتمتت|قدت|أدرت|ادرت|أشرفت|دربت|درّبت|حللت|حلّلت|أطلقت|اطلقت|ربطت|دمجت|هاجرت|وثقت|وثّقت|أصلحت|اصلحت|ساهمت|أعددت|ساعدت|أنجزت|حولت|حوّلت|بناء)(?=\s|$|[،,.:;])/i;

function matchStandardHeader(line: string): SectionKey | null {
  const cleaned = line
    .replace(/^[\d.\s•\-–—■◆▸►▪●|:]+/, '')
    .replace(/[:•\-–—_|/]+$/g, '')
    .trim();
  if (!cleaned || cleaned.length > 38 || cleaned.split(/\s+/).length > 4) return null;
  const norm = normalizeArabic(cleaned.toLowerCase());
  for (const [key, variants] of Object.entries(STANDARD_HEADERS) as Array<[SectionKey, string[]]>) {
    if (variants.some(v => norm === normalizeArabic(v.toLowerCase()))) return key;
  }
  return null;
}

function detectDateFormat(line: string): string | null {
  if (DATE_MMYYYY.test(line)) return 'MM/YYYY';
  if (DATE_MONYYYY.test(line)) return 'Mon YYYY';
  if (DATE_YEAR_ONLY.test(line)) return 'YYYY';
  return null;
}

export function parseCV(text: string, extraction?: ExtractionResult): ParsedCV {
  const rawText = String(text || '');
  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const headerText = extraction?.headerText || '';
  const bodyEmail = rawText.match(EMAIL_RE)?.[0] || '';
  const bodyPhone = extractPhone(rawText);
  const hdrEmail = headerText.match(EMAIL_RE)?.[0] || '';
  const hdrPhone = extractPhone(headerText);

  const email = bodyEmail || hdrEmail;
  const phone = bodyPhone || hdrPhone;
  const links = [...new Set((rawText.match(LINK_RE) || []).map(s => s.replace(/[).,;]+$/, '').trim()))].slice(0, 6);

  const topSix = lines.slice(0, 6).join(' ');
  const foundInBodyTop = Boolean((bodyEmail && topSix.includes(bodyEmail)) || (bodyPhone && topSix.includes(bodyPhone)));
  const foundInHeaderOnly = Boolean((hdrEmail || hdrPhone) && !bodyEmail && !bodyPhone);

  const nameCandidate = lines.slice(0, 5).find(l =>
    !EMAIL_RE.test(l) &&
    !extractPhone(l) &&
    !/linkedin|github|http|www\./i.test(l) &&
    !matchStandardHeader(l) &&
    l.length >= 2 &&
    l.length <= 45 &&
    l.split(/\s+/).length <= 5 &&
    !/\d/.test(l)
  ) || '';

  const locationCandidate = lines.slice(0, 6).find(l =>
    /(cairo|alexandria|riyadh|jeddah|dubai|abu dhabi|doha|amman|egypt|saudi|uae|remote|القاهرة|الإسكندرية|الاسكندرية|الرياض|جدة|دبي|الدوحة|عمان|مصر|السعودية|الإمارات|الامارات|عن بعد)/i.test(l)
  ) || '';
  const location = locationCandidate
    ? locationCandidate.split(/[|·•,،]/).map(p => p.trim()).find(p =>
        /(cairo|alexandria|riyadh|jeddah|dubai|abu dhabi|doha|amman|egypt|saudi|uae|remote|القاهرة|الإسكندرية|الاسكندرية|الرياض|جدة|دبي|الدوحة|عمان|مصر|السعودية|الإمارات|الامارات|عن بعد)/i.test(p)
      ) || ''
    : '';

  const sections: Record<SectionKey | 'other', string[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    other: [],
  };
  const sectionLineMap: Record<string, number> = {};
  const nonStandardHeadings: Array<{ heading: string; suggested: string; lineNumber: number }> = [];

  let current: SectionKey | 'other' = 'other';
  const expLineNumbers: number[] = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const std = matchStandardHeader(line);
    if (std) {
      current = std;
      if (!(std in sectionLineMap)) sectionLineMap[std] = lineNum;
      return;
    }
    const cleanHead = line.replace(/[:\-–—•]+$/g, '').trim();
    const ns = NON_STANDARD_ALIASES.find(a => a.re.test(cleanHead));
    if (ns) {
      nonStandardHeadings.push({ heading: cleanHead, suggested: ns.suggested, lineNumber: lineNum });
      if (ns.suggested === 'Summary') current = 'summary';
      if (ns.suggested === 'Work Experience') current = 'experience';
      if (ns.suggested === 'Skills') current = 'skills';
      if (ns.suggested === 'Education') current = 'education';
      if (ns.suggested === 'Projects') current = 'projects';
      return;
    }
    sections[current].push(line);
    if (current === 'experience') expLineNumbers.push(lineNum);
  });

  // Parse experience
  const experience: ParsedExperience[] = [];
  let curExp: ParsedExperience | null = null;
  const dateFormats = new Set<string>();

  sections.experience.forEach((line, i) => {
    const lineNum = expLineNumbers[i] || 0;
    const isBullet = /^[•\-*\u2022\u25CF\u25AA▸►◆]/.test(line);
    const fmt = detectDateFormat(line);
    if (fmt && !isBullet) dateFormats.add(fmt);

    if (!isBullet && fmt) {
      if (curExp) experience.push(curExp);
      const parts = line.split(/\s*(?:\||—|–| - | at | في )\s*/i).map(p => p.trim()).filter(Boolean);
      const dateMatch = line.match(new RegExp(`(?:${DATE_MMYYYY.source}|${DATE_MONYYYY.source}|${DATE_YEAR_ONLY.source})(?:\\s*[-–—~toإلىالى]+\\s*(?:${DATE_MMYYYY.source}|${DATE_MONYYYY.source}|${DATE_YEAR_ONLY.source}|present|current|now|الحالي|الآن|الان))?`, 'i'));
      curExp = {
        header: line,
        title: parts[0] || line,
        company: parts[1] && !/\d{4}/.test(parts[1]) ? parts[1] : '',
        dates: dateMatch ? dateMatch[0].trim() : '',
        lineNumber: lineNum,
        bullets: [],
        hasDate: true,
        dateFormat: fmt,
      };
      return;
    }

    if (isBullet) {
      if (!curExp) {
        curExp = { header: '', title: '', company: '', dates: '', lineNumber: lineNum, bullets: [], hasDate: false, dateFormat: '' };
      }
      const b = line.replace(/^[•\-*\u2022\u25CF\u25AA▸►◆]\s*/, '').trim();
      if (b) curExp.bullets.push(b);
    } else if (curExp && curExp.bullets.length === 0 && !curExp.company && line.length < 60) {
      curExp.company = line;
    } else if (curExp && line.length > 22) {
      curExp.bullets.push(line);
    } else if (!curExp && line.length > 3 && line.length < 75) {
      curExp = { header: line, title: line, company: '', dates: '', lineNumber: lineNum, bullets: [], hasDate: false, dateFormat: '' };
    }
  });
  if (curExp) experience.push(curExp);

  // Also scan education dates for consistency check
  const education: ParsedEducation[] = sections.education.map((line, i) => {
    const fmt = detectDateFormat(line);
    if (fmt) dateFormats.add(fmt);
    return {
      line,
      lineNumber: (sectionLineMap.education || 0) + i + 1,
      hasDate: Boolean(fmt),
    };
  });

  const skillsSet = new Set<string>();
  for (const sLine of sections.skills) {
    sLine
      .replace(/^[^:：]{2,20}[:：]\s*/, '')
      .split(/[,،|•·;؛\/]/)
      .map(s => s.trim())
      .filter(s => s.length > 1 && s.length < 40)
      .forEach(s => skillsSet.add(s));
  }

  const languages: string[] = [];
  for (const lLine of sections.languages) {
    lLine
      .split(/[,،|•·]/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(s => languages.push(s));
  }

  const allBullets = experience.flatMap(e => e.bullets);
  const quantifiedBulletCount = allBullets.filter(b => NUMBER_RE.test(b)).length;
  const actionVerbBulletCount = allBullets.filter(b => ACTION_VERBS_RE.test(b.trim())).length;

  const requiredKeys: SectionKey[] = ['summary', 'experience', 'education', 'skills'];
  const missingSections = requiredKeys.filter(k => sections[k].length === 0);

  const arabicChars = (rawText.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (rawText.match(/[a-zA-Z]/g) || []).length;
  const arabicRatio = arabicChars + latinChars ? Math.round((arabicChars / (arabicChars + latinChars)) * 100) : 0;

  return {
    rawText,
    lines,
    contact: {
      name: nameCandidate,
      email,
      phone,
      location,
      links,
      foundInHeaderOnly,
      foundInBodyTop,
    },
    summary: sections.summary.join(' ').trim(),
    experience,
    education,
    skills: [...skillsSet].slice(0, 80),
    projects: sections.projects,
    certifications: sections.certifications,
    languages,
    sectionLineMap,
    nonStandardHeadings,
    missingSections,
    wordCount: rawText.split(/\s+/).filter(Boolean).length,
    bulletCount: allBullets.length,
    quantifiedBulletCount,
    actionVerbBulletCount,
    arabicRatio,
    hasDates: dateFormats.size > 0,
    dateFormatsUsed: [...dateFormats],
    dateInconsistency: dateFormats.size > 1,
  };
}
