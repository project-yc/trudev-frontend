import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router-dom';

const isInternal = (href = '') => href.startsWith('/') && !href.startsWith('//');
const linkClass = 'font-medium text-brand-deep underline decoration-brand/40 underline-offset-[3px] hover:decoration-brand';

const components = {
  a: ({ href, children }) =>
    isInternal(href) ? (
      <Link to={href} className={linkClass}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{children}</a>
    ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-[12px] border border-border-default">
      <table className="w-full border-collapse text-[13.5px]">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border-default bg-[color-mix(in_srgb,var(--color-surface-muted)_60%,transparent)] px-3 py-2 text-left text-[12px] font-semibold uppercase tracking-[0.03em] text-text-secondary">{children}</th>
  ),
  td: ({ children }) => <td className="border-b border-border-subtle px-3 py-2 text-text-primary">{children}</td>,
  code: ({ children }) => (
    <code className="rounded-[5px] bg-surface-muted px-1 py-[1px] font-mono text-[13px] text-text-primary">{children}</code>
  ),
};

/** Copilot replies are model-written markdown; raw HTML is never rendered. */
export function Markdown({ children }) {
  return (
    <div className="text-[15px] leading-[1.65] text-text-primary [&_h1]:mb-1 [&_h1]:mt-4 [&_h1]:text-[15px] [&_h1]:font-semibold [&_h2]:mb-1 [&_h2]:mt-4 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:font-semibold [&_li]:my-[4px] [&_li]:pl-[2px] [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-[10px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-text-faint">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
