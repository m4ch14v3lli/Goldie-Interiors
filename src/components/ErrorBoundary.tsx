import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMsg = error instanceof Error ? error.message : String(error);
    let displayMessage =
      'Something went wrong while syncing with the studio database.';

    try {
      const parsed = JSON.parse(rawMsg) as { error?: string; path?: string };
      if (parsed?.error) {
        displayMessage = `Studio sync error (${parsed.path || 'database'}): ${parsed.error}`;
      }
    } catch {
      if (rawMsg) displayMessage = rawMsg;
    }

    return { hasError: true, message: displayMessage };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#f4f1ea] text-[#181615] flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#d6cfc2] p-6 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h1 className="font-display text-lg font-semibold text-[#181615]">
                  Studio Session Interrupted
                </h1>
                <p className="text-xs text-[#6b645c]">
                  Please reload to reconnect to your studio catalog.
                </p>
              </div>
            </div>
            <p className="text-xs font-mono-tabular text-[#4f4943] bg-[#faf8f4] border border-[#e4ded3] rounded-xl p-3 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Studio</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
