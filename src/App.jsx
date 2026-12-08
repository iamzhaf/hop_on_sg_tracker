import { Outlet } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider } from './i18n/LanguageContext';
import './App.css';

function App() {
  return (
    <LanguageProvider>
      <MotionConfig reducedMotion="user">
        <Outlet />
      </MotionConfig>
    </LanguageProvider>
  );
}

export default App;
