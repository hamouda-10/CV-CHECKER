const WEAK_OPENERS = ['قمت', 'عملت', 'كنت مسؤول عن', 'شاركت في', 'ساعدت في', 'responsible for', 'worked on', 'helped with', 'involved in'];
const STRONG = { 'قمت ب': 'أدرت', 'عملت على': 'طورت', 'كنت مسؤول عن': 'أدرت', 'شاركت في': 'ساهمت في إنجاز', 'ساعدت في': 'دعمت تنفيذ' };
const NUMBER_RE = /\d/;

export function suggestRewrites(bullets) {
    const out = [];
    for (const raw of bullets.slice(0, 25)) {
        const bullet = raw.trim();
        if (!bullet || bullet.length < 12) continue;
        const issues = [];

        const lower = bullet.toLowerCase();
        const weak = WEAK_OPENERS.find(w => lower.startsWith(w));
        if (weak) issues.push(`تبدأ بعبارة ضعيفة «${weak}». ابدأ بفعل يصف ما فعلته أنت.`);
        if (!NUMBER_RE.test(bullet)) issues.push('لا يوجد رقم أو نتيجة قابلة للقياس.');
        if (bullet.split(/\s+/).length > 32) issues.push('النقطة طويلة؛ اختصرها إلى 20 كلمة أو أقل.');
        if (/[.،]$/.test(bullet) === false && bullet.split(/\s+/).length > 6) issues.push('لا تنتهي النقطة بعلامة، وهذا يخلط النقاط ببعضها عند القراءة الآلية.');

        if (!issues.length) continue;

        let rewrite = bullet;
        for (const [from, to] of Object.entries(STRONG)) {
            if (rewrite.startsWith(from)) rewrite = to + rewrite.slice(from.length);
        }
        if (!NUMBER_RE.test(rewrite)) {
            rewrite = rewrite.replace(/[.،]?$/, '، مما حقق نتيجة قابلة للقياس (أضف رقمًا: نسبة أو عدد أو وقتًا).');
        }
        out.push({ original: bullet, issues, rewrite });
    }
    return out.slice(0, 10);
}
