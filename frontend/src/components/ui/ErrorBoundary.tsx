import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Unexpected rendering failure.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("DocuMind UI ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] flex items-center justify-center p-6">
          <div className="glass-elevated max-w-md w-full p-6 text-center space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-rose-500/15 border border-rose-400/25 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6 text-[#F43F5E]" />
            </div>
            <div>
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Something went wrong
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="glass-button-primary px-4 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
