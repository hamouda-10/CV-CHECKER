export type Lang = 'en' | 'ar';
export type Theme = 'dark' | 'light';
export type TabId = 'check' | 'match' | 'build' | 'toolkit' | 'privacy';

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages';

export interface ExperienceItem {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  startDate: string;
  endDate: string;
  gpa: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  tech: string;
  link: string;
  description: string;
}

export interface ResumeDraft {
  templateId: string;
  dir: 'ltr' | 'rtl';
  accent: string;
  fontSize: number;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string;
  projects: ProjectItem[];
  certifications: string;
  languages: string;
  sectionOrder: SectionKey[];
}

export interface TemplateConfig {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  accent: string;
  fontStyle: 'sans' | 'serif' | 'mono';
  headerAlign: 'start' | 'center';
  sectionRule: 'underline' | 'caps' | 'minimal';
  enabled: boolean;
}

export interface StructuralFinding {
  id: string;
  kind:
    | 'table'
    | 'multi_column'
    | 'text_box'
    | 'header_footer'
    | 'contact_in_header_only'
    | 'image'
    | 'text_in_image'
    | 'icon_glyph'
    | 'unusual_font'
    | 'special_char'
    | 'scan_pdf';
  location: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
}

export interface ExtractionResult {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  text: string;
  headerText: string;
  footerText: string;
  pageCount: number;
  isScanOnly: boolean;
  fontsDetected: string[];
  imageCount: number;
  tableCount: number;
  columnCount: number;
  textBoxCount: number;
  findings: StructuralFinding[];
  warnings: string[];
  usedDocxXml: boolean;
}

export interface ParsedExperience {
  header: string;
  title: string;
  company: string;
  dates: string;
  lineNumber: number;
  bullets: string[];
  hasDate: boolean;
  dateFormat: string;
}

export interface ParsedEducation {
  line: string;
  lineNumber: number;
  hasDate: boolean;
}

export interface ParsedCV {
  rawText: string;
  lines: string[];
  contact: {
    name: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
    foundInHeaderOnly: boolean;
    foundInBodyTop: boolean;
  };
  summary: string;
  experience: ParsedExperience[];
  education: ParsedEducation[];
  skills: string[];
  projects: string[];
  certifications: string[];
  languages: string[];
  sectionLineMap: Record<string, number>;
  nonStandardHeadings: Array<{ heading: string; suggested: string; lineNumber: number }>;
  missingSections: SectionKey[];
  wordCount: number;
  bulletCount: number;
  quantifiedBulletCount: number;
  actionVerbBulletCount: number;
  arabicRatio: number;
  hasDates: boolean;
  dateFormatsUsed: string[];
  dateInconsistency: boolean;
}

export type DeductionFixType =
  | 'open_builder_clean'
  | 'move_contact_to_body'
  | 'strip_tables_columns'
  | 'strip_images_icons'
  | 'normalize_headings'
  | 'standardize_dates'
  | 'normalize_font'
  | 'strip_special_chars'
  | 'add_missing_section'
  | 'add_metrics_prompt'
  | 'strengthen_verbs'
  | 'add_missing_keywords';

export interface Deduction {
  id: string;
  category: 'parseability' | 'keywords' | 'structure' | 'experience' | 'formatting';
  points: number;
  what: string;
  where: string;
  why: string;
  fixLabel: string;
  fixType: DeductionFixType;
  fixPayload?: string;
}

export interface CategoryBreakdown {
  id: 'parseability' | 'keywords' | 'structure' | 'experience' | 'formatting';
  labelEn: string;
  labelAr: string;
  score: number;
  max: number;
  deductions: Deduction[];
}

export interface MissingKeywordAdvice {
  term: string;
  kind: 'skill' | 'tool' | 'keyword';
  importance: 'required' | 'preferred';
  whereToAdd: string;
  reason?: string;
  suggestedBulletEn: string;
  suggestedBulletAr: string;
}

export interface KeywordMatchResult {
  matchPercent: number;
  matched: Array<{ term: string; kind: 'skill' | 'tool' | 'keyword'; countInCv: number; reason?: string }>;
  weak: Array<{ term: string; kind: 'skill' | 'tool' | 'keyword'; reason: string; fix?: string }>;
  missing: MissingKeywordAdvice[];
  totalExtracted: number;
}

export interface ATSReport {
  totalScore: number;
  categories: CategoryBreakdown[];
  deductions: Deduction[];
  parsed: ParsedCV;
  extraction: ExtractionResult;
  keywordMatch: KeywordMatchResult | null;
  analyzedAt: string;
}

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  role: 'user' | 'admin';
  lastSyncAt: string;
}

export interface HistoryEntry {
  id: string;
  fileName: string;
  score: number;
  parseability: number;
  keywordScore: number;
  structureScore: number;
  experienceScore: number;
  formattingScore: number;
  deductionCount: number;
  analyzedAt: string;
  rawText: string;
  jdText: string;
}

export interface SavedVersion {
  id: string;
  label: string;
  jobTitle: string;
  company: string;
  jdText: string;
  draft: ResumeDraft;
  score: number;
  parseability: number;
  keywordScore: number;
  structureScore: number;
  experienceScore: number;
  formattingScore: number;
  savedAt: string;
}
