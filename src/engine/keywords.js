const STOP_AR = new Set(['في','من','على','إلى','الى','عن','مع','هذا','هذه','ذلك','التي','الذي','و','أو','او','ثم','كما','قد','لا','ما','أن','ان','إن','كان','كانت','يكون','كل','بين','خلال','حتى','بعد','قبل','عند','لدى','نحن','أنت','هو','هي','هم','لكن','حيث','كذلك','أي','اي','وقد','ومن','وفي','the','and','for','with','that','this','from','are','was','were','you','your','our','will','have','has','had','not','but','they','their','them','who','what','when','where','which','while','into','than','then','also','such','can','may','should','must','about','over','under','more','most','other','its','it','as','at','by','be','or','of','to','in','on','a','an','is','we','us','all','any','if','so','do','does','did','how','why','up','out','no','yes']);

function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^\u0621-\u064Aa-z0-9+#.\s]/g, ' ')
        .split(/\s+/)
        .map(t => t.replace(/^\.+|\.+$/g, ''))
        .filter(t => t.length > 1 && !STOP_AR.has(t) && !/^\d+$/.test(t));
}

function phrases(tokens, size) {
    const out = [];
    for (let i = 0; i + size <= tokens.length; i++) out.push(tokens.slice(i, i + size).join(' '));
    return out;
}

export function matchJobDescription(cvText, jdText) {
    const cvLower = ' ' + cvText.toLowerCase().replace(/[^\u0621-\u064Aa-z0-9+#.\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const jdTokens = tokenize(jdText);

    const counts = new Map();
    for (const t of jdTokens) counts.set(t, (counts.get(t) || 0) + 1);
    for (const p of phrases(jdTokens, 2)) counts.set(p, (counts.get(p) || 0) + 1);

    const ranked = [...counts.entries()]
        .filter(([term, n]) => (term.includes(' ') ? n >= 2 : n >= 1) && term.length > 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 40)
        .map(([term, n]) => ({ term, weight: n }));

    const matched = [];
    const missing = [];
    for (const item of ranked) {
        if (cvLower.includes(' ' + item.term + ' ') || cvLower.includes(item.term)) matched.push(item);
        else missing.push(item);
    }
    const coverage = ranked.length ? Math.round((matched.length / ranked.length) * 100) : 0;
    return { matched, missing, coverage, totalTerms: ranked.length };
}
