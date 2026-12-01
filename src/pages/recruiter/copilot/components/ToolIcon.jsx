import { Wrench } from 'lucide-react';
import { TOOL_ICONS } from '../lib/tools';

/** The icon for a copilot tool. A component (not a lookup function) so React
 * sees a stable element type instead of one "created during render". */
export function ToolIcon({ name, ...props }) {
  const Icon = TOOL_ICONS[name] || Wrench;
  return <Icon {...props} />;
}
