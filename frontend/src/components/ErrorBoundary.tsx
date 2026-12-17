import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-[420px] rounded-2xl bg-white p-8 text-center shadow-[0_12px_32px_rgba(15,23,42,0.08)]">
            <h1 className="mb-2 text-xl font-bold text-slate-900">Something went wrong</h1>
            <p className="mb-5 text-sm text-slate-500">
              The page hit an error. Reload the page to continue.
            </p>
            <button
              type="button"
              className="inline-block rounded-lg bg-red-600 px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-red-700"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
