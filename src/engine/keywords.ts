import type { KeywordMatchResult, MissingKeywordAdvice } from '../types';
import { normForMatch } from '../utils/helpers';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'you', 'your', 'our', 'will', 'have', 'has',
  'had', 'not', 'but', 'they', 'their', 'them', 'who', 'what', 'when', 'where', 'which', 'while', 'into', 'than', 'then',
  'also', 'such', 'can', 'may', 'should', 'must', 'about', 'over', 'under', 'more', 'most', 'other', 'its', 'it', 'as',
  'at', 'by', 'be', 'or', 'of', 'to', 'in', 'on', 'a', 'an', 'is', 'we', 'us', 'all', 'any', 'if', 'so', 'do', 'does',
  'strong', 'good', 'great', 'experience', 'years', 'year', 'work', 'working', 'team', 'company', 'role', 'position',
  'job', 'ability', 'skills', 'skill', 'knowledge', 'understanding', 'responsibilities', 'requirements', 'required',
  'preferred', 'plus', 'bonus', 'nice', 'looking', 'join', 'using', 'including', 'related', 'field', 'degree', 'bachelor',
  'master', 'least', 'etc', 'build', 'building', 'modern', 'proficiency', 'proficient', 'solid', 'deep', 'proven',
  'track', 'record', 'fast', 'paced', 'environment', 'across', 'multiple', 'web', 'new', 'high', 'quality', 'best',
  'practices', 'help', 'drive', 'ensure', 'developing', 'develop', 'designing', 'create', 'creating', 'senior', 'junior',
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي', 'أو', 'ثم', 'كما', 'قد', 'لا', 'ما',
  'أن', 'ان', 'إن', 'كان', 'يكون', 'كل', 'بين', 'خلال', 'حتى', 'بعد', 'قبل', 'عند', 'نحن', 'أنت', 'هو', 'هي', 'هم',
  'مطلوب', 'خبرة', 'سنوات', 'سنة', 'مهارات', 'فريق', 'شركة', 'عمل', 'العمل', 'قوية', 'ممتازة', 'جيدة', 'أقل', 'بشكل',
]);

const KNOWN_TOOLS = new Set([
  'react', 'next.js', 'nextjs', 'vue', 'angular', 'svelte', 'node.js', 'nodejs', 'express', 'nestjs', 'django', 'flask',
  'laravel', 'spring', 'docker', 'kubernetes', 'k8s', 'aws', 'azure', 'gcp', 'terraform', 'ansible', 'jenkins', 'git',
  'github', 'gitlab', 'vite', 'webpack', 'jest', 'cypress', 'playwright', 'selenium', 'postman', 'jira', 'figma',
  'sketch', 'power bi', 'tableau', 'excel', 'pandas', 'numpy', 'airflow', 'spark', 'redis', 'postgresql', 'postgres',
  'mysql', 'mongodb', 'graphql', 'tailwind', 'redux', 'sass', 'linux', 'nginx', 'firebase', 'supabase', 'hubspot',
  'salesforce', 'sap', 'oracle', 'odoo', 'quickbooks', 'ga4', 'google analytics', 'flutter', 'swiftui', 'kotlin',
]);

const KNOWN_SKILLS = new Set([
  'javascript', 'typescript', 'python', 'java', 'c#', 'php', 'go', 'sql', 'html', 'css', 'dart', 'swift', 'rest',
  'rest api', 'apis', 'ci/cd', 'testing', 'unit testing', 'automation', 'accessibility', 'a11y', 'wcag', 'responsive',
  'rtl', 'seo', 'performance', 'authentication', 'microservices', 'etl', 'data modeling', 'visualization', 'statistics',
  'a/b testing', 'machine learning', 'kpis', 'okrs', 'agile', 'scrum', 'roadmap', 'wireframing', 'prototyping',
  'design system', 'ifrs', 'gaap', 'budgeting', 'forecasting', 'recruitment', 'talent acquisition', 'onboarding', 'ats',
  'communication', 'leadership', 'mentoring', 'problem solving', 'state management',
]);

