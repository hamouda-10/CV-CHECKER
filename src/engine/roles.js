// مكتبة كلمات مفتاحية حسب المسمى الوظيفي — ما تبحث عنه أنظمة الفلترة فعليًا.
// المقارنة نصية داخل المتصفح فقط.

export const ROLES = [
    {
        id: 'frontend', name: 'واجهات أمامية', aliases: ['frontend', 'front-end', 'front end', 'واجهات', 'فرونت', 'ui developer', 'react developer'],
        groups: [
            { name: 'اللغات', terms: ['JavaScript', 'TypeScript', 'HTML', 'CSS'] },
            { name: 'أطر ومكتبات', terms: ['React', 'Next.js', 'Vue', 'Angular', 'Tailwind', 'Sass', 'Redux'] },
            { name: 'واجهات وبيانات', terms: ['REST API', 'GraphQL', 'Responsive', 'Accessibility', 'RTL', 'Performance'] },
            { name: 'أدوات وجودة', terms: ['Git', 'Webpack', 'Vite', 'Jest', 'Testing', 'Figma', 'CI/CD'] }
        ]
    },
    {
        id: 'backend', name: 'خدمات خلفية', aliases: ['backend', 'back-end', 'back end', 'باك اند', 'خدمات خلفية', 'server', 'api developer'],
        groups: [
            { name: 'اللغات', terms: ['Node.js', 'Python', 'Java', 'C#', 'PHP', 'Go'] },
            { name: 'أطر', terms: ['Express', 'NestJS', 'Django', 'Laravel', '.NET', 'Spring'] },
            { name: 'بيانات', terms: ['SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Data Modeling'] },
            { name: 'بنية وتشغيل', terms: ['REST API', 'GraphQL', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Microservices', 'Authentication', 'Testing'] }
        ]
    },
    {
        id: 'fullstack', name: 'فل ستاك', aliases: ['fullstack', 'full-stack', 'full stack', 'فل ستاك', 'fullstack developer'],
        groups: [
            { name: 'أساسيات', terms: ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'Git'] },
            { name: 'واجهة', terms: ['React', 'Next.js', 'Vue', 'Tailwind', 'Responsive'] },
            { name: 'خلفية', terms: ['Node.js', 'Express', 'REST API', 'Authentication', 'Testing'] },
            { name: 'بيانات وتشغيل', terms: ['SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'CI/CD', 'AWS'] }
        ]
    },
    {
        id: 'mobile', name: 'تطبيقات موبايل', aliases: ['mobile', 'موبايل', 'ios', 'android', 'flutter', 'react native', 'تطبيقات'],
        groups: [
            { name: 'اللغات', terms: ['Dart', 'Swift', 'Kotlin', 'Java', 'JavaScript'] },
            { name: 'أطر', terms: ['Flutter', 'React Native', 'SwiftUI', 'Jetpack Compose'] },
            { name: 'تكامل', terms: ['REST API', 'Firebase', 'Push Notifications', 'Offline Storage', 'State Management'] },
            { name: 'جودة وإطلاق', terms: ['Git', 'CI/CD', 'Testing', 'App Store', 'Play Store', 'Performance'] }
        ]
    },
    {
        id: 'data', name: 'بيانات وتحليل', aliases: ['data', 'بيانات', 'data analyst', 'data scientist', 'تحليل بيانات', 'bi'],
        groups: [
            { name: 'اللغات والأدوات', terms: ['Python', 'SQL', 'Excel', 'Pandas', 'NumPy'] },
            { name: 'تحليل وعرض', terms: ['Power BI', 'Tableau', 'Visualization', 'Statistics', 'A/B Testing'] },
            { name: 'هندسة بيانات', terms: ['ETL', 'Data Modeling', 'Airflow', 'Spark', 'Data Warehouse'] },
            { name: 'تعلّم آلي', terms: ['Machine Learning', 'scikit-learn', 'TensorFlow', 'Feature Engineering'] }
        ]
    }
];

const ALIASES = {
    'JavaScript': ['javascript', 'js', 'جافاسكربت'],
    'TypeScript': ['typescript', 'ts'],
    'Node.js': ['node.js', 'nodejs', 'node js', 'node'],
    'Next.js': ['next.js', 'nextjs'],
    'React': ['react', 'رياكت'],
    'Vue': ['vue', 'vue.js', 'vuejs'],
    'Tailwind': ['tailwind'],
    'REST API': ['rest', 'rest api', 'restful'],
    'Accessibility': ['accessibility', 'a11y', 'إتاحة الوصول', 'اتاحة الوصول'],
    'Responsive': ['responsive', 'متجاوب'],
    'Performance': ['performance', 'أداء'],
    'Testing': ['testing', 'unit test', 'اختبارات', 'اختبار'],
    'CI/CD': ['ci/cd', 'cicd', 'continuous integration'],
    'C#': ['c#', 'csharp', 'c sharp'],
    '.NET': ['.net', 'dotnet', 'asp.net'],
    'SQL': ['sql', 'mysql', 'postgres', 'postgresql'],
    'PostgreSQL': ['postgresql', 'postgres'],
    'Machine Learning': ['machine learning', 'تعلم الآلة', 'تعلّم الآلة', 'ml'],
    'Power BI': ['power bi', 'powerbi'],
    'Data Modeling': ['data modeling', 'data modelling', 'نمذجة البيانات'],
    'State Management': ['state management', 'redux', 'bloc', 'provider'],
    'Authentication': ['authentication', 'auth', 'مصادقة', 'تسجيل الدخول']
};

function norm(s) {
    return String(s || '')
        .toLowerCase()
        .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ');
}

export function detectRole(text) {
    const t = norm(text);
    let best = null;
    for (const r of ROLES) {
        for (const a of r.aliases) {
            if (t.includes(norm(a))) {
                const score = norm(a).length;
                if (!best || score > best.score) best = { id: r.id, score };
            }
        }
    }
    return best ? best.id : null;
}

function hasTerm(t, term) {
    const variants = ALIASES[term] || [term.toLowerCase()];
    return variants.some(v => t.includes(norm(v)));
}

export function compareRole(roleId, cvText) {
    const role = ROLES.find(r => r.id === roleId) || ROLES[0];
    const t = norm(cvText);
    const groups = role.groups.map(g => ({
        name: g.name,
        terms: g.terms.map(term => ({ term, found: hasTerm(t, term) }))
    }));
    const all = groups.flatMap(g => g.terms);
    const found = all.filter(x => x.found);
    return {
        role,
        groups,
        total: all.length,
        foundCount: found.length,
        missingCount: all.length - found.length,
        coverage: all.length ? Math.round((found.length / all.length) * 100) : 0,
        missing: all.filter(x => !x.found).map(x => x.term)
    };
}
