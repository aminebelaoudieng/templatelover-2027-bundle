import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import CommerceRoot from './Commerce.js'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/^\/(admin|checkout|order)(\/|$)/.test(location.pathname) ? <CommerceRoot /> : <App />}
  </StrictMode>,
)
