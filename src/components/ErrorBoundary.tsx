import { LanguageContext } from '../context/LanguageContext';
import { STORAGE_KEY } from '../lib/vaultStorage';
import { Component, type ContextType, type ReactNode } from 'react';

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

  static contextType = LanguageContext;
  declare context: ContextType<typeof LanguageContext>;

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetStorage = () => {
    if (!window.confirm(this.context.resetConfirm)) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      window.alert(this.context.resetFailed);
      return;
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const t = this.context;
    return (
      <main className="empty-panel" style={{ margin: '32px auto', maxWidth: 520 }}>
        <h2>{t.errorTitle}</h2>
        <p>{t.errorHelp}</p>
        <div className="data-actions" style={{ justifyContent: 'center' }}>
          <button type="button" className="action primary" onClick={this.handleReload}>
            {t.reloadPage}
          </button>
          <button type="button" className="action danger" onClick={this.handleResetStorage}>
            {t.resetData}
          </button>
        </div>
      </main>
    );
  }
}
