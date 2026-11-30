import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../ui/base.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

createRoot(container).render(
  <StrictMode>
    <h1>Mon potager</h1>
  </StrictMode>,
);
