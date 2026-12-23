import JSZip from 'jszip';
import type { ResumeDraft } from '../types';

export const SAMPLE_DRAFT_EN: ResumeDraft = {
  templateId: 'modern-ats',
  dir: 'ltr',
  accent: '#0F766E',
  fontSize: 10.5,
  fullName: 'Omar Hassan',
  headline: 'Senior Frontend Engineer',
  email: 'omar.hassan@example.com',
  phone: '+20 100 555 0192',
  location: 'Cairo, Egypt',
  linkedin: 'linkedin.com/in/omar-hassan',
  github: 'github.com/omar-fe',
  summary:
    'Frontend Engineer with 5 years of experience building fast, accessible web applications using React, TypeScript, and Next.js. Focused on Core Web Vitals, RTL Arabic interfaces, and reusable design systems serving 50,000+ monthly active users.',
  experience: [
    {
      id: 'exp-en-1',
      title: 'Senior Frontend Engineer',
      company: 'Nile Tech Systems',
      location: 'Cairo, Egypt',
      startDate: '02/2022',
      endDate: 'Present',
      bullets:
        'Built an analytics dashboard in React and TypeScript used daily by 12,000+ active customers.\nReduced initial page load time by 42% through code splitting, lazy loading, and image optimization.\nLed a design system initiative with Tailwind CSS and Figma adopted across 14 internal products.\nMentored 4 junior developers and instituted Jest automated testing, cutting production regressions by 31%.',
    },
    {
      id: 'exp-en-2',
      title: 'Frontend Developer',
      company: 'Delta Digital Studio',
      location: 'Alexandria, Egypt',
      startDate: '06/2020',
      endDate: '01/2022',
      bullets:
        'Developed 11 responsive RTL/LTR client web apps using HTML, CSS, JavaScript, and Next.js.\nIntegrated REST API and GraphQL endpoints, lowering redundant network calls by 29%.\nImproved WCAG accessibility scores from 71 to 96 across high-traffic checkout flows.',
    },
  ],
  education: [
    {
      id: 'edu-en-1',
      degree: 'B.Sc. in Computer Science',
      school: 'Cairo University',
      startDate: '09/2016',
      endDate: '06/2020',
      gpa: '3.6/4.0',
    },
  ],
  skills: 'JavaScript, TypeScript, React, Next.js, HTML, CSS, Tailwind, Redux, REST API, GraphQL, Git, Vite, Jest, Testing, Accessibility, Responsive, Performance, RTL, Figma, CI/CD',
  projects: [
    {
      id: 'proj-en-1',
      name: 'Arabic RTL Component Kit',
      tech: 'React, TypeScript, Tailwind',
      link: 'github.com/omar-fe/rtl-kit',
      description: 'Open-source accessible UI library with 28 production components and 1,400+ monthly downloads.',
    },
  ],
  certifications: 'Meta Front-End Developer Professional Certificate (2022)\nAWS Certified Cloud Practitioner (2023)',
  languages: 'Arabic (Native), English (Fluent)',
  sectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages'],
};

export const SAMPLE_DRAFT_AR: ResumeDraft = {
  templateId: 'modern-ats',
  dir: 'rtl',
  accent: '#0F766E',
  fontSize: 11,
  fullName: 'أحمد محمود عبد الرحمن',
  headline: 'مطور واجهات أمامية أول',
  email: 'ahmed.mahmoud@example.com',
  phone: '+20 100 555 0144',
  location: 'القاهرة، مصر',
  linkedin: 'linkedin.com/in/ahmed-mahmoud',
  github: 'github.com/ahmed-fe',
  summary:
    'مطور واجهات أمامية بخبرة 5 سنوات في بناء تطبيقات ويب سريعة ومتاحة باستخدام React وTypeScript وNext.js. مركز على تجربة المستخدم العربية (RTL)، تحسين سرعة التحميل، وبناء أنظمة تصميم تخدم آلاف المستخدمين يوميًا.',
  experience: [
    {
      id: 'exp-ar-1',
      title: 'مطور واجهات أمامية أول',
      company: 'شركة نجم للتقنية',
      location: 'القاهرة، مصر',
      startDate: '02/2022',
      endDate: 'الحالي',
      bullets:
        'بنيت لوحة تحكم تحليلية باستخدام React وTypeScript يعتمد عليها أكثر من 8,500 مستخدم نشط شهريًا.\nخفّضت زمن تحميل الصفحة الأولى بنسبة 42% عبر تقسيم الحزم وتحسين التخزين المؤقت.\nأنشأت نظام تصميم موحد باستخدام Tailwind وFigma استُخدم في 14 مشروعًا داخليًا.\nدرّبت 3 مطورين جدد وأضفت اختبارات تلقائية باستخدام Jest، مما قلّل أخطاء الإنتاج بنسبة 28%.',
    },
    {
      id: 'exp-ar-2',
      title: 'مطور واجهات أمامية',
      company: 'وكالة مدار الرقمية',
      location: 'الإسكندرية، مصر',
      startDate: '06/2020',
      endDate: '01/2022',
      bullets:
        'طورت 12 موقعًا وتطبيق ويب متجاوب يدعم RTL وAccessibility باستخدام HTML وCSS وJavaScript.\nربطت الواجهات بـ REST API وGraphQL لتقليل عدد الطلبات بنسبة 30%.',
    },
  ],
  education: [
    {
      id: 'edu-ar-1',
      degree: 'بكالوريوس علوم الحاسب',
      school: 'جامعة القاهرة',
      startDate: '09/2016',
      endDate: '06/2020',
      gpa: '3.6/4.0',
    },
  ],
  skills: 'JavaScript, TypeScript, React, Next.js, HTML, CSS, Tailwind, Redux, REST API, GraphQL, Git, Vite, Jest, Testing, Accessibility, Responsive, Performance, RTL, Figma, CI/CD',
  projects: [
    {
      id: 'proj-ar-1',
      name: 'منصة متابعة الفواتير الإلكترونية',
      tech: 'Next.js, TypeScript, REST API',
      link: 'github.com/ahmed-fe/invoices',
      description: 'تطبيق ويب يخدم أكثر من 1,200 مستخدم لإدارة الفواتير والتقارير الشهرية.',
    },
  ],
  certifications: 'Meta Front-End Developer Professional Certificate (2022)',
  languages: 'العربية (اللغة الأم), الإنجليزية (ممتاز)',
  sectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages'],
};

