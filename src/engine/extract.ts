import JSZip from 'jszip';
import type { ExtractionResult, StructuralFinding } from '../types';
import { randomId } from '../utils/helpers';

const STANDARD_FONT_RE = /^(calibri|arial|helvetica|times|times new roman|georgia|garamond|cambria|verdana|tahoma|trebuchet|segoe|roboto|lato|open sans|plus jakarta|cairo|ibm plex|noto|dejavu|liberation|aptos|sans-serif|serif|courier|consolas|g\d+|bcd|f\d+)/i;

const ICON_GLYPH_RE = /[\uE000-\uF8FF\u260E\u2709\u2605\u2606\u2B50\u{1F300}-\u{1FAFF}]/gu;
const SPECIAL_CHAR_RE = /[\uFFFD\u25A0-\u25FF\u2500-\u257F\u2580-\u259F★☆▪▸►◆◇●○]/g;
const EMAIL_CONTACT_RE = /[\w.+-]+@[\w-]+\.[\w.-]{2,}/;

function hasPhoneNumber(text: string): boolean {
  const candidates = text.match(/(?:\+|00)?\d[\d\s().-]{7,18}\d/g) || [];
  return candidates.some((c) => {
    const trimmed = c.trim();
    // Exclude plain year ranges such as "2020 - 2022" or "03/2022 - 05/2024"
    if (/^(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}$/.test(trimmed)) return false;
    const digits = trimmed.replace(/\D/g, '');
    return trimmed.startsWith('+') || trimmed.startsWith('00') ? digits.length >= 9 : digits.length >= 10;
  });
}

function hasContactInfo(text: string): boolean {
  return EMAIL_CONTACT_RE.test(text) || hasPhoneNumber(text);
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

function extractParagraphsFromXml(xml: string): string[] {
  const paras: string[] = [];
  const pMatches = xml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
  for (const pXml of pMatches) {
    // Handle inline line breaks / tabs accurately
    const cleaned = pXml
      .replace(/<w:tab\b[^>]*\/>/g, ' | ')
      .replace(/<w:br\b[^>]*\/>/g, '\n');
    const runs = cleaned.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>/g) || [];
    const text = runs
      .map(r => decodeXmlEntities(r.replace(/<[^>]+>/g, '')))
      .join('');
    const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    paras.push(...lines);
  }
  return paras;
}

