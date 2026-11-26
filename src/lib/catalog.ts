// Shared catalog logic: BookAuthority-style categories, popularity ranking and
// links to the sister sites (biographies.elhellal.com, quotes.elhellal.com).
import books from "../data/books.json";
import sister from "../data/sister.json";

export type Book = (typeof books)[number];
type Bio = { name: string; image?: string; tagline?: string };
type BookQuotes = { count: number; likes: number; top: { id: string; text: string; likes: number }[] };

const bios = sister.bios as Record<string, Bio>;
const quoteAuthors = new Set(sister.quoteAuthors as string[]);
const authorImages = sister.authorImages as Record<string, string>;
const bookQuotes = sister.quotes as Record<string, BookQuotes>;

export const SITE = "https://books.elhellal.com";
export const fmt = (n: number) => n.toLocaleString("ar-EG");
/** «كتاب واحد» / «كتابان» / «٥ كتب» / «١٢ كتاباً». */
export const countBooks = (n: number) =>
    n === 1 ? "كتاب واحد" : n === 2 ? "كتابان" : n <= 10 ? `${fmt(n)} كتب` : `${fmt(n)} كتاباً`;

// ---- Sister-site links -------------------------------------------------------

const enc = encodeURIComponent;
export const bioUrl = (authorSlug: string) =>
    bios[authorSlug] ? `https://biographies.elhellal.com/${enc(authorSlug)}/` : null;
export const authorQuotesUrl = (authorSlug: string) =>
    quoteAuthors.has(authorSlug) ? `https://quotes.elhellal.com/${enc(authorSlug)}/` : null;
/** Where an author's name links: their biography, else their quotes page. */
export const authorUrl = (authorSlug: string) => bioUrl(authorSlug) ?? authorQuotesUrl(authorSlug);
export const authorImage = (authorSlug: string) => bios[authorSlug]?.image ?? authorImages[authorSlug] ?? null;
export const authorTagline = (authorSlug: string) => bios[authorSlug]?.tagline ?? null;
export const bookQuotesUrl = (b: Book) => (b.quotesSlug ? `https://quotes.elhellal.com/book/${enc(b.quotesSlug)}/` : null);
export const quotesOf = (b: Book): BookQuotes | null => (b.quotesSlug ? bookQuotes[b.quotesSlug] ?? null : null);

/** Popularity = total Goodreads likes of the book's quotes on quotes.elhellal.com. */
export const popularity = (b: Book) => quotesOf(b)?.likes ?? 0;
export const byPopularity = (list: Book[]) => [...list].sort((a, b) => popularity(b) - popularity(a));

// ---- Categories (BookAuthority's groups and /books/best-*-books URLs) ----------

export type Category = {
    slug: string; // URL: /books/best-<slug>-books/
    name: string; // «روايات الفانتازيا»
    singular: string; // used in titles: «أفضل ١٢ رواية فانتازيا»
    group: string; // top-level group id
    intro: string;
    match: (b: Book) => boolean;
};

export const GROUPS: { id: string; name: string; en: string }[] = [
    { id: "fiction", name: "الأدب والروايات", en: "Fiction" },
    { id: "biographies", name: "السير والمذكرات", en: "Biographies" },
    { id: "social-sciences", name: "العلوم الإنسانية", en: "Social Sciences" },
    { id: "money", name: "المال والاقتصاد", en: "Money" },
    { id: "entertainment", name: "الفنون والمسرح", en: "Entertainment" },
    { id: "history", name: "التاريخ", en: "History" },
];

const g = (b: Book) => b.genre ?? "";
const has = (...words: string[]) => (b: Book) => words.some((w) => g(b).includes(w));

