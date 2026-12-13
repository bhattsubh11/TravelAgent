import type { StartResearchResult, TravelDiscoveryService } from '@/core/application/contracts';
import type {
  CountryInfo,
  ResearchJob,
  ResearchResults,
  TravelSearchRequest,
} from '@/core/model/travel';
import { ApiError, type HttpClient } from '../api/httpClient';
import type { components } from '../api/schema.d.ts';
type Schemas = components['schemas'];
const text = (value: string | undefined) => value?.trim() || undefined;
/** Build the `ResearchRequest` body. Empty optional fields are left out. */
export function toResearchRequest(request: TravelSearchRequest): Schemas['ResearchRequest'] {
  return {
    country: request.country,
    destination: text(request.destination),
    budget: request.budget,
    currency: request.currency,
    durationDays: request.durationDays,
    travellers: request.travellers,
    origin: text(request.origin),
    departureDate: text(request.departureDate),
    preferences: request.preferences.map((p) => p.trim()),
  };
}
/** Map the `JobView` body to the UI model. */
export function toResearchJob(view: Schemas['JobView']): ResearchJob {
  const { request } = view;
  return {
    id: view.jobId,
    request: {
      country: request.country,
      destination: request.destination ?? undefined,
      budget: Number(request.budget),
      currency: request.currency,
      durationDays: Number(request.durationDays),
      travellers: Number(request.travellers ?? 1),
      origin: request.origin ?? undefined,
      departureDate: request.departureDate ?? undefined,
      preferences: request.preferences,
    },
    status: view.status,
    createdAt: view.createdAt,
    updatedAt: view.updatedAt,
    attempt: Number(view.attempt),
    errorCode: view.errorCode,
    stages: view.stages.map((s) => ({ status: s.status, at: s.at, attempt: Number(s.attempt) })),
  };
}
/** Map the `ResearchResults` body to the UI model. */
export function toResearchResults(body: Schemas['ResearchResults']): ResearchResults {
  return {
    jobId: body.jobId,
    warnings: body.warnings,
    isMock: body.isMock,
    destinations: body.destinations.map((d) => ({
      rank: Number(d.rank),
      name: d.name,
      estimatedCost: d.estimatedCost === null ? null : Number(d.estimatedCost),
      currency: d.currency,
      score: Number(d.score),
      components: {
        budget: Number(d.components.budget),
        romance: Number(d.components.romance),
        preferences: Number(d.components.preferences),
        season: Number(d.components.season),
        convenience: Number(d.components.convenience),
        confidence: Number(d.components.confidence),
      },
      explanation: d.explanation,
      isMock: d.isMock,
      evidence: d.evidence.map((e) => ({
        id: e.id,
        title: e.title,
        url: e.url,
        summary: e.summary,
        retrievedAt: e.retrievedAt,
        isMock: e.isMock,
        relevanceScore: Number(e.relevanceScore),
      })),
    })),
  };
}
/**
 * The real backend adapter for all UI operations on the Gateway.
 */
export class HttpTravelDiscoveryService implements TravelDiscoveryService {
  // A retry of the same request must send the same Idempotency-Key, so the backend keeps one job.
  private pending: { signature: string; key: string } | null = null;
  constructor(
    private readonly client: HttpClient,
    private readonly createKey: () => string = () => crypto.randomUUID(),
  ) {}
  async listCountries(): Promise<CountryInfo[]> {
    return this.client.request<Schemas['CountryInfo'][]>('/api/v1/countries');
  }
  async startResearch(request: TravelSearchRequest): Promise<StartResearchResult> {
    const body = toResearchRequest(request);
    const signature = JSON.stringify(body);
    if (this.pending?.signature !== signature) {
      this.pending = { signature, key: this.createKey() };
    }
    const { key } = this.pending;
    const accepted = await this.client.request<Schemas['JobAccepted']>('/api/v1/research/jobs', {
      method: 'POST',
      body,
      idempotencyKey: key,
    });
    // Success ends the action. The next identical search is a new job.
    this.pending = null;
    return { jobId: accepted.jobId };
  }
  async getResearchStatus(jobId: string): Promise<ResearchJob | null> {
    try {
      const view = await this.client.request<Schemas['JobView']>(
        `/api/v1/research/jobs/${encodeURIComponent(jobId)}`,
      );
      return toResearchJob(view);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }
  async getRankedResults(jobId: string): Promise<ResearchResults | null> {
    try {
      const body = await this.client.request<Schemas['ResearchResults']>(
        `/api/v1/research/jobs/${encodeURIComponent(jobId)}/results`,
      );
      return toResearchResults(body);
    } catch (error) {
      // 409 means the job is not complete. It is not a failure.
      if (error instanceof ApiError && error.status === 409) return null;
      throw error;
    }
  }
  async cancelResearch(jobId: string): Promise<ResearchJob | null> {
    try {
      await this.client.request(`/api/v1/research/jobs/${encodeURIComponent(jobId)}/cancel`, {
        method: 'POST',
      });
    } catch (error) {
      // 409: the job already ended. 404: there is no job. The read below shows the truth.
      if (!(error instanceof ApiError && (error.status === 409 || error.status === 404))) {
        throw error;
      }
    }
    return this.getResearchStatus(jobId);
  }
}
