// ثوابت وتسميات عربية مشتركة بين الواجهة والخادم: المناخات، والمساحات، والسقي، والماء، والتقييم، والصور.

export const CLIMATES = ["hot_dry", "coastal_humid", "temperate"] as const;
export type Climate = (typeof CLIMATES)[number];
export const CLIMATE_LABELS: Record<Climate, string> = {
  hot_dry: "حار جاف",
  coastal_humid: "ساحلي رطب",
  temperate: "معتدل",
};

export const SPACE_TYPES = ["roof", "yard", "balcony", "school_garden"] as const;
export type SpaceType = (typeof SPACE_TYPES)[number];
export const SPACE_LABELS: Record<SpaceType, string> = {
  roof: "سطح",
  yard: "فناء",
  balcony: "شرفة",
  school_garden: "حديقة مدرسة",
};

export const WATERING = ["daily", "weekly", "limited"] as const;
export type Watering = (typeof WATERING)[number];
export const WATERING_LABELS: Record<Watering, string> = {
  daily: "يومي",
  weekly: "أسبوعي",
  limited: "محدود",
};

export const WATER_NEEDS = ["low", "medium", "high"] as const;
export type WaterNeed = (typeof WATER_NEEDS)[number];
export const WATER_NEED_LABELS: Record<WaterNeed, string> = {
  low: "منخفض",
  medium: "متوسط",
  high: "مرتفع",
};

/** الاحتياجات المائية التي يسمح بها كل مستوى من توفر السقي */
export const WATER_COMPAT: Record<Watering, WaterNeed[]> = {
  daily: ["low", "medium", "high"],
  weekly: ["low", "medium"],
  limited: ["low"],
};

export const RATINGS = ["good", "medium", "needs_improvement"] as const;
export type Rating = (typeof RATINGS)[number];
export const RATING_LABELS: Record<Rating, string> = {
  good: "جيد",
  medium: "متوسط",
  needs_improvement: "يحتاج إلى تحسين",
};

export const PHOTO_BUCKET = "ghars-photos";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const MAX_AREA = 10000;
export const STALE_DAYS = 14;
