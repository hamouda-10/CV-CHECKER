// تقوية نقاط الخبرة: أفعال قوية + مطالبة بالنتيجة الرقمية. كل الحساب داخل المتصفح.

const CATEGORIES = {
    build: { label: 'بناء وتنفيذ', verbs: ['بنيت', 'طورت', 'صممت', 'أنشأت', 'نفذت', 'نفّذت', 'برمجت', 'كتبت', 'أسست'], prompt: 'كم مستخدمًا أو كم صفحة أو كم ميزة؟ وكم وقتًا وفّرت؟' },
    improve: { label: 'تحسين وقياس', verbs: ['حسنت', 'حسّنت', 'خفضت', 'خفّضت', 'رفعت', 'سرعت', 'سرّعت', 'قللت', 'قلّلت', 'بسطت', 'بسّطت', 'أتمتت', 'حسّنت'], prompt: 'ما النسبة قبل وبعد؟ وعلى أي مقياس قِستها؟' },
    lead: { label: 'قيادة وتنسيق', verbs: ['قدت', 'أدرت', 'أشرفت', 'دربت', 'درّبت', 'نسقت', 'نسّقت', 'وحدت', 'وحدّت'], prompt: 'كم شخصًا في الفريق؟ وما الذي تغيّر بقيادتك؟' },
    analyze: { label: 'تحليل وقرار', verbs: ['حللت', 'حلّلت', 'قست', 'راجعت', 'شخصت', 'شخّصت', 'اكتشفت', 'راقبت', 'قيمت', 'قيّمت'], prompt: 'أي قرار غيّره تحليلك؟ وما أثره بالأرقام؟' },
    launch: { label: 'إطلاق وربط', verbs: ['أطلقت', 'نشرت', 'دمجت', 'ربطت', 'هاجرت', 'أعدت'], prompt: 'كم مستخدمًا في أول شهر؟ وما معدل الاعتماد أو الأخطاء؟' },
    support: { label: 'دعم وتشغيل', verbs: ['دعمت', 'عالجت', 'أصلحت', 'حدثت', 'حدّثت', 'وثقت', 'وثّقت', 'تابعت'], prompt: 'كم حالة عالجت؟ وما متوسط زمن الحل؟' }
};

const ALL_VERBS = new Set();
for (const c of Object.values(CATEGORIES)) for (const v of c.verbs) ALL_VERBS.add(v);

const WEAK = [
    { re: /^(قمت|قمنا)\s*(ب|بـ)\s*/, verb: 'نفّذت', label: 'قمت بـ', nounVerb: true },
    { re: /^(عملت|عملنا)\s*(على|فى|في)\s*/, verb: 'طورت', label: 'عملت على' },
    { re: /^(كنت|كنّا)\s*مسؤول(ة|ًا|ا)?\s*(عن|على)\s*/, verb: 'أدرت', label: 'كنت مسؤولًا عن' },
    { re: /^(شاركت|شاركنا)\s*في\s*/, verb: 'ساهمت في', label: 'شاركت في' },
    { re: /^(ساعدت|ساعدنا)\s*في\s*/, verb: 'دعمت', label: 'ساعدت في' },
    { re: /^(مسؤول|مسؤولة)\s*(عن|عن)\s*/, verb: 'أدرت', label: 'مسؤول عن' },
    { re: /^(worked\s+on)\s*/i, verb: 'Built', label: 'worked on' },
    { re: /^(responsible\s+for)\s*/i, verb: 'Led', label: 'responsible for' },
    { re: /^(helped\s+(with|to))\s*/i, verb: 'Supported', label: 'helped with' },
    { re: /^(involved\s+in)\s*/i, verb: 'Contributed to', label: 'involved in' }
];


const NOUN_TO_VERB = {
    'تطوير': 'طورت', 'تصميم': 'صممت', 'بناء': 'بنيت', 'إنشاء': 'أنشأت', 'انشاء': 'أنشأت',
    'تنفيذ': 'نفّذت', 'إدارة': 'أدرت', 'ادارة': 'أدرت', 'قيادة': 'قدت', 'تحسين': 'حسّنت',
    'تحليل': 'حلّلت', 'مراجعة': 'راجعت', 'اختبار': 'اختبرت', 'تطبيق': 'طبّقت', 'صيانة': 'صيّنت',
    'تدريب': 'درّبت', 'برمجة': 'برمجت', 'كتابة': 'كتبت', 'نشر': 'نشرت', 'إطلاق': 'أطلقت'
};

