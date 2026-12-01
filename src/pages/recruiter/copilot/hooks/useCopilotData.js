import { useCallback, useEffect, useState } from 'react';
import {
  deleteConversation,
  getCopilotOverview,
  getCopilotStatus,
  listConversations,
} from '../../../../api/recruiter/copilot';

/** Whether the copilot is configured, plus the workspace snapshot for the empty state. */
export function useCopilotOverview() {
  const [overview, setOverview] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);

  // `loading` covers the first fetch only; later refreshes update in place so
  // the panel never flashes back to a spinner.
  const refresh = useCallback(() => {
    return Promise.all([getCopilotOverview(), getCopilotStatus()])
      .then(([snapshot, status]) => {
        setOverview(snapshot);
        setConfigured(Boolean(status?.configured));
      })
      .catch(() => setOverview(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { overview, configured, loading, refresh };
}

/** The recruiter's recent conversations, for the history menu. */
export function useConversationHistory() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    return listConversations()
      .then((rows) => setConversations(rows || []))
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  }, []);

  const remove = useCallback(async (id) => {
    await deleteConversation(id);
    setConversations((rows) => rows.filter((row) => row.id !== id));
  }, []);

  return { conversations, loading, refresh, remove };
}
