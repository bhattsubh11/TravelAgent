import { Check, Circle, LoaderCircle } from 'lucide-react';
import type { StageItem } from '../Models/research';
const time = (value: string) =>
  new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' }).format(new Date(value));
export function StageList({ stages }: { stages: readonly StageItem[] }) {
  return (
    <ol className="stage-list">
      {stages.map((stage) => (
        <li
          key={stage.status}
          data-state={stage.state}
          aria-current={stage.state === 'active' ? 'step' : undefined}
        >
          <span className="stage-marker">
            {stage.state === 'done' ? (
              <Check size={17} />
            ) : stage.state === 'active' ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Circle size={10} />
            )}
          </span>
          <span>{stage.label}</span>
          <span className="ml-auto text-xs">
            {stage.at ? (
              <time dateTime={stage.at}>{time(stage.at)}</time>
            ) : stage.state === 'active' ? (
              'In progress'
            ) : (
              ''
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