const SYNONYMS: Record<string, string[]> = {
  javascript: ['javascript', 'js', 'es6'],
  typescript: ['typescript', 'ts'],
  react: ['react', 'reactjs', 'react.js'],
  'next.js': ['next.js', 'nextjs'],
  'node.js': ['node.js', 'nodejs', 'node'],
  postgresql: ['postgresql', 'postgres'],
  'rest api': ['rest api', 'restful', 'rest'],
  'ci/cd': ['ci/cd', 'cicd', 'continuous integration'],
  accessibility: ['accessibility', 'a11y', 'wcag', 'اتاحة الوصول'],
  responsive: ['responsive', 'mobile-first', 'متجاوب'],
  performance: ['performance', 'web vitals', 'اداء'],
  testing: ['testing', 'unit test', 'automated test', 'اختبارات'],
  'power bi': ['power bi', 'powerbi'],
  'machine learning': ['machine learning', 'ml', 'تعلم الالة'],
};

function classifyTerm(term: string): 'skill' | 'tool' | 'keyword' {
  const low = term.toLowerCase();
  if (KNOWN_TOOLS.has(low)) return 'tool';
  if (KNOWN_SKILLS.has(low)) return 'skill';
  return 'keyword';
}

function countInText(normCv: string, term: string): number {
  const low = term.toLowerCase();
  const variants = SYNONYMS[low] || [normForMatch(low)];
  let total = 0;
  for (const v of variants) {
    const nv = normForMatch(v);
    if (!nv) continue;
    const esc = nv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = nv.length <= 3
      ? new RegExp(`(?:^|[^\\u0621-\\u064Aa-z0-9])${esc}(?:$|[^\\u0621-\\u064Aa-z0-9])`, 'g')
      : new RegExp(esc, 'g');
    const m = normCv.match(re);
    if (m) total += m.length;
  }
  return total;
}

function buildAdvice(term: string, kind: 'skill' | 'tool' | 'keyword', importance: 'required' | 'preferred'): MissingKeywordAdvice {
  const whereToAdd =
    kind === 'tool'
      ? 'Skills section + 1 Work Experience bullet mentioning the outcome'
      : kind === 'skill'
      ? 'Summary (if core to your role) + 1 quantified Work Experience bullet'
      : 'Work Experience bullets where this responsibility actually applied';

  const suggestedBulletEn =
    kind === 'tool'
      ? `Implemented ${term} in production workflows, reducing turnaround time by [X]% across [N] projects.`
      : kind === 'skill'
      ? `Applied ${term} to deliver [feature/initiative], improving [metric] by [X]% over [timeframe].`
      : `Delivered ${term} initiatives in collaboration with [team size] stakeholders, achieving [measurable result].`;

  const suggestedBulletAr =
    kind === 'tool'
      ? `استخدمت ${term} في الشغل الفعلي، وده قلّل وقت التنفيذ بنسبة [X]% على [N] مشروع.`
      : kind === 'skill'
      ? `طبّقت ${term} في تنفيذ [الميزة/المهمة]، وحسّنت [المؤشر] بنسبة [X]% خلال [المدة].`
      : `نفّذت مهام متعلقة بـ ${term} مع فريق مكوّن من [N] أفراد وحققت [نتيجة بالأرقام].`;

  return { term, kind, importance, whereToAdd, suggestedBulletEn, suggestedBulletAr };
}

