export function ScoreIndicator({ score }: { score: number }) {
  return (
    <div className="score-indicator" aria-label={`Fictional relevance score ${score} out of 100`}>
      <strong>
        {score}
        <small>/100</small>
      </strong>
      <span>sample relevance</span>
      <meter min="0" max="100" value={score} aria-label="Sample relevance" />
    </div>
  );
}
