export function ScoreIndicator({ score, isMock }: { score: number; isMock: boolean }) {
  const label = isMock ? 'sample relevance' : 'relevance';
  return (
    <div className="score-indicator" aria-label={`Score ${score} out of 100, ${label}`}>
      <strong>
        {score}
        <small>/100</small>
      </strong>
      <span>{label}</span>
      <meter min="0" max="100" value={score} aria-label="Relevance" />
    </div>
  );
}
