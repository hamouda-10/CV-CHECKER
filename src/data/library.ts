import type { SectionKey } from '../types';

export interface FieldKeywordPack {
  id: string;
  nameEn: string;
  nameAr: string;
  coreSkills: string[];
  tools: string[];
  impactKeywords: string[];
  sampleSummaryEn: string;
  sampleSummaryAr: string;
  sampleBulletEn: string;
  sampleBulletAr: string;
}

export const KEYWORD_LIBRARY: FieldKeywordPack[] = [
  {
    id: 'frontend',
    nameEn: 'Frontend Engineering',
    nameAr: 'تطوير الواجهات الأمامية',
    coreSkills: ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'Responsive Design', 'Accessibility (WCAG)', 'RTL Interfaces', 'Core Web Vitals', 'State Management'],
    tools: ['React', 'Next.js', 'Tailwind CSS', 'Vite', 'Redux', 'Jest', 'Playwright', 'Figma', 'Git', 'CI/CD'],
    impactKeywords: ['load time reduction', 'design system adoption', 'conversion rate', 'regression reduction', 'component library'],
    sampleSummaryEn: 'Frontend Engineer with [X] years of experience shipping fast, accessible React and TypeScript web apps. Focused on Core Web Vitals, RTL Arabic interfaces, and reusable design systems serving [N]+ users.',
    sampleSummaryAr: 'مطور واجهات أمامية بخبرة [X] سنين في بناء تطبيقات ويب سريعة باستخدام React وTypeScript، مع تركيز على دعم العربي RTL وأنظمة التصميم وسرعة التحميل لخدمة أكثر من [N] مستخدم.',
    sampleBulletEn: 'Reduced initial page load time by 42% through code splitting and lazy loading across 14 production routes.',
    sampleBulletAr: 'خفّضت وقت تحميل الصفحة الأولى بنسبة 42% عن طريق تقسيم الحزم وتحسين التحميل الكسول على 14 صفحة.',
  },
  {
    id: 'backend',
    nameEn: 'Backend & Full-Stack',
    nameAr: 'الباك إند والـ Full-Stack',
    coreSkills: ['REST API', 'GraphQL', 'Microservices', 'Authentication', 'Database Indexing', 'Caching', 'System Design', 'Unit Testing', 'Security'],
    tools: ['Node.js', 'Python', 'PostgreSQL', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Git', 'Linux', 'Nginx'],
    impactKeywords: ['API latency', 'uptime SLA', 'throughput', 'cost optimization', 'automated deployments'],
    sampleSummaryEn: 'Backend Engineer specializing in scalable Node.js and PostgreSQL APIs. Delivered high-availability services handling [N]M+ monthly requests with 99.95% uptime.',
    sampleSummaryAr: 'مهندس باك إند متخصص في بناء APIs قابلة للتوسع باستخدام Node.js وPostgreSQL لخدمة ملايين الطلبات شهريًا بنسبة استقرار 99.95%.',
    sampleBulletEn: 'Cut average API latency from 420ms to 115ms (73%) by introducing Redis caching and targeted PostgreSQL composite indexes.',
    sampleBulletAr: 'قلّلت متوسط زمن استجابة الـ API من 420ms إلى 115ms بنسبة 73% عبر إضافة Redis caching وتحسين الفهارس في PostgreSQL.',
  },
  {
    id: 'data',
    nameEn: 'Data Analytics & BI',
    nameAr: 'تحليل البيانات وذكاء الأعمال',
    coreSkills: ['SQL', 'Data Modeling', 'Statistics', 'A/B Testing', 'KPIs', 'Forecasting', 'Data Visualization', 'ETL Pipelines', 'Storytelling'],
    tools: ['Python', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Airflow', 'BigQuery', 'PostgreSQL', 'Looker'],
    impactKeywords: ['revenue growth', 'churn reduction', 'automated reporting', 'hours saved weekly', 'forecast accuracy'],
    sampleSummaryEn: 'Data Analyst turning complex operational datasets into executive KPIs using SQL, Python, and Power BI. Automated recurring reporting workflows saving [N]+ hours per week.',
    sampleSummaryAr: 'محلل بيانات بخبرة في تحويل البيانات المعقدة لمؤشرات أداء واضحة باستخدام SQL وPython وPower BI، وأتمتة التقارير لتوفير أكثر من [N] ساعة أسبوعيًا.',
    sampleBulletEn: 'Built an automated Power BI revenue dashboard across 6 regions, eliminating 12 hours/week of manual Excel reporting.',
    sampleBulletAr: 'بنيت لوحة مؤشرات إيرادات أوتوماتيك على Power BI تغطي 6 مناطق، ووفّرت 12 ساعة عمل يدوي أسبوعيًا.',
  },
  {
    id: 'product',
    nameEn: 'Product Management',
    nameAr: 'إدارة المنتجات',
    coreSkills: ['Product Roadmap', 'PRDs', 'User Research', 'Prioritization', 'A/B Testing', 'OKRs', 'Agile', 'Scrum', 'Go-To-Market'],
    tools: ['Jira', 'Linear', 'Figma', 'Mixpanel', 'Amplitude', 'Google Analytics', 'Notion', 'SQL', 'PostHog'],
    impactKeywords: ['activation rate', 'retention lift', 'NPS improvement', 'ARR impact', 'time-to-market'],
    sampleSummaryEn: 'Product Manager owning end-to-end discovery, roadmap execution, and launch for B2B SaaS products. Partnered with engineering and design to lift retention by [X]%.',
    sampleSummaryAr: 'مدير منتجات مسؤول عن دورة حياة المنتج بالكامل من البحث والتخطيط للإطلاق بالتعاون مع التيم التقني والتصميم لرفع الاحتفاظ بالعملاء بنسبة [X]%.',
    sampleBulletEn: 'Redesigned onboarding flow using Amplitude funnel insights, lifting Day-7 activation rate from 31% to 49%.',
    sampleBulletAr: 'أعدت تصميم خطوات التسجيل بناءً على تحليلات Amplitude، فارتفعت نسبة التفعيل خلال أول 7 أيام من 31% لـ 49%.',
  },
  {
    id: 'design',
    nameEn: 'UI/UX & Product Design',
    nameAr: 'تصميم UI/UX وتجربة المستخدم',
    coreSkills: ['Wireframing', 'Prototyping', 'Design Systems', 'Usability Testing', 'Information Architecture', 'Accessibility', 'RTL UX', 'User Flows'],
    tools: ['Figma', 'FigJam', 'Maze', 'Framer', 'Adobe XD', 'Storybook', 'Miro', 'Hotjar'],
    impactKeywords: ['task completion rate', 'support ticket drop', 'handoff speed', 'checkout conversion'],
    sampleSummaryEn: 'UI/UX Designer crafting intuitive bilingual (Arabic/English) digital products backed by usability testing and scalable Figma design systems.',
    sampleSummaryAr: 'مصمم UI/UX بخبرة في تصميم تطبيقات عربية وإنجليزية سهلة الاستخدام مبنية على اختبارات المستخدمين وأنظمة تصميم قابلة للتوسع على Figma.',
    sampleBulletEn: 'Created a 60-component Figma design system with RTL tokens, reducing design-to-dev handoff time by 38%.',
    sampleBulletAr: 'أنشأت نظام تصميم من 60 مكون على Figma مع دعم RTL، فقلّ وقت التسليم بين التصميم والتطوير بنسبة 38%.',
  },
  {
    id: 'marketing',
    nameEn: 'Digital Marketing & Growth',
    nameAr: 'التسويق الرقمي والنمو',
    coreSkills: ['SEO', 'SEM', 'Performance Marketing', 'Content Strategy', 'Conversion Rate Optimization', 'Email Automation', 'Paid Social', 'Analytics'],
    tools: ['GA4', 'Google Ads', 'Meta Ads', 'HubSpot', 'Ahrefs', 'Semrush', 'Mailchimp', 'Looker Studio'],
    impactKeywords: ['ROAS', 'CPA reduction', 'organic traffic', 'MQL growth', 'CTR lift'],
    sampleSummaryEn: 'Growth Marketer scaling paid acquisition and SEO funnels for MENA and global brands. Consistently lowered CPA while growing qualified pipeline.',
    sampleSummaryAr: 'متخصص تسويق رقمي ونمو بخبرة في إدارة الحملات المدفوعة وSEO لزيادة العملاء المحتملين وتقليل تكلفة الاكتساب.',
    sampleBulletEn: 'Scaled organic blog traffic by 165% in 9 months through technical SEO audits and topic clusters, generating 420+ MQLs.',
    sampleBulletAr: 'زودت زيارات الموقع العضوية بنسبة 165% خلال 9 شهور من خلال خطة SEO تقنية ومحتوى متخصص، مما حقق 420 عميل محتمل.',
  },
  {
    id: 'finance',
    nameEn: 'Finance & Accounting',
    nameAr: 'المالية والمحاسبة',
    coreSkills: ['IFRS', 'GAAP', 'Financial Modeling', 'Budgeting', 'Forecasting', 'Variance Analysis', 'Cash Flow', 'Month-End Close', 'Internal Audit'],
    tools: ['Excel', 'SAP', 'Oracle', 'Odoo', 'QuickBooks', 'Power BI', 'NetSuite'],
    impactKeywords: ['close cycle speed', 'cost savings', 'audit compliance', 'working capital'],
    sampleSummaryEn: 'Detail-driven Accountant experienced in IFRS reporting, budgeting, and ERP automation across multi-entity operations.',
    sampleSummaryAr: 'محاسب دقيق بخبرة في إعداد التقارير المالية وفق معايير IFRS والموازنات التقديرية وأتمتة القيود عبر أنظمة ERP.',
    sampleBulletEn: 'Shortened month-end close from 10 days to 5 days by automating journal reconciliations inside Odoo and Excel.',
    sampleBulletAr: 'قلّصت مدة الإقفال الشهري من 10 أيام لـ 5 أيام بعد أتمتة التسويات المحاسبية باستخدام Odoo وExcel.',
  },
  {
    id: 'hr',
    nameEn: 'HR & Talent Acquisition',
    nameAr: 'الموارد البشرية والتوظيف',
    coreSkills: ['Talent Acquisition', 'Full-Cycle Recruiting', 'Onboarding', 'Employer Branding', 'Compensation', 'Performance Reviews', 'ATS Management'],
    tools: ['LinkedIn Recruiter', 'Workday', 'Greenhouse', 'Lever', 'BambooHR', 'Excel', 'Notion'],
    impactKeywords: ['time-to-hire', 'offer acceptance rate', 'quality of hire', 'first-year retention'],
    sampleSummaryEn: 'Talent Acquisition Specialist closing technical and commercial roles quickly through structured scorecards and proactive sourcing.',
    sampleSummaryAr: 'أخصائي توظيف وموارد بشرية بخبرة في قفل الوظائف التقنية والتجارية بسرعة وجودة عالية باستخدام معايير تقييم واضحة.',
    sampleBulletEn: 'Reduced average time-to-hire from 46 days to 28 days while maintaining a 91% offer acceptance rate across 35 hires.',
    sampleBulletAr: 'خفضت متوسط وقت التوظيف من 46 يوم لـ 28 يوم مع الحفاظ على نسبة قبول عروض 91% لعدد 35 موظف جديد.',
  },
];

export const SECTION_EXAMPLES: Record<SectionKey, { titleEn: string; titleAr: string; en: string; ar: string }> = {
  summary: {
    titleEn: 'Summary',
    titleAr: 'الملخص المهني',
    en: 'Frontend Engineer with 5 years of experience building fast, accessible React and TypeScript applications. Reduced load times by 42% and shipped RTL Arabic design systems used by 50,000+ monthly active users.',
    ar: 'مطور واجهات أمامية بخبرة 5 سنوات في بناء تطبيقات React وTypeScript سريعة وسهلة الوصول. خفّضت سرعة التحميل بنسبة 42% وطورت أنظمة تصميم تدعم العربي RTL لأكثر من 50,000 مستخدم شهريًا.',
  },
  experience: {
    titleEn: 'Work Experience',
    titleAr: 'الخبرة العملية',
    en: '• Automated monthly financial reporting in SQL and Power BI, cutting manual effort by 14 hours/week.\n• Led a 4-person sprint to optimize checkout latency, lifting conversion rate by 18% in Q3 2025.',
    ar: '• أتمتت تقارير المبيعات الشهرية بـ SQL وPower BI ووفّرت 14 ساعة شغل يدوي أسبوعيًا.\n• قدت فريق من 4 أفراد لتحسين سرعة الدفع، فزادت نسبة إتمام الطلبات 18%.',
  },
  education: {
    titleEn: 'Education',
    titleAr: 'التعليم',
    en: 'B.Sc. in Computer Science | Cairo University | 09/2016 - 06/2020 | GPA: 3.6/4.0',
    ar: 'بكالوريوس علوم الحاسب | جامعة القاهرة | 09/2016 - 06/2020 | التقدير: جيد جدًا (3.6/4.0)',
  },
  skills: {
    titleEn: 'Skills',
    titleAr: 'المهارات',
    en: 'JavaScript, TypeScript, React, Next.js, Tailwind CSS, REST API, GraphQL, Jest, Git, Figma, Accessibility, RTL',
    ar: 'JavaScript, TypeScript, React, Next.js, Tailwind CSS, REST API, GraphQL, Jest, Git, Figma, Accessibility, RTL',
  },
  projects: {
    titleEn: 'Projects',
    titleAr: 'المشاريع',
    en: 'Arabic RTL Component Kit (React, TypeScript, Tailwind) — Open-source UI kit with 28 accessible components and 1,400+ monthly downloads.',
    ar: 'مكتبة مكونات عربية RTL (React, TypeScript, Tailwind) — مشروع مفتوح المصدر فيه 28 مكون جاهز وحقق أكتر من 1,400 تحميل شهريًا.',
  },
  certifications: {
    titleEn: 'Certifications',
    titleAr: 'الشهادات',
    en: 'AWS Certified Cloud Practitioner (2024)\nMeta Front-End Developer Professional Certificate (2023)',
    ar: 'AWS Certified Cloud Practitioner (2024)\nMeta Front-End Developer Professional Certificate (2023)',
  },
  languages: {
    titleEn: 'Languages',
    titleAr: 'اللغات',
    en: 'Arabic (Native), English (Fluent)',
    ar: 'العربية (اللغة الأم), الإنجليزية (ممتاز)',
  },
};
