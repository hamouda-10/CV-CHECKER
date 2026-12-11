export function checkFormat(text, parsed) {
    const issues = [];
    let penalty = 0;

    const add = (text, severity = 'high', cost = 4) => { issues.push({ text, severity }); penalty += cost; };

    const pipeLines = text.split(/\r?\n/).filter(l => (l.match(/\|/g) || []).length >= 2);
    if (/\t{2,}/.test(text) || pipeLines.length >= 2) {
        add('يوجد جدول أو أعمدة في الملف. كثير من أنظمة الفلترة تقرأ الجداول بترتيب خاطئ وتفقد أجزاء من النص. حوّل السيرة إلى عمود واحد.', 'high', 6);
    }
    if (/\n{4,}/.test(text)) {
        add('توجد فراغات كبيرة بين الأقسام، وقد تُقرأ كصفحة فارغة.', 'low', 2);
    }
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const longLines = lines.filter(l => l.split(/\s+/).length > 45);
    if (longLines.length) {
        add(`${longLines.length} سطر أطول من 45 كلمة. قسّمها إلى نقاط أقصر لأن القارئ الآلي والبشري يفقد المعنى.`, 'medium', 3);
    }
    if (parsed.wordCount > 1200) {
        add(`عدد الكلمات ${parsed.wordCount}. السيرة الأطول من صفحتين تُقرأ جزئيًا. اختصر إلى 400-800 كلمة.`, 'medium', 3);
    }
    if (parsed.wordCount < 180) {
        add(`عدد الكلمات ${parsed.wordCount} فقط. السيرة قصيرة جدًا ولا تعطي النظام ما يطابق به الوصف الوظيفي.`, 'high', 4);
    }
    const caps = lines.filter(l => l.length > 20 && l === l.toUpperCase() && /[A-Z]/.test(l));
    if (caps.length > 2) {
        add('عناوين مكتوبة بحروف كبيرة بالكامل. استخدم عنوانًا عاديًا بخط عريض بدلًا من CAPS.', 'low', 2);
    }
    if (!parsed.hasDates) {
        add('لا توجد تواريخ واضحة للخبرات أو التعليم. أضف المدة بصيغة موحدة (2021 - 2023).', 'high', 4);
    }
    const dateForms = new Set((text.match(/\b(19|20)\d{2}\b|\b\d{1,2}\/\d{4}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g) || []).map(s => s.replace(/\d/g, '#')));
    if (dateForms.size > 2) {
        add('صيغ التواريخ غير موحدة داخل السيرة. وحّدها في صيغة واحدة.', 'medium', 2);
    }
    if (/[•\u2022]/.test(text) === false && parsed.experience.length) {
        add('لا توجد نقاط (bullets). النقاط هي الشكل الذي تقرأه أنظمة الفلترة أفضل من الفقرات.', 'medium', 3);
    }
    if (/\b(page \d+|صفحة \d+)\b/i.test(text)) {
        add('يوجد رأس أو تذييل صفحة داخل النص. انقل أي معلومة مهمة إلى جسم السيرة.', 'low', 2);
    }
    return { issues, penalty: Math.min(penalty, 25) };
}