export const SAMPLE_JDS = {
  frontend: `Senior Frontend Engineer — 3+ years of experience.

Requirements:
- Strong proficiency in JavaScript, TypeScript, React, and Next.js
- HTML, CSS, Tailwind CSS, and Responsive design
- Integrating REST API and GraphQL endpoints
- Automated Testing (Jest or Playwright), Git, Vite, and CI/CD pipelines
- Deep focus on web Performance, Accessibility (WCAG), and RTL Arabic interfaces

Preferred:
- Experience with Design System architecture and Figma
- State management with Redux or Zustand
- Docker and Kubernetes familiarity`,

  data: `Data Analyst — 2+ years of experience.

Requirements:
- Strong SQL, Python (Pandas, NumPy), and Excel skills
- Hands-on dashboarding with Power BI or Tableau
- Solid Statistics, Visualization, and A/B Testing knowledge
- Defining KPIs and Data Modeling for executive teams

Nice to have:
- Experience with ETL pipelines, Airflow, and Machine Learning basics`,
};

/**
 * Acceptance Test #1 fixture:
 * Generates a genuine OOXML .docx buffer with:
 *  - 2-column layout (<w:cols w:num="2"/>)
 *  - Embedded photo (word/media/profile.png + <w:drawing/>)
 *  - Contact block ONLY inside word/header1.xml
 *  - Layout table (<w:tbl>)
 *  - Non-standard heading ("My Story", "Superpowers")
 *  - Unusual font ("Comic Sans MS")
 *  - Icon glyph (★)
 *  - Inconsistent dates (2020 vs 03/2022)
 */
export async function generateBrokenTwoColumnDocxBuffer(): Promise<Uint8Array> {
  const zip = new JSZip();

  const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:p><w:r><w:t>Karim Adel | karim.adel@example.com | +20 111 222 3344 | Cairo, Egypt</w:t></w:r></w:p>
  </w:hdr>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:body>
      <w:p><w:r><w:rPr><w:rFonts w:ascii="Comic Sans MS"/></w:rPr><w:t>Karim Adel</w:t></w:r></w:p>
      <w:p><w:r><w:t>Frontend Designer</w:t></w:r></w:p>
      <w:p><w:r><w:drawing/></w:r></w:p>
      <w:p><w:r><w:t>My Story</w:t></w:r></w:p>
      <w:p><w:r><w:t>Creative web builder who worked on various cool interfaces.</w:t></w:r></w:p>
      <w:tbl>
        <w:tr>
          <w:tc><w:p><w:r><w:t>Work Experience</w:t></w:r></w:p></w:tc>
          <w:tc><w:p><w:r><w:t>Superpowers</w:t></w:r></w:p></w:tc>
        </w:tr>
        <w:tr>
          <w:tc>
            <w:p><w:r><w:t>Frontend Developer | Nile Web | 03/2022 - Present</w:t></w:r></w:p>
            <w:p><w:r><w:t>• Responsible for building pages and fixing bugs</w:t></w:r></w:p>
            <w:p><w:r><w:t>Junior Developer | Studio X | 2020 - 2022</w:t></w:r></w:p>
            <w:p><w:r><w:t>• Helped with styling websites</w:t></w:r></w:p>
          </w:tc>
          <w:tc>
            <w:p><w:r><w:t>React ★★★★☆ | CSS ★★★★☆ | JavaScript | HTML</w:t></w:r></w:p>
          </w:tc>
        </w:tr>
      </w:tbl>
      <w:sectPr>
        <w:cols w:num="2" w:space="720"/>
      </w:sectPr>
    </w:body>
  </w:document>`;

  const fontTableXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:font w:name="Comic Sans MS"/>
  </w:fonts>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="xml" ContentType="application/xml"/>
    <Default Extension="png" ContentType="image/png"/>
  </Types>`;

  // Tiny 1x1 PNG bytes
  const tinyPng = Uint8Array.from([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
    0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222,
    0, 0, 0, 12, 73, 68, 65, 84, 8, 215, 99, 248, 207, 192, 0, 0,
    3, 1, 1, 0, 24, 221, 141, 176, 0, 0, 0, 0, 73, 69, 78, 68,
    174, 66, 96, 130,
  ]);

  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('word/document.xml', documentXml);
  zip.file('word/header1.xml', headerXml);
  zip.file('word/fontTable.xml', fontTableXml);
  zip.file('word/media/profile.png', tinyPng);

  return zip.generateAsync({ type: 'uint8array' });
}

export async function generateBrokenTwoColumnDocxFile(): Promise<File> {
  const bytes = await generateBrokenTwoColumnDocxBuffer();
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new File(
    [ab],
    'Karim-Adel-2Column-Photo.docx',
    { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
  );
}
