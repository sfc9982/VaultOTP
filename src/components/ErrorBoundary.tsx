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

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep secrets out of error reporting logs.
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetStorage = () => {
    if (!window.confirm('Clear saved VaultOTP data in this browser and reload? This cannot be undone.')) {
      return;
    }
    try {
      localStorage.removeItem('vaultotp_bitwarden_state_v2');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="empty-panel" style={{ margin: '32px auto', maxWidth: 520 }}>
        <h2>Something went wrong</h2>
        <p>VaultOTP could not render your saved data. Reload the page to try again.</p>
        <div className="data-actions" style={{ justifyContent: 'center' }}>
          <button type="button" className="action primary" onClick={this.handleReload}>
            Reload
          </button>
          <button type="button" className="action danger" onClick={this.handleResetStorage}>
            Clear saved data
          </button>
        </div>
      </main>
    );
  }
}