export async function extractDocxFromBuffer(
  buffer: ArrayBuffer | Uint8Array,
  fileName: string
): Promise<ExtractionResult> {
  const zip = await JSZip.loadAsync(buffer);
  const findings: StructuralFinding[] = [];
  const warnings: string[] = [];
  const fontsDetected: string[] = [];

  const docFile = zip.file('word/document.xml');
  const docXml = docFile ? await docFile.async('text') : '';

  // Header & footer XML files
  const headerFiles = Object.keys(zip.files).filter(k => /^word\/header\d*\.xml$/i.test(k));
  const footerFiles = Object.keys(zip.files).filter(k => /^word\/footer\d*\.xml$/i.test(k));
  const headerLines: string[] = [];
  const footerLines: string[] = [];

  for (const hf of headerFiles) {
    const hXml = await zip.file(hf)!.async('text');
    headerLines.push(...extractParagraphsFromXml(hXml));
  }
  for (const ff of footerFiles) {
    const fXml = await zip.file(ff)!.async('text');
    footerLines.push(...extractParagraphsFromXml(fXml));
  }

  const headerText = headerLines.join('\n').trim();
  const footerText = footerLines.join('\n').trim();

  // Detect real OOXML tables
  const tableMatches = docXml.match(/<w:tbl\b/g) || [];
  const tableCount = tableMatches.length;
  if (tableCount > 0) {
    findings.push({
      id: randomId(),
      kind: 'table',
      location: `word/document.xml · ${tableCount} table${tableCount > 1 ? 's' : ''}`,
      detail: `Found ${tableCount} XML table layout(s) inside the document body.`,
      severity: 'high',
    });
  }

  // Detect multi-column layout (<w:cols w:num="2"/> or higher)
  let columnCount = 1;
  const colMatches = [...docXml.matchAll(/<w:cols\b[^>]*w:num="(\d+)"/gi)];
  for (const m of colMatches) {
    const n = Number(m[1]);
    if (n > columnCount) columnCount = n;
  }
  if (columnCount >= 2) {
    findings.push({
      id: randomId(),
      kind: 'multi_column',
      location: 'Page layout · Section columns',
      detail: `Document specifies a ${columnCount}-column layout (<w:cols w:num="${columnCount}">).`,
      severity: 'high',
    });
  }

  // Detect text boxes (<w:txbxContent> or <v:textbox>)
  const textBoxCount = (docXml.match(/<w:txbxContent\b|<v:textbox\b/gi) || []).length;
  if (textBoxCount > 0) {
    findings.push({
      id: randomId(),
      kind: 'text_box',
      location: `word/document.xml · ${textBoxCount} text box${textBoxCount > 1 ? 'es' : ''}`,
      detail: `Detected ${textBoxCount} floating text box container(s).`,
      severity: 'high',
    });
  }

  // Detect embedded images in word/media/* or drawing tags
  const mediaFiles = Object.keys(zip.files).filter(k => /^word\/media\//i.test(k) && !k.endsWith('/'));
  const drawingCount = (docXml.match(/<w:drawing\b|<w:pict\b/gi) || []).length;
  const imageCount = Math.max(mediaFiles.length, drawingCount);
  if (imageCount > 0) {
    findings.push({
      id: randomId(),
      kind: 'image',
      location: mediaFiles.length ? `word/media (${mediaFiles.map(m => m.split('/').pop()).join(', ')})` : 'Page 1 · Body drawing',
      detail: `Found ${imageCount} embedded image/graphic object(s) (photos, logos, or shapes).`,
      severity: 'high',
    });
  }

  // Check headers/footers content
  if (headerText.length > 0 || footerText.length > 0) {
    const emailOrPhoneInHeader = hasContactInfo(headerText);
    findings.push({
      id: randomId(),
      kind: 'header_footer',
      location: headerText ? 'Document Header (word/header1.xml)' : 'Document Footer (word/footer1.xml)',
      detail: headerText
        ? `Header contains text: "${headerText.slice(0, 75)}"`
        : `Footer contains text: "${footerText.slice(0, 75)}"`,
      severity: emailOrPhoneInHeader ? 'high' : 'medium',
    });
  }

  // Fonts inspection
  const fontTableFile = zip.file('word/fontTable.xml');
  if (fontTableFile) {
    const ftXml = await fontTableFile.async('text');
    const fontMatches = [...ftXml.matchAll(/<w:font\b[^>]*w:name="([^"]+)"/gi)];
    const uniqueFonts = [...new Set(fontMatches.map(m => m[1].trim()))];
    fontsDetected.push(...uniqueFonts);
  }
  const runFonts = [...docXml.matchAll(/w:ascii="([^"]+)"/gi)].map(m => m[1].trim());
  for (const rf of runFonts) {
    if (!fontsDetected.includes(rf)) fontsDetected.push(rf);
  }
  const unusualFonts = fontsDetected.filter(f => f && !STANDARD_FONT_RE.test(f));
  if (unusualFonts.length > 0 && runFonts.some(rf => unusualFonts.includes(rf))) {
    const usedUnusual = [...new Set(runFonts.filter(rf => unusualFonts.includes(rf)))];
    findings.push({
      id: randomId(),
      kind: 'unusual_font',
      location: 'Document body · Typography',
      detail: `Non-standard font(s) used: ${usedUnusual.slice(0, 4).join(', ')}`,
      severity: 'low',
    });
  }

  // Extract body paragraphs in exact XML reading order
  // Note: strip <w:txbxContent> so we mimic an ATS dropping text boxes? Actually keep them flagged & show reading order.
  const bodyLines = extractParagraphsFromXml(docXml);
  const text = bodyLines.join('\n').trim();

  // Check if contact exists in header only vs body
  const contactInHeader = hasContactInfo(headerText);
  const contactInBody = hasContactInfo(text);
  if (contactInHeader && !contactInBody) {
    findings.push({
      id: randomId(),
      kind: 'contact_in_header_only',
      location: 'Document Header (word/header1.xml)',
      detail: 'Email/phone appear ONLY inside the document header, missing from the main body text.',
      severity: 'high',
    });
  }

  // Check icons / private-use glyphs & special decorative chars
  const iconHits = text.match(ICON_GLYPH_RE) || [];
  if (iconHits.length > 0) {
    findings.push({
      id: randomId(),
      kind: 'icon_glyph',
      location: 'Document body · Inline characters',
      detail: `Detected ${iconHits.length} icon/emoji glyph(s) used in place of words.`,
      severity: 'medium',
    });
  }
  const specialHits = text.match(SPECIAL_CHAR_RE) || [];
  if (specialHits.length >= 4) {
    findings.push({
      id: randomId(),
      kind: 'special_char',
      location: 'Document body · Decorative symbols',
      detail: `Detected ${specialHits.length} decorative/box-drawing characters or ratings.`,
      severity: 'low',
    });
  }

  if (text.replace(/\s/g, '').length < 25) {
    warnings.push('Very little body text was extracted from this DOCX. Content may be trapped inside images or headers.');
  }

  return {
    fileName,
    fileType: 'docx',
    text,
    headerText,
    footerText,
    pageCount: 1,
    isScanOnly: false,
    fontsDetected: fontsDetected.slice(0, 12),
    imageCount,
    tableCount,
    columnCount,
    textBoxCount,
    findings,
    warnings,
    usedDocxXml: true,
  };
}

async function extractPdf(file: File): Promise<ExtractionResult> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjsLib.getDocument({ data }).promise;

  const findings: StructuralFinding[] = [];
  const warnings: string[] = [];
  const allPagesText: string[] = [];
  const headerLines: string[] = [];
  const footerLines: string[] = [];
  const fontsSet = new Set<string>();
  let emptyPages = 0;
  let imageCount = 0;
  let detectedColumns = 1;
  let tableLikeLines = 0;

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const pageH = viewport.height;
    const pageW = viewport.width;

    // Inspect operator list for embedded images/graphics
    try {
      const ops = await page.getOperatorList();
      const imageOps = new Set<number>([
        (pdfjsLib.OPS as Record<string, number>).paintImageXObject,
        (pdfjsLib.OPS as Record<string, number>).paintInlineImageXObject,
        (pdfjsLib.OPS as Record<string, number>).paintImageMaskXObject,
      ].filter(v => typeof v === 'number'));
      let pageImgs = 0;
      for (const fn of ops.fnArray) {
        if (imageOps.has(fn)) pageImgs++;
      }
      if (pageImgs > 0) {
        imageCount += pageImgs;
        findings.push({
          id: randomId(),
          kind: 'image',
          location: `Page ${i}`,
          detail: `Detected ${pageImgs} embedded image/graphic object(s) (dropped by ATS).`,
          severity: 'high',
        });
      }
    } catch {
      // Operator list unavailable on unusual PDFs
    }

    const content = await page.getTextContent();
    const styles = (content.styles || {}) as Record<string, { fontFamily?: string }>;
    Object.values(styles).forEach(st => {
      if (st?.fontFamily) fontsSet.add(st.fontFamily.replace(/^g_d\d+_f\d+$/i, '').trim());
    });

    interface PositionedItem {
      str: string;
      x: number;
      y: number;
      w: number;
    }
    const items: PositionedItem[] = [];
    for (const raw of content.items) {
      if (!('str' in raw) || !raw.str || !raw.str.trim()) continue;
      items.push({
        str: raw.str,
        x: raw.transform[4],
        y: raw.transform[5],
        w: raw.width || 0,
      });
    }

    // Separate top header band & bottom footer band
    const bodyItems: PositionedItem[] = [];
    for (const it of items) {
      if (it.y > pageH * 0.91) {
        headerLines.push(it.str.trim());
      } else if (it.y < pageH * 0.065) {
        footerLines.push(it.str.trim());
      } else {
        bodyItems.push(it);
      }
    }

    // Detect 2-column layout by checking if significant text exists on both left and right halves on the same Y lines
    const rows = new Map<number, PositionedItem[]>();
    for (const it of bodyItems) {
      const yBucket = Math.round(it.y / 6) * 6;
      const arr = rows.get(yBucket) || [];
      arr.push(it);
      rows.set(yBucket, arr);
    }

    let splitColumnRows = 0;
    const sortedY = [...rows.keys()].sort((a, b) => b - a);
    const pageLines: string[] = [];

    for (const y of sortedY) {
      const rowItems = rows.get(y)!.sort((a, b) => a.x - b.x);
      let maxGap = 0;
      let gapCrossesMiddle = false;
      for (let k = 1; k < rowItems.length; k++) {
        const prevEnd = rowItems[k - 1].x + rowItems[k - 1].w;
        const gap = rowItems[k].x - prevEnd;
        if (gap > maxGap) {
          maxGap = gap;
          if (prevEnd < pageW * 0.56 && rowItems[k].x > pageW * 0.36) {
            gapCrossesMiddle = true;
          }
        }
      }
      if (gapCrossesMiddle && maxGap > pageW * 0.08 && rowItems.length >= 2) {
        splitColumnRows++;
      }
      if (rowItems.length >= 4 && maxGap > 24) {
        tableLikeLines++;
      }
      pageLines.push(rowItems.map(r => r.str).join(' ').replace(/\s+/g, ' ').trim());
    }

    if (splitColumnRows >= 5) {
      detectedColumns = 2;
      findings.push({
        id: randomId(),
        kind: 'multi_column',
        location: `Page ${i} · Body`,
        detail: `Detected multi-column text alignment across ${splitColumnRows} horizontal lines.`,
        severity: 'high',
      });
    }

    const pageText = pageLines.join('\n').trim();
    if (pageText.replace(/\s/g, '').length < 30) {
      emptyPages++;
    }
    allPagesText.push(pageText);
  }

  const text = allPagesText.join('\n\n').trim();
  const headerText = [...new Set(headerLines)].join(' ').trim();
  const footerText = [...new Set(footerLines)].join(' ').trim();
  const isScanOnly = emptyPages === doc.numPages || text.replace(/\s/g, '').length < 25;

  if (isScanOnly) {
    findings.unshift({
      id: randomId(),
      kind: 'scan_pdf',
      location: `All ${doc.numPages} page(s)`,
      detail: 'No selectable text layer found. This PDF appears to be a scanned image.',
      severity: 'high',
    });
    warnings.push('No text layer found in this PDF. Export a text-based PDF instead of a scanned image.');
  }

  if (tableLikeLines >= 4) {
    findings.push({
      id: randomId(),
      kind: 'table',
      location: 'Document body · Grid layout',
      detail: `Detected ${tableLikeLines} multi-cell table-like lines.`,
      severity: 'medium',
    });
  }

  if (headerText || footerText) {
    findings.push({
      id: randomId(),
      kind: 'header_footer',
      location: headerText ? 'Page Header band (top 9%)' : 'Page Footer band (bottom 6%)',
      detail: headerText
        ? `Text found inside page header: "${headerText.slice(0, 70)}"`
        : `Text found inside page footer: "${footerText.slice(0, 70)}"`,
      severity: hasContactInfo(headerText) ? 'high' : 'medium',
    });
    if (hasContactInfo(headerText) && !hasContactInfo(text)) {
      findings.push({
        id: randomId(),
        kind: 'contact_in_header_only',
        location: 'Page 1 · Top Header band',
        detail: 'Contact details were found only in the page header, outside the main body flow.',
        severity: 'high',
      });
    }
  }

  if (imageCount > 0 && text.replace(/\s/g, '').length < 120 && !isScanOnly) {
    findings.push({
      id: randomId(),
      kind: 'text_in_image',
      location: 'Page 1 · Embedded graphic',
      detail: 'Very little body text relative to image count — important text may be trapped inside images.',
      severity: 'high',
    });
  }

  const fontsDetected = [...fontsSet].filter(Boolean).slice(0, 12);
  const unusualFonts = fontsDetected.filter(f => !STANDARD_FONT_RE.test(f));
  if (unusualFonts.length > 0 && !isScanOnly) {
    findings.push({
      id: randomId(),
      kind: 'unusual_font',
      location: 'PDF Font Table',
      detail: `Potentially non-standard font(s): ${unusualFonts.slice(0, 3).join(', ')}`,
      severity: 'low',
    });
  }

  const iconHits = text.match(ICON_GLYPH_RE) || [];
  if (iconHits.length > 0) {
    findings.push({
      id: randomId(),
      kind: 'icon_glyph',
      location: 'Document body · Inline glyphs',
      detail: `Detected ${iconHits.length} icon/emoji glyph(s) instead of plain text labels.`,
      severity: 'medium',
    });
  }

  return {
    fileName: file.name,
    fileType: 'pdf',
    text,
    headerText,
    footerText,
    pageCount: doc.numPages,
    isScanOnly,
    fontsDetected,
    imageCount,
    tableCount: tableLikeLines >= 4 ? 1 : 0,
    columnCount: detectedColumns,
    textBoxCount: 0,
    findings,
    warnings,
    usedDocxXml: false,
  };
}

