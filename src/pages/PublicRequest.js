import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { FiArrowLeft, FiCalendar, FiClock, FiMapPin, FiMessageCircle, FiShare2 } from 'react-icons/fi'
import { LuBanknote, LuBuilding2 } from 'react-icons/lu'
import { TbHomeSearch } from 'react-icons/tb'
import { API_BASE } from '../config/api'
import { useAuth } from '../context/AuthProvider'
import LandingPageHeader from '../components/Prelim/LandingPageHeader'
import PrelimFooter from '../components/Prelim/PrelimFooter'
import ClickButton from '../components/ClickButton'
import RequestResponsesModal from '../components/RequestResponsesModal'
import { AgentBadge, PremiumBadge } from '../components/Badges'
import { buildPublicRequestUrl, sharePublicContent } from '../utils/shareListing'
import './PublicListing.css'
import './PublicRequest.css'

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

const formatDate = value => {
  if (!value) return 'Not specified'

  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function PublicRequest() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()
  const [request, setRequest] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [shareMessage, setShareMessage] = useState('')
  const [showShareLink, setShowShareLink] = useState(false)
  const [isResponsesOpen, setIsResponsesOpen] = useState(false)
  const [responseTab, setResponseTab] = useState('agents')
  const [counts, setCounts] = useState({ responses: 0, discussions: 0 })

  useEffect(() => {
    let cancelled = false

    const fetchRequest = async () => {
      setIsLoading(true)
      setError('')
      setRequest(null)
      setShareMessage('')
      setShowShareLink(false)

      try {
        const response = await axios.get(
          `${API_BASE}/public/requests/${encodeURIComponent(slug)}`,
          { timeout: 60000 }
        )
        const nextRequest = response.data?.request || null

        if (!cancelled) {
          setRequest(nextRequest)
          setCounts({
            responses: Number(nextRequest?.responseCount) || 0,
            discussions: Number(nextRequest?.discussionCount) || 0,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.status === 404
              ? 'This request is no longer available.'
              : 'Unable to load this request.'
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    if (slug) fetchRequest()
    else {
      setError('Request not found.')
      setIsLoading(false)
    }

    return () => {
      cancelled = true
    }
  }, [slug, attempt])

  const metadata = useMemo(() => {
    if (!request) return null

    const location = [request.location?.town, request.location?.state]
      .filter(Boolean)
      .join(', ')
    const category = request.category || 'property'
    const title = `${category} wanted in ${location || 'Nigeria'} | VenloRent`
    const description = `${request.description} View this property request and its public responses on VenloRent.`
    const url = buildPublicRequestUrl(request.publicSlug || slug)

    return { location, title, description, url }
  }, [request, slug])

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
      setMeta('name', 'robots', 'noindex,follow'),
      setMeta('property', 'og:title', metadata.title),
      setMeta('property', 'og:description', metadata.description),
      setMeta('property', 'og:url', metadata.url),
      setMeta('name', 'twitter:title', metadata.title),
      setMeta('name', 'twitter:description', metadata.description),
    ]

    return () => {
      document.title = previousTitle
      if (previousCanonical) canonical.setAttribute('href', previousCanonical)
      else canonical.remove()
      managed.forEach(restore => restore())
    }
  }, [metadata])

  const requester = request?.requester
  const location = metadata?.location || 'Location not specified'
  const expired = request?.status === 'expired' || (
    request?.expiresAt && new Date(request.expiresAt) <= new Date()
  )
  const closed = request?.status === 'closed'
  const active = !expired && !closed
  const statusLabel = expired ? 'Expired' : closed ? 'Closed' : 'Open request'
  const isAgent = user?.role === 'agent' && user?.kycStatus === 'verified'
  const currentUserId = user?._id || user?.id
  const isOwner = Boolean(
    currentUserId && String(currentUserId) === String(requester?._id || requester)
  )

  const shareRequest = async () => {
    const result = await sharePublicContent({
      title: metadata.title,
      text: 'View this property request on VenloRent.',
      url: metadata.url,
    })

    if (result === 'cancelled') return

    setShowShareLink(result === 'manual' || result === 'unavailable')
    setShareMessage(
      result === 'shared'
        ? 'Request shared.'
        : result === 'copied'
          ? 'Link copied.'
          : 'Copy the link below to share this request.'
    )
  }

  const openResponses = (tab = 'agents') => {
    setResponseTab(tab)
    setIsResponsesOpen(true)
  }

  const handleResponseAction = () => {
    if (!user) {
      navigate('/login', {
        state: {
          from: {
            pathname: window.location.pathname,
            search: window.location.search,
          },
        },
      })
      return
    }

    openResponses(isAgent ? 'agents' : 'discussion')
  }

  return (
    <div className="public-listing-page public-request-page">
      <LandingPageHeader />

      {isLoading ? (
        <main className="public-listing-state" aria-busy="true">
          <div className="skeleton public-listing-skeleton" />
          <p role="status">Loading request details...</p>
        </main>
      ) : error || !request ? (
        <main className="public-listing-state">
          <TbHomeSearch size={38} aria-hidden="true" />
          <h1>Request unavailable</h1>
          <p role="alert">{error || 'This request could not be found.'}</p>
          <ClickButton text="Try again" onClick={() => setAttempt(value => value + 1)} />
          <Link to="/">Return home</Link>
        </main>
      ) : (
        <main className="public-listing-shell">
          <div className="public-listing-toolbar">
            <Link to="/" className="public-listing-back">
              <FiArrowLeft /> Return home
            </Link>
            <button type="button" className="public-listing-share" onClick={shareRequest}>
              <FiShare2 /> Share request
            </button>
          </div>

          <p className="public-listing-share-status" role="status">{shareMessage}</p>
          {showShareLink && (
            <input
              className="public-listing-share-link"
              aria-label="Request link"
              readOnly
              value={metadata.url}
              onFocus={event => event.target.select()}
            />
          )}

          <article className="public-listing-card public-request-card">
            <div className="public-request-accent" aria-hidden="true" />
            <header className="public-listing-card-agent">
              {requester?.avatar ? (
                <img className="public-listing-avatar" src={requester.avatar} alt="" />
              ) : (
                <span className="public-listing-avatar" aria-hidden="true">
                  {(requester?.fullName || requester?.username || 'R').charAt(0).toUpperCase()}
                </span>
              )}
              <div className="public-listing-agent-copy">
                <div className="public-listing-agent-name">
                  <strong>{requester?.fullName || requester?.username || 'VenloRent member'}</strong>
                  {requester?.kycStatus === 'verified' && <AgentBadge />}
                  {['pro', 'premium'].includes(requester?.plan) && <PremiumBadge />}
                </div>
                <span>Posted {formatDate(request.createdAt)}</span>
              </div>
            </header>

            <section className="public-request-hero">
              <div className="public-request-status-row">
                <span className="public-request-type"><TbHomeSearch /> Property request</span>
                <span className={`public-request-status ${active ? 'public-request-status-open' : 'public-request-status-inactive'}`}>
                  {statusLabel}
                </span>
              </div>
              <h1>{request.category || 'Property'} wanted in {location}</h1>
              <p>{request.description}</p>

              <div className="public-request-chips" aria-label="Request details">
                {request.category && <span><LuBuilding2 /> {request.category}</span>}
                <span><FiMapPin /> {location}</span>
                {request.budget && <span><LuBanknote /> {request.budget}</span>}
              </div>
            </section>
          </article>

          <div className="public-listing-details public-request-details">
            <article className="public-listing-body">
              <section className="public-listing-section">
                <h2>What they are looking for</h2>
                <p className="public-listing-description">{request.description}</p>
              </section>
              <section className="public-listing-section public-request-timeline">
                <h2>Request timeline</h2>
                <dl>
                  <div><dt><FiCalendar /> Posted</dt><dd>{formatDate(request.createdAt)}</dd></div>
                  <div><dt><FiClock /> Expires</dt><dd>{formatDate(request.expiresAt)}</dd></div>
                  <div><dt>Status</dt><dd>{statusLabel}</dd></div>
                </dl>
              </section>
            </article>

            <aside className="public-listing-summary" aria-label="Request activity">
              <p className="public-listing-summary-label">Preferred budget</p>
              <p className="public-request-budget">{request.budget || 'Open to discussion'}</p>
              <dl className="public-listing-breakdown">
                <div><dt>Agent offers</dt><dd>{counts.responses}</dd></div>
                <div><dt>Discussion comments</dt><dd>{counts.discussions}</dd></div>
                <div className="public-listing-total"><dt>Total responses</dt><dd>{counts.responses + counts.discussions}</dd></div>
              </dl>

              <div className="public-listing-actions">
                <ClickButton
                  text="View responses"
                  width="100%"
                  icon={<FiMessageCircle />}
                  onClick={() => openResponses('agents')}
                />
                {active && !isOwner && (
                  <ClickButton
                    text={user ? (isAgent ? 'Respond as an agent' : 'Join the discussion') : 'Sign in to respond'}
                    width="100%"
                    variant="outline"
                    disabled={authLoading}
                    onClick={handleResponseAction}
                  />
                )}
              </div>
              <p className="public-listing-note">
                Keep conversations on VenloRent and avoid posting private contact details publicly.
              </p>
            </aside>
          </div>
        </main>
      )}

      {request && (
        <RequestResponsesModal
          isOpen={isResponsesOpen}
          onClose={() => setIsResponsesOpen(false)}
          requestId={request._id}
          responseCount={counts.responses}
          isExpired={!active}
          inactiveLabel={closed ? 'closed' : 'expired'}
          currentUserIsAgent={Boolean(isAgent)}
          isAuthenticated={Boolean(user)}
          initialTab={responseTab}
          onCountsChange={setCounts}
        />
      )}

      <PrelimFooter />
    </div>
  )
}

export default PublicRequest
