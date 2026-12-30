import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import ConsentBanner from './components/ConsentBanner'
import { analytics } from './lib/analytics.js'
import './index.css'

analytics().init()

// The privacy page loads this entry for its consent controls but has no editor.
const root = document.getElementById('root')
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}

if (analytics().enabled) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  ReactDOM.createRoot(host).render(<ConsentBanner />)
}
