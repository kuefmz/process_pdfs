import React, { useEffect, useRef, useState } from 'react'
import { analytics } from '../lib/analytics.js'
import './ConsentBanner.css'

// Any element with data-consent-settings reopens the choice.
function ConsentBanner() {
  const [status, setStatus] = useState(() => analytics().status())
  const [open, setOpen] = useState(() => analytics().status() === null)
  const [reopened, setReopened] = useState(false)
  const panel = useRef(null)

  useEffect(() => {
    const onClick = e => {
      if (!e.target.closest?.('[data-consent-settings]')) return
      e.preventDefault()
      setReopened(true)
      setOpen(true)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => { if (open && reopened) panel.current?.focus() }, [open, reopened])

  if (!open) return null

  const choose = granted => {
    analytics().setConsent(granted)
    setStatus(granted ? 'granted' : 'denied')
    setOpen(false)
  }

  return (
    <section className="consent" aria-labelledby="consent-title" ref={panel} tabIndex={-1}>
      <div>
        <h2 id="consent-title">Can we count how the tools are used?</h2>
        <p>
          With your permission, Google Analytics cookies tell us which features people use and where errors happen.
          Your PDFs, filenames, text and signatures are never included. <a href={`${import.meta.env.BASE_URL}privacy/`}>Privacy policy</a>
        </p>
        {status && <p className="consent-status">Analytics is currently {status === 'granted' ? 'on' : 'off'}.</p>}
      </div>
      <div className="consent-actions">
        <button type="button" onClick={() => choose(false)}>Decline</button>
        <button type="button" onClick={() => choose(true)}>Allow analytics</button>
      </div>
    </section>
  )
}

export default ConsentBanner
