import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in component tree:', error, errorInfo);
    this.setState({ errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen p-8 bg-slate-950 text-red-400 font-mono flex flex-col justify-center items-center">
          <div className="max-w-3xl w-full bg-slate-900 border border-red-850 rounded-2xl p-6 shadow-2xl">
            <h1 className="text-xl font-bold text-red-400 mb-2 flex items-center gap-2">
              ⚠️ Đã xảy ra lỗi khởi chạy (Workspace Runtime Error)
            </h1>
            <p className="text-sm text-amber-300 font-semibold mb-4 bg-slate-950/80 p-3 rounded-lg border border-slate-800">
              {this.state.error?.toString()}
            </p>
            {this.state.errorInfo?.componentStack && (
              <div className="mt-2">
                <div className="text-xs text-slate-400 mb-1 font-semibold">Component Stack:</div>
                <pre className="text-xs text-slate-400 bg-slate-950 p-4 rounded-lg overflow-auto max-h-60 border border-slate-800">
                  {this.state.errorInfo.componentStack}
                </pre>
              </div>
            )}
            <div className="mt-6 flex items-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-sans text-xs font-semibold rounded-lg shadow transition-colors"
              >
                Tải lại trang (Reload)
              </button>
              <button
                onClick={() => { window.location.href = '/'; }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-sans text-xs font-semibold rounded-lg shadow transition-colors"
              >
                Về Trang Chủ (Home)
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
