import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { API_BASE } from '../config/api'

// One persistence contract for property comments and request discussions.
// Counts change only after a successful fetch/post; failed drafts stay intact.
export default function useCommentFeed({ endpoint, likeEndpoint, enabled, onCountChange }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [target, setTarget] = useState(null)
  const [busyItems, setBusyItems] = useState(new Set())
  const callback = useRef(onCountChange)
  const generation = useRef(0)
  const likesInFlight = useRef(new Set())
  callback.current = onCountChange

  useEffect(() => {
    const current = ++generation.current
    const controller = new AbortController()
    setItems([])
    setTarget(null)
    setError('')
    setBusyItems(new Set())
    likesInFlight.current = new Set()
    if (!enabled || !endpoint) return
    setLoading(true)
    const token = localStorage.getItem('token')
    axios.get(`${API_BASE}${endpoint}`, {
      signal: controller.signal,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then(({ data }) => {
      if (generation.current !== current) return
      setItems(data.items || [])
      callback.current?.(data.count ?? data.items?.length ?? 0)
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || 'Unable to load comments.')
    }).finally(() => {
      if (generation.current === current) setLoading(false)
    })
    return () => {
      controller.abort()
      generation.current = current + 1
    }
  }, [endpoint, enabled])

  const submit = async (text) => {
    const token = localStorage.getItem('token')
    if (!token || !text.trim() || !endpoint) {
      setError('Sign in to join the conversation.')
      return false
    }
    const current = generation.current
    setError('')
    try {
      const { data } = await axios.post(`${API_BASE}${endpoint}`, {
        text,
        // The server resolves replies-to-replies to their root itself.
        replyToId: target?._id || target?.id || null,
      }, { headers: { Authorization: `Bearer ${token}` } })
      if (generation.current !== current) return false
      setItems((previous) => [data.comment, ...previous])
      setTarget(null)
      callback.current?.(data.count ?? data.counts?.discussions ?? items.length + 1)
      return true
    } catch (err) {
      if (generation.current === current) setError(err.response?.data?.message || 'Unable to post. Your draft has been kept.')
      return false
    }
  }

  const like = async (id) => {
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Sign in to like comments.')
      return
    }
    if (likesInFlight.current.has(id)) return
    const current = generation.current
    const item = items.find((comment) => comment._id === id)
    if (!item) return
    likesInFlight.current.add(id)
    setBusyItems(new Set(likesInFlight.current))
    try {
      const { data } = await axios.post(`${API_BASE}/${likeEndpoint}/${id}/like`, {
        liked: !item.likedByMe,
      }, { headers: { Authorization: `Bearer ${token}` } })
      if (generation.current !== current) return
      // Use authoritative values, avoiding optimistic count drift on failures.
      setItems((previous) => previous.map((comment) => comment._id === id
        ? { ...comment, likedByMe: data.likedByMe, likeCount: data.likeCount }
        : comment))
    } catch (err) {
      if (generation.current === current) setError(err.response?.data?.message || 'Unable to update this like.')
    } finally {
      if (generation.current === current) {
        likesInFlight.current.delete(id)
        setBusyItems(new Set(likesInFlight.current))
      }
    }
  }

  return { items, loading, error, target, setTarget, submit, like, busyItems,
    likedItems: new Set(items.filter((item) => item.likedByMe).map((item) => item._id)) }
}
