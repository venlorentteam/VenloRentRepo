import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { SearchBar, Modal } from '../exports'
import { AgentBadge, PremiumBadge } from './Badges'
import { FaXmark } from 'react-icons/fa6'
import CommentConversation from './CommentConversation'
import { GrLocation } from 'react-icons/gr'
import { FiHome } from 'react-icons/fi'
import { useNavigate} from 'react-router-dom'
import defaultAvatar from "../assets/img/avatar.png"
import { timeAgo } from './Time'
import './RequestResponsesModal.css'
import { API_BASE } from '../config/api'

// ====================================================================
//  LISTING CHIP
//  Renders the attached property snapshot inside an agent response.
// ====================================================================

function ListingChip({ snapshot, onOpen }) {
  if (!snapshot?.price) return null

  return (
    <button className="rrm-listing-chip" onClick={() => onOpen?.(snapshot)}>
      {snapshot.image && (
        <img
          src={snapshot.image}
          alt="Attached property"
          className="rrm-listing-thumb"
          loading="lazy"
        />
      )}
      <div className="rrm-listing-info">
        <span className="rrm-listing-price">{snapshot.price}</span>
        <span className="rrm-listing-loc">{snapshot.title}</span>
        <span className="rrm-listing-loc">
          <GrLocation aria-hidden="true" />
          {snapshot.location}
        </span>
      </div>
      <span className="rrm-listing-arrow" aria-hidden="true">›</span>
    </button>
  )
}

