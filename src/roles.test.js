import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RequireAuth, { homeFor } from './components/requireAuth';
import { formatTime, formatWhen } from './utils/helpers';

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/dashboard" element={<RequireAuth role="couple"><p>couple page</p></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth role="admin"><p>admin page</p></RequireAuth>} />
      </Routes>
    </MemoryRouter>
  );

const logInAs = (user) => {
  localStorage.setItem('token', 't');
  localStorage.setItem('user', JSON.stringify(user));
};

beforeEach(() => localStorage.clear());

test('logged-out users are sent to login', () => {
  renderAt('/admin');
  expect(screen.getByText('login page')).toBeInTheDocument();
});

test('a couple opening /admin lands on their dashboard', () => {
  logInAs({ role: 'couple' });
  renderAt('/admin');
  expect(screen.getByText('couple page')).toBeInTheDocument();
});

test('an admin opening /dashboard lands on the admin page', () => {
  logInAs({ role: 'admin' });
  renderAt('/dashboard');
  expect(screen.getByText('admin page')).toBeInTheDocument();
});

test('sessions saved before roles existed count as couples', () => {
  logInAs({ coupleName: 'A & B' });
  renderAt('/dashboard');
  expect(screen.getByText('couple page')).toBeInTheDocument();
  expect(homeFor({ coupleName: 'A & B' })).toBe('/dashboard');
});

test('formatWhen adds the time to the date when there is one', () => {
  const date = '2027-02-14T00:00:00.000Z';
  expect(formatTime('19:05')).toMatch(/7:05/);
  expect(formatTime('7pm')).toBe('');
  expect(formatWhen({ date, time: '19:05' })).toMatch(/2027.* at .*7:05/);
  expect(formatWhen({ date })).not.toMatch(/ at /);
  expect(formatWhen({ time: '19:05' })).toBe('');
});
