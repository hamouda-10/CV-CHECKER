import type { ATSReport, CategoryBreakdown, Deduction, ExtractionResult } from '../types';
import { parseCV } from './parse';
import { matchJobDescription } from './keywords';

export function scoreCV(extraction: ExtractionResult, jdText = ''): ATSReport {
  const parsed = parseCV(extraction.text, extraction);
  const deductions: Deduction[] = [];

  const pushDed = (d: Omit<Deduction, 'id'>) => {
    const slug = `${d.category}:${d.fixType}:${d.fixPayload || ''}:${d.what.slice(0, 32)}`;
    deductions.push({ ...d, id: slug });
  };

  // ==========================================================
  // 1. PARSEABILITY (30 points)
  // ==========================================================
  let parsePenalty = 0;

  if (extraction.isScanOnly) {
    parsePenalty += 30;
    pushDed({
      category: 'parseability',
      points: 30,
      what: 'Scanned PDF with no selectable text layer',
      where: `All ${extraction.pageCount} page(s)`,
      why: 'An ATS reads the text layer directly. Image-only scans yield zero words and result in automatic rejection.',
      fixLabel: 'Rebuild as clean text CV',
      fixType: 'open_builder_clean',
    });
  } else {
    const hasTable = extraction.findings.find(f => f.kind === 'table');
    if (hasTable) {
      parsePenalty += 7;
      pushDed({
        category: 'parseability',
        points: 7,
        what: 'Table layout detected in document body',
        where: hasTable.location,
        why: 'Legacy and modern ATS parsers read table cells left-to-right or drop nested cells, scrambling job titles and dates.',
        fixLabel: 'Convert to single-column layout',
        fixType: 'strip_tables_columns',
      });
    }

    const hasCols = extraction.findings.find(f => f.kind === 'multi_column');
    if (hasCols) {
      parsePenalty += 8;
      pushDed({
        category: 'parseability',
        points: 8,
        what: `Multi-column layout (${extraction.columnCount} columns) detected`,
        where: hasCols.location,
        why: 'ATS extractors flatten text horizontally across columns, merging unrelated lines (e.g., Skills mixed into Job Duties).',
        fixLabel: 'Flatten into single column',
        fixType: 'strip_tables_columns',
      });
    }

    const hasBox = extraction.findings.find(f => f.kind === 'text_box');
    if (hasBox) {
      parsePenalty += 6;
      pushDed({
        category: 'parseability',
        points: 6,
        what: 'Floating text box detected',
        where: hasBox.location,
        why: 'Many ATS parsers ignore floating XML text boxes completely, hiding critical skills or contact details.',
        fixLabel: 'Move text into normal body flow',
        fixType: 'open_builder_clean',
      });
    }

    const hasHdrOnly = extraction.findings.find(f => f.kind === 'contact_in_header_only') || (parsed.contact.foundInHeaderOnly ? { location: 'Document Header' } : null);
    if (hasHdrOnly) {
      parsePenalty += 7;
      pushDed({
        category: 'parseability',
        points: 7,
        what: 'Contact details exist only inside the document header',
        where: hasHdrOnly.location,
        why: 'ATS parsers routinely skip page headers and footers, so recruiters cannot see your email or phone number.',
        fixLabel: 'Move contact info into body top',
        fixType: 'move_contact_to_body',
      });
    } else {
      const hasHf = extraction.findings.find(f => f.kind === 'header_footer');
      if (hasHf) {
        parsePenalty += 3;
        pushDed({
          category: 'parseability',
          points: 3,
          what: 'Content detected inside header or footer band',
          where: hasHf.location,
          why: 'Text inside headers or footers may be dropped or injected awkwardly in the middle of parsed sections.',
          fixLabel: 'Remove header/footer content',
          fixType: 'move_contact_to_body',
        });
      }
    }

    const hasImg = extraction.findings.find(f => f.kind === 'image');
    if (hasImg) {
      parsePenalty += 4;
      pushDed({
        category: 'parseability',
        points: 4,
        what: `Embedded image/photo detected (${extraction.imageCount})`,
        where: hasImg.location,
        why: 'ATS engines drop images completely and cannot read any text or contact info placed inside photos or graphics.',
        fixLabel: 'Remove images in clean builder',
        fixType: 'strip_images_icons',
      });
    }

    const hasTextImg = extraction.findings.find(f => f.kind === 'text_in_image');
    if (hasTextImg) {
      parsePenalty += 5;
      pushDed({
        category: 'parseability',
        points: 5,
        what: 'Critical resume text appears trapped inside images',
        where: hasTextImg.location,
        why: 'Text rendered as pixels is invisible to standard ATS text extraction pipelines.',
        fixLabel: 'Replace with selectable text',
        fixType: 'open_builder_clean',
      });
    }

    const hasIcon = extraction.findings.find(f => f.kind === 'icon_glyph');
    if (hasIcon) {
      parsePenalty += 2;
      pushDed({
        category: 'parseability',
        points: 2,
        what: 'Icons or emojis used instead of plain text labels',
        where: hasIcon.location,
        why: 'Icon font glyphs turn into corrupted characters (like □ or ?) and break regex parsing for phone and email.',
        fixLabel: 'Strip icons & emojis',
        fixType: 'strip_images_icons',
      });
    }
  }

  const parseScore = Math.max(0, 30 - Math.min(30, parsePenalty));

  // ==========================================================
  // 2. KEYWORD MATCH (30 points)
  // ==========================================================
  const keywordMatch = jdText && jdText.trim().length > 10 ? matchJobDescription(extraction.text, jdText) : null;
  let keywordScore = 0;

  if (keywordMatch && keywordMatch.totalExtracted > 0) {
    keywordScore = Math.round((keywordMatch.matchPercent / 100) * 30);
    const missingPts = 30 - keywordScore;
    if (missingPts > 0 && keywordMatch.missing.length > 0) {
      const topMissing = keywordMatch.missing.slice(0, 5).map(m => m.term);
      pushDed({
        category: 'keywords',
        points: missingPts,
        what: `Missing ${keywordMatch.missing.length} job description keyword(s): ${topMissing.join(', ')}`,
        where: 'Skills section & Work Experience bullets',
        why: 'ATS ranking algorithms score applicants directly on required skills and tools found in the job posting.',
        fixLabel: 'Add missing keywords naturally',
        fixType: 'add_missing_keywords',
        fixPayload: topMissing.join(', '),
      });
    }
  } else {
    // Baseline keyword readiness when no JD is pasted
    const skillsPts = Math.min(18, Math.round((parsed.skills.length / 10) * 18));
    const toolRichness = parsed.wordCount >= 220 ? 12 : Math.round((parsed.wordCount / 220) * 12);
    keywordScore = Math.min(30, skillsPts + toolRichness);
    if (keywordScore < 30) {
      const gap = 30 - keywordScore;
      pushDed({
        category: 'keywords',
        points: gap,
        what: parsed.skills.length < 10
          ? `Only ${parsed.skills.length} skill/tool keywords detected in Skills section`
          : 'Resume text is brief for strong keyword indexing',
        where: parsed.sectionLineMap.skills ? `Skills section · Line ${parsed.sectionLineMap.skills}` : 'Skills section',
        why: 'Recruiters filter ATS databases by exact role keywords and tool names; sparse skills reduce search visibility.',
        fixLabel: 'Add core role skills in builder',
        fixType: 'add_missing_keywords',
      });
    }
  }

  // ==========================================================
  // 3. STRUCTURE & SECTIONS (15 points)
  // ==========================================================
  let structPenalty = 0;
  for (const miss of parsed.missingSections) {
    const cost = miss === 'experience' || miss === 'skills' ? 4 : 2;
    structPenalty += cost;
    const label = miss === 'summary' ? 'Summary' : miss === 'experience' ? 'Work Experience' : miss === 'education' ? 'Education' : 'Skills';
    pushDed({
      category: 'structure',
      points: cost,
      what: `Missing standard "${label}" section`,
      where: 'Document structure',
      why: `ATS parsers expect standard headings to categorize your background. Without "${label}", key data may be ignored.`,
      fixLabel: `Add "${label}" section`,
      fixType: 'add_missing_section',
      fixPayload: miss,
    });
  }

  if (parsed.nonStandardHeadings.length > 0) {
    const cost = Math.min(4, parsed.nonStandardHeadings.length * 2);
    structPenalty += cost;
    const first = parsed.nonStandardHeadings[0];
    pushDed({
      category: 'structure',
      points: cost,
      what: `Non-standard heading "${first.heading}" detected`,
      where: `Line ${first.lineNumber}`,
      why: `Creative headings confuse ATS classifiers. Use standard "${first.suggested}" instead.`,
      fixLabel: 'Replace with standard headings',
      fixType: 'normalize_headings',
    });
  }

  if (!parsed.contact.email || !parsed.contact.phone) {
    if (!parsed.contact.foundInHeaderOnly) {
      structPenalty += 3;
      pushDed({
        category: 'structure',
        points: 3,
        what: !parsed.contact.email && !parsed.contact.phone ? 'Missing email and phone number' : !parsed.contact.email ? 'Missing email address' : 'Missing phone number',
        where: 'Top contact block · Lines 1–5',
        why: 'Without parseable email and phone in the top body text, recruiters cannot reach you from ATS profiles.',
        fixLabel: 'Add contact details in builder',
        fixType: 'move_contact_to_body',
      });
    }
  }

  const structureScore = Math.max(0, 15 - Math.min(15, structPenalty));

  // ==========================================================
  // 4. EXPERIENCE QUALITY (15 points)
  // ==========================================================
  let expPenalty = 0;

  if (!parsed.hasDates) {
    expPenalty += 5;
    pushDed({
      category: 'experience',
      points: 5,
      what: 'Missing employment/education dates',
      where: parsed.sectionLineMap.experience ? `Work Experience · Line ${parsed.sectionLineMap.experience}` : 'Work Experience',
      why: 'ATS platforms calculate total years of experience from dates. Missing dates can automatically disqualify you.',
      fixLabel: 'Add consistent MM/YYYY dates',
      fixType: 'standardize_dates',
    });
  } else if (parsed.dateInconsistency) {
    expPenalty += 3;
    pushDed({
      category: 'experience',
      points: 3,
      what: `Inconsistent date formats used (${parsed.dateFormatsUsed.join(' vs ')})`,
      where: 'Work Experience & Education dates',
      why: 'Mixing formats like MM/YYYY and YYYY makes automated tenure calculation unreliable.',
      fixLabel: 'Standardize all dates to MM/YYYY',
      fixType: 'standardize_dates',
    });
  }

  if (parsed.bulletCount > 0 && parsed.quantifiedBulletCount < 2) {
    expPenalty += 5;
    pushDed({
      category: 'experience',
      points: 5,
      what: `Only ${parsed.quantifiedBulletCount} of ${parsed.bulletCount} bullets include measurable numbers`,
      where: parsed.sectionLineMap.experience ? `Work Experience · Line ${parsed.sectionLineMap.experience}` : 'Work Experience',
      why: 'Both ATS scoring models and hiring managers prioritize quantified achievements (%, revenue, users, time saved).',
      fixLabel: 'Open guided metrics prompt',
      fixType: 'add_metrics_prompt',
    });
  } else if (parsed.bulletCount === 0) {
    expPenalty += 6;
    pushDed({
      category: 'experience',
      points: 6,
      what: 'No bullet points found inside Work Experience',
      where: parsed.sectionLineMap.experience ? `Line ${parsed.sectionLineMap.experience}` : 'Work Experience',
      why: 'Dense paragraphs hide achievements and parse poorly compared to concise action bullets.',
      fixLabel: 'Structure as action bullets',
      fixType: 'strengthen_verbs',
    });
  }

  if (parsed.bulletCount > 0 && parsed.actionVerbBulletCount < Math.ceil(parsed.bulletCount * 0.5)) {
    expPenalty += 4;
    pushDed({
      category: 'experience',
      points: 4,
      what: `${parsed.bulletCount - parsed.actionVerbBulletCount} bullets do not start with a strong action verb`,
      where: 'Work Experience bullets',
      why: 'Weak openers ("Responsible for", "Worked on") dilute impact during automated and recruiter screening.',
      fixLabel: 'Upgrade to strong action verbs',
      fixType: 'strengthen_verbs',
    });
  }

  const experienceScore = Math.max(0, 15 - Math.min(15, expPenalty));

  // ==========================================================
  // 5. FORMATTING (10 points)
  // ==========================================================
  let fmtPenalty = 0;

  const fontFinding = extraction.findings.find(f => f.kind === 'unusual_font');
  if (fontFinding) {
    fmtPenalty += 3;
    pushDed({
      category: 'formatting',
      points: 3,
      what: 'Unusual or decorative font detected',
      where: fontFinding.location,
      why: 'Non-standard fonts may substitute poorly in ATS previewers, breaking kerning and Arabic ligatures.',
      fixLabel: 'Switch to ATS-safe font',
      fixType: 'normalize_font',
    });
  }

  const specialFinding = extraction.findings.find(f => f.kind === 'special_char');
  if (specialFinding) {
    fmtPenalty += 3;
    pushDed({
      category: 'formatting',
      points: 3,
      what: 'Special decorative characters or star ratings found',
      where: specialFinding.location,
      why: 'Box-drawing characters and stars (★★★★☆) get read as noise and distort parsed tokens.',
      fixLabel: 'Remove decorative symbols',
      fixType: 'strip_special_chars',
    });
  }

  if (parsed.wordCount < 160 && !extraction.isScanOnly) {
    fmtPenalty += 4;
    pushDed({
      category: 'formatting',
      points: 4,
      what: `Resume is too short (${parsed.wordCount} words)`,
      where: 'Overall document length',
      why: 'Resumes under 160 words rarely provide enough context to match job requirements.',
      fixLabel: 'Expand sections in builder',
      fixType: 'open_builder_clean',
    });
  } else if (parsed.wordCount > 1100) {
    fmtPenalty += 3;
    pushDed({
      category: 'formatting',
      points: 3,
      what: `Resume is overly long (${parsed.wordCount} words)`,
      where: 'Overall document length',
      why: 'Overly dense resumes dilute keyword weight and lower readability scores.',
      fixLabel: 'Trim to focused 1–2 pages',
      fixType: 'open_builder_clean',
    });
  }

  const formattingScore = Math.max(0, 10 - Math.min(10, fmtPenalty));

  const categories: CategoryBreakdown[] = [
    {
      id: 'parseability',
      labelEn: 'Parseability',
      labelAr: 'قابلية القراءة الآلية',
      score: parseScore,
      max: 30,
      deductions: deductions.filter(d => d.category === 'parseability'),
    },
    {
      id: 'keywords',
      labelEn: 'Keyword Match',
      labelAr: 'مطابقة الكلمات المفتاحية',
      score: keywordScore,
      max: 30,
      deductions: deductions.filter(d => d.category === 'keywords'),
    },
    {
      id: 'structure',
      labelEn: 'Structure & Sections',
      labelAr: 'الهيكلة والأقسام',
      score: structureScore,
      max: 15,
      deductions: deductions.filter(d => d.category === 'structure'),
    },
    {
      id: 'experience',
      labelEn: 'Experience Quality',
      labelAr: 'جودة الخبرة',
      score: experienceScore,
      max: 15,
      deductions: deductions.filter(d => d.category === 'experience'),
    },
    {
      id: 'formatting',
      labelEn: 'Formatting',
      labelAr: 'التنسيق',
      score: formattingScore,
      max: 10,
      deductions: deductions.filter(d => d.category === 'formatting'),
    },
  ];

  const totalScore = categories.reduce((s, c) => s + c.score, 0);

  return {
    totalScore,
    categories,
    deductions,
    parsed,
    extraction,
    keywordMatch,
    analyzedAt: new Date().toISOString(),
  };
}
