import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
import CommentConversation from './CommentConversation'

jest.mock('axios')

// Allow cold module loading on slower development machines without changing
// the application behavior or using sleeps in the tests.
configure({ asyncUtilTimeout: 15000 })
jest.setTimeout(30000)

const root = {
  _id: 'root', text: 'Is this available?', author: { username: 'ada' },
  createdAt: '2026-12-01T12:00:00Z', likeCount: 0,
}
const reply = {
  _id: 'reply', parentId: 'root', text: 'Yes, it is.', author: { username: 'obi' },
  createdAt: '2026-12-02T12:00:00Z', likeCount: 0,
}

beforeEach(() => {
  jest.resetAllMocks()
  localStorage.setItem('token', 'test-token')
  axios.get.mockResolvedValue({ data: { items: [root, reply], count: 2 } })
})

const mount = (props = {}) => render(
  <MemoryRouter>
    <CommentConversation endpoint="/properties/property/comments" likeEndpoint="comments" {...props} />
  </MemoryRouter>
)

test('expands replies and submits a reply-to-reply with the addressed comment ID', async () => {
  const counts = jest.fn()
  axios.post.mockResolvedValue({ data: {
    comment: { ...reply, _id: 'next', text: 'Thank you', replyToName: '@obi' }, count: 3,
  } })
  mount({ onCountChange: counts })
  fireEvent.click(await screen.findByRole('button', { name: 'View 1 reply' }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Reply', exact: true })[1])
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Thank you' } })
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', code: 'Enter', charCode: 13 })
  await waitFor(() => expect(axios.post).toHaveBeenCalledWith(
    expect.stringContaining('/properties/property/comments'),
    { text: 'Thank you', replyToId: 'reply' }, expect.any(Object)
  ))
  await waitFor(() => expect(counts).toHaveBeenLastCalledWith(3))
  expect(screen.getByText('Thank you')).toBeInTheDocument()
  expect(document.querySelectorAll('.comment-thread-replies .comment-thread-replies')).toHaveLength(0)
})

test('keeps a rejected draft and does not inflate the count', async () => {
  const counts = jest.fn()
  axios.post.mockRejectedValue({ response: { data: { message: 'Please retry' } } })
  mount({ onCountChange: counts })
  await screen.findByText(root.text)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'My question' } })
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', code: 'Enter', charCode: 13 })
  expect(await screen.findByRole('alert')).toHaveTextContent('Please retry')
  expect(screen.getByRole('textbox')).toHaveValue('My question')
  expect(counts).toHaveBeenCalledTimes(1)
  expect(counts).toHaveBeenLastCalledWith(2)
})

test('public readers cannot post and closed requests are read-only', async () => {
  localStorage.removeItem('token')
  const { unmount } = mount()
  await screen.findByText(root.text)
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Reply', exact: true })).not.toBeInTheDocument()
  unmount()
  localStorage.setItem('token', 'test-token')
  mount({ readOnly: true, readOnlyMessage: 'This request is closed.' })
  await screen.findByText(root.text)
  expect(screen.getByText('This request is closed.')).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
})

test('likes use the persisted count and failures leave the count intact', async () => {
  axios.post.mockResolvedValueOnce({ data: { likedByMe: true, likeCount: 8 } })
    .mockRejectedValueOnce(new Error('offline'))
  mount()
  fireEvent.click(await screen.findByRole('button', { name: 'Like comment' }))
  await screen.findByText('8 likes')
  fireEvent.click(screen.getByRole('button', { name: 'Unlike comment' }))
  await screen.findByRole('alert')
  expect(screen.getByText('8 likes')).toBeInTheDocument()
})

test('surviving replies show a placeholder when their parent is unavailable', async () => {
  axios.get.mockResolvedValue({ data: { items: [reply], count: 1 } })
  mount()
  await screen.findByText('This comment is no longer available.')
  fireEvent.click(screen.getByRole('button', { name: 'View 1 reply' }))
  expect(screen.getByText(reply.text)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Reply', exact: true })).not.toBeInTheDocument()
})
