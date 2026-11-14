import { ChevronDown, Heart, MapPin } from 'lucide-react';
import type { DestinationRankingResult } from '@/core/model/travel';
import { TravelImage } from '@/shared/components/TravelImage';
import { formatInr } from '@/shared/lib/utils';
import { ScoreIndicator } from './ScoreIndicator';
import { RankingExplanation } from './RankingExplanation';
import { SourceEvidence } from './SourceEvidence';
export function DestinationCard({ result }: { result: DestinationRankingResult }) {
  return (
    <article className="destination-card">
      <div className="destination-photo">
        <TravelImage
          src={result.destination.image}
          alt={`Illustrative travel photograph for ${result.destination.countryName}`}
        />
        <span className="rank-badge">{String(result.rank).padStart(2, '0')}</span>
        <a
          href={result.destination.imageCreditUrl}
          target="_blank"
          rel="noreferrer"
          className="destination-credit"
        >
          Photo: {result.destination.imageCredit} · illustrative
        </a>
      </div>
      <div className="destination-content">
        <div className="destination-heading">
          <div>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin size={12} />
              {result.destination.countryName}
            </span>
            <h2>{result.destination.name}</h2>
          </div>
          <ScoreIndicator score={result.score} />
        </div>
        <p className="ranking-summary">{result.explanation.summary}</p>
        <div className="my-4 flex flex-wrap gap-2">
          {result.preferenceMatches.length ? (
            result.preferenceMatches.map((preference) => (
              <span className="match-chip" key={preference}>
                <Heart size={11} />
                {preference}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">
              A different mood to explore · no selected preference matches
            </span>
          )}
        </div>
        <div className="cost-line">
          <span>
            <strong>{formatInr(result.estimatedTotalInr)}</strong>
            <span className="ml-2 text-xs text-muted-foreground">for two · fictional estimate</span>
          </span>
        </div>
        <details className="destination-details">
          <summary>
            Why this escape? <ChevronDown size={16} />
          </summary>
          <div className="pt-5">
            <RankingExplanation explanation={result.explanation} />
            <SourceEvidence sources={result.sources} />
          </div>
        </details>
      </div>
    </article>
  );
}
