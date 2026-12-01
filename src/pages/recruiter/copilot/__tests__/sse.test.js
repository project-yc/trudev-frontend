import { describe, expect, it } from 'vitest';
import { createSSEParser } from '../lib/sse';

const collect = () => {
  const events = [];
  return { events, parser: createSSEParser((event) => events.push(event)) };
};

describe('createSSEParser', () => {
  it('parses events split across arbitrary chunk boundaries', () => {
    const { events, parser } = collect();
    const stream = 'data: {"type":"text","delta":"Hel"}\n\ndata: {"type":"text","delta":"lo"}\n\ndata: {"type":"done"}\n\n';
    for (let i = 0; i < stream.length; i += 7) parser.push(stream.slice(i, i + 7));
    expect(events).toEqual([
      { type: 'text', delta: 'Hel' },
      { type: 'text', delta: 'lo' },
      { type: 'done' },
    ]);
  });

  it('handles CRLF, comments, multi-line data and malformed frames', () => {
    const { events, parser } = collect();
    parser.push(': keep-alive\r\n\r\ndata: {"a":\r\ndata: 1}\r\n\r\ndata: not json\n\n');
    expect(events).toEqual([{ a: 1 }]);
  });

  it('flushes a final event without a trailing blank line', () => {
    const { events, parser } = collect();
    parser.push('data: {"type":"done"}');
    expect(events).toEqual([]);
    parser.flush();
    expect(events).toEqual([{ type: 'done' }]);
  });
});
