import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { FcGoogle } from 'react-icons/fc'
import { API_BASE, GOOGLE_CLIENT_ID } from '../config/api'
import loadGoogleIdentity from '../utils/loadGoogleIdentity'
import GoogleCredentialButton from './GoogleCredentialButton'
import './GoogleAuthButton.css'

// Keep the existing credential button available during staged deployments.
// Only a backend with its private client secret configured enables code flow.
const GoogleAuthButton = ({ mode = 'signin', onCredential, disabled = false }) => {
  const [flow, setFlow] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const clientRef = useRef(null)
  const callbackRef = useRef(onCredential)
  const busyRef = useRef(false)
  callbackRef.current = onCredential

  useEffect(() => {
    let cancelled = false

    const prepare = async () => {
      try {
        const [{ data }, google] = await Promise.all([
          axios.get(`${API_BASE}/auth/google/nonce`, {
            params: { timestamp: Date.now() },
            timeout: 20000,
          }),
          loadGoogleIdentity(),
        ])
        if (cancelled) return
        if (!data.codeFlowEnabled) {
          setFlow('credential')
          return
        }

        clientRef.current = google.accounts.oauth2.initCodeClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          include_granted_scopes: false,
          ux_mode: 'popup',
          select_account: true,
          callback: async (response) => {
            if (cancelled) return
            try {
              if (response.error || !response.code) {
                setError('Google sign-in was not completed. Please try again.')
                return
              }
              // Pass the one-use code straight to the existing auth/link
              // handler. Neither Google codes nor tokens are persisted here.
              await callbackRef.current?.({ code: response.code })
            } catch {
              if (!cancelled) setError('Google sign-in failed. Please try again.')
            } finally {
              busyRef.current = false
              if (!cancelled) setBusy(false)
            }
          },
          error_callback: (popupError) => {
            busyRef.current = false
            if (cancelled) return
            setBusy(false)
            if (popupError.type !== 'popup_closed') {
              setError('Unable to open Google sign-in. Allow popups and try again.')
            }
          },
        })
        setFlow('code')
      } catch {
        // Older deployments or temporary capability-check failures retain
        // the already working Google credential flow.
        if (!cancelled) setFlow('credential')
      }
    }

    prepare()
    return () => {
      cancelled = true
      clientRef.current = null
    }
  }, [])

  const handleClick = () => {
    if (disabled || busyRef.current || !clientRef.current) return
    setError('')
    busyRef.current = true
    setBusy(true)
    try {
      // This must run synchronously inside the click to avoid popup blockers.
      clientRef.current.requestCode()
    } catch {
      busyRef.current = false
      setBusy(false)
      setError('Unable to open Google sign-in. Please try again.')
    }
  }

  if (flow === 'credential') {
    return <GoogleCredentialButton mode={mode} onCredential={onCredential} disabled={disabled} />
  }

  return (
    <div className="google-auth">
      <button
        type="button"
        className="google-auth-custom-button"
        onClick={handleClick}
        disabled={disabled || busy || flow === 'loading'}
        aria-busy={busy || flow === 'loading'}
      >
        <FcGoogle className="google-auth-custom-icon" aria-hidden="true" />
        <span>
          {flow === 'loading'
            ? 'Preparing Google sign-in…'
            : busy
              ? 'Connecting to Google…'
              : 'Continue with Google'}
        </span>
      </button>
      {error && <p className="google-auth-error" role="alert">{error}</p>}
    </div>
  )
}

export default GoogleAuthButton
