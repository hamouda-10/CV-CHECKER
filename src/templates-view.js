import { TEMPLATES, loadDraft, saveDraft, renderCV, exportHtml } from './builder.js';

const SAMPLE = {
    name: 'محمد عبدالله',
    jobTitle: 'مطور واجهات أمامية',
    email: 'mohamed@example.com',
    phone: '+20 100 000 0000',
    city: 'القاهرة، مصر',
    links: 'github.com/mohamed',
    summary: 'مطور واجهات بخبرة في React وTypeScript، أبني واجهات عربية سريعة ومتاحة وأنظمة تصميم مشتركة.',
    experience: [
        {
            title: 'مطور واجهات أمامية',
            org: 'شركة تقنية',
            from: '2022',
            to: 'الآن',
            bullets: '- بنيت واجهة لوحة تحكم تُستخدم يوميًا من 4,000 مستخدم.\n- خفّضت زمن التحميل 38% عبر تقسيم الحزم.\n- أنشأت نظام تصميم استُخدم في 12 صفحة.'
        }
    ],
    education: [{ degree: 'بكالوريوس علوم الحاسب', school: 'جامعة القاهرة', from: '2018', to: '2022' }],
    skills: 'React, TypeScript, CSS, Git',
    languages: 'العربية, الإنجليزية'
};

const thumb = t => `<div class="tpl-thumb"><div class="thumb-inner">${renderCV({ ...SAMPLE, template: t.id }).replace('id="cv-paper"', '')}</div></div>`;

let thumbResize = null;

function fitThumbs(root) {
    const fit = () => root.querySelectorAll('.tpl-thumb').forEach(th => {
        const inner = th.querySelector('.thumb-inner');
        if (inner) inner.style.transform = `scale(${th.clientWidth / 560})`;
    });
    fit();
    if (thumbResize) window.removeEventListener('resize', thumbResize);
    thumbResize = fit;
    window.addEventListener('resize', thumbResize);
}

const field = (label, key, draft, type = 'text') => `
  <label class="f"><span>${label}</span><input type="${type}" data-k="${key}" value="${(draft[key] || '').replace(/"/g, '&quot;')}" /></label>`;

const area = (label, key, draft, rows = 3) => `
  <label class="f"><span>${label}</span><textarea rows="${rows}" data-k="${key}">${draft[key] || ''}</textarea></label>`;

