import type { RankingExplanation as Explanation } from '@/core/model/travel';
export function RankingExplanation({ explanation }: { explanation: Explanation }) {
  return (
    <section>
      <h4 className="mb-3 font-medium">A closer look at this escape</h4>
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        {explanation.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        {explanation.limitations}
      </p>
    </section>
  );
}
