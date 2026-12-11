import { checkFormat } from './format.js';
import { matchJobDescription } from './keywords.js';
import { suggestRewrites } from './suggest.js';

const NUMBER_RE = /\b\d+([.,]\d+)?\s*(%|percent|مليون|ألف|الف|k|m|egp|usd|ج\.م|\$)?/i;
const ACTION_AR = ['أدرت', 'قدت', 'طورت', 'بنيت', 'نفذت', 'حسنت', 'خفضت', 'زدت', 'أنشأت', 'صممت', 'قمت', 'أشرفت', 'درّبت', 'حللت', 'أتممت'];
const ACTION_EN = ['led', 'managed', 'built', 'developed', 'designed', 'improved', 'reduced', 'increased', 'launched', 'delivered', 'created', 'implemented', 'optimized'];

export function analyze(parsed, text, jd = '') {
    const categories = [];

    // 1. Contact block
    const contactReasons = [];
    let contactScore = 0;
    const c = parsed.contact;
    if (c.name) { contactScore += 5; contactReasons.push({ ok: true, text: `الاسم مقروء: ${c.name}` }); }
    else contactReasons.push({ ok: false, text: 'لم أجد اسمًا واضحًا في أعلى السيرة. ضع الاسم في أول سطر بحجم أكبر.' });
    if (c.email) { contactScore += 5; contactReasons.push({ ok: true, text: `البريد الإلكتروني موجود: ${c.email}` }); }
    else contactReasons.push({ ok: false, text: 'لا يوجد بريد إلكتروني. أضفه في أول صفحة بصيغة نص عادي لا داخل صورة.' });
    if (c.phone) { contactScore += 5; contactReasons.push({ ok: true, text: `رقم الهاتف موجود: ${c.phone}` }); }
    else contactReasons.push({ ok: false, text: 'لا يوجد رقم هاتف. أضفه مع رمز الدولة (مثال +20).' });
    if (c.links.length) { contactScore += 5; contactReasons.push({ ok: true, text: `روابط مهنية موجودة: ${c.links.slice(0, 2).join(' , ')}` }); }
    else contactReasons.push({ ok: false, text: 'لا يوجد رابط LinkedIn أو GitHub. إضافتهما ترفع ثقة أنظمة الفلترة.' });
    categories.push({ id: 'contact', name: 'بيانات التواصل', score: contactScore, max: 20, reasons: contactReasons });

    // 2. Structure
    const structureReasons = [];
    let structureScore = 0;
    const needed = [['summary', 'ملخص مهني'], ['experience', 'قسم الخبرة'], ['education', 'قسم التعليم'], ['skills', 'قسم المهارات']];
    for (const [key, label] of needed) {
        const filled = parsed.sections[key] && parsed.sections[key].length;
        if (filled) { structureScore += 5; structureReasons.push({ ok: true, text: `${label} موجود (${filled} سطر)` }); }
        else structureReasons.push({ ok: false, text: `${label} غير موجود أو لم أتعرف على عنوانه. استخدم عنوانًا واضحًا مثل «${label}».` });
    }
    if (parsed.hasDates) { structureScore += 5; structureReasons.push({ ok: true, text: 'التواريخ موجودة، وهذا ضروري لقراءة سنوات الخبرة.' }); }
    else structureReasons.push({ ok: false, text: 'لا توجد تواريخ. اكتب مدة كل وظيفة (مثال: 2022 - الآن).' });
    categories.push({ id: 'structure', name: 'البنية والأقسام', score: structureScore, max: 25, reasons: structureReasons });

    // 3. Experience quality
    const expReasons = [];
    let expScore = 0;
    const bullets = parsed.experience.flatMap(e => e.bullets || []);
    if (parsed.experience.length) { expScore += 8; expReasons.push({ ok: true, text: `تعرفت على ${parsed.experience.length} وظيفة/خبرة.` }); }
    else expReasons.push({ ok: false, text: 'لم أتعرف على أي وظيفة. اكتب المسمى الوظيفي والشركة والمدة في سطر، ثم النقاط تحته.' });
    if (bullets.length >= 5) { expScore += 7; expReasons.push({ ok: true, text: `${bullets.length} نقطة خبرة، وهذا عدد كافٍ للقراءة.` }); }
    else expReasons.push({ ok: false, text: `عدد نقاط الخبرة ${bullets.length} فقط. اكتب من 3 إلى 5 نقاط لكل وظيفة.` });
    const quantified = bullets.filter(b => NUMBER_RE.test(b));
    if (quantified.length >= 3) { expScore += 10; expReasons.push({ ok: true, text: `${quantified.length} نقطة تحتوي أرقامًا أو نسبًا، وهذا ما تبحث عنه أنظمة الفلترة.` }); }
    else expReasons.push({ ok: false, text: `نقطة واحدة فقط من كل ${bullets.length} تحتوي رقمًا. أضف نتائج قابلة للقياس (نسبة، عدد، مبلغ، وقت).` });
    const actionStart = bullets.filter(b => {
        const first = b.split(/\s+/)[0].replace(/[^\u0621-\u064Aa-zA-Z]/g, '').toLowerCase();
        return ACTION_AR.includes(first) || ACTION_EN.includes(first);
    });
    if (actionStart.length >= Math.ceil(bullets.length / 2) && bullets.length) {
        expScore += 5;
        expReasons.push({ ok: true, text: 'معظم النقاط تبدأ بفعل قوي.' });
    } else if (bullets.length) {
        expReasons.push({ ok: false, text: `${bullets.length - actionStart.length} نقطة لا تبدأ بفعل قوي. ابدأ كل نقطة بفعل مثل «أدرت»، «طورت»، «خفضت».` });
    }
    categories.push({ id: 'experience', name: 'جودة الخبرة', score: expScore, max: 30, reasons: expReasons });

    // 4. Formatting
    const format = checkFormat(text, parsed);
    const formatScore = Math.max(0, 25 - format.penalty);
    categories.push({
        id: 'format', name: 'التنسيق وقابلية القراءة الآلية',
        score: formatScore, max: 25,
        reasons: format.issues.length ? format.issues.map(i => ({ ok: false, text: i.text, severity: i.severity })) : [{ ok: true, text: 'لا مشاكل تنسيق واضحة.' }]
    });

    const total = categories.reduce((s, c2) => s + c2.score, 0);
    const max = categories.reduce((s, c2) => s + c2.max, 0);
    const percent = Math.round((total / max) * 100);

    const jdResult = jd && jd.trim() ? matchJobDescription(text, jd) : null;
    const rewrites = suggestRewrites(bullets);

    return { total, max, percent, categories, format, jd: jdResult, rewrites, parsed };
}
