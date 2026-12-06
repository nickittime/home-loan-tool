'use client';

import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import type { PointerEvent, ReactNode } from 'react';

/** A panel that leans towards the mouse. Touch and reduced-motion users get a still panel. */
export function TiltCard({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(y, { stiffness: 180, damping: 18 });

  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduced || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    y.set(((e.clientX - box.left) / box.width - 0.5) * 10);
    x.set((0.5 - (e.clientY - box.top) / box.height) * 10);
  }
  function rest() { x.set(0); y.set(0); }

  return (
    <div className="tilt" onPointerMove={move} onPointerLeave={rest}>
      <motion.div className="tilt-body" style={{ rotateX, rotateY }}>{children}</motion.div>
    </div>
  );
}
