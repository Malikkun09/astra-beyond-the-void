import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ASTRA WebGL/Application Error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#05070C] p-6 text-[#EAF3FA]">
          <div className="astra-panel max-w-md border border-[#FFBE69]/40 p-6">
            <p className="font-mono text-xs text-[#FFBE69]">RENDERER FALLBACK</p>
            <h1 className="mt-2 text-lg font-medium">Unable to initialize 3D WebGL view</h1>
            <p className="mt-2 text-xs leading-relaxed text-[#EAF3FA]/75">{this.state.message}</p>
            <p className="mt-3 text-xs text-[#EAF3FA]/60">
              Ensure WebGL 2 hardware acceleration is enabled in your browser and reload.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="astra-btn-primary mt-5 px-4 py-2 text-xs font-medium"
            >
              Reload Simulation
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
