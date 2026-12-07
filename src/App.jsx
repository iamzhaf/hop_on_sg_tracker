import { Outlet } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import './App.css';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Outlet />
    </MotionConfig>
  );
}

export default App;
