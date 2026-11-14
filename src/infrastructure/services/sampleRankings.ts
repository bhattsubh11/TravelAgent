import { destinations } from '@/core/model/catalog';
import type {
  DestinationRankingResult,
  TravelSearchRequest,
  CountryCode,
} from '@/core/model/travel';
const baseCosts: Record<CountryCode, number> = {
  ID: 76000,
  TH: 68000,
  VN: 58000,
  JP: 180000,
  SG: 125000,
};
const tourismLinks: Record<CountryCode, string> = {
  ID: 'https://www.indonesia.travel/',
  TH: 'https://www.tourismthailand.org/',
  VN: 'https://vietnam.travel/',
  JP: 'https://www.japan.travel/en/',
  SG: 'https://www.visitsingapore.com/',
};
export function sampleRankings(request: TravelSearchRequest): DestinationRankingResult[] {
  return destinations
    .filter(
      (d) =>
        d.country === request.country &&
        (request.destinationId === 'all' || d.id === request.destinationId),
    )
    .slice(0, 10)
    .map((destination, index) => ({
      rank: index + 1,
      destination,
      estimatedTotalInr: baseCosts[request.country] + index * 6500,
      score: 96 - index * 3,
      preferenceMatches: destination.preferences.filter((p) => request.preferences.includes(p)),
      fictional: true,
      explanation: {
        summary: `${destination.name} pairs time together with ${destination.preferences.slice(1).join(' and ').toLowerCase()}. A little inspiration for your next chapter.`,
        highlights: [
          'An unhurried escape designed around time for two',
          `Sample themes: ${destination.preferences.join(', ')}`,
          'Explore local food, gentle mornings, and memorable surroundings',
        ],
        limitations: `Fictional fixture for a 6-day trip for two, including a sample allowance for transport, stays, and meals. Not adjusted for your ${request.durationDays}-day request, departure date, or live availability. Scores and order are fixed demo data, not a calculated recommendation.`,
      },
      sources: [
        {
          id: `${destination.id}-guide`,
          title: `Explore ${destination.countryName} · official tourism website`,
          url: tourismLinks[request.country],
          kind: 'Destination guide',
          verified: false,
          note: 'An external starting point for your own research. This site has not been fetched or used to validate the sample ranking.',
        },
      ],
    }));
}
