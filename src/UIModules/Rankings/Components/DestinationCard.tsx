import { ChevronDown, MapPin } from 'lucide-react';
import type { DestinationRankingResult } from '@/core/model/travel';
import { TravelImage } from '@/shared/components/TravelImage';
import { formatMoney } from '@/shared/lib/utils';
import { scoreLabels } from '../Models/rankings';
import { ScoreIndicator } from './ScoreIndicator';
import { RankingExplanation } from './RankingExplanation';
import { SourceEvidence } from './SourceEvidence';
export function DestinationCard({
  result,
  countryName,
  travellers,
  image,
  imageCredit,
  imageCreditUrl,
}: {
  result: DestinationRankingResult;
  countryName: string;
  travellers: number;
  image: string;
  imageCredit?: string;
  imageCreditUrl?: string;
}) {
  return (
    <article className="destination-card">
      <div className="destination-photo">
        <TravelImage src={image} alt={`Illustrative travel photograph for ${countryName}`} />
        <span className="rank-badge">{String(result.rank).padStart(2, '0')}</span>
        {imageCredit && (
          <a href={imageCreditUrl} target="_blank" rel="noreferrer" className="destination-credit">
            Photo: {imageCredit} · illustrative
          </a>
        )}
      </div>
      <div className="destination-content">
        <div className="destination-heading">
          <div>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin size={12} />
              {countryName}
            </span>
            <h2>{result.name}</h2>
          </div>
          <ScoreIndicator score={result.score} isMock={result.isMock} />
        </div>
        <p className="ranking-summary">{result.explanation.summary}</p>
        <dl
          aria-label={`Score parts for ${result.name}`}
          className="my-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3"
        >
          {scoreLabels.map(({ key, label }) => (
            <div key={key}>
              <dt className="flex justify-between text-xs text-muted-foreground">
                <span>{label}</span>
                <span>{Math.round(result.components[key] * 100)}%</span>
              </dt>
              <dd>
                <meter
                  className="w-full"
                  min="0"
                  max="1"
                  value={result.components[key]}
                  aria-label={label}
                />
              </dd>
            </div>
          ))}
        </dl>
        <div className="cost-line">
          <span>
            {result.estimatedCost === null ? (
              <strong>Cost not available</strong>
            ) : (
              <>
                <strong>{formatMoney(result.estimatedCost, result.currency)}</strong>
                <span className="ml-2 text-xs text-muted-foreground">
                  for {travellers === 1 ? '1 person' : `${travellers} people`} ·{' '}
                  {result.isMock ? 'fictional estimate' : 'estimate'}
                  {travellers > 1 &&
                    ` · ${formatMoney(result.estimatedCost / travellers, result.currency)} per person`}
                </span>
              </>
            )}
          </span>
        </div>
        <details className="destination-details">
          <summary>
            Why this escape? <ChevronDown size={16} />
          </summary>
          <div className="pt-5">
            <RankingExplanation explanation={result.explanation} />
            <SourceEvidence sources={result.evidence} />
          </div>
        </details>
      </div>
    </article>
  );
}
