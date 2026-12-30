import { Component, type ReactNode } from 'react';
import { WebGLFallback } from './WebGLFallback';

interface State {
  hasError: boolean;
}

export class SceneErrorBoundary extends Component<{ children: ReactNode }, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <WebGLFallback reason="Interactive 3D rendering could not start in this browser context. The four chambers are displayed below in static editorial form." />
      );
    }
    return this.props.children;
  }
}
