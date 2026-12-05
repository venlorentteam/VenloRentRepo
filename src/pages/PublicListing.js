import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { API_BASE } from '../config/api'
import { useAuth } from '../context/AuthProvider'
import LandingPageHeader from '../components/Prelim/LandingPageHeader'
import { FiArrowLeft, FiCheck, FiHome, FiMapPin, FiShare2, FiPlay, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import PrelimFooter from '../components/Prelim/PrelimFooter'
import ClickButton from '../components/ClickButton'
import { AgentBadge, PremiumBadge } from '../components/Badges'
import PropertyVideoPlayer from '../components/PropertyVideoPlayer'
import { getVideoPosterUrl, isVideoMedia } from '../utils/propertyMedia'
import { buildPublicListingUrl, sharePublicListing } from '../utils/shareListing'
import './PublicListing.css'

const setMeta = (attribute, key, content) => {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  const existed = Boolean(element)
  const previous = element?.getAttribute('content')
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
  return () => {
    if (!existed) element.remove()
    else if (previous === null) element.removeAttribute('content')
    else element.setAttribute('content', previous)
  }
}

const PublicListing = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()
  const [property, setProperty] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [activeMedia, setActiveMedia] = useState(0)
  const [failedMedia, setFailedMedia] = useState([])
  const [shareMessage, setShareMessage] = useState('')
  const [showShareLink, setShowShareLink] = useState(false)

  useEffect(() => {
    let cancelled = false
    const fetchListing = async () => {
      setIsLoading(true)
      setError('')
      setProperty(null)
      setActiveMedia(0)
      setFailedMedia([])
      setShareMessage('')
      setShowShareLink(false)
      try {
        const response = await axios.get(`${API_BASE}/public/listings/${encodeURIComponent(slug)}`, { timeout: 60000 })
        if (!cancelled) setProperty(response.data?.property || null)
      } catch (err) {
        if (!cancelled) setError(err?.response?.status === 404 ? 'This listing is no longer available.' : 'Unable to load this listing.')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    if (slug) fetchListing()
    else {
      setError('Listing not found.')
      setIsLoading(false)
    }
    return () => { cancelled = true }
  }, [slug, attempt])

  const metadata = useMemo(() => {
    if (!property) return null
    const location = [property.location?.town, property.location?.state].filter(Boolean).join(', ')
    const type = property.listing_type === 'shortlet' ? 'Shortlet' : property.listing_type === 'sale' ? 'for Sale' : 'for Rent'
    const title = `${property.title} ${type} in ${location || 'Nigeria'} | VenloRent`
    const description = `${property.title} ${type} in ${location || 'Nigeria'}. View property details, photos, features, and agent information on VenloRent.`
    const url = buildPublicListingUrl(property.publicSlug || slug)
    return { location, title, description, url }
  }, [property, slug])

  useEffect(() => {
    if (!metadata) return undefined
    const previousTitle = document.title
    const canonical = document.head.querySelector('link[rel="canonical"]') || document.createElement('link')
    const previousCanonical = canonical.getAttribute('href')
    canonical.setAttribute('rel', 'canonical')
    canonical.setAttribute('href', metadata.url)
    if (!canonical.parentNode) document.head.appendChild(canonical)
    document.title = metadata.title
    const managed = [
      setMeta('name', 'description', metadata.description),
      setMeta('property', 'og:title', metadata.title),
      setMeta('property', 'og:description', metadata.description),
      setMeta('property', 'og:url', metadata.url),
      setMeta('name', 'twitter:title', metadata.title),
      setMeta('name', 'twitter:description', metadata.description),
    ]
    const previousJsonLd = document.head.querySelector('script[data-public-listing-schema]')
    const jsonLd = document.createElement('script')
    jsonLd.type = 'application/ld+json'
    jsonLd.dataset.publicListingSchema = 'true'
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: metadata.title,
      description: metadata.description,
      url: metadata.url,
      isPartOf: { '@id': 'https://venlorent.com/#website' },
      about: {
        '@type': 'Offer',
        name: property.title,
        price: Number(property.amount || 0),
        priceCurrency: property.currency || 'NGN',
        availability: 'https://schema.org/InStock',
        url: metadata.url,
      },
    })
    document.head.appendChild(jsonLd)
    return () => {
      document.title = previousTitle
      if (previousCanonical) canonical.setAttribute('href', previousCanonical)
      else canonical.remove()
      managed.forEach(restore => restore())
      jsonLd.remove()
      if (previousJsonLd) document.head.appendChild(previousJsonLd)
    }
  }, [metadata, property])

  const media = (Array.isArray(property?.media) ? property.media : []).map(item => (
    typeof item === 'string' ? { url: item, mimeType: '' } : item
  )).filter(item => item?.url)
  const selected = media[activeMedia]
  const label = value => (value || '').replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
  const formatAmount = amount => {
    const value = Number(amount) || 0
    try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency: property?.currency || 'NGN', maximumFractionDigits: 0 }).format(value) }
    catch { return value.toLocaleString('en-NG') + ' ' + (property?.currency || 'NGN') }
  }
  const period = property?.listing_type === 'rent' ? '/ year' : property?.listing_type === 'shortlet' ? '/ night' : ''
  const owner = property?.owner
  const isOwner = Boolean(user?._id && user._id === (owner?._id || owner))
  const navigateAuthenticated = pathname => {
    if (user) navigate(pathname)
    else {
      const [path, query] = pathname.split('?')
      navigate('/login', { state: { from: { pathname: path, search: query ? '?' + query : '' } } })
    }
  }
  const shareListing = async () => {
    const result = await sharePublicListing({
      title: property.title,
      text: 'View this property on VenloRent.',
      url: metadata.url,
    })

    if (result === 'cancelled') return

    setShowShareLink(result === 'manual' || result === 'unavailable')
    setShareMessage(
      result === 'shared'
        ? 'Listing shared.'
        : result === 'copied'
          ? 'Link copied.'
          : 'Copy the link below to share this property.'
    )
  }

  return (
    <div className="public-listing-page">
      <LandingPageHeader />
      {isLoading ? (
        <main className="public-listing-state" aria-busy="true">
          <div className="skeleton public-listing-skeleton" />
          <p role="status">Loading property details...</p>
        </main>
      ) : error || !property ? (
        <main className="public-listing-state">
          <FiHome size={36} aria-hidden="true" />
          <h1>Listing unavailable</h1>
          <p role="alert">{error || 'This listing could not be found.'}</p>
          <ClickButton text="Try again" onClick={() => setAttempt(value => value + 1)} />
          <Link to="/#listings">Browse other properties</Link>
        </main>
      ) : (
        <main className="public-listing-shell">
          <div className="public-listing-toolbar">
            <Link to="/#listings" className="public-listing-back"><FiArrowLeft /> Browse properties</Link>
            <button type="button" className="public-listing-share" onClick={shareListing}><FiShare2 /> Share listing</button>
          </div>
          <p className="public-listing-share-status" role="status">{shareMessage}</p>
          {showShareLink && <input className="public-listing-share-link" aria-label="Listing link" readOnly value={metadata.url} onFocus={event => event.target.select()} />}

          <article className="public-listing-card">
            <header className="public-listing-card-agent">
              {owner?.avatar ? (
                <img
                  className="public-listing-avatar"
                  src={owner.avatar}
                  alt=""
                />
              ) : (
                <span className="public-listing-avatar" aria-hidden="true">
                  {(owner?.fullName || owner?.username || 'A').charAt(0).toUpperCase()}
                </span>
              )}
              <div className="public-listing-agent-copy">
                <div className="public-listing-agent-name">
                  <strong>{owner?.fullName || owner?.username || 'Property agent'}</strong>
                  {owner?.kycStatus === 'verified' && <AgentBadge />}
                  {['pro', 'premium'].includes(owner?.plan) && <PremiumBadge />}
                </div>
                <span>{owner?.kycStatus === 'verified' ? 'Verified agent' : 'Property agent'}</span>
              </div>
            </header>

            <div className="public-listing-gallery" aria-label="Property gallery">
              <div className="public-listing-stage">
                <span className="public-listing-media-type">
                  {property.listing_type === 'shortlet' ? 'Shortlet' : property.listing_type === 'sale' ? 'For sale' : 'For rent'}
                </span>
                {!selected || failedMedia.includes(selected.url) ? (
                  <div className="public-listing-placeholder">
                    <FiHome aria-hidden="true" />
                    <p>{selected ? 'This media is unavailable.' : 'No photos available yet.'}</p>
                  </div>
                ) : isVideoMedia(selected) ? (
                  <PropertyVideoPlayer
                    key={selected.url}
                    src={selected.url}
                    poster={getVideoPosterUrl(selected)}
                    className="public-listing-media"
                    ariaLabel={`Property video ${activeMedia + 1}`}
                    onError={() => setFailedMedia(items => [...items, selected.url])}
                  />
                ) : (
                  <img
                    src={selected.url}
                    alt={`${property.title} — photo ${activeMedia + 1}`}
                    className="public-listing-media"
                    onError={() => setFailedMedia(items => [...items, selected.url])}
                  />
                )}
                {media.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="public-listing-gallery-arrow previous"
                      aria-label="Previous media"
                      onClick={() => setActiveMedia(index => (index - 1 + media.length) % media.length)}
                    >
                      <FiChevronLeft />
                    </button>
                    <button
                      type="button"
                      className="public-listing-gallery-arrow next"
                      aria-label="Next media"
                      onClick={() => setActiveMedia(index => (index + 1) % media.length)}
                    >
                      <FiChevronRight />
                    </button>
                    <span className="public-listing-media-count" aria-live="polite">
                      {activeMedia + 1} / {media.length}
                    </span>
                  </>
                )}
              </div>
              {media.length > 1 && (
                <div className="public-listing-thumbnails">
                  {media.map((item, index) => {
                    const video = isVideoMedia(item)
                    const poster = video ? getVideoPosterUrl(item) : ''

                    return (
                      <button
                        type="button"
                        key={item.url + index}
                        aria-label={`View ${video ? 'video' : 'photo'} ${index + 1}`}
                        aria-pressed={activeMedia === index}
                        onClick={() => setActiveMedia(index)}
                      >
                        {video ? (
                          <span className="public-listing-video-thumbnail">
                            {poster && <img src={poster} alt="" loading="lazy" />}
                            <FiPlay aria-hidden="true" />
                          </span>
                        ) : (
                          <img src={item.url} alt="" loading="lazy" />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <header className="public-listing-heading">
              <p className="public-listing-heading-price">{formatAmount(property.amount)} <small>{period}</small></p>
              <h1>{property.title || 'Property listing'}</h1>
              <p className="public-listing-location"><FiMapPin aria-hidden="true" /> {metadata.location || 'Location not specified'}</p>
              <div className="public-listing-facts">
                <span><FiHome aria-hidden="true" /> {label(property.property_type) || 'Property'}</span>
                {property.bedrooms && <span>{property.bedrooms} {String(property.bedrooms) === '1' ? 'bedroom' : 'bedrooms'}</span>}
                <span>{property.listing_type === 'shortlet' ? 'Short stay' : property.listing_type === 'sale' ? 'For sale' : 'For rent'}</span>
              </div>
            </header>
          </article>

          <div className="public-listing-details">
            <article className="public-listing-body">
              <section className="public-listing-section">
                <h2>About this property</h2>
                <p className="public-listing-description">{property.description || 'The agent has not added a description yet. Contact them for more details.'}</p>
              </section>
              {Array.isArray(property.features) && property.features.length > 0 && <section className="public-listing-section">
                <h2>Features & amenities</h2>
                <ul className="public-listing-features">{[...new Set(property.features)].map(feature => <li key={feature}><FiCheck aria-hidden="true" /> {feature}</li>)}</ul>
              </section>}
              <section className="public-listing-section">
                <h2>Location</h2>
                <p className="public-listing-location"><FiMapPin aria-hidden="true" /> {metadata.location || 'Ask the agent for location details.'}</p>
              </section>
            </article>

            <aside className="public-listing-summary" aria-label="Price and agent details">
              <p className="public-listing-summary-label">{property.listing_type === 'sale' ? 'Asking price' : property.listing_type === 'shortlet' ? 'Nightly rate' : 'Annual rent'}</p>
              <p className="public-listing-price">{formatAmount(property.amount)} <small>{period}</small></p>
              <dl className="public-listing-breakdown">
                <div><dt>Property price</dt><dd>{formatAmount(property.amount)}</dd></div>
                <div><dt>Agent commission</dt><dd>{formatAmount(property.commission)}</dd></div>
                <div className="public-listing-total"><dt>Listed total{property.listing_type === 'shortlet' ? ' (one night)' : ''}</dt><dd>{formatAmount((Number(property.amount) || 0) + (Number(property.commission) || 0))}</dd></div>
              </dl>
              {isOwner ? <Link to="/profile" className="public-listing-back">View your listings</Link> : <div className="public-listing-actions">
                <ClickButton text={user ? 'Review & reserve' : 'Sign in to reserve'} width="100%" disabled={authLoading || !property._id} onClick={() => navigateAuthenticated('/listing/' + property._id + '/order')} />
                {owner?._id && <ClickButton text="Contact agent" width="100%" variant="outline" disabled={authLoading} onClick={() => navigateAuthenticated('/inbox?agentId=' + encodeURIComponent(owner._id))} />}
              </div>}
              <p className="public-listing-note">Review the property and arrange an inspection with the agent before making a payment.</p>
            </aside>
          </div>
        </main>
      )}
      <PrelimFooter />
    </div>
  )
}

export default PublicListing
