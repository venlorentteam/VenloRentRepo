import { useState } from 'react'
import { FaXmark } from 'react-icons/fa6'
import CommentConversation from './CommentConversation'
import './Comments.css'

function Comments({ isCommentOpen, onClose, propertyId, onCountChange }) {
  const [count, setCount] = useState(0)
  if (!isCommentOpen) return null
  return (
    <>
      <div className="comments-overlay" onClick={onClose} />
      <div className="comments-modal" role="dialog" aria-modal="true" aria-labelledby="property-comments-title">
        <button className="comments-close-btn" onClick={onClose} aria-label="Close comments"><FaXmark /></button>
        <div className="comments-header">
          <h3 className="comments-title" id="property-comments-title">Comments</h3>
          <p className="comments-count">{count} {count === 1 ? 'comment' : 'comments'}, including replies</p>
        </div>
        {/* Shared threads replace pre-save count increments. */}
        <CommentConversation key={propertyId} endpoint={propertyId ? '/properties/' + propertyId + '/comments' : null}
          likeEndpoint="comments" onCountChange={(nextCount) => {
            setCount(nextCount)
            onCountChange?.(nextCount)
          }} />
      </div>
    </>
  )
}
export default Comments
