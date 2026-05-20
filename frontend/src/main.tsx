import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { TerminalProvider } from '@/hooks/useTerminal'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <TerminalProvider>
        <App />
      </TerminalProvider>
    </HashRouter>
  </StrictMode>,
)
