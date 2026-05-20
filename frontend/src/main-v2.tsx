import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { TerminalProvider } from '@/hooks/useTerminal'
import AppV2 from './AppV2'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <TerminalProvider>
        <AppV2 />
      </TerminalProvider>
    </HashRouter>
  </StrictMode>,
)
