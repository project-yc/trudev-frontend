import { useCallback, useEffect, useRef, useState } from 'react';
import { uploadCopilotFile } from '../../../../api/recruiter/copilot';

export const ACCEPTED_FILES = '.csv,.tsv,.xlsx,.xlsm,.pdf,.docx,.txt,.md';
export const MAX_ATTACHMENTS = 5;
let keyCounter = 0;

/**
 * Files attached to the message being composed. Each one uploads (and is
 * parsed server-side) the moment it is added, so by the time the recruiter
 * presses send the copilot already knows how many valid candidates it holds.
 *
 * Uploads start outside the state updater on purpose: StrictMode runs
 * updaters twice in development, which would upload every file twice.
 */
export function useAttachments({ conversationId } = {}) {
  const [items, setItems] = useState([]);
  const countRef = useRef(0);

  useEffect(() => {
    countRef.current = items.length;
  }, [items]);

  const patch = useCallback(
    (key, changes) =>
      setItems((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item))),
    [],
  );

  const add = useCallback(
    (fileList) => {
      const room = Math.max(0, MAX_ATTACHMENTS - countRef.current);
      const files = Array.from(fileList || []).slice(0, room);
      if (!files.length) return;
      const added = files.map((file) => {
        keyCounter += 1;
        return { key: `att-${keyCounter}`, file, name: file.name, status: 'uploading', progress: 0 };
      });
      countRef.current += added.length;
      setItems((current) => [...current, ...added]);
      added.forEach(({ key, file }) => {
        uploadCopilotFile(file, { conversationId, onProgress: (progress) => patch(key, { progress }) })
          .then((upload) => patch(key, { status: 'ready', upload, progress: 100 }))
          .catch((error) => patch(key, { status: 'error', error: error.message }));
      });
    },
    [conversationId, patch],
  );

  const remove = useCallback((key) => setItems((current) => current.filter((item) => item.key !== key)), []);
  const clear = useCallback(() => setItems([]), []);

  return {
    items,
    add,
    remove,
    clear,
    uploading: items.some((item) => item.status === 'uploading'),
    ready: items.filter((item) => item.status === 'ready').map((item) => item.upload),
  };
}
