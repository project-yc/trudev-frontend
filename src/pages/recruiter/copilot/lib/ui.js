/**
 * Shared look-and-feel for the copilot screen.
 *
 * Values come from the Figma frame (trudev › node 66:10560): Inter body text,
 * slate text ramp, orange #FB7414 accent, 16px bubble radius. Keeping them
 * here means a component never hard-codes its own shade of orange.
 */
export const EASE = [0.16, 1, 0.3, 1];

/** Fade-and-rise entrance; a no-op when the user prefers reduced motion. */
export const rise = (reduceMotion, delay = 0, distance = 8) =>
  reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: distance },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.34, ease: EASE, delay },
      };

/** Stagger children of a list. */
export const staggerList = (reduceMotion, step = 0.04) => ({
  initial: 'hidden',
  animate: 'show',
  variants: reduceMotion
    ? {}
    : { hidden: {}, show: { transition: { staggerChildren: step } } },
});

export const staggerItem = (reduceMotion) =>
  reduceMotion
    ? {}
    : {
        variants: {
          hidden: { opacity: 0, y: 6 },
          show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } },
        },
      };

/** Headline face used across the recruiter dashboard (DashboardHeader, panels). */
export const HEADING_FONT = "font-['Google_Sans_Flex',_'DM_Sans',_sans-serif]";
