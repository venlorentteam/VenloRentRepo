let googleIdentityPromise

// Load Google's official browser SDK once, even when multiple auth buttons
// mount during client-side navigation.
const loadGoogleIdentity = () => {
  if (window.google?.accounts?.id && window.google?.accounts?.oauth2) {
    return Promise.resolve(window.google)
  }
  if (googleIdentityPromise) return googleIdentityPromise

  googleIdentityPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-google-identity]')
    const script = existing || document.createElement('script')

    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.googleIdentity = 'true'
    script.onload = () => resolve(window.google)
    script.onerror = () => {
      googleIdentityPromise = null
      reject(new Error('Unable to load Google sign-in'))
    }

    if (!existing) document.head.appendChild(script)
  })

  return googleIdentityPromise
}

export default loadGoogleIdentity
