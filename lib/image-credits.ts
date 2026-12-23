/**
 * حقوق الصور الفوتوغرافية في المنصة: مسار كل صورة داخل public/ واسم مصوّرها والموقع الذي نُشرت فيه.
 * دورها في المنصة: البنية العامة، ومصدر واحد لمسارات الصور في كل الصفحات.
 * الفكرة: تستورد الصفحات مسار الصورة من هنا، فتبقى صفحة مصادر الصور مطابقة لما يُعرض فعلًا.
 * مرتبطة بـ: app/credits/page.tsx، و app/page.tsx.
 */
export interface ImageCredit {
  /** المسار كما يُستخدم في الموقع (يبدأ بـ /images) */
  src: string;
  /** اسم المصوّر */
  photographer: string;
  /** موقع النشر */
  source: "Unsplash" | "Pexels";
  /** أين تظهر الصورة في الموقع */
  usage: string;
}

/** الصفحة الرئيسية لكل موقع نشر (للروابط في صفحة /credits) */
export const SOURCE_URLS: Record<ImageCredit["source"], string> = {
  Unsplash: "https://unsplash.com",
  Pexels: "https://www.pexels.com",
};

export const IMAGE_CREDITS = {
  hero: {
    src: "/images/hero/hero.webp",
    photographer: "Dmytro Koplyk",
    source: "Unsplash",
    usage: "بطل الصفحة الرئيسية، ورأس صفحة التحليل، وخلفية صفحة الدخول",
  },
  roof: {
    src: "/images/spaces/roof.webp",
    photographer: "Youhana Nassif",
    source: "Pexels",
    usage: "بطاقة السطح في الرئيسية، ورأس صفحة مشاريعي، وصور مشاريع السطح",
  },
  yard: {
    src: "/images/spaces/yard.webp",
    photographer: "Peter Danthy",
    source: "Pexels",
    usage: "بطاقة الفناء في الرئيسية، ورأس صفحة خطة الغرس، وصور مشاريع الفناء",
  },
  balcony: {
    src: "/images/spaces/balcony.webp",
    photographer: "Valter Zhara",
    source: "Pexels",
    usage: "بطاقة الشرفة، ورأس صفحة المتابعة",
  },
  "balcony-alt": {
    src: "/images/spaces/balcony-alt.webp",
    photographer: "linafoxy",
    source: "Pexels",
    usage: "شريط أدوات غرس في الرئيسية، وخلفية صفحة «عن غرس»",
  },
  school_garden: {
    src: "/images/spaces/school_garden.webp",
    photographer: "Gene Samit",
    source: "Pexels",
    usage: "بطاقة حديقة المدرسة",
  },
  "seedling-hand": {
    src: "/images/cta/seedling-hand.webp",
    photographer: "Jakob Schlothane",
    source: "Pexels",
    usage: "قسم «لماذا غرس؟» في الرئيسية، وصفحات الخطأ",
  },
} as const satisfies Record<string, ImageCredit>;

export type ImageKey = keyof typeof IMAGE_CREDITS;
