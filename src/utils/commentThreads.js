export const commentId = (item) => String(item._id || item.id)

// Replies always render beneath a root, never recursively. Missing/removed
// parents get a neutral placeholder so surviving replies remain readable.
export function groupCommentThreads(items) {
  const roots = new Map()
  items.filter((item) => !item.parentId).forEach((item) => {
    roots.set(commentId(item), { item, replies: [] })
  })
  items.filter((item) => item.parentId).forEach((item) => {
    const parentId = String(item.parentId)
    if (!roots.has(parentId)) {
      roots.set(parentId, {
        item: { id: parentId, unavailable: true },
        replies: [],
      })
    }
    roots.get(parentId).replies.push(item)
  })
  return [...roots.values()].map((thread) => ({
    ...thread,
    replies: thread.replies.sort((a, b) =>
      new Date(a.createdAt || a.time) - new Date(b.createdAt || b.time)
    ),
  }))
}
