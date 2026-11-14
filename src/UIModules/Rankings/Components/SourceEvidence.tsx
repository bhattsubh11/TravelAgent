import { ArrowUpRight } from 'lucide-react';
import type { SourceEvidence as Evidence } from '@/core/model/travel';
export function SourceEvidence({ sources }: { sources: Evidence[] }) {
  return (
    <section className="mt-6">
      <h4 className="font-medium">Source evidence · demo placeholders</h4>
      <p className="mb-3 mt-1 text-xs text-muted-foreground">
        These links are research starting points, not verified evidence.
      </p>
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
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{source.note}</p>
        </div>
      ))}
    </section>
  );
}
