import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Prevents a single route render failure from leaving the whole workspace blank. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep diagnostics local to the browser console; candidate data and stack
    // traces should not be rendered into the product UI.
    console.error('truhyre route render failure', error, info.componentStack);
  }

  reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-canvas px-4">
        <section className="glass-panel max-w-md p-8 text-center" role="alert">
          <h1 className="text-xl font-semibold text-ink">This section could not be displayed</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">The rest of truhyre is still available. Retry this section, or return to the dashboard if the problem continues.</p>
          <button type="button" className="btn-primary mt-5" onClick={this.reset}><RefreshCw size={15} />Retry section</button>
        </section>
      </div>
    );
  }
}
