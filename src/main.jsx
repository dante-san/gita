import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.jsx'
import { AppFailed, ErrorBoundary } from './components/SafeParts.jsx'
import { upgradeOldLink } from './utils/route'
import { startOffline } from './utils/offline'

upgradeOldLink()
startOffline()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary fallback={<AppFailed />}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
