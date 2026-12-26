// Last-resort boundary: a render crash shows a recoverable message
// instead of a white screen. The config lives in the URL hash, so a
// reload restores the exact system the user was looking at.
import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main className="error-boundary" role="alert">
        <h1>Something broke in the studio</h1>
        <p>
          Your color system is saved in this page’s address, so reloading
          brings it back exactly as it was.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Reload the studio
        </button>
        <p className="error-boundary-detail mono">{error.message}</p>
      </main>
    );
  }
}
