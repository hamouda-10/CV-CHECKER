import './styles.css';
import heroImg from './assets/hero.jpg';
document.documentElement.style.setProperty('--site-bg', `url(${heroImg})`);
import { extractText } from './engine/extract.js';
import { parseCV } from './engine/parse.js';
import { analyze } from './engine/score.js';
import { mountTemplates } from './templates-view.js';

const HISTORY_KEY = 'cv_history_v1';

const app = document.getElementById('app');
app.innerHTML = `
  <header class="top">
    <div class="brand"><span class="logo">CV</span> محلل السيرة الذاتية <em>ATS</em></div>
    <nav class="topnav">
      <button class="btn ghost" data-tab="analyze">تحليل</button>
      <button class="btn ghost" data-tab="templates">القوالب</button>
      <button class="btn ghost" data-tab="history">السجل <span class="pill" id="histCount">0</span></button>
    </nav>
  </header>
  <main>
    <section id="view-analyze">
      <div class="hero">
        <div class="hero-inner">
          <span class="hero-badge">تحليل داخل المتصفح · بدون رفع</span>
          <h1>اعرف بالضبط كيف تقرأ أنظمة الفلترة سيرتك</h1>
          <p>ارفع PDF أو DOCX. نقرأ النص فعليًا، نفكك الأقسام، نحسب الدرجة مع أسبابها، ونطابقها مع الوصف الوظيفي.</p>
          <div class="hero-chips">
            <span>ATS Score</span><span>مطابقة الوظيفة</span><span>اقتراحات صياغة</span>
          </div>
        </div>
        <span class="hero-credit">صورة: Rawpixel · CC0</span>
      </div>
      <div class="panel">
        <label class="drop" id="drop">
          <input type="file" id="file" accept=".pdf,.docx,.txt" hidden>
          <strong>اختر ملف السيرة</strong>
          <small id="fname">PDF أو DOCX أو TXT</small>
        </label>
        <label class="jd">
          <span>الوصف الوظيفي (اختياري) — لمطابقة الكلمات المفتاحية</span>
          <textarea id="jd" rows="5" placeholder="الصق إعلان الوظيفة هنا..."></textarea>
        </label>
        <button class="btn primary big" id="run" disabled>حلّل السيرة</button>
        <div id="status" class="status"></div>
      </div>
      <section id="results"></section>
    </section>
    <section id="view-templates" hidden></section>
    <section id="view-history" hidden></section>
  </main>
  <footer class="foot">كل التحليل يتم داخل متصفحك. لا يُرفع ملفك إلى أي خادم.</footer>
`;

const fileInput = document.getElementById('file');
const runBtn = document.getElementById('run');
const statusEl = document.getElementById('status');
const results = document.getElementById('results');
const historyView = document.getElementById('view-history');
let currentFile = null;

document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
    const tab = b.dataset.tab;
    document.getElementById('view-analyze').hidden = tab !== 'analyze';
    historyView.hidden = tab !== 'history';
    const tplView = document.getElementById('view-templates');
    tplView.hidden = tab !== 'templates';
    if (tab === 'templates' && !tplView.dataset.mounted) {
        mountTemplates(tplView);
        tplView.dataset.mounted = '1';
    }
    if (tab === 'history') renderHistory();
}));

fileInput.addEventListener('change', () => {
    currentFile = fileInput.files[0] || null;
    document.getElementById('fname').textContent = currentFile ? currentFile.name : 'PDF أو DOCX أو TXT';
    runBtn.disabled = !currentFile;
});

runBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    runBtn.disabled = true;
    results.innerHTML = skeleton();
    statusEl.textContent = 'جارٍ قراءة الملف...';
    try {
        const { text, warnings } = await extractText(currentFile);
        if (!text || text.replace(/\s/g, '').length < 60) {
            statusEl.textContent = '';
            results.innerHTML = `<div class="warn">لم أستطع قراءة نص كافٍ. ${(warnings || []).join(' ')}</div>`;
            runBtn.disabled = false;
            return;
        }
        statusEl.textContent = 'جارٍ التحليل...';
        const parsed = parseCV(text);
        const jd = document.getElementById('jd').value;
        const report = analyze(parsed, text, jd);
        render(report, warnings, text);
        saveHistory({ file: currentFile.name, percent: report.percent, total: report.total, jd: !!jd, date: new Date().toISOString(), warnings: warnings || [] });
        statusEl.textContent = '';
    } catch (err) {
        statusEl.textContent = '';
        results.innerHTML = `<div class="warn">${err.message}</div>`;
    }
    runBtn.disabled = false;
});

function skeleton() {
    return `<div class="skeleton"><div class="sk-dial"></div><div class="sk-bars"><i></i><i></i><i></i><i></i></div></div>`;
}

function ring(percent) {
    const r = 54, c = 2 * Math.PI * r;
    const off = c - (percent / 100) * c;
    return `<svg class="dial" viewBox="0 0 130 130" role="img" aria-label="الدرجة ${percent}%">
      <circle cx="65" cy="65" r="${r}" class="track"></circle>
      <circle cx="65" cy="65" r="${r}" class="value" style="stroke-dasharray:${c};stroke-dashoffset:${off}"></circle>
      <text x="65" y="72" text-anchor="middle" class="dialtext">${percent}%</text>
    </svg>`;
}

function render(report, warnings, text) {
    const verdict = report.percent >= 80 ? ['ممتازة', 'good'] : report.percent >= 60 ? ['جيدة', 'mid'] : report.percent >= 40 ? ['تحتاج تحسين', 'low'] : ['ضعيفة', 'bad'];
    const html = [];

    html.push(`<div class="summarycard">
      <div class="dialwrap">${ring(report.percent)}<div class="verdict ${verdict[1]}">${verdict[0]}</div></div>
      <div class="bars">
        ${report.categories.map(c => `<div class="bar"><div class="barlabel"><span>${c.name}</span><b>${c.score}/${c.max}</b></div><div class="bartrack"><i style="width:${Math.round(c.score / c.max * 100)}%"></i></div></div>`).join('')}
      </div>
      <div class="actions">
        <button class="btn" id="print">تصدير التقرير PDF</button>
      </div>
    </div>`);

    if (warnings && warnings.length) html.push(`<div class="warn">${warnings.join(' ')}</div>`);

    html.push('<h2>الأسباب وراء كل درجة</h2><div class="cats">');
    for (const c of report.categories) {
        html.push(`<details class="cat" open><summary><span>${c.name}</span><b>${c.score}/${c.max}</b></summary><ul>`);
        for (const r of c.reasons) html.push(`<li class="${r.ok ? 'ok' : 'no'}"><span>${r.ok ? '✓' : '✗'}</span> ${r.text}</li>`);
        html.push('</ul></details>');
    }
    html.push('</div>');

    html.push('<h2>ما قرأته من سيرتك</h2><div class="parsed">');
    html.push(`<div class="pcard"><h3>بيانات التواصل</h3><dl>
      <dt>الاسم</dt><dd>${report.parsed.contact.name || '—'}</dd>
      <dt>البريد</dt><dd>${report.parsed.contact.email || '—'}</dd>
      <dt>الهاتف</dt><dd>${report.parsed.contact.phone || '—'}</dd>
      <dt>الروابط</dt><dd>${report.parsed.contact.links.join(' , ') || '—'}</dd></dl></div>`);
    html.push(`<div class="pcard"><h3>الخبرات (${report.parsed.experience.length})</h3>${
      report.parsed.experience.map(e => `<div class="exp"><strong>${e.title || e.header || 'بدون عنوان'}</strong>${e.dates ? `<span class="dates">${e.dates}</span>` : ''}<ul>${(e.bullets || []).slice(0, 6).map(b => `<li>${b}</li>`).join('')}</ul></div>`).join('') || '<p class="muted">لا خبرات مقروءة</p>'}</div>`);
    html.push(`<div class="pcard"><h3>التعليم</h3>${report.parsed.education.map(e => `<p>${e.line}</p>`).join('') || '<p class="muted">—</p>'}</div>`);
    html.push(`<div class="pcard"><h3>المهارات (${report.parsed.skills.length})</h3><div class="chips">${report.parsed.skills.map(s => `<span>${s}</span>`).join('') || '<p class="muted">—</p>'}</div></div>`);
    html.push('</div>');

    if (report.jd) {
        html.push(`<h2>فجوة الكلمات المفتاحية — تغطية ${report.jd.coverage}%</h2>`);
        html.push('<table class="kw"><thead><tr><th>المصطلح</th><th>تكراره في الوصف</th><th>الحالة</th></tr></thead><tbody>');
        const rows = [...report.jd.matched.map(m => ({ ...m, ok: true })), ...report.jd.missing.map(m => ({ ...m, ok: false }))];
        for (const r of rows) html.push(`<tr class="${r.ok ? 'ok' : 'no'}"><td>${r.term}</td><td>${r.weight}</td><td>${r.ok ? 'موجود' : 'ناقص'}</td></tr>`);
        html.push('</tbody></table>');
    }

    if (report.rewrites.length) {
        html.push('<h2>إعادة صياغة مقترحة</h2>');
        for (const r of report.rewrites) {
            html.push(`<div class="rw"><p class="orig">${r.original}</p><ul>${r.issues.map(i => `<li>${i}</li>`).join('')}</ul><p class="new">${r.rewrite}</p></div>`);
        }
    }

    html.push(`<details class="raw"><summary>النص الذي قرأته من ملفك</summary><pre>${text.replace(/</g, '&lt;').slice(0, 6000)}</pre></details>`);
    results.innerHTML = html.join('');
    document.getElementById('print')?.addEventListener('click', () => window.print());
}

