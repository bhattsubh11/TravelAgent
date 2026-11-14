import { Check, Circle, LoaderCircle } from 'lucide-react';
import type { ResearchStage } from '@/core/model/travel';
export function StageList({
  stages,
  currentIndex,
}: {
  stages: readonly ResearchStage[];
  currentIndex: number;
}) {
  return (
    <ol className="stage-list">
      {stages.map((stage, index) => (
        <li
          key={stage}
          data-state={index < currentIndex ? 'done' : index === currentIndex ? 'active' : 'waiting'}
          aria-current={index === currentIndex ? 'step' : undefined}
        >
          <span className="stage-marker">
            {index < currentIndex ? (
              <Check size={17} />
            ) : index === currentIndex ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Circle size={10} />
            )}
          </span>
          <span>{stage}</span>
          <span className="ml-auto text-xs">
            {index < currentIndex ? 'Done' : index === currentIndex ? 'In progress' : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}
