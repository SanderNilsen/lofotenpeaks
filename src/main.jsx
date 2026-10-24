import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';
import { getLocaleFromPathname } from './i18n/config.js';
import { I18nProvider } from './i18n/I18nProvider.jsx';
import { GlobalStyles } from './styles/GlobalStyles.js';

const locale = getLocaleFromPathname(window.location.pathname);
const basename = locale === 'en' ? '/en' : '/';
document.documentElement.lang = locale;

async function loadDictionary() {
  if (locale === 'nb') {
    const { nb } = await import('./i18n/nb.js');
    return nb;
  }

  const { en } = await import('./i18n/en.js');
  return en;
}

async function bootstrap() {
  const dictionary = await loadDictionary();

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter basename={basename}>
        <I18nProvider dictionary={dictionary} locale={locale}>
          <AppErrorBoundary>
            <AuthProvider>
              <GlobalStyles />
              <App />
            </AuthProvider>
          </AppErrorBoundary>
        </I18nProvider>
      </BrowserRouter>
    </React.StrictMode>,
  );
}

bootstrap();
