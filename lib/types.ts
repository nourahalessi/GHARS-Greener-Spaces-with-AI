// أنواع البيانات المشتركة: المدينة، والنبات، والمشروع، وتقرير المقارنة، وصور المتابعة، والاقتراح.
import type { Climate, Rating, SpaceType, Watering, WaterNeed } from "./constants";

export interface City {
  id: number;
  name: string;
  country: string;
  climate: Climate;
}

export interface Plant {
  id: number;
  name_ar: string;
  scientific_name: string;
  climates: Climate[];
  water_need: WaterNeed;
  sun_min: number;
  sun_max: number;
  mature_size: string;
  space_types: SpaceType[];
  care_note: string;
  /** رقم الصفحة في «دليل النباتات بمنطقة الرياض» (الهيئة العليا لتطوير مدينة الرياض، 1435هـ) */
  source_page: number | null;
}

export interface Project {
  id: string;
  user_id: string;
  city_id: number;
  space_type: SpaceType;
  area: number;
  sun_hours: number;
  watering: Watering;
  rating: Rating | null;
  notes: string[];
  ai_fallback: boolean;
  created_at: string;
}

export interface ComparisonReport {
  change: string;
  plant_status: string;
  tips: string[];
  compared_with: string;
  generated_at: string;
}

export interface GrowthPhoto {
  id: string;
  project_id: string;
  photo_path: string;
  uploaded_at: string;
  comparison_report: ComparisonReport | null;
}

export interface Recommendation {
  plant: Plant;
  reason: string;
}
