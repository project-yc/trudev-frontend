/**
 * Incremental Server-Sent Events parser.
 *
 * Network chunks split anywhere — mid-line, mid-JSON — so text is buffered
 * until a blank line closes an event. Multi-line `data:` fields are joined
 * with newlines per the SSE spec; comment lines (`:`) and other fields are
 * ignored. Each event's data is JSON-parsed and handed to `onEvent`;
 * malformed payloads are skipped rather than killing the stream.
 */
export function createSSEParser(onEvent) {
  let buffer = '';

  const dispatch = (block) => {
    const dataLines = [];
    for (const rawLine of block.split('\n')) {
      const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).replace(/^ /, ''));
      }
    }
    if (!dataLines.length) return;
    try {
      onEvent(JSON.parse(dataLines.join('\n')));
    } catch {
      /* ignore a malformed frame */
    }
  };

  return {
    push(text) {
      buffer += text.replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        dispatch(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');
      }
    },
    flush() {
      if (buffer.trim()) dispatch(buffer);
      buffer = '';
    },
  };
}