function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}
function saveHistory(entry) {
    const h = getHistory();
    h.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 30)));
    updateHistCount();
}
function updateHistCount() {
    const el = document.getElementById('histCount');
    if (el) el.textContent = getHistory().length;
}
function renderHistory() {
    const h = getHistory();
    if (!h.length) {
        historyView.innerHTML = `<div class="empty"><h2>لا تحليلات بعد</h2><p>ارفع سيرة من تبويب التحليل وسيظهر هنا سجل بكل تحليل ودرجته.</p></div>`;
        return;
    }
    historyView.innerHTML = `<h2>سجل التحليلات</h2><table class="kw"><thead><tr><th>الملف</th><th>الدرجة</th><th>وصف وظيفي</th><th>التاريخ</th></tr></thead><tbody>${
      h.map((e, i) => `<tr><td>${e.file}</td><td>${e.percent}%</td><td>${e.jd ? 'نعم' : 'لا'}</td><td>${new Date(e.date).toLocaleString('ar-EG')}</td></tr>`).join('')
    }</tbody></table><button class="btn" id="clearHist">مسح السجل</button>`;
    document.getElementById('clearHist')?.addEventListener('click', () => { localStorage.removeItem(HISTORY_KEY); updateHistCount(); renderHistory(); });
}
updateHistCount();
        </label>
        <label class="jd">
          <span>الوصف الوظيفي (اختياري) — لمطابقة الكلمات المفتاحية</span>
          <textarea id="jd" rows="5" placeholder="الصق إعلان الوظيفة هنا..."></textarea>
        </label>
        <button class="btn primary big" id="run" disabled>حلّل السيرة</button>
        <div id="status" class="status"></div>
      </div>
      <section id="results"></section>
    </section>
    <section id="view-history" hidden></section>
  </main>
  <footer class="foot">كل التحليل يتم داخل متصفحك. لا يُرفع ملفك إلى أي خادم.</footer>
