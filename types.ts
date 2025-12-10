export interface SubFeature {
  name: string;
  score: number;
}

export interface FacialAlignment {
  feature: string;
  score: number;
  details?: SubFeature[];
}

export interface CelebrityMatch {
  name: string;
  likeness_percentage: number;
  reason: string;
  celebrity_photo_url: string;
  facial_alignment_details: FacialAlignment[];
}

export interface GeminiResponse {
  celebrities: CelebrityMatch[];
}