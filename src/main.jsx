import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { NetworkProvider } from './context/NetworkContext.jsx'
import { registerPwa } from './pwa.js'

registerPwa()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <NetworkProvider>
        <App />
      </NetworkProvider>
    </AuthProvider>
  </StrictMode>,
)
