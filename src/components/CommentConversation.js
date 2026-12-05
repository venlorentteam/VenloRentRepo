import { useNavigate } from 'react-router-dom'
import CommentThread, { ReplyComposer } from './CommentThread'
import useCommentFeed from './useCommentFeed'
import './Comments.css'

// Shared conversation body; offer attachments remain in RequestResponsesModal.
export default function CommentConversation({
  endpoint,
  likeEndpoint,
  enabled = true,
  readOnly = false,
  readOnlyMessage,
  onCountChange,
  placeholder = 'Add a comment…',
}) {
  const navigate = useNavigate()
  const feed = useCommentFeed({ endpoint, likeEndpoint, enabled, onCountChange })
  const signedIn = Boolean(localStorage.getItem('token'))
  return (
    <>
      <div className="comments-list">
        {feed.loading ? (
          <p className="comment-time">Loading comments…</p>
        ) : feed.items.length === 0 ? (
          !feed.error && <p className="comment-time">No comments yet. Start the conversation.</p>
        ) : (
          <CommentThread
            items={feed.items}
            likedItems={feed.likedItems}
            onLike={feed.like}
            onReply={feed.setTarget}
            canReply={signedIn && !readOnly}
            busyItems={feed.busyItems}
          />
        )}
      </div>
      <div className="comments-input-section">
        {feed.error && <p className="comment-conversation-error" role="alert">{feed.error}</p>}
        {readOnly ? (
          <p className="comment-time">{readOnlyMessage}</p>
        ) : !signedIn ? (
          <button type="button" className="comment-thread-toggle" onClick={() => navigate('/login', {
              state: { from: { pathname: window.location.pathname, search: window.location.search } },
            })}>
            Sign in to join the conversation
          </button>
        ) : (
          <ReplyComposer
            target={feed.target}
            onCancel={() => feed.setTarget(null)}
            disabled={feed.loading}
            onSubmit={feed.submit}
            placeholder={placeholder}
          />
        )}
      </div>
    </>
  )
}
