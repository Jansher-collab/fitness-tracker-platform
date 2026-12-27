import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F8F6] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-[#DDE7E2] rounded-2xl p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#26332D]">Something went wrong</h1>
            <p className="text-sm text-[#4A5B53] mt-2 leading-relaxed">
              An unexpected error interrupted this view. Reloading the page usually resolves it.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl bg-[#159B65] hover:bg-[#118052] text-white text-sm font-semibold transition-colors"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#26332D] text-sm font-semibold transition-colors"
              >
                Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
