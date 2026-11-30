'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

// Based on the viewport entrance used by Motion Primitives' In View on 21st.dev.
export function SkillGroupReveal({ children, index }: { children: ReactNode; index: number }) {
  return (
    <motion.div
      className="border-t border-white/20 pt-5 motion-reduce:opacity-100! motion-reduce:transform-none!"
      initial={{ opacity: 0.65, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.44, delay: index * 0.08, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function AboutHeading({ children }: { children: ReactNode }) {
  return (
    <motion.div initial="rest" whileInView="visible" viewport={{ once: true }} className="mb-4">
      <motion.h2
        className="text-4xl font-extrabold tracking-tight text-white md:text-5xl motion-reduce:transform-none!"
        variants={{ rest: { y: 8 }, visible: { y: 0 } }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        {children}
      </motion.h2>
      <motion.span
        aria-hidden="true"
        className="mt-4 block h-px w-20 origin-left bg-cyan-300/70 motion-reduce:transform-none!"
        variants={{ rest: { scaleX: 0 }, visible: { scaleX: 1 } }}
        transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
      />
    </motion.div>
  );
}
