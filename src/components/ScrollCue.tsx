"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Floating "Scroll down" hint shown at the bottom of the screen until the
 * guest starts scrolling. Tapping it scrolls to the next section.
 */
export function ScrollCue() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY < 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const next = () =>
    window.scrollTo({ top: window.innerHeight * 0.85, behavior: "smooth" });

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          onClick={next}
          aria-label="Scroll down to see the full invitation"
          className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-max flex-col items-center gap-1.5 rounded-full border border-gold/60 bg-night/80 px-6 py-3 text-gold-light shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <span className="text-[0.72rem] font-semibold uppercase tracking-[0.3em]">Scroll down</span>
          <span className="animate-cue flex flex-col items-center leading-none" aria-hidden="true">
            <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 2l9 8 9-8" />
            </svg>
            <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="-mt-1 opacity-50">
              <path d="M2 2l9 8 9-8" />
            </svg>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
