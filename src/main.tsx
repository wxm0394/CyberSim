import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext';
import { CloudProvider } from './cloud/CloudContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <CloudProvider>
      <App />
    </CloudProvider>
  </LanguageProvider>
);