`;

const fileInput = document.getElementById('file');
const runBtn = document.getElementById('run');
const statusEl = document.getElementById('status');
const results = document.getElementById('results');
const historyView = document.getElementById('view-history');
let currentFile = null;

document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
    const tab = b.dataset.tab;
    document.getElementById('view-analyze').hidden = tab !== 'analyze';
    historyView.hidden = tab !== 'history';
    if (tab === 'history') renderHistory();
}));

fileInput.addEventListener('change', () => {
    currentFile = fileInput.files[0] || null;
    document.getElementById('fname').textContent = currentFile ? currentFile.name : 'PDF أو DOCX أو TXT';
    runBtn.disabled = !currentFile;
});

runBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    runBtn.disabled = true;
    results.innerHTML = skeleton();
    statusEl.textContent = 'جارٍ قراءة الملف...';
    try {
        const { text, warnings } = await extractText(currentFile);
        if (!text || text.replace(/\s/g, '').length < 60) {
            statusEl.textContent = '';
            results.innerHTML = `<div class="warn">لم أستطع قراءة نص كافٍ. ${(warnings || []).join(' ')}</div>`;
            runBtn.disabled = false;
            return;
        }
        statusEl.textContent = 'جارٍ التحليل...';
        const parsed = parseCV(text);
        const jd = document.getElementById('jd').value;
        const report = analyze(parsed, text, jd);
        render(report, warnings, text);
        saveHistory({ file: currentFile.name, percent: report.percent, total: report.total, jd: !!jd, date: new Date().toISOString(), warnings: warnings || [] });
        statusEl.textContent = '';
    } catch (err) {
        statusEl.textContent = '';
        results.innerHTML = `<div class="warn">${err.message}</div>`;
    }
    runBtn.disabled = false;
});

function skeleton() {
    return `<div class="skeleton"><div class="sk-dial"></div><div class="sk-bars"><i></i><i></i><i></i><i></i></div></div>`;
}

function ring(percent) {
    const r = 54, c = 2 * Math.PI * r;
    const off = c - (percent / 100) * c;
    return `<svg class="dial" viewBox="0 0 130 130" role="img" aria-label="الدرجة ${percent}%">
      <circle cx="65" cy="65" r="${r}" class="track"></circle>
      <circle cx="65" cy="65" r="${r}" class="value" style="stroke-dasharray:${c};stroke-dashoffset:${off}"></circle>
      <text x="65" y="72" text-anchor="middle" class="dialtext">${percent}%</text>
    </svg>`;
}

function render(report, warnings, text) {
    const verdict = report.percent >= 80 ? ['ممتازة', 'good'] : report.percent >= 60 ? ['جيدة', 'mid'] : report.percent >= 40 ? ['تحتاج تحسين', 'low'] : ['ضعيفة', 'bad'];
    const html = [];

    html.push(`<div class="summarycard">
      <div class="dialwrap">${ring(report.percent)}<div class="verdict ${verdict[1]}">${verdict[0]}</div></div>
      <div class="bars">
        ${report.categories.map(c => `<div class="bar"><div class="barlabel"><span>${c.name}</span><b>${c.score}/${c.max}</b></div><div class="bartrack"><i style="width:${Math.round(c.score / c.max * 100)}%"></i></div></div>`).join('')}
      </div>
      <div class="actions">
        <button class="btn" id="print">تصدير التقرير PDF</button>
      </div>
    </div>`);

    if (warnings && warnings.length) html.push(`<div class="warn">${warnings.join(' ')}</div>`);

    html.push('<h2>الأسباب وراء كل درجة</h2><div class="cats">');
    for (const c of report.categories) {
        html.push(`<details class="cat" open><summary><span>${c.name}</span><b>${c.score}/${c.max}</b></summary><ul>`);
        for (const r of c.reasons) html.push(`<li class="${r.ok ? 'ok' : 'no'}"><span>${r.ok ? '✓' : '✗'}</span> ${r.text}</li>`);
        html.push('</ul></details>');
    }
    html.push('</div>');

    html.push('<h2>ما قرأته من سيرتك</h2><div class="parsed">');
    html.push(`<div class="pcard"><h3>بيانات التواصل</h3><dl>
      <dt>الاسم</dt><dd>${report.parsed.contact.name || '—'}</dd>
      <dt>البريد</dt><dd>${report.parsed.contact.email || '—'}</dd>
      <dt>الهاتف</dt><dd>${report.parsed.contact.phone || '—'}</dd>
      <dt>الروابط</dt><dd>${report.parsed.contact.links.join(' , ') || '—'}</dd></dl></div>`);
    html.push(`<div class="pcard"><h3>الخبرات (${report.parsed.experience.length})</h3>${
      report.parsed.experience.map(e => `<div class="exp"><strong>${e.title || e.header || 'بدون عنوان'}</strong>${e.dates ? `<span class="dates">${e.dates}</span>` : ''}<ul>${(e.bullets || []).slice(0, 6).map(b => `<li>${b}</li>`).join('')}</ul></div>`).join('') || '<p class="muted">لا خبرات مقروءة</p>'}</div>`);
    html.push(`<div class="pcard"><h3>التعليم</h3>${report.parsed.education.map(e => `<p>${e.line}</p>`).join('') || '<p class="muted">—</p>'}</div>`);
    html.push(`<div class="pcard"><h3>المهارات (${report.parsed.skills.length})</h3><div class="chips">${report.parsed.skills.map(s => `<span>${s}</span>`).join('') || '<p class="muted">—</p>'}</div></div>`);
    html.push('</div>');

    if (report.jd) {
        html.push(`<h2>فجوة الكلمات المفتاحية — تغطية ${report.jd.coverage}%</h2>`);
        html.push('<table class="kw"><thead><tr><th>المصطلح</th><th>تكراره في الوصف</th><th>الحالة</th></tr></thead><tbody>');
        const rows = [...report.jd.matched.map(m => ({ ...m, ok: true })), ...report.jd.missing.map(m => ({ ...m, ok: false }))];
        for (const r of rows) html.push(`<tr class="${r.ok ? 'ok' : 'no'}"><td>${r.term}</td><td>${r.weight}</td><td>${r.ok ? 'موجود' : 'ناقص'}</td></tr>`);
        html.push('</tbody></table>');
    }

    if (report.rewrites.length) {
        html.push('<h2>إعادة صياغة مقترحة</h2>');
        for (const r of report.rewrites) {
            html.push(`<div class="rw"><p class="orig">${r.original}</p><ul>${r.issues.map(i => `<li>${i}</li>`).join('')}</ul><p class="new">${r.rewrite}</p></div>`);
        }
    }

    html.push(`<details class="raw"><summary>النص الذي قرأته من ملفك</summary><pre>${text.replace(/</g, '&lt;').slice(0, 6000)}</pre></details>`);
    results.innerHTML = html.join('');
    document.getElementById('print')?.addEventListener('click', () => window.print());
}

function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}
function saveHistory(entry) {
    const h = getHistory();
    h.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 30)));
    updateHistCount();
}
function updateHistCount() {
    const el = document.getElementById('histCount');
    if (el) el.textContent = getHistory().length;
}
function renderHistory() {
    const h = getHistory();
    if (!h.length) {
        historyView.innerHTML = `<div class="empty"><h2>لا تحليلات بعد</h2><p>ارفع سيرة من تبويب التحليل وسيظهر هنا سجل بكل تحليل ودرجته.</p></div>`;
        return;
    }
    historyView.innerHTML = `<h2>سجل التحليلات</h2><table class="kw"><thead><tr><th>الملف</th><th>الدرجة</th><th>وصف وظيفي</th><th>التاريخ</th></tr></thead><tbody>${
      h.map((e, i) => `<tr><td>${e.file}</td><td>${e.percent}%</td><td>${e.jd ? 'نعم' : 'لا'}</td><td>${new Date(e.date).toLocaleString('ar-EG')}</td></tr>`).join('')
    }</tbody></table><button class="btn" id="clearHist">مسح السجل</button>`;
    document.getElementById('clearHist')?.addEventListener('click', () => { localStorage.removeItem(HISTORY_KEY); updateHistCount(); renderHistory(); });
}
updateHistCount();
