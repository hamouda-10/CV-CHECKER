import './styles.css';
import { extractText } from './engine/extract.js';
import { parseCV } from './engine/parse.js';
import { analyze } from './engine/score.js';

const app = document.getElementById('app');
app.innerHTML = `
  <header class="top">
    <div class="brand">محلل السيرة الذاتية <span>ATS</span></div>
    <button class="btn ghost" id="lang">EN</button>
  </header>
  <main>
    <section class="hero">
      <h1>حلّل سيرتك الذاتية كما تقرأها أنظمة الفلترة</h1>
      <p>ارفع ملف PDF أو DOCX، وسنقرأ النص فعليًا، ونفكك الأقسام، ونعطيك درجة مع أسبابها، والفجوات مقابل الوصف الوظيفي.</p>
    </section>
    <section class="panel">
      <label class="drop" id="drop">
        <input type="file" id="file" accept=".pdf,.docx,.txt" hidden>
        <span>اختر ملف السيرة (PDF أو DOCX)</span>
        <small id="fname">لم يتم اختيار ملف</small>
      </label>
      <label class="jd">
        <span>الوصف الوظيفي (اختياري) — الصق إعلان الوظيفة لمطابقة الكلمات المفتاحية</span>
        <textarea id="jd" rows="5" placeholder="مثال: مطلوب مطور واجهات لديه خبرة في React وTypeScript وGit..."></textarea>
      </label>
      <button class="btn primary" id="run" disabled>حلّل الآن</button>
      <div id="status" class="status"></div>
    </section>
    <section id="results"></section>
  </main>
`;

const fileInput = document.getElementById('file');
const runBtn = document.getElementById('run');
const statusEl = document.getElementById('status');
const results = document.getElementById('results');
let currentFile = null;

fileInput.addEventListener('change', () => {
    currentFile = fileInput.files[0] || null;
    document.getElementById('fname').textContent = currentFile ? currentFile.name : 'لم يتم اختيار ملف';
    runBtn.disabled = !currentFile;
});

runBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    runBtn.disabled = true;
    results.innerHTML = '';
    statusEl.textContent = 'جارٍ قراءة الملف...';
    try {
        const { text, warnings } = await extractText(currentFile);
        if (!text || text.replace(/\s/g, '').length < 60) {
            statusEl.textContent = 'لم أستطع قراءة نص كافٍ من الملف.';
            results.innerHTML = `<div class="warn">${warnings.join(' ')} أو أن الملف لا يحتوي نصًا قابلًا للقراءة.</div>`;
            runBtn.disabled = false;
            return;
        }
        statusEl.textContent = 'جارٍ التحليل...';
        const parsed = parseCV(text);
        const jd = document.getElementById('jd').value;
        const report = analyze(parsed, text, jd);
        render(report, warnings, text);
        statusEl.textContent = '';
    } catch (err) {
        statusEl.textContent = '';
        results.innerHTML = `<div class="warn">${err.message}</div>`;
    }
    runBtn.disabled = false;
});

function render(report, warnings, text) {
    const color = report.percent >= 75 ? 'good' : report.percent >= 50 ? 'mid' : 'bad';
    const html = [];
    html.push(`<div class="scorecard ${color}">
      <div class="score">${report.percent}<span>%</span></div>
      <div class="scoremeter"><div style="width:${report.percent}%"></div></div>
      <div class="scorelabel">الدرجة الإجمالية ${report.total} من ${report.max}</div>
    </div>`);

    if (warnings && warnings.length) html.push(`<div class="warn">${warnings.join(' ')}</div>`);

    html.push('<h2>الأسباب وراء كل درجة</h2><div class="cats">');
    for (const c of report.categories) {
        html.push(`<div class="cat"><h3>${c.name} <span>${c.score}/${c.max}</span></h3><ul>`);
        for (const r of c.reasons) html.push(`<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✓' : '✗'} ${r.text}</li>`);
        html.push('</ul></div>');
    }
    html.push('</div>');

    if (report.jd) {
        html.push(`<h2>مطابقة الوصف الوظيفي — ${report.jd.coverage}%</h2>`);
        html.push(`<div class="jdbox"><p><strong>موجود في سيرتك:</strong> ${report.jd.matched.map(m => m.term).join(' · ') || 'لا شيء'}</p>`);
        html.push(`<p><strong>ناقص ويجب إضافته:</strong> ${report.jd.missing.map(m => m.term).join(' · ') || 'لا شيء'}</p></div>`);
    }

    if (report.rewrites.length) {
        html.push('<h2>إعادة صياغة مقترحة</h2>');
        for (const r of report.rewrites) {
            html.push(`<div class="rw"><p class="orig">${r.original}</p><ul>${r.issues.map(i => `<li>${i}</li>`).join('')}</ul><p class="new">${r.rewrite}</p></div>`);
        }
    }

    html.push(`<details><summary>النص الذي قرأته من ملفك</summary><pre>${text.replace(/</g, '&lt;').slice(0, 4000)}</pre></details>`);
    results.innerHTML = html.join('');
}