// ====================================================================
//  LISTING PICKER MODAL
//  Shown when agent clicks the attach button.
// ====================================================================
function ListingPickerModal({ isOpen, onClose, listings, isLoading, selectedId, onSelect }) {
  if (!isOpen) return null
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="rrm-picker-modal">
        {/* Header */}
        <div className="rrm-picker-header">
          <h4 className="rrm-picker-title">Attach a Listing</h4>
          <button
            className="comments-close-btn"
            onClick={onClose}
            aria-label="Close listing picker"
          >
            <FaXmark />
          </button>
        </div>

        {/* Body */}
        <div className="rrm-picker-body">
          {isLoading ? (
            <p className="comment-time rrm-picker-empty">Loading your listings…</p>
          ) : listings.length === 0 ? (
            <p className="comment-time rrm-picker-empty">
              You have no active listings to attach.
            </p>
          ) : (
            <ul className="rrm-picker-list">
              {listings.map((listing) => {
                const isSelected = listing.id === selectedId
                return (
                  <li key={listing.id}>
                    <button
                      className={`rrm-picker-item ${isSelected ? 'rrm-picker-item--selected' : ''}`}
                      onClick={() => {
                        onSelect(isSelected ? null : listing) // toggle off if already selected
                        onClose()
                      }}
                    >
                      {/* Thumbnail */}
                      {listing.image ? (
                        <img
                          src={listing.image}
                          alt={listing.title}
                          className="rrm-picker-thumb"
                          loading="lazy"
                        />
                      ) : (
                        <div className="rrm-picker-thumb rrm-picker-thumb--placeholder">
                          <FiHome aria-hidden="true" />
                        </div>
                      )}

                      {/* Info */}
                      <div className="rrm-picker-info">
                        <span className="rrm-listing-price">{listing.price}</span>
                        <span className="rrm-listing-loc">
                          <GrLocation aria-hidden="true" />
                          {listing.location || 'Location not set'}
                        </span>
                        <span className="rrm-picker-item-title">{listing.title}</span>
                      </div>

                      {/* Selection indicator */}
                      {isSelected && (
                        <span className="rrm-picker-check" aria-label="Selected">✓</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}

function AgentResponseItem({ item }) {
  const navigate = useNavigate() 
  
  // == Handle listing chip open (navigate to listing details) ==
  const openListing = (snapshot) => {
    if (snapshot?.listingId) {
      navigate(`/listing/${snapshot.listingId}`)
    }
  }
  return (
    <div className="rrm-agent-reply">
      <img
        src={item.avatar || defaultAvatar }
        alt={`${item.name}'s avatar`}
        className="comment-avatar rrm-agent-avatar"
      />
      <div className="rrm-agent-content">
        <div className="comment-name-row">
          <span className="comment-name">{item.name}</span>
          <AgentBadge className="rrm-badge rrm-badge--agent"/>
          {item.isPremium && <PremiumBadge className="rrm-badge rrm-badge--premium"/>}
        </div>
        <span className="comment-handle">{item.handle}</span>
        <p className="comment-text rrm-reply-text">{item.text}</p>
        <ListingChip snapshot={item.listingSnapshot} onOpen={openListing} />
        <div className="comment-actions">
          <span className="comment-time">{timeAgo(item.time)}</span>
        </div>
      </div>
    </div>
  )
}

// =====================================================================
//  DISCUSSION ITEM
// =====================================================================
// Discussion rows now use the shared CommentConversation.

// ========================================
//  MAIN COMPONENT — RequestResponsesModal
// ========================================
function RequestResponsesModal({
  isOpen,
  onClose,
  agentResponses  = [],
  responseCount = agentResponses.length,
  discussionItems = [],
  onAddResponse,
  // onAddComment: discussion persistence now belongs to CommentConversation.
  requestId,
  isExpired = false,
  inactiveLabel = 'expired',
  currentUserIsAgent  = false,
  // Authentication is checked by the shared conversation.
  initialTab = 'agents',
  onCountsChange,
}) {
  const countsChangeRef = useRef(onCountsChange)
  const [activeTab, setActiveTab] = useState('agents')
  const [responses, setResponses] = useState([])
  const [discussionCount, setDiscussionCount] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [submitError, setSubmitError] = useState("")
  const [hasLoaded, setHasLoaded] = useState(false)

  // Listing attachment state
  const [isAttachOpen, setIsAttachOpen] = useState(false)
  const [listingOptions, setListingOptions] = useState([])
  const [isListingLoading, setIsListingLoading] = useState(false)
  const [selectedListing, setSelectedListing] = useState(null)

  useEffect(() => {
    countsChangeRef.current = onCountsChange
  }, [onCountsChange])

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab)
      return
    }

    setIsAttachOpen(false)
    setSelectedListing(null)
    setSubmitError("")
  }, [initialTab, isOpen])

  // Offers and discussions load independently; one failure does not block both.
  useEffect(() => {
    const controller = new AbortController()
    const fetchData = async () => {
      if (!isOpen || !requestId) return
      setIsLoading(true)
      setError("")
      setHasLoaded(false)
      setDiscussionCount(null)
      try {
        const token = localStorage.getItem("token")
        const headers = token ? { Authorization: `Bearer ${token}` } : {}

        const resResponses = await axios.get(`${API_BASE}/requests/${requestId}/agent-responses`, { headers, signal: controller.signal })
        if (controller.signal.aborted) return

        const mappedResponses = (resResponses.data.items || []).map((r) => ({
          id: r._id,
          avatar: r.author?.avatar,
          name: r.author?.fullName || r.author?.username,
          handle: r.author?.username ? `@${r.author.username}` : "",
          isPremium: r.author?.plan === "premium",
          text: r.text,
          listingSnapshot: r.listingSnapshot,
          time: r.createdAt,
        }))

        setResponses(mappedResponses)
        setHasLoaded(true)
      } catch (err) {
        if (!controller.signal.aborted) setError(err?.response?.data?.message || "Failed to load responses")
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchData()
    return () => controller.abort()
  }, [isOpen, requestId])

  // === Fetch agent's own listings when picker opens ======================
  useEffect(() => {
    const myListing = async () => {
      if (!isAttachOpen) return
      const token = localStorage.getItem("token")
      if (!token) return
      setIsListingLoading(true)

      try{
        const res = await axios.get(`${API_BASE}/my-listings`, {
          headers: { Authorization: `Bearer ${token}` }
        })
          
        const items = res.data.items || []
        const mapped = items.map((p) => ({
          id: p._id,
          title: p.title || "Listing",
          price: `₦${Number(p.amount || 0).toLocaleString("en-NG")}`,
          location: [p.location?.town, p.location?.state].filter(Boolean).join(", "),
          image: (p.media || [])
            .map((m) => (typeof m === "string" ? m : m?.url))
            .filter(Boolean)[0],
        }))
        setListingOptions(mapped)
      }catch(err) {
        console.error("Failed to load listings:", err)
        setListingOptions([])
      }finally{
        setIsListingLoading(false)
      }
    }
    myListing()
  }, [isAttachOpen])

  // Comment persistence and likes live in useCommentFeed.

  // === Submit agent response ==========
  const handleAddResponse = async (text) => {
    if (!text?.trim()) return
    setSubmitError("")

    if (requestId) {
      const token = localStorage.getItem("token")
      if (!token) return false
      try {
        const res = await axios.post(
          `${API_BASE}/requests/${requestId}/agent-responses`,
          {
            text,
            listingSnapshot: selectedListing
              ? {
                  listingId: selectedListing.id,
                  price: selectedListing.price,
                  location: selectedListing.location,
                  image: selectedListing.image,
                  title: selectedListing.title,
                }
              : undefined,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        const created = res.data.response
        if (created) {
          const mapped = {
            id: created._id,
            avatar: created.author?.avatar,
            name: created.author?.fullName || created.author?.username,
            handle: created.author?.username ? `@${created.author.username}` : "",
            isPremium: created.author?.plan === "premium",
            text: created.text,
            listingSnapshot: created.listingSnapshot,
            time: created.createdAt,
          }
          const nextResponses = [mapped, ...responses]
          setResponses(nextResponses)
          setSelectedListing(null) // clear after posting
          onCountsChange?.({
            responses: res.data?.counts?.responses ?? nextResponses.length,
            discussions: res.data?.counts?.discussions ?? discussionCount,
          })
        }
      } catch (err) {
        setSubmitError(err?.response?.data?.message || "Unable to add your response.")
        return false
      }
      return true
    }
    onAddResponse?.({ text })
  }

  useEffect(() => {
    // A failed offer fetch must not stop a successfully saved discussion count
    // from reaching the card. Preserve its known offer total in that case.
    if (isOpen && discussionCount !== null) {
      countsChangeRef.current?.({
        responses: hasLoaded ? responses.length : responseCount,
        discussions: discussionCount,
      })
    }
  }, [isOpen, hasLoaded, responses.length, responseCount, discussionCount])

  if (!isOpen) return null

  const displayResponses = hasLoaded ? responses : agentResponses

  return (
    <>
      <div className="comments-overlay" onClick={onClose} />
      <div
        className="comments-modal rrm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-responses-title"
      >

        {/* Close button */}
        <button
          className="comments-close-btn"
          onClick={onClose}
          aria-label="Close responses"
        >
          <FaXmark />
        </button>

        {/* Header + tab bar */}
        <div className="comments-header">
          <h3 className="comments-title" id="request-responses-title">Responses</h3>

          <div className="rrm-tab-bar" role="tablist">
            <button
              role="tab"
              id="request-agent-responses-tab"
              aria-controls="request-agent-responses-panel"
              aria-selected={activeTab === 'agents'}
              className={`rrm-tab ${activeTab === 'agents' ? 'rrm-tab--active' : ''}`}
              onClick={() => setActiveTab('agents')}
            >
              <AgentBadge className="rrm-tab-icon" aria-hidden="true" />
              Agent Offers
              <span className="rrm-tab-count rrm-tab-count--agent">
                {displayResponses.length}
              </span>
            </button>

            <button
              role="tab"
              id="request-discussion-tab"
              aria-controls="request-discussion-panel"
              aria-selected={activeTab === 'discussion'}
              className={`rrm-tab ${activeTab === 'discussion' ? 'rrm-tab--active' : ''}`}
              onClick={() => setActiveTab('discussion')}
            >
              Discussion
              <span className="rrm-tab-count rrm-tab-count--discussion">
                {discussionCount ?? discussionItems.length}
              </span>
            </button>
          </div>
        </div>

        {/* === AGENT OFFERS TAB === */}
        {activeTab === 'agents' && (
          <div
            className="rrm-tab-panel"
            role="tabpanel"
            id="request-agent-responses-panel"
            aria-labelledby="request-agent-responses-tab"
          >
            <div className="comments-list">
              {isLoading ? (
                <p className="comment-time">Loading responses…</p>
              ) : error ? (
                <p className="comment-time">{error}</p>
              ) : displayResponses.length === 0 ? (
                <p className="comment-time">No responses yet. Be the first agent to drop a response.</p>
              ) : displayResponses.map((item) => (
                <AgentResponseItem key={item.id} item={item} />
              ))}
            </div>

            <div className="comments-input-section rrm-agent-footer">
              {isExpired ? (
                <p className="rrm-footer-note rrm-footer-note--expired">
                  This request is {inactiveLabel}. New agent offers can no longer be submitted.
                </p>
              ) : currentUserIsAgent ? (
                <>
                  <p className="rrm-footer-note">
                    <AgentBadge className="rrm-badge rrm-badge--agent" /> Only verified agents can post offers
                  </p>

                  {/* Selected listing preview — shows which listing will be attached */}
                  {selectedListing && (
                    <div className="rrm-selected-listing-preview">
                      {selectedListing.image && (
                        <img
                          src={selectedListing.image}
                          alt={selectedListing.title}
                          className="rrm-listing-thumb"
                          loading="lazy"
                        />
                      )}
                      <div className="rrm-listing-info">
                        <span className="rrm-listing-price">{selectedListing.price}</span>
                        <span className="rrm-listing-loc">
                          <GrLocation aria-hidden="true" />
                          {selectedListing.location}
                        </span>
                      </div>
                      {/* Clear the selection */}
                      <button
                        className="rrm-deselect-btn"
                        aria-label="Remove attached listing"
                        onClick={() => setSelectedListing(null)}
                      >
                        <FaXmark />
                      </button>
                    </div>
                  )}

                  <div className="rrm-agent-input-row">
                    <SearchBar
                      placeholder="Describe what you have…"
                      mode="message"
                      onSearch={handleAddResponse}
                    />
                    <button
                      className={`rrm-attach-btn ${selectedListing ? 'rrm-attach-btn--active' : ''}`}
                      aria-label="Attach a listing"
                      title={selectedListing ? 'Change attached listing' : 'Attach one of your listings'}
                      onClick={() => setIsAttachOpen(true)}
                    >
                      <FiHome aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <p className="rrm-footer-note rrm-footer-note--readonly">
                  <AgentBadge className="rrm-badge rrm-badge--agent" /> Agent offers are posted by KYC verified agents only
                </p>
              )}
            </div>
          </div>
        )}

        {/* === DISCUSSION TAB === */}
        {isOpen && (
          <div
            className="rrm-tab-panel"
            role="tabpanel"
            hidden={activeTab !== 'discussion'}
            style={activeTab !== 'discussion' ? { display: 'none' } : undefined}
            id="request-discussion-panel"
            aria-labelledby="request-discussion-tab"
          >
            <div className="rrm-discussion-note">
              Open discussion, tips, questions, and experiences from the community
            </div>

            {/* Keep offers separate while sharing property/request discussion behavior. */}
            <CommentConversation
              key={requestId}
              endpoint={requestId ? '/requests/' + requestId + '/discussions' : null}
              likeEndpoint="discussions"
              readOnly={isExpired}
              readOnlyMessage={'This request is ' + inactiveLabel + '. Discussion is now read-only.'}
              placeholder="Add to the discussion..."
              onCountChange={setDiscussionCount}
            />
          </div>
        )}

        {submitError && (
          <p className="rrm-submit-error" role="alert">{submitError}</p>
        )}
      </div>

      {/* === LISTING PICKER MODAL =============================================
           Rendered OUTSIDE the main modal div so it stacks on top cleanly.
      === */}
      <ListingPickerModal
        isOpen={isAttachOpen}
        onClose={() => setIsAttachOpen(false)}
        listings={listingOptions}
        isLoading={isListingLoading}
        selectedId={selectedListing?.id}
        onSelect={setSelectedListing}
      />
    </>
  )
}

export default RequestResponsesModal
