import React from 'react'
import { createRoot } from 'react-dom/client'
import PremiumApp from './PremiumApp.jsx'
import './premium.css'

createRoot(document.getElementById('premium-root')).render(
  <React.StrictMode>
    <PremiumApp />
  </React.StrictMode>,
)
