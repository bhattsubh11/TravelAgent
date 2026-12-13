/** The fixed preference list of the middle tier. It rejects any other value. */
export const preferences = [
  'Romance',
  'Beach',
  'Nature',
  'Adventure',
  'Luxury',
  'Culture',
  'Food',
  'Wellness',
  'Quiet',
  'Mountains',
  'Nightlife',
  'Shopping',
  'Wildlife',
  'Budget',
] as const;
export const maxTravellers = 20;
export type CountryCode = 'ID' | 'TH' | 'VN' | 'JP' | 'SG';
export interface Country {
  code: CountryCode;
  name: string;
  tagline: string;
  image: string;
  imageCredit: string;
  imageCreditUrl: string;
}
/** One country from the middle-tier allow-list (`GET /api/v1/countries`). */
export interface CountryInfo {
  code: string;
  name: string;
}
export const currencies = ['INR', 'USD', 'EUR', 'GBP', 'SGD', 'JPY'] as const;
/** Matches the middle-tier `ResearchRequest` contract. Empty optional text means "not supplied". */
export interface TravelSearchRequest {
  country: string;
  destination?: string;
  budget: number;
  currency: string;
  durationDays: number;
  /** The budget covers all travellers. */
  travellers: number;
  origin?: string;
  departureDate?: string;
  preferences: string[];
}
/** The normal path of a job, in order. These are the middle-tier status names. */
export const progressStatuses = [
  'Queued',
  'PreparingResearch',
  'DiscoveringDestinations',
  'CollectingSources',
  'EvaluatingSources',
  'RankingDestinations',
  'Completed',
] as const;
/** `WaitingForCollection` is not on the normal path. Only a country without new data has it. */
export const jobStatuses = [
  ...progressStatuses,
  'WaitingForCollection',
  'Failed',
  'Cancelled',
] as const;
export type JobStatus = (typeof jobStatuses)[number];
export const isTerminalStatus = (status: JobStatus) =>
  status === 'Completed' || status === 'Failed' || status === 'Cancelled';
export interface StageView {
  status: JobStatus;
  at: string;
  attempt: number;
}
export interface ResearchJob {
  id: string;
  request: TravelSearchRequest;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  attempt: number;
  errorCode: string | null;
  stages: StageView[];
}
/** Score parts, each from 0 to 1. */
export interface DestinationScores {
  budget: number;
  romance: number;
  preferences: number;
  season: number;
  convenience: number;
  confidence: number;
}
export interface SourceEvidence {
  id: string;
  title: string;
  url: string;
  summary: string;
  retrievedAt: string;
  isMock: boolean;
  /** 0 to 100. */
  relevanceScore: number;
}
export interface RankingExplanation {
  summary: string;
  highlights: string[];
  limitations: string;
}
export interface DestinationRankingResult {
  rank: number;
  name: string;
  estimatedCost: number | null;
  currency: string;
  /** 0 to 100. */
  score: number;
  components: DestinationScores;
  explanation: RankingExplanation;
  evidence: SourceEvidence[];
  isMock: boolean;
}
export interface ResearchResults {
  jobId: string;
  destinations: DestinationRankingResult[];
  warnings: string[];
  isMock: boolean;
}
