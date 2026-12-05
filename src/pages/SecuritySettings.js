// settings/SecuritySettings.js
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClickButton } from '../exports'
import axios from 'axios'
import { useAuth } from '../context/AuthProvider'
import { FiEye, FiEyeOff, FiShield } from 'react-icons/fi'
import { API_BASE } from '../config/api'
import GoogleAuthButton from '../components/GoogleAuthButton'

const SecuritySettings = () => {
  const { user, logout, refetchUser } = useAuth()
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [isChanging, setIsChanging] = useState(false)
  const [googleStatus, setGoogleStatus] = useState('')

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }))
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setPasswords(prev => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const validatePasswords = () => {
    const newErrors = {}
    
    if (!passwords.currentPassword) {
      newErrors.currentPassword = 'Current password is required'
    }
    
    if (!passwords.newPassword) {
      newErrors.newPassword = 'New password is required'
    } else if (passwords.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters'
    } else if (!/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/.test(passwords.newPassword)){
      newErrors.newPassword = "Password must contain letters, numbers and special character"
    }
    
    if (!passwords.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (passwords.newPassword !== passwords.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChangePassword = async () => {
    if (!validatePasswords()) return

    setIsChanging(true)
    try {
      const payload = {
        oldpass:  passwords.currentPassword,
        pass1:    passwords.newPassword,
        pass2:    passwords.confirmPassword,
      }
      const token = localStorage.getItem('token')
      const res = await axios.patch(`${API_BASE}/change-password`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.data.success){
        // Clear form and logout user
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
        logout()
      }
        
    } catch (error) {
      console.error('Error changing password:', error)
      setErrors({
        submit: error.response?.data?.message || 'Failed to change password. Please try again.',
      })
    } finally {
      setIsChanging(false)
    }
  }

  const handleGoogleLink = async (googlePayload) => {
    setGoogleStatus('Linking your account...')
    try {
      const token = localStorage.getItem('token')
      const response = await axios.post(`${API_BASE}/auth/google/link`, googlePayload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Requested-With': 'XmlHttpRequest',
        },
      })
      await refetchUser()
      setGoogleStatus(response.data.message)
    } catch (error) {
      setGoogleStatus(error.response?.data?.message || 'Could not link Google account.')
    }
  }

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h2>Security & Privacy</h2>
        <p className="settings-subtitle">Manage your password and privacy settings</p>
      </div>

      <div className="settings-section">
        <h3 className="section-title">Sign-in methods</h3>
        {user?.authMethods?.google ? (
          <p className="input-hint">Google is connected to this account.</p>
        ) : (
          <>
            <p className="input-hint">
              Link Google to use it as a secure sign-in option for this account.
            </p>
            <GoogleAuthButton mode="signin" onCredential={handleGoogleLink} />
          </>
        )}
        {googleStatus && <div className="submit-success" role="status">{googleStatus}</div>}
      </div>

      {/* Change Password Section */}
      {!user?.authMethods || user.authMethods.password ? (
      <div className="settings-section">
        <h3 className="section-title">Change Password</h3>
        
        <div className="form-group">
          <label className="form-label">Current Password</label>
          <div className="password-input-wrapper">
            <input
              type={showPasswords.current ? "text" : "password"}
              name="currentPassword"
              value={passwords.currentPassword}
              onChange={handleChange}
              className={`profile-input ${errors.currentPassword ? 'input-error' : ''}`}
              placeholder="Enter current password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => togglePasswordVisibility('current')}
            >
              {showPasswords.current ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
          {errors.currentPassword && <span className="error-message">{errors.currentPassword}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">New Password</label>
          <div className="password-input-wrapper">
            <input
              type={showPasswords.new ? "text" : "password"}
              name="newPassword"
              value={passwords.newPassword}
              onChange={handleChange}
              className={`profile-input ${errors.newPassword ? 'input-error' : ''}`}
              placeholder="Enter new password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => togglePasswordVisibility('new')}
            >
              {showPasswords.new ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
          {errors.newPassword && <span className="error-message">{errors.newPassword}</span>}
          <p className="input-hint">Must be at least 8 characters with uppercase and number</p>
        </div>

        <div className="form-group">
          <label className="form-label">Confirm New Password</label>
          <div className="password-input-wrapper">
            <input
              type={showPasswords.confirm ? "text" : "password"}
              name="confirmPassword"
              value={passwords.confirmPassword}
              onChange={handleChange}
              className={`profile-input ${errors.confirmPassword ? 'input-error' : ''}`}
              placeholder="Confirm new password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => togglePasswordVisibility('confirm')}
            >
              {showPasswords.confirm ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
          {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
        </div>

        {errors.submit && (
          <div className="error-banner">{errors.submit}</div>
        )}

        <div className="settings-actions">
          <ClickButton
            text={isChanging ? "Changing Password..." : "Change Password"}
            onClick={handleChangePassword}
            disabled={isChanging}
            isLoading={isChanging}
            variant="primary"
            size="large"
          />
        </div>
      </div>
      ) : (
        <div className="settings-section">
          <h3 className="section-title">Password</h3>
          <p className="input-hint">
            This account does not have a password. Use the verified email flow to add one.
          </p>
          <Link className="settings-link" to="/password-recovery">Set a password</Link>
        </div>
      )}

      {/* Privacy Settings Section */}
      <div className="settings-section">
        <h3 className="section-title">Privacy</h3>
        
        <div className="privacy-item">
          <div className="privacy-info">
            <FiShield className="privacy-icon" />
            <div>
              <h4>Account Visibility</h4>
              <p>Your profile is currently <strong>Public</strong></p>
            </div>
          </div>
        </div>

        <div className="privacy-item">
          <div className="privacy-info">
            <div>
              <h4>Data Download</h4>
              <p>Request a copy of your personal data</p>
            </div>
          </div>
          <ClickButton
            text="Request Data"
            variant="outline"
            size="small"
            onClick={() => alert('Data download request submitted')}
          />
        </div>

        <div className="privacy-item danger-zone">
          <div className="privacy-info">
            <div>
              <h4>Delete Account</h4>
              <p className="danger-text">Permanently delete your account and all data</p>
            </div>
          </div>
          <ClickButton
            text="Delete Account"
            variant="danger"
            size="small"
            onClick={() => {
              if (window.confirm('Are you sure? This action cannot be undone.')) {
                alert('Account deletion initiated')
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default SecuritySettings
