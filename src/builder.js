const DRAFT_KEY = 'cv_draft_v1';

export const TEMPLATES = [
    { id: 'classic', name: 'كلاسيك', desc: 'عمود واحد، خط سيريف، مناسب للشركات والبنوك.' },
    { id: 'modern', name: 'عصري', desc: 'عنوان بخط بارز وشريط ذهبي، مناسب للتقنية والمنتجات.' },
    { id: 'minimal', name: 'بسيط', desc: 'مساحات بيضاء واسعة وعناوين صغيرة، مناسب للتقديم المباشر.' }
];

const EMPTY = {
    template: 'classic',
    name: '',
    jobTitle: '',
    email: '',
    phone: '',
    city: '',
    links: '',
    summary: '',
    experience: [{ title: '', org: '', from: '', to: '', bullets: '' }],
    education: [{ degree: '', school: '', from: '', to: '' }],
    skills: '',
    languages: ''
};

export function loadDraft() {
    try {
        const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
        if (!raw) return structuredClone(EMPTY);
        return { ...structuredClone(EMPTY), ...raw };
    } catch {
        return structuredClone(EMPTY);
    }
}

export function saveDraft(draft) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

const esc = s => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function renderCV(draft) {
    const contact = [draft.email, draft.phone, draft.city, draft.links].filter(Boolean).map(esc).join(' · ');
    const bullets = txt => String(txt || '').split(/\r?\n/).map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    const exp = (draft.experience || []).filter(e => e.title || e.org || e.bullets).map(e => `
      <div class="cv-item">
        <div class="cv-item-head"><strong>${esc(e.title)}</strong>${e.org ? `<span class="cv-org">${esc(e.org)}</span>` : ''}<span class="cv-dates">${esc([e.from, e.to].filter(Boolean).join(' — '))}</span></div>
        ${bullets(e.bullets).length ? `<ul>${bullets(e.bullets).map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      </div>`).join('');
    const edu = (draft.education || []).filter(e => e.degree || e.school).map(e => `
      <div class="cv-item">
        <div class="cv-item-head"><strong>${esc(e.degree)}</strong>${e.school ? `<span class="cv-org">${esc(e.school)}</span>` : ''}<span class="cv-dates">${esc([e.from, e.to].filter(Boolean).join(' — '))}</span></div>
      </div>`).join('');
    const list = txt => String(txt || '').split(/[,،]/).map(s => s.trim()).filter(Boolean);

    return `<div class="cv-paper tpl-${draft.template}" id="cv-paper">
      <header class="cv-head">
        <h1>${esc(draft.name) || 'الاسم الكامل'}</h1>
        ${draft.jobTitle ? `<div class="cv-role">${esc(draft.jobTitle)}</div>` : ''}
        ${contact ? `<div class="cv-contact">${contact}</div>` : ''}
      </header>
      ${draft.summary ? `<section class="cv-sec"><h2>الملخص المهني</h2><p>${esc(draft.summary)}</p></section>` : ''}
      ${exp ? `<section class="cv-sec"><h2>الخبرة العملية</h2>${exp}</section>` : ''}
      ${edu ? `<section class="cv-sec"><h2>التعليم</h2>${edu}</section>` : ''}
      ${list(draft.skills).length ? `<section class="cv-sec"><h2>المهارات</h2><p class="cv-skills">${list(draft.skills).map(esc).join(' · ')}</p></section>` : ''}
      ${list(draft.languages).length ? `<section class="cv-sec"><h2>اللغات</h2><p>${list(draft.languages).map(esc).join(' · ')}</p></section>` : ''}
    </div>`;
}

export function exportHtml(draft) {
    const css = `
    body{margin:0;background:#fff;color:#111;font-family:'Cairo',system-ui,sans-serif}
    .cv-paper{max-width:800px;margin:24px auto;padding:32px;line-height:1.7}
    .cv-head h1{margin:0;font-size:28px}
    .cv-role{color:#8a6d1f;font-weight:700;margin-top:2px}
    .cv-contact{color:#444;font-size:13px;margin-top:6px}
    .cv-sec{margin-top:20px}
    .cv-sec h2{font-size:14px;letter-spacing:.04em;border-bottom:1px solid #ddd;padding-bottom:4px;margin:0 0 10px;color:#8a6d1f}
    .cv-item{margin-bottom:12px}
    .cv-item-head{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline}
    .cv-org{color:#555}.cv-dates{margin-inline-start:auto;color:#666;font-size:12px}
    .cv-item ul{margin:6px 0 0;padding-inline-start:18px}
    .cv-item li{margin-bottom:4px}
    .tpl-classic .cv-head{text-align:center}
    .tpl-classic{font-family:Georgia,'Times New Roman',serif}
    .tpl-modern .cv-head{border-inline-start:5px solid #DAA520;padding-inline-start:14px}
    .tpl-minimal .cv-sec h2{border-bottom:none;text-transform:none;color:#111;font-weight:800}
    @page{size:A4;margin:14mm}
    `;
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(draft.name) || 'CV'}</title><style>${css}</style></head><body>${renderCV(draft)}</body></html>`;
}
