import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import DashboardRenter from './pages/DashboardRenter';

jest.mock('axios');
jest.mock('./exports', () => ({
  Header: ({ button }) => <header>{button}</header>,
  ClickButton: ({ text, onClick }) => <button onClick={onClick}>{text}</button>,
  PageSetup: ({ children }) => <main>{children}</main>,
  PropertyCard: () => <div>Property</div>,
  RequestCard: () => <div>Request</div>,
  UpgradeWidget: () => null,
}));

beforeEach(() => {
  jest.resetAllMocks();
  localStorage.clear();
  axios.get.mockResolvedValue({ data: { items: [] } });
});

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<DashboardRenter />} />
        <Route path="/create/create-list" element={<h1>Create listing</h1>} />
        <Route path="/create/post-a-request" element={<h1>Create request</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

test('opens request creation from the renter dashboard', async () => {
  renderDashboard();
  await screen.findByText('No posts yet');
  fireEvent.click(screen.getByRole('button', { name: 'Post Request' }));
  expect(screen.getByRole('heading', { name: 'Create request' })).toBeInTheDocument();
});

test('opens listing creation from an empty feed', async () => {
  renderDashboard();
  fireEvent.click(await screen.findByRole('button', { name: 'Create Post' }));
  expect(screen.getByRole('heading', { name: 'Create listing' })).toBeInTheDocument();
});

test('shows a failed feed as an error and lets the user retry', async () => {
  axios.get.mockRejectedValueOnce(new Error('Network unavailable'));
  renderDashboard();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load your feed');
  expect(screen.queryByText('No posts yet')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
  expect(await screen.findByText('No posts yet')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