export const CATEGORIES: Category[] = [
    {
        slug: "fiction",
        name: "الروايات",
        singular: "رواية",
        group: "fiction",
        intro: "روايات عربية وعالمية تستحق القراءة، من الأدب الكلاسيكي إلى الروايات المعاصرة الحائزة على الجوائز، مع ملخص كامل لكل رواية وأشهر اقتباساتها.",
        match: (b) => g(b).startsWith("رواية") || g(b) === "قصص مترابطة" || g(b) === "رعب",
    },
    {
        slug: "classic",
        name: "الكلاسيكيات",
        singular: "كتاب كلاسيكي",
        group: "fiction",
        intro: "أعمال صمدت أمام الزمن: روايات ومسرحيات وكتب كُتبت قبل القرن العشرين وما زالت تُقرأ وتُدرَّس وتُقتبس إلى اليوم.",
        match: (b) => g(b) === "أدب تراثي" || (typeof b.year === "number" && b.year < 1900),
    },
    {
        slug: "fantasy",
        name: "روايات الفانتازيا",
        singular: "رواية فانتازيا",
        group: "fiction",
        intro: "عوالم سحرية ومخلوقات أسطورية ورحلات خارج المألوف: أفضل روايات الفانتازيا لمن يحب الخيال الواسع، من تولكين ورولينغ إلى نيل غايمان.",
        match: has("فانتازيا"),
    },
    {
        slug: "science-fiction",
        name: "روايات الخيال العلمي والديستوبيا",
        singular: "رواية خيال علمي",
        group: "fiction",
        intro: "مستقبلات مظلمة وأنظمة شمولية ورحلات بين المجرات: روايات الخيال العلمي والديستوبيا التي تسأل إلى أين يمضي الإنسان.",
        match: has("خيال علمي", "ديستوبية"),
    },
    {
        slug: "historical-fiction",
        name: "الروايات التاريخية",
        singular: "رواية تاريخية",
        group: "fiction",
        intro: "روايات تعيد إحياء الماضي: الأندلس وحروب أوروبا والقرون الأولى، بعيون شخصيات عاشت تلك اللحظات.",
        match: has("رواية تاريخية", "فانتازيا تاريخية"),
    },
    {
        slug: "romance",
        name: "الروايات الرومانسية",
        singular: "رواية رومانسية",
        group: "fiction",
        intro: "قصص حب لا تُنسى، من جين أوستن إلى نيكولاس سباركس: روايات رومانسية مؤثرة مع ملخصاتها وأجمل ما قيل فيها.",
        match: has("رومانسية"),
    },
    {
        slug: "young-adult",
        name: "روايات الناشئة",
        singular: "رواية للناشئة",
        group: "fiction",
        intro: "روايات كُتبت للشباب والمراهقين وأحبّها الكبار أيضاً: قصص عن النضج والصداقة والهوية والحب الأول.",
        match: has("ناشئة"),
    },
    {
        slug: "graphic-novel",
        name: "الروايات المصورة",
        singular: "رواية مصورة",
        group: "fiction",
        intro: "حين تلتقي الكلمة بالرسم: أفضل الروايات المصورة والقصص المرسومة التي غيّرت نظرة القرّاء إلى هذا الفن.",
        match: has("رواية مصورة"),
    },
    {
        slug: "short-stories",
        name: "المجموعات القصصية",
        singular: "مجموعة قصصية",
        group: "fiction",
        intro: "قصص قصيرة تُقرأ في جلسة وتبقى طويلاً: أفضل المجموعات القصصية العربية والعالمية.",
        match: has("مجموعة قصصية", "قصص مترابطة"),
    },
    {
        slug: "humor",
        name: "الأدب الساخر والكوميدي",
        singular: "كتاب ساخر",
        group: "fiction",
        intro: "كتب تُضحكك وتُفكّرك في آن: روايات ساخرة ومسرحيات كوميدية وخيال علمي لا يأخذ نفسه بجدية.",
        match: has("ساخرة", "كوميدي", "فكاهية"),
    },
    {
        slug: "fable",
        name: "الحكايات الرمزية والخرافية",
        singular: "حكاية",
        group: "fiction",
        intro: "حكايات بسيطة في ظاهرها عميقة في معناها: قصص رمزية وخرافية يقرؤها الصغار ويفهمها الكبار.",
        match: (b) => has("حكاية", "حكايات")(b) || b.slug.includes("مزرعة-الحيوان"),
    },
    {
        slug: "poetry",
        name: "دواوين الشعر",
        singular: "ديوان",
        group: "fiction",
        intro: "دواوين وقصائد خالدة مع قراءة في أبرز أفكارها وأجمل أبياتها.",
        match: has("شعر"),
    },
    {
        slug: "horror",
        name: "روايات الرعب",
        singular: "رواية رعب",
        group: "fiction",
        intro: "روايات تُقرأ والأضواء مضاءة: أفضل كتب الرعب والغموض.",
        match: has("رعب"),
    },
    {
        slug: "autobiography",
        name: "السير الذاتية والمذكرات",
        singular: "سيرة ذاتية",
        group: "biographies",
        intro: "حياة كتبها أصحابها: سير ذاتية ومذكرات ورحلات يروي فيها كتّاب ومفكرون تجاربهم بأصواتهم.",
        match: has("سيرة", "مذكرات"),
    },
    {
        slug: "letters",
        name: "كتب الرسائل",
        singular: "كتاب رسائل",
        group: "biographies",
        intro: "رسائل كُتبت لشخص واحد ثم صارت للجميع: أشهر كتب الرسائل الأدبية.",
        match: has("رسائل"),
    },
    {
        slug: "philosophy",
        name: "كتب الفلسفة",
        singular: "كتاب فلسفة",
        group: "social-sciences",
        intro: "أسئلة الوجود والمعنى والأخلاق: كتب فلسفية وأعمال أدبية ذات عمق فلسفي، من ماركوس أوريليوس إلى نيتشه.",
        match: has("فلسف"),
    },
    {
        slug: "society-and-culture",
        name: "كتب الفكر والمجتمع",
        singular: "كتاب فكري",
        group: "social-sciences",
        intro: "كتب تقرأ المجتمع العربي وتحولاته: الفكر والثقافة وعلم الاجتماع والمقالات التي تطرح أسئلة النهضة والتقدم.",
        match: has("فكر", "علم اجتماع", "مقالات"),
    },
    {
        slug: "economics",
        name: "كتب الاقتصاد والإدارة",
        singular: "كتاب اقتصاد",
        group: "money",
        intro: "كتب تشرح الاقتصاد والتنمية والإدارة بلغة يفهمها القارئ العام.",
        match: (b) => has("اقتصاد", "إدارة")(b) || b.slug.includes("التنمية-الاقتصادية"),
    },
    {
        slug: "theater",
        name: "المسرحيات",
        singular: "مسرحية",
        group: "entertainment",
        intro: "أعظم ما كُتب للمسرح، من تراجيديات شكسبير إلى كوميدياته: ملخص كامل لكل مسرحية وأشهر حواراتها.",
        match: has("مسرحية"),
    },
    {
        slug: "award-winning",
        name: "الكتب الحائزة على جوائز",
        singular: "كتاب حائز على جائزة",
        group: "fiction",
        intro: "كتب نالت أرفع الجوائز الأدبية، من البوكر العربية إلى نوبل وبوليتزر.",
        match: (b) => Boolean(b.award),
    },
];

/** Categories with fewer books get no page (thin lists hurt more than they help). */
export const MIN_BOOKS = 2;

export const booksIn = (c: Category) => byPopularity(books.filter(c.match));
export const liveCategories = CATEGORIES.filter((c) => booksIn(c).length >= MIN_BOOKS);
export const categoryUrl = (c: Category) => `/books/best-${c.slug}-books/`;
export const categoriesOf = (b: Book) => liveCategories.filter((c) => c.match(b));
export const groupOf = (c: Category) => GROUPS.find((gr) => gr.id === c.group)!;
export const listTitle = (c: Category) => `أفضل ${c.name}`;

/** Books in the order they were added to books.json: the last entries are the newest. */
export const newest = (n: number) => [...books].reverse().slice(0, n);
export const allBooks = books as Book[];
