import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthContext } from '../../../auth/authContext';
import { browser, pendingConnectPath } from '../../../lib/pendingConnect';
import ConnectAuthorizePage from '../ConnectAuthorizePage';

vi.mock('../../../api/recruiter/mcpConnect', () => ({
  getConnectConsent: vi.fn(),
  decideConnectConsent: vi.fn(),
}));
// AuthShell pulls in SVG assets; keep the test about the page.
vi.mock('../../auth/AuthShell', () => ({
  default: ({ title, subtitle, error, success, children }) => (
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
      {error && <div role="alert">{error}</div>}
      {success && <div>{success}</div>}
      {children}
    </div>
  ),
  fieldClass: '',
  buttonClass: '',
}));

const { getConnectConsent, decideConnectConsent } = await import('../../../api/recruiter/mcpConnect');

const ORG_A = { id: 'org-a', name: 'Acme Hiring' };
const ORG_B = { id: 'org-b', name: 'Beta Labs' };
const details = (overrides = {}) => ({
  client_name: 'Claude',
  redirect_host: 'claude.ai',
  scope: 'mcp',
  account: { email: 'rec@acme.io', name: 'Rec' },
  orgs: [ORG_A],
  default_org_id: ORG_A.id,
  ...overrides,
});

function renderPage({ auth = {}, search = '?request=signed-blob' } = {}) {
  const value = { isLoading: false, isAuthenticated: true, logout: vi.fn(), ...auth };
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[`/connect/authorize${search}`]}>
        <Routes>
          <Route path="/connect/authorize" element={<ConnectAuthorizePage />} />
          <Route path="/login" element={<div>login page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return value;
}

describe('ConnectAuthorizePage', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(browser, 'assign').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('sends signed-out users to login and remembers the request', () => {
    renderPage({ auth: { isAuthenticated: false } });
    expect(screen.getByText('login page')).toBeInTheDocument();
    expect(pendingConnectPath()).toBe('/connect/authorize?request=signed-blob');
  });

  it('shows who is asking, where it redirects, and the account', async () => {
    getConnectConsent.mockResolvedValue(details());
    renderPage();
    expect(await screen.findByText('Claude wants to use your TruDev recruiter workspace.')).toBeInTheDocument();
    expect(getConnectConsent).toHaveBeenCalledWith('signed-blob');
    expect(screen.getByText('claude.ai')).toBeInTheDocument();
    expect(screen.getByText('rec@acme.io')).toBeInTheDocument();
    expect(screen.getByText('Acme Hiring')).toBeInTheDocument();
    expect(screen.getByText(/has not verified this app/)).toBeInTheDocument();
  });

  it('allows for the chosen org and hands back to the assistant', async () => {
    getConnectConsent.mockResolvedValue(details({ orgs: [ORG_A, ORG_B] }));
    decideConnectConsent.mockResolvedValue('https://claude.ai/api/mcp/auth_callback?code=c&state=s');
    renderPage();
    const select = await screen.findByLabelText('Organization');
    await userEvent.selectOptions(select, ORG_B.id);
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    expect(decideConnectConsent).toHaveBeenCalledWith({ request: 'signed-blob', action: 'approve', orgId: ORG_B.id });
    await waitFor(() => expect(browser.assign).toHaveBeenCalledWith('https://claude.ai/api/mcp/auth_callback?code=c&state=s'));
    expect(screen.getByText('Taking you back to Claude…')).toBeInTheDocument();
    expect(pendingConnectPath()).toBeNull();
  });

  it('cancel denies', async () => {
    getConnectConsent.mockResolvedValue(details());
    decideConnectConsent.mockResolvedValue('https://claude.ai/cb?error=access_denied');
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(decideConnectConsent).toHaveBeenCalledWith(expect.objectContaining({ action: 'deny' }));
    await waitFor(() => expect(browser.assign).toHaveBeenCalledWith('https://claude.ai/cb?error=access_denied'));
  });

  it('shows the backend error (expired link, no recruiter access)', async () => {
    getConnectConsent.mockRejectedValue(new Error('This account has no recruiter access in TruDev.'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('no recruiter access');
  });

  it('keeps the page when the decision fails', async () => {
    getConnectConsent.mockResolvedValue(details());
    decideConnectConsent.mockRejectedValue(new Error('This sign-in page has expired.'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Allow' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('expired');
    expect(browser.assign).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Allow' })).toBeEnabled();
  });

  it('"Not you?" signs out', async () => {
    getConnectConsent.mockResolvedValue(details());
    const auth = renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Not you?' }));
    expect(auth.logout).toHaveBeenCalled();
  });

  it('refuses a link without a request', () => {
    renderPage({ search: '' });
    expect(screen.getByRole('alert')).toHaveTextContent('expired');
    expect(getConnectConsent).not.toHaveBeenCalled();
  });

  it('refuses to render inside a frame', () => {
    const top = vi.spyOn(window, 'top', 'get').mockReturnValue({});
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent("can't be shown inside another site");
    expect(getConnectConsent).not.toHaveBeenCalled();
    top.mockRestore();
  });
});
