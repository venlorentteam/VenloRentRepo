import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthProvider'
import { Header, ClickButton, PageSetup, PropertyCard, RequestCard, UpgradeWidget } from '../exports'
import axios from 'axios'
import { API_BASE } from "../config/api"
import { RiMessageLine, RiAddCircleLine, RiHome4Line, RiSearchLine, RiArrowRightLine, RiErrorWarningLine } from 'react-icons/ri'
import { FaRegBell } from 'react-icons/fa'
import { timeAgo } from "../components/Time"
import defaultAvatar from "../assets/img/avatar.png"
//import '../assets/css/global.css'
import './Dashboard.css'
import './DashboardAgent.css'

const capitalizeWords = (str = "") =>
  str.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("-")

function DashboardAgent() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [myListings, setMyListings] = useState([])
  const [matchedRequests, setMatchedRequests] = useState([])
  const [marketListings, setMarketListings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [feedAttempt, setFeedAttempt] = useState(0)
  const [activeOrderPropertyIds, setActiveOrderPropertyIds] = useState(new Set())

  const MARKET_PREVIEW_COUNT = 8
  const [showAllMarket, setShowAllMarket] = useState(false)

  const visibleMarketListings = showAllMarket
    ? marketListings
    : marketListings.slice(0, MARKET_PREVIEW_COUNT)

  useEffect(() => {
    let cancelled = false
    const fetchActiveOrders = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          return
        }
        const res = await axios.get(`${API_BASE}/orders`, {
          headers: { Authorization: `Bearer ${token}` }, timeout: 30000
        })
        const orders = res.data.items || []
        const activeStatuses = ["pending", "accepted"]
        const propertyIds = orders
          .filter(order => activeStatuses.includes(order.status) || order.paymentStatus === "pending_proof")
          .map(order => order.property?._id)
          .filter(id => id)
        if (!cancelled) setActiveOrderPropertyIds(new Set(propertyIds))
      } catch (err) {
        console.error("Failed to fetch active orders:", err)
      }
    }
    fetchActiveOrders()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    const fetchAgentFeed = async () => {
      setIsLoading(true)
      setFetchError(null)
      try {
        const token = localStorage.getItem("token")
        const headers = { Authorization: `Bearer ${token}` }

        const res = await axios.get(`${API_BASE}/agent-feed`, { headers, timeout: 60000 })
        if (cancelled) return
        if (!['myListings', 'matchedRequests', 'marketListings'].every(key => Array.isArray(res.data?.[key]))) {
          throw new Error('Invalid agent feed response')
        }

        const mappedMyListings = (res.data.myListings || []).map((p) => ({
          id: p._id,
          publicSlug: p.publicSlug,
          ownerId: typeof p.owner === 'string' ? p.owner : p.owner?._id,
          avatar: user?.avatar || defaultAvatar,
          username: user?.fullName || user?.username || 'Your listing',
          handle: user?.username ? `@${user.username}` : '',
          isVerified: user?.kycStatus === 'verified',
          isPremium: ['pro', 'premium'].includes(user?.plan),
          time: timeAgo(p.createdAt),
          commission: p.commission,
          isUnavailable: p.status !== 'available',
          createdAt: p.createdAt,
          image: (p.media || []).map((m) => typeof m === "string"
            ? { url: m, mimeType: "image/jpeg" }
            : { url: m?.url, mimeType: m?.mimeType || "image/jpeg", posterUrl: m?.posterUrl || m?.thumbnailUrl || "" }
            ).filter((m) => m.url),
          price: Number(p.amount),
          priceLabel: p.listing_type === "rent" ? "/yr" : p.listing_type === "shortlet" ? "/night" : "",
          location: [p.location?.town, p.location?.state].filter(Boolean).join(", "),
          category: capitalizeWords(p.property_type),
          listingType: p.listing_type,
          bedrooms: p.bedrooms || "",
          likes: String(p.likeCount || 0),
          comments: String(p.commentCount || 0),
          description: p.description,
          needsAttention: p.needsAttention,
          moderationFlag: p.moderationFlag,
        }))

        const mappedRequests = (res.data.matchedRequests || []).map((r) => ({
          type: "request",
          id: r._id,
          publicSlug: r.publicSlug || '',
          createdAt: r.createdAt,
          requesterId: r.requester?._id || "",
          avatar: r.requester?.avatar || defaultAvatar,
          username: r.requester?.fullName || r.requester?.username || "",
          handle: r.requester?.username ? `@${r.requester.username}` : "",
          isAgent: false,
          isPremium: r.requester?.plan === "premium" || r.requester?.plan === "pro",
          time: timeAgo(r.createdAt),
          description: r.description,
          category: r.category,
          location: [r.location?.town, r.location?.state].filter(Boolean).join(", "),
          budget: r.budget,
          likes: String(r.likeCount || 0),
          likedByMe: r.likedByMe || false,
          responseCount: String(r.responseCount || 0),
          discussionCount: String(r.discussionCount || 0),
          agentResponses: [],
          discussionItems: [],
          bookmarked: r.bookmarkedByMe || false,
          expired: r.status === 'expired',
          daysLeft: r.daysLeft ?? null,
        }))

        const mappedMarket = (res.data.marketListings || []).map((p) => ({
          type: "listing",
          id: p._id,
          publicSlug: p.publicSlug,
          createdAt: p.createdAt,
          ownerId: p.owner?._id || "",
          avatar: p.owner?.avatar || defaultAvatar,
          username: p.owner?.fullName || p.owner?.username || "",
          handle: p.owner?.username ? `@${p.owner.username}` : "",
          isVerified: p.owner?.kycStatus === "verified",
          isPremium: p.owner?.plan === "premium" || p.owner?.plan === "pro",
          time: timeAgo(p.createdAt),
          image: (p.media || []).map((m) => typeof m === "string"
            ? { url: m, mimeType: "image/jpeg" }
            : { url: m?.url, mimeType: m?.mimeType || "image/jpeg", posterUrl: m?.posterUrl || m?.thumbnailUrl || "" }
            ).filter((m) => m.url),
          price: Number(p.amount),
          commission: p.commission,
          priceLabel: p.listing_type === "rent" ? "/yr" : p.listing_type === "shortlet" ? "/night" : "",
          location: [p.location?.town, p.location?.state].filter(Boolean).join(", "),
          category: capitalizeWords(p.property_type),
          listingType: p.listing_type,
          bedrooms: p.bedrooms || "",
          likes: String(p.likeCount || 0),
          likedByMe: p.likedByMe || false,
          comments: String(p.commentCount || 0),
          bookmarked: p.bookmarkedByMe || false,
          description: p.description,
        }))

        setMyListings(mappedMyListings)
        setMatchedRequests(mappedRequests)
        setMarketListings(mappedMarket)
      } catch (err) {
        if (cancelled) return
        const status = err.response?.status
        console.error('Agent feed failed:', {
          status,
          message: err.response?.data?.message || err.message,
        })
        setFetchError({
          status,
          message: status === 401 ? 'Your session has expired. Sign in again to load your feed.'
            : status === 403 ? 'This feed is only available to agent accounts.'
            : status === 404 ? 'Your feed is temporarily unavailable. You can still manage listings and check your messages.'
            : 'We couldn’t load your feed. Check your connection and try again.',
        })
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    fetchAgentFeed()
    return () => { cancelled = true }
  }, [feedAttempt, user])

  const handleCreatePost = () => navigate('/create/create-list')
  const handleOrder = (id) => navigate(`/listing/${id}/order`)
  const isStillLoading = isLoading

  const handleDeleteMyListing = (deletedId) => {
    setMyListings((prev) => prev.filter((item) => item.id !== deletedId))
  }
  const handleDeleteMarketListing = (deletedId) => {
    setMarketListings((prev) => prev.filter((item) => item.id !== deletedId))
  }
  const handleDeleteRequest = (deletedId) => {
    setMatchedRequests((prev) => prev.filter((item) => item.id !== deletedId))
  }

  const attentionListings = myListings.filter((l) => l.needsAttention || l.moderationFlag)

  return (
    <PageSetup>
      <Header
        pageTitle={<h2>Home</h2>}
        icons={[
          { link: '/inbox', element: <RiMessageLine /> },
          { link: '/notifications', element: <FaRegBell /> },
        ]}
        button={
          <ClickButton
            text="Create"
            icon={<RiAddCircleLine />}
            onClick={handleCreatePost}
            variant="primary"
            size="medium"
          />
        }
      />

      <div className="main-content agent-dashboard">
        <div className="content agent-dashboard-content">
          <div className="agent-welcome">
            <span className="agent-eyebrow">YOUR AGENT WORKSPACE</span>
            <h1>Welcome back{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}</h1>
            <p>Keep your listings moving and find your next opportunity.</p>
          </div>
          <nav className="agent-shortcuts" aria-label="Agent shortcuts">
            <Link to="/profile"><RiHome4Line aria-hidden="true" /><span>My listings<small>View and manage properties</small></span><RiArrowRightLine aria-hidden="true" /></Link>
            <Link to="/inbox"><RiMessageLine aria-hidden="true" /><span>Messages<small>Keep conversations going</small></span><RiArrowRightLine aria-hidden="true" /></Link>
            <Link to="/search"><RiSearchLine aria-hidden="true" /><span>Explore<small>Discover your market</small></span><RiArrowRightLine aria-hidden="true" /></Link>
          </nav>
          {isStillLoading ? (
            <div className="feed-loading" role="status" aria-label="Loading agent feed">
              <span className="agent-loading-label">Loading your latest opportunities…</span>
              <div className="skeleton skeleton-card"></div>
              <div className="skeleton skeleton-card"></div>
              <div className="skeleton skeleton-card"></div>
            </div>
          ) : fetchError ? (
            <div className="agent-feed-error" role="alert">
              <RiErrorWarningLine aria-hidden="true" />
              <div><h2>Unable to load your feed</h2><p>{fetchError.message}</p></div>
              {fetchError.status === 401 ? <ClickButton text="Sign in again" onClick={() => { logout(); navigate('/login', { state: { from: { pathname: '/dashboard' } } }) }} variant="primary" /> : <ClickButton text="Try Again" onClick={() => setFeedAttempt(attempt => attempt + 1)} variant="primary" />}
            </div>
          ) : (
            <>
              <div className="agent-feed-summary" aria-label="Feed overview">
                <span><strong>{matchedRequests.length}</strong> requests in your feed</span>
                <span><strong>{marketListings.length}</strong> market listings</span>
                <span><strong>{attentionListings.length}</strong> listings to review</span>
              </div>
              {attentionListings.length > 0 && (
                <section className="agent-attention-strip">
                  <div className="agent-section-heading"><div><h2>Listings to review</h2><p>Check moderation status or refresh listings with low engagement.</p></div><Link to="/profile">Manage listings <RiArrowRightLine /></Link></div>
                  <div className="agent-attention-scroll">
                    {attentionListings.map((item) => (
                      <PropertyCard
                        key={item.id}
                        {...item}
                        propertyId={item.id}
                        isOrdered={activeOrderPropertyIds.has(item.id)}
                        onOrder={() => handleOrder(item.id)}
                        onDelete={handleDeleteMyListing}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="agent-section">
                <div className="agent-section-heading"><div><h2>Requests for you</h2><p>Connect with people looking for their next place.</p></div></div>
                {matchedRequests.length > 0 ? (
                  matchedRequests.map((r) => (
                    <RequestCard
                      key={r.id}
                      {...r}
                      requestId={r.id}
                      likedByMe={r.likedByMe}
                      currentUserIsAgent={true}
                      onDelete={handleDeleteRequest}
                    />
                  ))
                ) : (
                  <div className="agent-empty-state"><RiSearchLine aria-hidden="true" /><h3>No matching requests yet</h3><p>New requests will appear here as they become available. In the meantime, keep your listings up to date.</p><Link className="agent-text-link" to="/profile">Manage your listings <RiArrowRightLine /></Link></div>
                )}
              </section>

              <section className="agent-section">
                <div className="agent-section-heading"><div><h2>In your market</h2><p>A look at the latest properties from other agents.</p></div><Link to="/search">Explore <RiArrowRightLine /></Link></div>
                {visibleMarketListings.length === 0 && <div className="agent-empty-state"><RiHome4Line aria-hidden="true" /><h3>No market listings yet</h3><p>Fresh properties will appear here. You can also explore listings through search.</p><Link className="agent-text-link" to="/search">Explore properties <RiArrowRightLine /></Link></div>}
                {visibleMarketListings.map((p) => (
                  <PropertyCard
                    key={p.id}
                    {...p}
                    propertyId={p.id}
                    isOrdered={activeOrderPropertyIds.has(p.id)}
                    onOrder={() => handleOrder(p.id)}
                    onDelete={handleDeleteMarketListing}
                  />
                ))}
                {!showAllMarket && marketListings.length > MARKET_PREVIEW_COUNT && (
                  <button type="button" className="show-more-btn" onClick={() => setShowAllMarket(true)}>
                    Show all {marketListings.length} listings
                  </button>
                )}
              </section>
              
            </>
          )}
        </div>
        <aside className="agent-dashboard-sidebar" aria-label="Agent resources">
          <div className="agent-next-step"><span className="agent-eyebrow">MAKE YOUR NEXT MOVE</span><h2>A great listing starts with the details</h2><p>Add clear photos, accurate pricing and a helpful description so people can see what makes your property stand out.</p><Link className="agent-text-link" to="/create/create-list">Create a listing <RiAddCircleLine /></Link></div>
          {!['pro', 'premium'].includes(user?.plan) &&
          <UpgradeWidget
            title="More room to grow"
            text="Explore plans and find the right fit for your property business."
            features={[]}
            onClick={() => navigate('/account/subscription')}
          />}
        </aside>
      </div>
    </PageSetup>
  )
}

export default DashboardAgent
