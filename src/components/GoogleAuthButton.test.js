import React from 'react'
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react'
import axios from 'axios'
import GoogleAuthButton from './GoogleAuthButton'
import loadGoogleIdentity from '../utils/loadGoogleIdentity'

jest.mock('axios', () => ({ get: jest.fn() }))
jest.mock('../utils/loadGoogleIdentity', () => jest.fn())
jest.mock('./GoogleCredentialButton', () => () => <div>Existing credential button</div>)

let config
let requestCode

beforeEach(() => {
  jest.clearAllMocks()
  requestCode = jest.fn()
  axios.get.mockResolvedValue({ data: { codeFlowEnabled: true } })
  loadGoogleIdentity.mockResolvedValue({
    accounts: { oauth2: { initCodeClient: jest.fn(options => {
      config = options
      return { requestCode }
    }) } },
  })
})

test('uses the existing flow until the backend advertises code support', async () => {
  axios.get.mockResolvedValue({ data: { nonce: 'legacy' } })
  await act(async () => { render(<GoogleAuthButton />) })
  expect(await screen.findByText('Existing credential button')).toBeInTheDocument()
})

test('capability request failure preserves the existing flow', async () => {
  axios.get.mockRejectedValue(new Error('Offline'))
  await act(async () => { render(<GoogleAuthButton />) })
  expect(await screen.findByText('Existing credential button')).toBeInTheDocument()
})

test('opens popup from the click and forwards only its code once', async () => {
  const onCredential = jest.fn().mockResolvedValue(undefined)
  await act(async () => { render(<GoogleAuthButton mode="signup" onCredential={onCredential} />) })
  const button = await screen.findByRole('button', { name: 'Continue with Google' })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(requestCode).toHaveBeenCalledTimes(1)
  expect(config.scope).toBe('openid email profile')
  await act(async () => config.callback({ code: 'one-use-code' }))
  await waitFor(() => expect(button).toBeEnabled())
  expect(onCredential).toHaveBeenCalledWith({ code: 'one-use-code' })
})

test('popup cancellation allows a new attempt without authenticating', async () => {
  const onCredential = jest.fn()
  await act(async () => { render(<GoogleAuthButton onCredential={onCredential} />) })
  const button = await screen.findByRole('button', { name: 'Continue with Google' })
  fireEvent.click(button)
  act(() => config.error_callback({ type: 'popup_closed' }))
  await waitFor(() => expect(button).toBeEnabled())
  expect(onCredential).not.toHaveBeenCalled()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('denied consent never sends an empty code to the backend', async () => {
  const onCredential = jest.fn()
  await act(async () => { render(<GoogleAuthButton onCredential={onCredential} />) })
  const button = await screen.findByRole('button', { name: 'Continue with Google' })
  fireEvent.click(button)
  await act(async () => config.callback({ error: 'access_denied' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('not completed')
  expect(onCredential).not.toHaveBeenCalled()
})

