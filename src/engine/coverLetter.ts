import type { Lang, ResumeDraft } from '../types';
import { draftToPlainText } from './export';
import { matchJobDescription } from './keywords';

export interface CoverLetterOptions {
  draft: ResumeDraft;
  fallbackCvText?: string;
  jdText: string;
  companyName: string;
  jobTitle: string;
  tone: 'confident' | 'concise' | 'warm';
  lang: Lang;
}

export function generateCoverLetter(opts: CoverLetterOptions): {
  text: string;
  matchedTerms: string[];
  wordCount: number;
} {
  const { draft, fallbackCvText = '', jdText, companyName, jobTitle, tone, lang } = opts;
  const cvText = draftToPlainText(draft).trim().length > 40 ? draftToPlainText(draft) : fallbackCvText;
  const match = jdText.trim() ? matchJobDescription(cvText, jdText) : null;
  const topMatched = match ? match.matched.slice(0, 6).map(m => m.term) : draft.skills.split(/[,،]/).map(s => s.trim()).filter(Boolean).slice(0, 5);
  const topMissing = match ? match.missing.slice(0, 2).map(m => m.term) : [];

  const fullName = draft.fullName.trim() || (lang === 'ar' ? '[اسمك الكامل]' : '[Your Full Name]');
  const role = jobTitle.trim() || draft.headline.trim() || (lang === 'ar' ? '[المسمى الوظيفي]' : '[Target Role]');
  const company = companyName.trim() || (lang === 'ar' ? '[اسم الشركة]' : '[Company Name]');
  const contactLine = [draft.email, draft.phone, draft.location].filter(Boolean).join(' · ');

  // Extract up to 2 concrete achievement bullets from the user's real experience
  const realBullets = draft.experience
    .flatMap(e => e.bullets.split(/\r?\n/))
    .map(b => b.replace(/^[•\-*]\s*/, '').trim())
    .filter(b => b.length > 20)
    .slice(0, 2);

  const skillsStr = topMatched.length ? topMatched.join(', ') : (lang === 'ar' ? 'مهاراتك الأساسية' : 'your required stack');

  if (lang === 'ar') {
    const opening =
      tone === 'concise'
        ? `بتقدم بطلب لوظيفة ${role} في ${company}. خبرتي العملية بتشمل ${skillsStr}، وده متوافق بشكل مباشر مع متطلبات الإعلان.`
        : tone === 'warm'
        ? `أهلاً بفريق التوظيف في ${company}، تابعت شغلكم مؤخرًا ومتحمس جدًا للتقديم على فرصة ${role}. على مدار خبرتي، اشتغلت بشكل عملي على ${skillsStr} وشفت أثر مباشر ده على جودة المنتجات والنتائج.`
        : `أكتب لحضراتكم للتقديم على وظيفة ${role} في ${company}. عندي خبرة عملية واضحة في ${skillsStr}، وركزت دايمًا على تحويل المتطلبات التقنية لنتائج ملموسة بالأرقام.`;

    const proof = realBullets.length
      ? `من أبرز الحاجات اللي نفّذتها مؤخرًا:\n${realBullets.map(b => `• ${b}`).join('\n')}`
      : `في آخر أدواري العملية، اشتغلت على مشاريع إنتاجية ساعدت الفريق يحسّن الأداء وجودة التسليم بمؤشرات قياس واضحة.`;

    const closingNote = topMissing.length
      ? `ومتشوق كمان أوسّع شغلي معاكم في ${topMissing.join(' و ')} بالتوازي مع خبرتي الأساسية.`
      : `وعلى استعداد أضيف قيمة حقيقية للفريق من أول أسبوع.`;

    const text = [
      fullName,
      contactLine,
      '',
      `تحية طيبة فريق ${company}،`,
      '',
      opening,
      '',
      proof,
      '',
      `${closingNote} هكون سعيد بمكالمة سريعة نناقش فيها إزاي خبرتي تقدر تفيد ${company} في المرحلة الجاية.`,
      '',
      'مع خالص التحية،',
      fullName,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');

    return {
      text,
      matchedTerms: topMatched,
      wordCount: text.split(/\s+/).filter(Boolean).length,
    };
  }

  const opening =
    tone === 'concise'
      ? `I am applying for the ${role} role at ${company}. My hands-on background in ${skillsStr} maps directly to the core requirements in your job description.`
      : tone === 'warm'
      ? `I have been following ${company}'s work closely and would love to bring my experience to your ${role} position. My background focuses on ${skillsStr}, turning ambitious roadmaps into reliable, user-focused outcomes.`
      : `I am writing to express strong interest in the ${role} position at ${company}. With proven delivery across ${skillsStr}, I focus on shipping measurable improvements rather than just checking off tasks.`;

  const proof = realBullets.length
    ? `A few highlights directly relevant to this role:\n${realBullets.map(b => `• ${b}`).join('\n')}`
    : `Across my recent work, I have collaborated closely with cross-functional teams to deliver measurable product and operational outcomes.`;

  const growth = topMissing.length
    ? `I am also eager to deepen my contribution around ${topMissing.join(' and ')} alongside the strengths listed on my resume.`
    : `I am confident I can ramp quickly and contribute meaningful impact from week one.`;

  const text = [
    fullName,
    contactLine,
    '',
    `Dear Hiring Team at ${company},`,
    '',
    opening,
    '',
    proof,
    '',
    `${growth} I would welcome a brief conversation about how my background can support ${company}'s upcoming priorities.`,
    '',
    'Best regards,',
    fullName,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  return {
    text,
    matchedTerms: topMatched,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  };
}
