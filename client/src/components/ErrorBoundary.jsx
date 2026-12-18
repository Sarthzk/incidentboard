import { Component } from 'react';

// Catches crashes while rendering so the user sees a message instead of a blank page.
// React only supports this as a class component.
export default class ErrorBoundary extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="p-8 text-center">
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <button className="btn mt-4" onClick={() => window.location.assign('/')}>
          Reload the app
        </button>
      </div>
    );
  }
}
