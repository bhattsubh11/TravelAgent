import { Compass, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
export function LoadingState({ label = 'Preparing your escape…' }: { label?: string }) {
  return (
    <div role="status" className="mx-auto max-w-3xl space-y-5 py-16">
      <p className="text-center text-muted-foreground">{label}</p>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-8 w-1/2" />
    </div>
  );
}
export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="state-panel">
      <Compass className="mx-auto mb-5 text-primary" size={32} />
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="my-4 text-muted-foreground">{description}</p>
      <Button asChild>
        <Link to="/">Plan a new escape</Link>
      </Button>
    </div>
  );
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="state-panel">
      <TriangleAlert className="mx-auto mb-5 text-destructive" />
      <h2 className="font-display text-3xl">A little detour</h2>
      <p className="my-4 text-muted-foreground">{message}</p>
      <div className="flex justify-center gap-3">
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
        <Button variant="outline" asChild>
          <Link to="/">New search</Link>
        </Button>
      </div>
    </div>
  );
}
