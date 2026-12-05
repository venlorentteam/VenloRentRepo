import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
import RequestResponsesModal from './RequestResponsesModal'

jest.mock('axios')
jest.mock('../exports', () => ({
  Modal: () => null,
  SearchBar: () => null,
}))
jest.mock('./CommentConversation', () => (props) => (
  <button onClick={() => props.onCountChange(4)}>Persist discussion reply</button>
))

configure({ asyncUtilTimeout: 15000 })
jest.setTimeout(30000)

test('a failed offer fetch does not erase known offers or block discussion count updates', async () => {
  axios.get.mockRejectedValue(new Error('Offers unavailable'))
  const onCountsChange = jest.fn()
  render(
    <MemoryRouter>
      <RequestResponsesModal
        isOpen
        requestId="request"
        responseCount={7}
        initialTab="discussion"
        onCountsChange={onCountsChange}
      />
    </MemoryRouter>
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Persist discussion reply' }))
  await waitFor(() => expect(onCountsChange).toHaveBeenLastCalledWith({ responses: 7, discussions: 4 }))
})
