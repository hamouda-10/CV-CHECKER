// مفتاح Gemini الاختياري: يُحفظ في localStorage داخل المتصفح فقط، ولا يُرسل إلى أي خادم لنا.

const KEY_STORE = 'cv_gemini_key_v1';
const MODEL_CACHE = 'cv_gemini_model_v1';
const API = 'https://generativelanguage.googleapis.com/v1beta';

export function getKey() {
    try { return localStorage.getItem(KEY_STORE) || ''; } catch { return ''; }
}

export function setKey(key) {
    const k = String(key || '').trim();
    if (!k) { clearKey(); return ''; }
    try { localStorage.setItem(KEY_STORE, k); } catch { }
    return k;
}

export function clearKey() {
    try { localStorage.removeItem(KEY_STORE); localStorage.removeItem(MODEL_CACHE); } catch { }
}

export function maskKey(k) {
    const key = k || getKey();
    if (!key) return '';
    if (key.length <= 8) return '••••';
    return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

async function pickModel(key) {
    try {
        const cached = localStorage.getItem(MODEL_CACHE);
        if (cached) return cached;
    } catch { }
    const res = await fetch(`${API}/models?key=${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error(`تعذّر قراءة قائمة الموديلات (${res.status})`);
    const data = await res.json();
    const models = (data.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'));
    if (!models.length) throw new Error('لا يوجد موديل متاح لهذا المفتاح');
    const preferred = models.find(m => /flash/i.test(m.name)) || models[0];
    const name = preferred.name.replace(/^models\//, '');
    try { localStorage.setItem(MODEL_CACHE, name); } catch { }
    return name;
}

export async function aiRewrite(lines, key, jd = '') {
    if (!key) throw new Error('لا يوجد مفتاح محفوظ');
    const model = await pickModel(key);
    const list = lines.map((l, i) => `${i + 1}. ${l.base}`).join('\n');
    const prompt = `أنت مدرب سير ذاتية. أعد صياغة كل نقطة من النقاط التالية بالعربية الفصحى المهنية.
القواعد: ابدأ كل نقطة بفعل إنجاز قوي (طورت، خفّضت، قدت، بنيت، أطلقت). لا تخترع أرقامًا أو نتائج غير موجودة في النص؛ إن لم يوجد رقم اترك الجملة بلا رقم. حافظ على المعنى وعلى أسماء التقنيات كما هي. كل نقطة في سطر واحد قصير (٢٠ كلمة أو أقل).
${jd ? `الوصف الوظيفي المستهدف:\n${jd.slice(0, 800)}\n` : ''}
النقاط:
${list}

أعد النتيجة بصيغة JSON فقط: {"items":[{"i":1,"rewrite":"..."}]}`;

    const res = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
        })
    });
    if (!res.ok) {
        let detail = '';
        try { const j = await res.json(); detail = j.error?.message || ''; } catch { }
        throw new Error(`فشل الاتصال بـ Gemini (${res.status})${detail ? ': ' + detail.slice(0, 120) : ''}`);
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
    let parsed;
    try { parsed = JSON.parse(text); } catch { throw new Error('ردّ غير مفهوم من الموديل'); }
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    const out = new Map();
    for (const it of items) {
        const idx = Number(it.i) - 1;
        if (Number.isInteger(idx) && idx >= 0 && idx < lines.length && it.rewrite) out.set(idx, String(it.rewrite).trim());
    }
    if (!out.size) throw new Error('لم يرجع الموديل أي صياغة');
    return out;
}
