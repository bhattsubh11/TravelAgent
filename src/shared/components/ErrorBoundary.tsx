import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { Logger } from '@/core/application/contracts';
export class ErrorBoundary extends Component<
  { children: ReactNode; logger: Logger },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.logger.error('Unexpected rendering failure', { error, info });
  }
  render() {
    if (this.state.failed)
      return (
        <main className="state-panel" role="alert">
          <h1>Let’s take a fresh start.</h1>
          <p>Something interrupted this page. Your saved research may still be available.</p>
          <a className="underline" href="/">
            Return to discovery
          </a>
        </main>
      );
    return this.props.children;
  }
}
