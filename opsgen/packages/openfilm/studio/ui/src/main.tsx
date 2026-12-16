import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { FocusNav } from './components/FocusNav';
import './globals.css';
import './opscode.css';
import { applyStudioHost } from './lib/host';
import { startOpscodeFx } from './lib/opscode-fx';
import { startOpscodeMotion } from './lib/opscode-motion';

applyStudioHost();
startOpscodeFx();
startOpscodeMotion();

createRoot(document.getElementById('root')!).render(<StrictMode><FocusNav /><App /></StrictMode>);
