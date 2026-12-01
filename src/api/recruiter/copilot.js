// Recruiter copilot API — the agentic assistant at /recruiter/copilot.
//
// Chat turns stream over Server-Sent Events (see `streamChat`); everything
// else is plain JSON through `authAxios`, which unwraps `response.data`, so
// these functions return the backend's `{ message, data, status }` envelope's
// `data`.
import { authAxios } from '../../lib/axios';
import { authFetch } from '../../utils/authFetch';
import { createSSEParser } from '../../pages/recruiter/copilot/lib/sse';

const BASE = '/api/v1/copilot';

const data = (envelope) => envelope?.data;

export const getCopilotStatus = () => authAxios.get(`${BASE}/status`).then(data);
export const getCopilotOverview = () => authAxios.get(`${BASE}/overview`).then(data);
export const listConversations = () => authAxios.get(`${BASE}/conversations`).then(data);
export const getConversation = (id) => authAxios.get(`${BASE}/conversations/${id}`).then(data);
export const renameConversation = (id, title) =>
  authAxios.patch(`${BASE}/conversations/${id}`, { title }).then(data);
export const deleteConversation = (id) => authAxios.delete(`${BASE}/conversations/${id}`);
export const approveAction = (id) => authAxios.post(`${BASE}/actions/${id}/approve`).then(data);
export const rejectAction = (id) => authAxios.post(`${BASE}/actions/${id}/reject`).then(data);
export const getUpload = (id) => authAxios.get(`${BASE}/uploads/${id}`).then(data);

export function uploadCopilotFile(file, { conversationId, onProgress, signal } = {}) {
  const form = new FormData();
  form.append('file', file);
  if (conversationId) form.append('conversation_id', conversationId);
  return authAxios
    .post(`${BASE}/uploads`, form, {
      signal,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    })
    .then(data);
}

/**
 * Send one recruiter message and stream the copilot's turn.
 *
 * `onEvent` receives each parsed event (`{ type, ... }`). Resolves when the
 * stream ends; rejects with an Error carrying the server's message when the
 * request itself is refused (401/403/429/503…). Aborting via `signal` stops
 * the stream quietly.
 */
export async function streamChat({ conversationId, message, uploadIds = [], pageContext, signal, onEvent }) {
  const response = await authFetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversation_id: conversationId || undefined,
      message,
      upload_ids: uploadIds,
      // Only a kind and an id; the server resolves (and scopes) the rest.
      page_context: pageContext || undefined,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    let detail = 'The copilot could not answer right now.';
    try {
      const body = await response.json();
      detail = body.error || body.message || body.detail || detail;
    } catch {
      /* non-JSON error body — keep the generic message */
    }
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSSEParser(onEvent);
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.flush();
}
