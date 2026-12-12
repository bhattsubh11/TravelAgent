import { ArrowUpRight } from 'lucide-react';
import type { SourceEvidence as Evidence } from '@/core/model/travel';
const date = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
export function SourceEvidence({ sources }: { sources: Evidence[] }) {
  if (!sources.length) {
    return <p className="mt-6 text-xs text-muted-foreground">No source evidence.</p>;
  }
  return (
    <section className="mt-6">
      <h4 className="font-medium">Source evidence</h4>
      {sources.map((source) => (
        <div key={source.id} className="border-t border-border py-3">
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-4"
          >
            {source.title}
            <ArrowUpRight size={14} />
          </a>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{source.summary}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {source.isMock && <strong>Mock source. </strong>}
            Relevance {source.relevanceScore}/100 · retrieved{' '}
            <time dateTime={source.retrievedAt}>{date(source.retrievedAt)}</time>
          </p>
        </div>
      ))}
    </section>
  );
}
