import React, { useMemo, useState } from 'react'
import axios from 'axios'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { MdOutlineBusinessCenter, MdOutlineMailOutline } from 'react-icons/md'
import { PiIdentificationBadge } from 'react-icons/pi'
import { RiAccountPinBoxLine } from 'react-icons/ri'
import leftImg from '../assets/img/Venlo-welcome.png'
import { PrelimFooter, PrelimHeader, SubmitButton } from '../exports'
import { useAuth } from '../context/AuthProvider'
import { API_BASE } from '../config/api'
import './Register.css'

const readSignupSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem('venlorent-google-signup'))
  } catch {
    return null
  }
}

const GoogleSignup = () => {
  const signup = useMemo(readSignupSession, [])
  const navigate = useNavigate()
  const { completeGoogleSignup } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    fullName: signup?.profile?.fullName || '',
    username: '',
    agent: false,
    acceptedTerms: false,
  })

  if (!signup?.signupToken || !signup?.profile?.email) {
    return <Navigate to="/register" replace />
  }

  const updateField = (event) => {
    const { name, value, type, checked } = event.target
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setError('')
  }

  const validateUsername = async () => {
    const username = formData.username.trim()
    if (username.length < 3 || !/^[a-zA-Z0-9_]+$/.test(username)) return

    try {
      const response = await axios.post(`${API_BASE}/auth/check-user`, { username })
      if (response.data.usernameExists) setError('That username is already in use.')
    } catch {
      setError('Could not check username availability. Please try again.')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const fullName = formData.fullName.trim()
    const username = formData.username.trim()

    if (!fullName || username.length < 3 || !/^[a-zA-Z0-9_]+$/.test(username)) {
      setError('Enter your full name and a valid username of at least 3 characters.')
      return
    }
    if (!formData.acceptedTerms) {
      setError('You must confirm your age and accept the terms.')
      return
    }

    setIsLoading(true)
    try {
      const data = await completeGoogleSignup({
        signupToken: signup.signupToken,
        fullName,
        username,
        role: formData.agent ? 'agent' : 'regular',
        acceptedTerms: true,
      })
      sessionStorage.removeItem('venlorent-google-signup')

      if (data.requiresEmailOtp) {
        navigate('/email-auth', {
          state: { email: data.user.email, role: data.user.role },
        })
      } else {
        navigate('/onboarding')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not complete signup. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <div className="register-page">
        <div className="register-container">
          <div className="register-hero">
            <div className="register-hero-content">
              <img className="register-hero-image" src={leftImg} alt="Welcome to VenloRent" />
              <div className="register-hero-text">
                <h1 className="register-hero-title">Finish setting up your account</h1>
                <p className="register-hero-subtitle">
                  Your sign-in is ready. Add a few details to get started.
                </p>
              </div>
            </div>
          </div>

          <div className="register-form-section">
            <div className="register-form-container">
              <PrelimHeader
                pageTitle="Complete your profile"
                pageSubTitle="Your Google email has been received securely."
              />

              <form onSubmit={handleSubmit} className="register-form">
                <div className="form-group">
                  <label htmlFor="google-email" className="form-label">Email address</label>
                  <div className="input-wrapper">
                    <MdOutlineMailOutline className="input-icon-left" />
                    <input
                      id="google-email"
                      className="form-input"
                      value={signup.profile.email}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="fullName" className="form-label">Full name</label>
                  <div className="input-wrapper">
                    <RiAccountPinBoxLine className="input-icon-left" />
                    <input
                      id="fullName"
                      className="form-input"
                      name="fullName"
                      value={formData.fullName}
                      onChange={updateField}
                      autoComplete="name"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="google-username" className="form-label">Username</label>
                  <div className="input-wrapper">
                    <PiIdentificationBadge className="input-icon-left" />
                    <input
                      id="google-username"
                      className="form-input"
                      name="username"
                      value={formData.username}
                      onChange={updateField}
                      onBlur={validateUsername}
                      autoComplete="username"
                      placeholder="Choose a username"
                    />
                  </div>
                </div>

                <label className={`agent-card ${formData.agent ? 'agent-card--active' : ''}`}>
                  <input
                    type="checkbox"
                    name="agent"
                    checked={formData.agent}
                    onChange={updateField}
                    hidden
                  />
                  <span className="agent-card-icon"><MdOutlineBusinessCenter /></span>
                  <span className="agent-card-text">
                    <span className="agent-card-title">I'm a property agent</span>
                    <span className="agent-card-subtitle">Complete KYC after creating your account.</span>
                  </span>
                </label>

                <div className="terms-agreement">
                  <label className="terms-checkbox" htmlFor="google-terms">
                    <input
                      id="google-terms"
                      className="reg-checkbox"
                      type="checkbox"
                      name="acceptedTerms"
                      checked={formData.acceptedTerms}
                      onChange={updateField}
                    />
                    <span className="terms-text">
                      I am at least 18 and agree to VenloRent's <Link to="/terms">User Agreement</Link>
                      {' '}and <Link to="/privacy-policy">Privacy Policy</Link>.
                    </span>
                  </label>
                </div>

                {error && <div className="submit-error" role="alert">{error}</div>}
                <SubmitButton
                  text={isLoading ? 'Creating account...' : 'Complete signup'}
                  disabled={isLoading}
                  isLoading={isLoading}
                />
              </form>
            </div>
          </div>
        </div>
      </div>
      <PrelimFooter />
    </>
  )
}

export default GoogleSignup
