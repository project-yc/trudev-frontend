/**
 * The copilot ends a reply with `<suggestions>a | b</suggestions>`. The
 * backend lifts that into its own part once the reply is stored; while a reply
 * is still streaming the raw tag is in the text, so it is hidden here — even
 * half-written ("…<sugg") — and the chips are read from it.
 */
const TAG = '<suggestions>';
const COMPLETE = /<suggestions>([\s\S]*?)<\/suggestions>/g;

function partialTagStart(text) {
  const open = text.lastIndexOf('<');
  if (open === -1) return -1;
  const tail = text.slice(open);
  if (TAG.startsWith(tail) || tail.startsWith(TAG)) return open;
  return -1;
}

export function splitSuggestions(text = '') {
  const suggestions = [];
  let body = text.replace(COMPLETE, (_, inner) => {
    inner
      .split('|')
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => suggestions.push(item));
    return '';
  });
  const partial = partialTagStart(body);
  if (partial !== -1) body = body.slice(0, partial);
  return { text: body.trimEnd(), suggestions: suggestions.slice(0, 3) };
}