export function matchJobDescription(cvText: string, jdText: string): KeywordMatchResult {
  const cleanJd = String(jdText || '').trim();
  if (!cleanJd) {
    return { matchPercent: 0, matched: [], weak: [], missing: [], totalExtracted: 0 };
  }

  const normCv = ' ' + normForMatch(cvText).replace(/[^\u0621-\u064Aa-z0-9+#./\-\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const normJd = normForMatch(cleanJd);

  const candidates = new Map<string, { display: string; score: number; importance: 'required' | 'preferred' }>();

  const PRETTY_NAMES: Record<string, string> = {
    'ci/cd': 'CI/CD',
    'rest api': 'REST API',
    'next.js': 'Next.js',
    'node.js': 'Node.js',
    'power bi': 'Power BI',
    'a/b testing': 'A/B Testing',
    'kpis': 'KPIs',
    'okrs': 'OKRs',
    'css': 'CSS',
    'html': 'HTML',
    'sql': 'SQL',
    'wcag': 'WCAG',
    'rtl': 'RTL',
    'aws': 'AWS',
    'gcp': 'GCP',
    'etl': 'ETL',
    'seo': 'SEO',
    'ats': 'ATS',
    'a11y': 'A11y',
    'apis': 'APIs',
  };

  // 1. Check multi-word known skills/tools first so phrases like "REST API", "Power BI", "Next.js", "CI/CD" stay intact
  const phraseBank = [...KNOWN_TOOLS, ...KNOWN_SKILLS].filter(p => p.includes(' ') || p.includes('/') || p.includes('.'));
  for (const phrase of phraseBank) {
    const np = normForMatch(phrase);
    if (normJd.includes(np)) {
      const display = PRETTY_NAMES[np] || phrase
        .split(' ')
        .map(w => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
        .join(' ');
      candidates.set(np, { display, score: 5, importance: 'required' });
    }
  }

  // 2. Scan lines for tokens + priority markers
  const jdLines = cleanJd.split(/\r?\n/);
  let currentImp: 'required' | 'preferred' = 'required';
  for (const line of jdLines) {
    if (/preferred|nice to have|bonus|plus|يفضل|ميزة/i.test(line)) currentImp = 'preferred';
    else if (/required|must|requirements|مطلوب|أساسي|متطلبات/i.test(line)) currentImp = 'required';

    const tokens = line
      .replace(/[^\u0621-\u064Aa-zA-Z0-9+#./\-\s]/g, ' ')
      .split(/\s+/)
      .map(t => t.replace(/^[-./]+|[-./]+$/g, '').trim())
      .filter(t => t.length >= 2 && !/^\d+$/.test(t) && !STOP_WORDS.has(normForMatch(t)));

    for (const tok of tokens) {
      const low = normForMatch(tok);
      if (low.length <= 2 && !['go', 'qa', 'ui', 'ux', 'bi', 'ai', 'ml', 'c#'].includes(low)) continue;
      if (KNOWN_TOOLS.has(low) || KNOWN_SKILLS.has(low)) {
        const existing = candidates.get(low);
        candidates.set(low, {
          display: existing?.display || tok,
          score: (existing?.score || 3) + 2,
          importance: currentImp,
        });
      } else if (tok.length >= 4 && !candidates.has(low)) {
        candidates.set(low, { display: tok, score: 1, importance: currentImp });
      } else if (candidates.has(low)) {
        const prev = candidates.get(low)!;
        prev.score += 1;
      }
    }
  }

  const ranked = [...candidates.entries()]
    .filter(([, v]) => v.score >= 2 || KNOWN_TOOLS.has(normForMatch(v.display)) || KNOWN_SKILLS.has(normForMatch(v.display)))
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 26);

  const matched: KeywordMatchResult['matched'] = [];
  const weak: KeywordMatchResult['weak'] = [];
  const missing: MissingKeywordAdvice[] = [];

  for (const [, item] of ranked) {
    const kind = classifyTerm(item.display);
    const cnt = countInText(normCv, item.display);
    const normTerm = normForMatch(item.display);
    const exactMatch = normCv.includes(normTerm);

    if (cnt >= 1 && exactMatch) {
      matched.push({
        term: item.display,
        kind,
        countInCv: cnt,
        reason:
          cnt >= 2
            ? `Found ${cnt} times in your resume using exact wording.`
            : `Matched once using exact wording — consider backing it with a metric if core to the job.`,
      });
    } else if (cnt >= 1 && !exactMatch) {
      weak.push({
        term: item.display,
        kind,
        reason: `Only matched via synonym or abbreviation rather than the exact phrase "${item.display}" used in the posting.`,
        fix: `Include the exact phrase "${item.display}" once inside your Skills section or a real Work Experience bullet.`,
      });
    } else {
      const advice = buildAdvice(item.display, kind, item.importance);
      missing.push({
        ...advice,
        reason:
          item.importance === 'required'
            ? `Listed as a required ${kind} in the job posting, but absent from your extracted resume text.`
            : `Mentioned as a preferred ${kind} in the job posting and not found in your resume text.`,
      });
    }
  }

  const total = ranked.length;
  const weightedHits = matched.length + weak.length * 0.6;
  const matchPercent = total ? Math.round((weightedHits / total) * 100) : 0;

  return { matchPercent, matched, weak, missing, totalExtracted: total };
}