export function extractPlainText(raw: string, fileName = 'pasted-resume.txt'): ExtractionResult {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  const findings: StructuralFinding[] = [];
  const lines = text.split('\n');

  const pipeRows = lines.filter(l => {
    const trimmed = l.trim();
    const pipes = (trimmed.match(/\|/g) || []).length;
    if (pipes < 3) return false;
    // Standard single-line contact header or role | company | location | dates lines are NOT tables
    if (/@|linkedin\.com|github\.com/i.test(trimmed)) return false;
    if (/(?:19|20)\d{2}/.test(trimmed) && pipes <= 3) return false;
    return trimmed.startsWith('|') || trimmed.endsWith('|') || pipes >= 4;
  });
  const tabRows = lines.filter(l => /\t{2,}/.test(l));
  const tableCount = pipeRows.length >= 3 || tabRows.length >= 2 ? 1 : 0;
  if (tableCount > 0) {
    findings.push({
      id: randomId(),
      kind: 'table',
      location: `Line ${lines.findIndex(l => l.includes('|') || l.includes('\t\t')) + 1}`,
      detail: 'Detected tabular separator characters simulating columns or a table.',
      severity: 'high',
    });
  }

  const wideGapRows = lines.filter(l => /\S {6,}\S/.test(l)).length;
  const columnCount = wideGapRows >= 5 ? 2 : 1;
  if (columnCount >= 2) {
    findings.push({
      id: randomId(),
      kind: 'multi_column',
      location: 'Plain text · Horizontal spacing',
      detail: `Found ${wideGapRows} lines with wide column-like spacing gaps.`,
      severity: 'high',
    });
  }

  const iconHits = text.match(ICON_GLYPH_RE) || [];
  if (iconHits.length > 0) {
    findings.push({
      id: randomId(),
      kind: 'icon_glyph',
      location: 'Document body',
      detail: `Found ${iconHits.length} icon/emoji glyph(s) instead of words.`,
      severity: 'medium',
    });
  }

  const specialHits = text.match(SPECIAL_CHAR_RE) || [];
  if (specialHits.length >= 4) {
    findings.push({
      id: randomId(),
      kind: 'special_char',
      location: 'Document body',
      detail: `Found ${specialHits.length} decorative characters or symbol ratings.`,
      severity: 'low',
    });
  }

  return {
    fileName,
    fileType: 'txt',
    text,
    headerText: '',
    footerText: '',
    pageCount: Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length / 450)),
    isScanOnly: false,
    fontsDetected: [],
    imageCount: 0,
    tableCount,
    columnCount,
    textBoxCount: 0,
    findings,
    warnings: [],
    usedDocxXml: false,
  };
}

export async function extractResumeFile(file: File): Promise<ExtractionResult> {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return extractPdf(file);
  if (name.endsWith('.docx')) {
    const buf = await file.arrayBuffer();
    return extractDocxFromBuffer(buf, file.name);
  }
  if (name.endsWith('.doc')) {
    throw new Error('Legacy .doc format is not supported. Save the file as .docx or text-based PDF.');
  }
  if (name.endsWith('.txt')) {
    return extractPlainText(await file.text(), file.name);
  }
  throw new Error('Unsupported file format. Please upload PDF, DOCX, or TXT.');
}