export function mountTemplates(root) {
    let draft = loadDraft();
    let stage = 'gallery';

    function save() {
        saveDraft(draft);
    }

    function renderGallery() {
        root.innerHTML = `
      <div class="tpl-gallery">
        <h2>قوالب جاهزة</h2>
        <p class="muted">كل قالب بعمود واحد، عناوين أقسام قياسية، ونص قابل للقراءة الآلية — بلا جداول أو أعمدة تعمي أنظمة الفلترة. تختار قالبًا، تملأ بياناتك، تشوفه مباشرة، وتنزّله PDF.</p>
        <div class="tpl-grid">
          ${TEMPLATES.map(t => `
            <button class="tpl-card" data-tpl="${t.id}">
              ${thumb(t)}
              <strong>${t.name}</strong>
              <small>${t.desc}</small>
            </button>`).join('')}
        </div>
        <button class="btn primary" id="start-builder">ابدأ بالقالب الحالي</button>
      </div>`;
        root.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => {
            draft.template = b.dataset.tpl;
            save();
            stage = 'builder';
            renderBuilder();
        }));
        root.querySelector('#start-builder').addEventListener('click', () => { stage = 'builder'; renderBuilder(); });
        fitThumbs(root);
    }

    function expRow(e, i) {
        return `<div class="rep" data-i="${i}">
      <div class="rep-head"><strong>خبرة ${i + 1}</strong><button class="btn tiny" data-del-exp="${i}">حذف</button></div>
      ${field('المسمى الوظيفي', `experience.${i}.title`, { ['experience.' + i + '.title']: e.title })}
      ${field('الشركة', `experience.${i}.org`, { ['experience.' + i + '.org']: e.org })}
      <div class="row2">
        ${field('من', `experience.${i}.from`, { ['experience.' + i + '.from']: e.from })}
        ${field('إلى', `experience.${i}.to`, { ['experience.' + i + '.to']: e.to })}
      </div>
      ${area('نقاط الإنجاز (سطر لكل نقطة)', `experience.${i}.bullets`, { ['experience.' + i + '.bullets']: e.bullets }, 4)}
    </div>`;
    }

    function eduRow(e, i) {
        return `<div class="rep" data-ei="${i}">
      <div class="rep-head"><strong>تعليم ${i + 1}</strong><button class="btn tiny" data-del-edu="${i}">حذف</button></div>
      ${field('الدرجة', `education.${i}.degree`, { ['education.' + i + '.degree']: e.degree })}
      ${field('الجامعة/المعهد', `education.${i}.school`, { ['education.' + i + '.school']: e.school })}
      <div class="row2">
        ${field('من', `education.${i}.from`, { ['education.' + i + '.from']: e.from })}
        ${field('إلى', `education.${i}.to`, { ['education.' + i + '.to']: e.to })}
      </div>
    </div>`;
    }

    function renderBuilder() {
        root.innerHTML = `
      <div class="builder">
        <div class="bform">
          <div class="bform-head">
            <button class="btn tiny" id="back-gallery">‹ القوالب</button>
            <strong>${TEMPLATES.find(t => t.id === draft.template)?.name || ''}</strong>
            <div class="tpl-switch">
              ${TEMPLATES.map(t => `<button class="btn tiny ${t.id === draft.template ? 'on' : ''}" data-switch="${t.id}">${t.name}</button>`).join('')}
            </div>
          </div>
          ${field('الاسم', 'name', draft)}
          ${field('المسمى المهني', 'jobTitle', draft)}
          <div class="row2">${field('البريد', 'email', draft)}${field('الهاتف', 'phone', draft)}</div>
          <div class="row2">${field('المدينة', 'city', draft)}${field('الروابط', 'links', draft)}</div>
          ${area('الملخص المهني', 'summary', draft, 3)}
          <h3>الخبرة</h3>
          ${(draft.experience || []).map(expRow).join('')}
          <button class="btn tiny" id="add-exp">+ خبرة</button>
          <h3>التعليم</h3>
          ${(draft.education || []).map(eduRow).join('')}
          <button class="btn tiny" id="add-edu">+ تعليم</button>
          ${field('المهارات (مفصولة بفاصلة)', 'skills', draft)}
          ${field('اللغات (مفصولة بفاصلة)', 'languages', draft)}
        </div>
        <div class="bpreview">
          <div class="bpreview-head">
            <span>معاينة مباشرة</span>
            <div>
              <button class="btn primary" id="dl-pdf">تحميل PDF</button>
              <button class="btn" id="dl-html">تحميل HTML</button>
            </div>
          </div>
          <div class="bpaper-wrap">${renderCV(draft)}</div>
        </div>
      </div>`;

        root.querySelectorAll('input[data-k],textarea[data-k]').forEach(el => {
            el.addEventListener('input', () => {
                const parts = el.dataset.k.split('.');
                if (parts.length === 1) draft[parts[0]] = el.value;
                else draft[parts[0]][Number(parts[1])][parts[2]] = el.value;
                save();
                root.querySelector('.bpaper-wrap').innerHTML = renderCV(draft);
            });
        });
        root.querySelectorAll('[data-switch]').forEach(b => b.addEventListener('click', () => {
            draft.template = b.dataset.switch; save(); renderBuilder();
        }));
        root.querySelector('#back-gallery').addEventListener('click', () => { stage = 'gallery'; renderGallery(); });
        root.querySelector('#add-exp').addEventListener('click', () => {
            draft.experience.push({ title: '', org: '', from: '', to: '', bullets: '' }); save(); renderBuilder();
        });
        root.querySelector('#add-edu').addEventListener('click', () => {
            draft.education.push({ degree: '', school: '', from: '', to: '' }); save(); renderBuilder();
        });
        root.querySelectorAll('[data-del-exp]').forEach(b => b.addEventListener('click', () => {
            draft.experience.splice(Number(b.dataset.delExp), 1);
            if (!draft.experience.length) draft.experience.push({ title: '', org: '', from: '', to: '', bullets: '' });
            save(); renderBuilder();
        }));
        root.querySelectorAll('[data-del-edu]').forEach(b => b.addEventListener('click', () => {
            draft.education.splice(Number(b.dataset.delEdu), 1);
            if (!draft.education.length) draft.education.push({ degree: '', school: '', from: '', to: '' });
            save(); renderBuilder();
        }));
        root.querySelector('#dl-pdf').addEventListener('click', () => window.print());
        root.querySelector('#dl-html').addEventListener('click', () => {
            const html = exportHtml(draft);
            const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = (draft.name || 'cv').replace(/\s+/g, '-') + '.html';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        });
    }

    stage === 'gallery' ? renderGallery() : renderBuilder();
    return { renderGallery, renderBuilder };
}
