import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { API_BASE, GOOGLE_CLIENT_ID } from '../config/api'
import loadGoogleIdentity from '../utils/loadGoogleIdentity'
import './GoogleAuthButton.css'

const NONCE_REFRESH_MS = 4 * 60 * 1000

// Retained intact as a compatibility path while code-flow configuration rolls out.
const GoogleCredentialButton = ({ mode = 'signin', onCredential, disabled = false }) => {
  const buttonRef = useRef(null)
  const callbackRef = useRef(onCredential)
  const [error, setError] = useState('')
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    callbackRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let cancelled = false

    const renderGoogleButton = async () => {
      if (!GOOGLE_CLIENT_ID) {
        setError('Google sign-in is not configured for this environment.')
        return
      }

      try {
        setError('')
        setIsReady(false)

        const [{ data }, google] = await Promise.all([
          axios.get(`${API_BASE}/auth/google/nonce`, {
            // A Google credential must be paired with a fresh challenge. The
            // timestamp also protects users from stale browser/proxy caches.
            params: { timestamp: Date.now() },
            headers: {
              'Cache-Control': 'no-cache',
              Pragma: 'no-cache',
            },
          }),
          loadGoogleIdentity(),
        ])
        if (cancelled || !buttonRef.current) return

        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: data.nonce,
          auto_select: false,
          use_fedcm_for_button: true,
          callback: ({ credential }) => callbackRef.current?.({
            credential,
            nonceToken: data.nonceToken,
          }),
        })

        buttonRef.current.replaceChildren()
        google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          logo_alignment: 'left',
          width: Math.min(buttonRef.current.clientWidth || 400, 400),
        })

        setIsReady(true)
      } catch (requestError) {
        if (!cancelled) {
          setIsReady(false)
          setError(requestError.response?.data?.message || requestError.message)
        }
      }
    }

    renderGoogleButton()
    // The backend challenge expires after five minutes. Refreshing just
    // before that boundary prevents an idle Login/Register page from sending
    // an otherwise valid Google credential with an expired challenge.
    const refreshTimer = window.setInterval(renderGoogleButton, NONCE_REFRESH_MS)

    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [mode])

  return (
    <div
      className={`google-auth ${disabled ? 'google-auth-disabled' : ''} ${isReady ? 'google-auth-ready' : ''}`}
    >
      <div className="google-auth-accent">
        <div
          ref={buttonRef}
          className="google-auth-button"
          aria-hidden={disabled}
        />
        {!isReady && !error && (
          <div className="google-auth-loading" aria-label="Loading Google sign-in">
            <span className="google-auth-loading-mark" aria-hidden="true" />
            <span>Preparing Google sign-in...</span>
          </div>
        )}
      </div>
      {error && <p className="google-auth-error" role="alert">{error}</p>}
    </div>
  )
}

export default GoogleCredentialButton
