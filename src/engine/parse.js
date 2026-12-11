const HEADERS = {
    summary: ['الملخص', 'ملخص', 'الملف الشخصي', 'نبذة', 'النبذة', 'الهدف الوظيفي', 'about', 'summary', 'profile', 'objective'],
    experience: ['الخبرة', 'الخبرات', 'الخبرة العملية', 'التاريخ الوظيفي', 'experience', 'work experience', 'employment'],
    education: ['التعليم', 'المؤهل', 'المؤهلات', 'الدراسة', 'education', 'academic'],
    skills: ['المهارات', 'مهارات', 'skills', 'technical skills'],
    languages: ['اللغات', 'languages'],
    projects: ['المشاريع', 'projects'],
    certifications: ['الشهادات', 'شهادات', 'certifications', 'certificates']
};

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const LINK_RE = /(https?:\/\/[^\s]+|www\.[^\s]+|linkedin\.com\/[^\s]+|github\.com\/[^\s]+)/i;
const DATE_RE = /(\b(19|20)\d{2}\b|\b(0?[1-9]|1[0-2])[\/-](19|20)?\d{2}\b|\b(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b)/i;

function normalizeArabic(str) {
    return str
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
        .replace(/\u0640/g, '')
        .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064A')
        .replace(/\u0629/g, '\u0647');
}

function normalizeLine(line) {
    return line.replace(/\s+/g, ' ').replace(/[\u200B-\u200F\uFEFF]/g, '').trim();
}

function headerKey(line) {
    const l = normalizeArabic(line.toLowerCase().replace(/[:•\-–—]+$/g, '').trim());
    if (!l || l.length > 40) return null;
    for (const [key, variants] of Object.entries(HEADERS)) {
        if (variants.some(v => {
            const nv = normalizeArabic(v);
            return l === nv || l === nv + ':' || l.startsWith(nv + ' ') || l.startsWith(nv + ':');
        })) return key;
    }
    return null;
}

export function parseCV(text) {
    const lines = text.split(/\r?\n/).map(normalizeLine);
    const nonEmpty = lines.filter(Boolean);

    const contact = { name: '', email: '', phone: '', links: [] };
    const emailMatch = text.match(EMAIL_RE);
    if (emailMatch) contact.email = emailMatch[0];
    const phoneMatch = text.match(PHONE_RE);
    if (phoneMatch) contact.phone = phoneMatch[0].trim();
    contact.links = [...new Set((text.match(new RegExp(LINK_RE, 'gi')) || []).map(s => s.trim()))].slice(0, 5);

    const nameCandidate = nonEmpty.slice(0, 4).find(l =>
        !EMAIL_RE.test(l) && !PHONE_RE.test(l) && !LINK_RE.test(l) &&
        l.length <= 40 && l.split(' ').length <= 6 && !headerKey(l)
    );
    contact.name = nameCandidate || '';

    const sections = { summary: [], experience: [], education: [], skills: [], languages: [], projects: [], certifications: [], other: [] };
    let current = 'other';
    for (const line of lines) {
        if (!line) continue;
        const key = headerKey(line);
        if (key) { current = key; continue; }
        sections[current].push(line);
    }

    const experience = parseExperience(sections.experience);
    const education = parseEducation(sections.education);
    const skills = parseSkills(sections.skills);

    return {
        contact,
        summary: sections.summary.join(' ').trim(),
        sections,
        experience,
        education,
        skills,
        languages: parseSkills(sections.languages),
        projects: sections.projects,
        certifications: sections.certifications,
        lineCount: nonEmpty.length,
        wordCount: text.split(/\s+/).filter(Boolean).length,
        hasDates: DATE_RE.test(text)
    };
}

function parseExperience(lines) {
    const entries = [];
    let entry = null;
    for (const line of lines) {
        const hasDate = DATE_RE.test(line);
        const isBullet = /^[•\-\*\u2022\u25CF\u25AA]/.test(line);
        if (!isBullet && (hasDate || (entry && !entry.bullets.length && line.length < 70 && !/[.،]$/.test(line)))) {
            if (hasDate && !isBullet) {
                if (entry) entries.push(entry);
                entry = { header: line, title: '', org: '', dates: (line.match(DATE_RE) || [''])[0], bullets: [] };
                continue;
            }
        }
        if (isBullet) {
            if (!entry) entry = { header: '', title: '', org: '', dates: '', bullets: [] };
            entry.bullets.push(line.replace(/^[•\-\*\u2022\u25CF\u25AA]\s*/, '').trim());
        } else if (entry && !entry.title && entry.bullets.length === 0 && line.length < 80) {
            entry.title = line;
        }
    }
    if (entry) entries.push(entry);
    if (!entries.length && lines.length) {
        entries.push({ header: lines[0] || '', title: '', org: '', dates: '', bullets: lines.slice(1).map(l => l.replace(/^[•\-\*\u2022]\s*/, '')) });
    }
    return entries;
}

function parseEducation(lines) {
    return lines.filter(l => l.length > 3 && !/^[•\-\*]/.test(l)).slice(0, 6).map(l => ({ line: l, hasDate: DATE_RE.test(l) }));
}

function parseSkills(lines) {
    const out = new Set();
    for (const line of lines) {
        line.split(/[,،|•·\/]/).map(s => s.trim()).filter(s => s.length > 1 && s.length < 40).forEach(s => out.add(s));
    }
    return [...out].slice(0, 60);
}
