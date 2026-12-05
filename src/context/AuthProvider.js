import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import defaultAvatar from '../assets/img/avatar.png'
import { API_BASE } from '../config/api'

const normalizeUser = (user) => ({
  ...user,
  avatar: user.avatar || defaultAvatar,
})

const AuthContext = createContext()

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const persistAuth = useCallback((token, userData) => {
    localStorage.setItem('token', token)
    const normalized = normalizeUser(userData)
    setUser(normalized)
    return normalized
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setIsLoading(false)
      return
    }

    const verifyUser = async () => {
      try {
        const response = await axios.get(`${API_BASE}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setUser(normalizeUser(response.data.user))
      } catch {
        localStorage.removeItem('token')
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    verifyUser()
  }, [])

  const refetchUser = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) return null

    try {
      const response = await axios.get(`${API_BASE}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const normalized = normalizeUser(response.data.user)
      setUser(normalized)
      return normalized.plan
    } catch {
      return null
    }
  }, [])

  const login = async (email, password) => {
    const response = await axios.post(`${API_BASE}/auth/login`, { email, password })
    if (!response.data?.token || !response.data?.user) {
      throw new Error(response.data?.message || 'Login failed')
    }
    return persistAuth(response.data.token, response.data.user)
  }

  // Google credentials are exchanged immediately and never persisted in the
  // browser. Only VenloRent's own session token is stored after authentication.
  const authenticateWithGoogle = async (googlePayload) => {
    const response = await axios.post(`${API_BASE}/auth/google`, googlePayload, {
      // Google's popup code flow requires an explicit CSRF header.
      headers: { 'X-Requested-With': 'XmlHttpRequest' },
    })
    if (response.data?.token && response.data?.user) {
      persistAuth(response.data.token, response.data.user)
    }
    return response.data
  }

  const completeGoogleSignup = async (profilePayload) => {
    const response = await axios.post(`${API_BASE}/auth/google/complete`, profilePayload)
    if (response.data?.token && response.data?.user) {
      persistAuth(response.data.token, response.data.user)
    }
    return response.data
  }

  const setAuthFromToken = (token, userData) => persistAuth(token, userData)

  const logout = () => {
    localStorage.removeItem('token')
    window.google?.accounts?.id?.disableAutoSelect?.()
    setUser(null)
  }

  const updateUser = (updatedData) => {
    setUser((current) => normalizeUser({ ...current, ...updatedData }))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        updateUser,
        refetchUser,
        setAuthFromToken,
        authenticateWithGoogle,
        completeGoogleSignup,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
export default AuthProvider