const VAGUE = ['مختلف', 'عدة', 'عدّة', 'بعض', 'كثير', 'أشياء', 'مهام', 'عديد'];
const NUMBER_RE = /[0-9٠-٩]/;
const RESULT_RE = /(%|٪|مستخدم|مستخدمين|طلب|طلبات|ساعة|ساعات|يوم|أيام|شهر|أشهر|ريال|جنيه|دولار|نقطة|صفحة|عميل|عملاء|زيارة|زيارات|خطأ|أخطاء)/;

function clean(raw) {
    return String(raw || '').replace(/^[\s\-•*·–—]+/, '').replace(/\s+/g, ' ').trim();
}

function categoryOf(verb) {
    for (const [key, c] of Object.entries(CATEGORIES)) if (c.verbs.includes(verb)) return key;
    return 'build';
}

export function analyzeLine(raw) {
    const original = clean(raw);
    if (!original || original.length < 12) return null;

    const words = original.split(/\s+/);
    const first = words[0].replace(/[،.:؛]$/, '');
    const flags = [];
    let base = original;
    let verbUsed = null;

    const weak = WEAK.find(w => w.re.test(original));
    if (weak) {
        const rest = original.replace(weak.re, '');
        const firstWord = rest.split(/\s+/)[0];
        const nounVerb = weak.nounVerb ? NOUN_TO_VERB[firstWord] : null;
        if (nounVerb) {
            base = rest.replace(/^\S+\s*/, nounVerb + ' ');
            verbUsed = nounVerb;
        } else {
            base = weak.verb + ' ' + rest;
            verbUsed = weak.verb;
        }
        flags.push({ type: 'verb', text: `تبدأ بـ «${weak.label}» — استبدلها بفعل مباشر يصف فعلك أنت.` });
    } else if (/^تم\s/.test(original)) {
        flags.push({ type: 'passive', text: 'مبني للمجهول («تم …») — ابدأ بالفاعل: «طورت» بدل «تم تطوير».' });
    } else if (ALL_VERBS.has(first)) {
        verbUsed = first;
    } else {
        flags.push({ type: 'verb', text: 'لا تبدأ بفعل إنجاز — ابدأ بـ: بنيت، طورت، خفّضت، قدت.' });
    }

    const hasNumber = NUMBER_RE.test(base);
    if (!hasNumber) flags.push({ type: 'number', text: 'بلا رقم: لا نسبة، لا عدد، لا وقت.' });
    else if (!RESULT_RE.test(base)) flags.push({ type: 'result', text: 'فيها رقم لكن بلا وحدة نتيجة واضحة (نسبة، عدد مستخدمين، وقت).' });

    if (words.length > 28) flags.push({ type: 'long', text: `طويلة (${words.length} كلمة) — اختصرها إلى 20 كلمة أو أقل.` });
    const vague = VAGUE.find(v => base.includes(v));
    if (vague) flags.push({ type: 'vague', text: `«${vague}» غير محددة — استبدلها برقم أو نطاق.` });

    const cat = categoryOf(verbUsed || first);
    const catInfo = CATEGORIES[cat];

    return {
        original,
        base: base.replace(/[.،؛]$/, '').trim(),
        flags,
        needsNumber: !hasNumber,
        prompt: catInfo.prompt,
        categoryLabel: catInfo.label,
        strength: (verbUsed && ALL_VERBS.has(verbUsed) ? 1 : 0) + (hasNumber ? 1 : 0)
    };
}

export function strengthen(bullets) {
    const lines = [];
    for (const b of bullets.slice(0, 40)) {
        const line = analyzeLine(b);
        if (line) lines.push(line);
    }
    const needsWork = lines.filter(l => l.flags.length);
    const strong = lines.filter(l => !l.flags.length);
    const withNumber = lines.filter(l => !l.needsNumber);
    const weakVerb = lines.filter(l => l.flags.some(f => f.type === 'verb' || f.type === 'passive'));
    const power = lines.length ? Math.round(((strong.length + withNumber.length) / (lines.length * 2)) * 100) : 0;
    return {
        lines,
        needsWork: needsWork.slice(0, 8),
        totalNeedsWork: needsWork.length,
        strongCount: strong.length,
        withNumberCount: withNumber.length,
        weakVerbCount: weakVerb.length,
        power
    };
}
