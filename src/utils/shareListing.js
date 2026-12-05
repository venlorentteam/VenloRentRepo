const PUBLIC_SITE_URL = 'https://venlorent.com'

export const buildPublicListingUrl = identifier => {
  if (!identifier) return ''
  return `${PUBLIC_SITE_URL}/listing/${encodeURIComponent(identifier)}`
}

export const buildPublicRequestUrl = identifier => {
  if (!identifier) return ''
  return `${PUBLIC_SITE_URL}/request/${encodeURIComponent(identifier)}`
}

export const sharePublicContent = async ({ title, text, url }) => {
  if (!url) return 'unavailable'

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return 'shared'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url)
      return 'copied'
    } catch (_) {
      // A visible, selectable link is the final fallback.
    }
  }

  return 'manual'
}

// Retain the listing-specific name for existing callers while both public
// content types use the same Web Share and clipboard fallback implementation.
export const sharePublicListing = sharePublicContent
