import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, Loader2 } from 'lucide-react';

import { decideConnectConsent, getConnectConsent } from '../../api/recruiter/mcpConnect';
import { useAuth } from '../../auth/authContext';
import { browser, clearPendingConnect, savePendingConnect } from '../../lib/pendingConnect';
import AuthShell, { buttonClass, fieldClass } from '../auth/AuthShell';

const secondaryButtonClass =
  'w-full rounded-lg border border-[#e4e4e7] bg-white px-3 py-2.5 text-[14px] font-medium text-[#121212] ' +
  'transition-colors hover:bg-[#f4f4f5] disabled:opacity-50 disabled:cursor-not-allowed';

const EXPIRED = 'This link has expired. Go back to your AI assistant and connect TruDev again.';

/**
 * /connect/authorize?request=<signed> — approve an AI assistant (claude.ai,
 * Claude Desktop, ChatGPT…) connecting to TruDev over MCP OAuth.
 *
 * The backend's own consent page asks for an email and password; it links
 * here for recruiters who sign in with Google, or who are already signed in
 * to the dashboard and should only have to click Allow.
 */
export default function ConnectAuthorizePage() {
  const [params] = useSearchParams();
  const request = params.get('request') || '';
  const { isLoading, isAuthenticated, logout } = useAuth();

  // Framed, this page would let another site overlay the Allow button
  // (clickjacking). vercel.json also sends frame-ancestors 'none'.
  const framed = typeof window !== 'undefined' && window.top !== window.self;

  useEffect(() => {
    // Kept until the user decides, so a login detour comes back here.
    if (request && !framed) savePendingConnect(request);
  }, [request, framed]);

  if (framed) {
    return <AuthShell title="Open in a new tab" error="For your security, this page can't be shown inside another site." />;
  }
  if (!request) {
    return <AuthShell title="Can't connect" error={EXPIRED} />;
  }
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <ConsentCard request={request} onSwitchAccount={logout} />;
}

function ConsentCard({ request, onSwitchAccount }) {
  const [details, setDetails] = useState(null);
  const [orgId, setOrgId] = useState('');
  const [error, setError] = useState('');
  const [deciding, setDeciding] = useState(null); // 'approve' | 'deny' | null
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getConnectConsent(request)
      .then((result) => {
        if (cancelled) return;
        setDetails(result);
        setOrgId(result.default_org_id);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || EXPIRED);
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const decide = async (action) => {
    setError('');
    setDeciding(action);
    try {
      const url = await decideConnectConsent({ request, action, orgId });
      clearPendingConnect();
      setLeaving(true);
      browser.assign(url);
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
      setDeciding(null);
    }
  };

  if (!details) {
    return (
      <AuthShell title="Connect an AI assistant" error={error}>
        {!error && (
          <div className="flex items-center gap-2 text-[14px] text-[#3d3d3d]" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading…
          </div>
        )}
      </AuthShell>
    );
  }

  const { client_name: clientName, redirect_host: redirectHost, account, orgs } = details;

  if (leaving) {
    return (
      <AuthShell
        title={deciding === 'approve' ? 'Connected' : 'Cancelled'}
        success={deciding === 'approve' ? `Taking you back to ${clientName}…` : `Returning to ${clientName}…`}
      >
        <p className="text-[13px] text-[#3d3d3d] text-center">You can close this tab if nothing happens.</p>
      </AuthShell>
    );
  }

  const selectedOrg = orgs.find((org) => org.id === orgId);

  return (
    <AuthShell
      // The client's name is self-declared and can be long: keep it out of the big serif title.
      title="Connect an AI assistant"
      subtitle={`${clientName} wants to use your TruDev recruiter workspace.`}
      error={error}
    >
      <div className="w-full flex flex-col gap-5">
        <ul className="flex flex-col gap-2 text-[14px] leading-6 text-[#3d3d3d]">
          <li className="flex gap-2">
            <Check className="mt-1 h-4 w-4 shrink-0 text-[#121212]" aria-hidden="true" />
            Read assessments, candidates, reports and analytics
          </li>
          <li className="flex gap-2">
            <Check className="mt-1 h-4 w-4 shrink-0 text-[#121212]" aria-hidden="true" />
            Prepare changes (create or publish assessments, invite candidates, move stages). Nothing changes until you confirm each one.
          </li>
        </ul>

        <div className="flex gap-2 rounded-lg border border-warning-border bg-warning-bg px-3 py-2 text-[13px] leading-relaxed text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            TruDev has not verified this app. After you allow it, you will be sent to{' '}
            <strong className="break-words">{redirectHost}</strong>. Only continue if you started connecting it yourself.
          </span>
        </div>

        {orgs.length > 1 ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="connect-org" className="text-[13px] font-medium text-[#121212]">
              Organization
            </label>
            <select
              id="connect-org"
              className={fieldClass}
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              disabled={Boolean(deciding)}
            >
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="text-[13px] text-[#3d3d3d]">
            Organization: <span className="font-medium text-[#121212]">{selectedOrg?.name}</span>
          </p>
        )}

        <p className="text-[13px] text-[#3d3d3d]">
          Signed in as <span className="font-medium text-[#121212]">{account.email}</span>.{' '}
          <button
            type="button"
            className="underline underline-offset-2 hover:text-[#121212]"
            onClick={onSwitchAccount}
            disabled={Boolean(deciding)}
          >
            Not you?
          </button>
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => decide('deny')}
            disabled={Boolean(deciding)}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${buttonClass} inline-flex items-center justify-center gap-2`}
            onClick={() => decide('approve')}
            disabled={Boolean(deciding) || !orgId}
          >
            {deciding === 'approve' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Allow
          </button>
        </div>

        <p className="text-[12px] leading-5 text-[#6b6b6b]">
          You can disconnect it at any time by removing the connector in {clientName}.
        </p>
      </div>
    </AuthShell>
  );
}
