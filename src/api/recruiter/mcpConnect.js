// Consent for AI assistants (claude.ai, Claude Desktop, ChatGPT…) connecting
// to TruDev over MCP OAuth. The backend owns the OAuth flow; this page only
// shows what is being asked and records the recruiter's answer.
import { authAxios } from '../../lib/axios';

const BASE = '/api/v1/copilot/mcp/oauth/consent';

const data = (envelope) => envelope?.data;

/** { client_name, redirect_host, scope, account, orgs: [{id, name}], default_org_id } */
export const getConnectConsent = (request) =>
  authAxios.get(BASE, { params: { request } }).then(data);

/** Resolves to the URL to send the browser to (back to the AI assistant). */
export const decideConnectConsent = ({ request, action, orgId }) =>
  authAxios
    .post(BASE, { request, action, org_id: action === 'approve' ? orgId : null })
    .then((envelope) => data(envelope).redirect_url);
