import { Component } from 'react';
import { useI18n } from '../../i18n/I18nProvider.jsx';

export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Application render failed', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main role="alert" style={{ padding: '48px 24px', maxWidth: 720, margin: '0 auto' }}>
          <h1>{this.props.title}</h1>
          <button type="button" onClick={() => window.location.reload()}>{this.props.reloadLabel}</button>
        </main>
      );
    }
    return this.props.children;
  }
}

export function AppErrorBoundary({ children }) {
  const { t } = useI18n();
  return <ErrorBoundary title={t('errors.unexpected')} reloadLabel={t('errors.reload')}>{children}</ErrorBoundary>;
}
