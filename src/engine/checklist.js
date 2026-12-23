export function buildChecklist(report, filename = '') {
    const p = report.parsed;
    const lowerFile = String(filename || '').toLowerCase();
    const goodFileName = filename
        ? !/(copy|نسخة|final|new|cv\s*\(\d\)|doc\d|scan)/i.test(filename) && /\.(pdf|docx|txt)$/i.test(lowerFile) && filename.length <= 45
        : false;

    const hasBadGlyphs = report.format.issues.some(i => i.text.includes('رمز غير مقروء'));
    const hasTables = report.format.issues.some(i => i.text.includes('جداول أو أعمدة'));
    const hasEmoji = report.format.issues.some(i => i.text.includes('رموز زخرفية'));
    const bullets = p.experience.flatMap(e => e.bullets || []);
    const quantified = bullets.filter(b => /[0-9٠-٩]/.test(b)).length;

    return [
        {
            id: 'file_type',
            label: 'صيغة الملف مدعومة (PDF نصي أو DOCX)',
            auto: true,
            ok: !filename || /\.(pdf|docx|txt)$/i.test(lowerFile),
            hint: 'تجنّب صور JPG/PNG أو صيغة .doc القديمة.'
        },
        {
            id: 'file_name',
            label: 'اسم ملف احترافي وواضح (مثل: FirstName-LastName-CV.pdf)',
            auto: !!filename,
            ok: goodFileName,
            hint: 'تجنّب أسماء مثل CV-final-2(1).pdf أو doc1.pdf.'
        },
        {
            id: 'single_col',
            label: 'تخطيط عمود واحد بدون جداول أو مربعات نص',
            auto: true,
            ok: !hasTables,
            hint: 'العمود الواحد يضمن قراءة الترتيب الصحيح في كل أنظمة ATS.'
        },
        {
            id: 'top_contact',
            label: 'الاسم والبريد والهاتف في أعلى جسم الصفحة (ليس في Header)',
            auto: true,
            ok: Boolean(p.contact.email && p.contact.phone && p.contact.inTopBlock),
            hint: 'بعض الأنظمة تتجاهل ترويسة وتذييل Word.'
        },
        {
            id: 'std_headers',
            label: 'عناوين أقسام قياسية (ملخص، خبرة، تعليم، مهارات)',
            auto: true,
            ok: Boolean(p.sections.experience.length && p.sections.education.length && p.sections.skills.length),
            hint: 'تجنّب العناوين الإبداعية المبهمة.'
        },
        {
            id: 'clean_chars',
            label: 'خالية من أيقونات الخطوط التالفة ونجوم التقييم والإيموجي',
            auto: true,
            ok: !hasBadGlyphs && !hasEmoji,
            hint: 'الأيقونات والنجوم تتحول لنصوص غير مفهومة.'
        },
        {
            id: 'dates_ok',
            label: 'تواريخ واضحة وموحدة لكل خبرة',
            auto: true,
            ok: Boolean(p.hasDates && !report.format.issues.some(i => i.text.includes('غير موحدة'))),
            hint: 'صيغة موحدة مثل 03/2022 - الحالي.'
        },
        {
            id: 'metrics_ok',
            label: '3 إنجازات مدعومة بأرقام أو نسب على الأقل',
            auto: true,
            ok: quantified >= 3,
            hint: 'الأرقام تجعل سيرتك تتقدم في الفرز البشري والآلي.'
        },
        {
            id: 'jd_tailored',
            label: 'مخصّصة للوصف الوظيفي المطلوب (JD)',
            auto: Boolean(report.jd),
            ok: Boolean(report.jd && report.jd.coverage >= 65),
            hint: 'الصق الوصف الوظيفي للتأكد من تغطية 65% على الأقل.'
        },
        {
            id: 'links_check',
            label: 'مراجعة روابط LinkedIn وGitHub والتأكد أنها تعمل',
            auto: false,
            ok: false,
            hint: 'تحقق يدويًا من فتح الروابط بصيغة عامة بدون تسجيل دخول.'
        },
        {
            id: 'spell_check',
            label: 'مراجعة إملائية ولغوية نهائية قبل الإرسال',
            auto: false,
            ok: false,
            hint: 'اقرأ السيرة بصوت عالٍ لاكتشاف الأخطاء البسيطة.'
        }
    ];
}
