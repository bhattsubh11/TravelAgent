export const preferences = [
  'Romance',
  'Beaches',
  'Nature',
  'Adventure',
  'Luxury',
  'Culture',
  'Food',
  'Wellness',
] as const;
export type TravelPreference = (typeof preferences)[number];
export type CountryCode = 'ID' | 'TH' | 'VN' | 'JP' | 'SG';
export interface Country {
  code: CountryCode;
  name: string;
  tagline: string;
  image: string;
  imageCredit: string;
  imageCreditUrl: string;
}
export interface TravelSearchRequest {
  country: CountryCode;
  destinationId: string;
  budgetInr: number;
  durationDays: number;
  departureDate?: string;
  preferences: TravelPreference[];
}
export interface TravelDestination {
  id: string;
  name: string;
  country: CountryCode;
  countryName: string;
  image: string;
  imageCredit: string;
  imageCreditUrl: string;
  preferences: TravelPreference[];
}
export const researchStages = [
  'Preparing research',
  'Discovering destinations',
  'Collecting travel articles and vlogs',
  'Evaluating source relevance',
  'Ranking destinations',
  'Completed',
] as const;
export type ResearchStage = (typeof researchStages)[number];
export interface ResearchJob {
  id: string;
  request: TravelSearchRequest;
  createdAt: number;
  expiresAt: number;
  status: 'running' | 'completed' | 'cancelled';
  stage: ResearchStage;
  stageIndex: number;
  simulation: boolean;
}
export interface SourceEvidence {
  id: string;
  title: string;
  url: string;
  kind: 'Destination guide' | 'Travel inspiration';
  verified: boolean;
  note: string;
}
export interface RankingExplanation {
  summary: string;
  highlights: string[];
  limitations: string;
}
export interface DestinationRankingResult {
  rank: number;
  destination: TravelDestination;
  estimatedTotalInr: number;
  score: number;
  preferenceMatches: TravelPreference[];
  explanation: RankingExplanation;
  sources: SourceEvidence[];
  fictional: boolean;
}
