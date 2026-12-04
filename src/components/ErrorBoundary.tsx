import { Component, type ReactNode } from 'react';

/** Catches a crash anywhere in the app and shows a plain message instead of the technical error. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container-x grid min-h-[60vh] place-items-center py-24 text-center">
        <div>
          <h1 className="h-display text-3xl">Something went wrong</h1>
          <p className="mt-3 text-ink-500">Please refresh the page. If it keeps happening, message us on WhatsApp.</p>
          <button className="btn btn-primary mt-6" onClick={() => window.location.reload()}>Refresh page</button>
        </div>
      </div>
    );
  }
}
