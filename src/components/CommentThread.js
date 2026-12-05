import { useEffect, useRef, useState } from 'react'
import { IoMdHeartEmpty, IoMdHeart } from 'react-icons/io'
import { AgentBadge, PremiumBadge } from './Badges'
import SearchBar from './SearchBar'
import { timeAgo } from './Time'
import defaultAvatar from '../assets/img/avatar.png'
import { commentId, groupCommentThreads } from '../utils/commentThreads'
import './CommentThread.css'

export function ReplyComposer({ target, onCancel, onSubmit, placeholder, disabled }) {
  const composer = useRef(null)
  useEffect(() => {
    if (target) composer.current?.querySelector('input, textarea')?.focus()
  }, [target])
  return (
    <div className="reply-composer" ref={composer}>
      {target && (
        <div className="reply-composer-context" role="status">
          <span>Replying to <strong>{target.author?.username || target.handle || target.name || 'this comment'}</strong></span>
          <button type="button" onClick={onCancel}>Cancel</button>
        </div>
      )}
      <SearchBar
        mode="message"
        disabled={disabled}
        placeholder={target ? 'Write a reply…' : placeholder}
        onSearch={onSubmit}
      />
    </div>
  )
}

function CommentRow({ item, liked, onLike, onReply, canReply, busy }) {
  if (item.unavailable) {
    return <p className="comment-thread-unavailable">This comment is no longer available.</p>
  }
  const author = item.author || {}
  const name = author.fullName || author.username || item.name || 'Former member'
  return (
    <div className="comment-item">
      <img className="comment-avatar" src={author.avatar || item.avatar || defaultAvatar} alt="" />
      <div className="comment-content">
        <div className="comment-name-row">
          <span className="comment-name">{name}</span>
          {(author.kycStatus === 'verified' || item.isAgent) && <AgentBadge />}
          {(['premium', 'pro'].includes(author.plan) || item.isPremium) && <PremiumBadge />}
        </div>
        <span className="comment-handle">{author.username ? `@${author.username}` : item.handle}</span>
        {item.replyToName && <span className="comment-reply-address">Replying to {item.replyToName}</span>}
        <p className="comment-text">{item.text || item.comment}</p>
        <div className="comment-actions">
          <span className="comment-time">{timeAgo(item.createdAt || item.time)}</span>
          <span className="comment-likes">{item.likeCount || 0} likes</span>
          {canReply && <button type="button" className="comment-reply-btn" onClick={() => onReply(item)}>Reply</button>}
        </div>
      </div>
      <button type="button" className="comment-like-btn" disabled={busy}
        aria-label={liked ? 'Unlike comment' : 'Like comment'} onClick={() => onLike(commentId(item))}>
        {liked ? <IoMdHeart className="liked" /> : <IoMdHeartEmpty />}
      </button>
    </div>
  )
}

export default function CommentThread({ items, likedItems, onLike, onReply, canReply = true, busyItems = new Set() }) {
  const [expanded, setExpanded] = useState(new Set())
  return groupCommentThreads(items).map(({ item, replies }) => {
    const id = commentId(item)
    const open = expanded.has(id)
    const renderRow = (comment) => (
      <CommentRow key={commentId(comment)} item={comment} liked={likedItems.has(commentId(comment))}
        onLike={onLike} onReply={(target) => {
          setExpanded((previous) => new Set([...previous, id]))
          onReply(target)
        }} canReply={canReply && !item.unavailable} busy={busyItems.has(commentId(comment))} />
    )
    return (
      <div className="comment-thread" key={id}>
        {renderRow(item)}
        {replies.length > 0 && (
          <>
            <button type="button" className="comment-thread-toggle" aria-expanded={open} onClick={() => {
              setExpanded((previous) => {
                const next = new Set(previous)
                open ? next.delete(id) : next.add(id)
                return next
              })
            }}>
              {open ? 'Hide' : 'View'} {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
            </button>
            {open && <div className="comment-thread-replies">{replies.map(renderRow)}</div>}
          </>
        )}
      </div>
    )
  })
}
