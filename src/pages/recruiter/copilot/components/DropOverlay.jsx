import { AnimatePresence, motion as Motion } from 'motion/react';
import { UploadCloud } from 'lucide-react';

/** Shown while a file is dragged over the chat. */
export function DropOverlay({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none absolute inset-[10px] z-20 grid place-items-center rounded-[12px] border-2 border-dashed border-brand bg-[color-mix(in_srgb,var(--color-brand-tint-light)_90%,transparent)] backdrop-blur-[2px]"
        >
          <div className="text-center">
            <UploadCloud className="mx-auto h-[30px] w-[30px] text-brand" strokeWidth={1.8} />
            <p className="mt-2 text-[15px] font-semibold text-text-primary">Drop to attach</p>
            <p className="mt-1 text-[12.5px] text-text-secondary">Candidate lists (.csv, .xlsx) or job descriptions (.pdf, .docx, .txt)</p>
          </div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}
