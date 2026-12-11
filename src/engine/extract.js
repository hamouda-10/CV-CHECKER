import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const PAGE_JOIN = '\n';

export async function extractText(file) {
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.pdf')) return extractPdf(file);
    if (name.endsWith('.docx')) return extractDocx(file);
    if (name.endsWith('.doc')) {
        throw new Error('صيغة .doc القديمة غير مدعومة. احفظ الملف بصيغة .docx أو PDF.');
    }
    if (name.endsWith('.txt')) return { text: await file.text(), pages: 0, warnings: [] };
    throw new Error('صيغة غير مدعومة. المسموح: PDF أو DOCX أو TXT.');
}

async function extractPdf(file) {
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjsLib.getDocument({ data }).promise;
    const pages = [];
    const warnings = [];
    let emptyPages = 0;

    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const lines = [];
        let current = '';
        let lastY = null;
        for (const item of content.items) {
            if (!('str' in item)) continue;
            const y = Math.round(item.transform[5]);
            if (lastY !== null && Math.abs(y - lastY) > 2) {
                if (current.trim()) lines.push(current.trim());
                current = '';
            }
            current += item.str;
            if (item.hasEOL) {
                if (current.trim()) lines.push(current.trim());
                current = '';
            }
            lastY = y;
        }
        if (current.trim()) lines.push(current.trim());
        const pageText = lines.join('\n');
        if (pageText.replace(/\s/g, '').length < 30) emptyPages++;
        pages.push(pageText);
    }

    const text = pages.join(PAGE_JOIN);
    if (emptyPages === doc.numPages) {
        warnings.push('هذا الملف PDF مصور بدون طبقة نص، لذلك لا يمكن قراءة محتواه. أعد تصدير السيرة من Word أو Google Docs بصيغة PDF نصية.');
    } else if (emptyPages > 0) {
        warnings.push(`عدد ${emptyPages} صفحة من أصل ${doc.numPages} بدون نص قابل للقراءة (صور).`);
    }
    return { text, pages: doc.numPages, warnings };
}

async function extractDocx(file) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const warnings = [];
    if (result.messages && result.messages.length) {
        const lossy = result.messages.filter(m => m.type === 'warning').length;
        if (lossy) warnings.push('بعض عناصر التنسيق في ملف Word لم تُقرأ (جداول أو مربعات نص)، وقد يؤثر ذلك على دقة التحليل.');
    }
    return { text: result.value, pages: 0, warnings };
}
