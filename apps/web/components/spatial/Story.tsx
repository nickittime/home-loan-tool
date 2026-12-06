'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { percent, rupees } from '@/lib/format';
import { INTEREST_SHARE, PRINCIPAL_SHARE, SAMPLE, SAMPLE_TOTAL, SAVED_SHARE } from './sample';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const LoanScene = dynamic(() => import('./LoanScene'), { ssr: false });

const ALT = [
  'One hundred blocks floating loosely.',
  `The 100 blocks form a house: ${PRINCIPAL_SHARE} stand for the amount borrowed and ${INTEREST_SHARE} for interest.`,
  `The ${INTEREST_SHARE} interest blocks lift away from the ${PRINCIPAL_SHARE} borrowed ones.`,
  `${SAVED_SHARE} of the interest blocks break away: the part a lower rate would keep.`,
];

/** Shown where WebGL is unavailable. */
function FlatBlocks() {
  return (
    <div className="flat-blocks" aria-hidden="true">
      {Array.from({ length: 100 }, (_, i) => (
        <i key={i} className={i < PRINCIPAL_SHARE ? 'p' : i >= 100 - SAVED_SHARE ? 'k' : 'n'} />
      ))}
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <FlatBlocks /> : this.props.children; }
}

function hasWebGL(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

export function Story() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  // Starts false on server and client alike, so the first render always matches.
  const [reduced, setReduced] = useState(false);
  const drift = !reduced && !paused;

  useEffect(() => {
    setWebgl(hasWebGL());
    setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches);
    try { setPaused(localStorage.getItem('hl-motion') === 'off'); } catch { /* storage unavailable */ }
  }, []);

  function toggleMotion() {
    setPaused(!paused);
    try { localStorage.setItem('hl-motion', paused ? 'on' : 'off'); } catch { /* storage unavailable */ }
  }

  // Scroll position drives the scene: 0 at the first chapter, 3 at the last.
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress.current = self.progress * 3;
        setChapter(Math.round(progress.current));
      },
    });
  }, { scope: root });

  useGSAP(() => {
    if (!drift) return;
    gsap.utils.toArray<HTMLElement>('.chapter-copy.later').forEach((copy) => {
      gsap.from(copy, {
        y: 56,
        opacity: 0,
        duration: 0.6,
        ease: 'power4.out',
        scrollTrigger: { trigger: copy, start: 'top 85%', toggleActions: 'play none none reverse' },
      });
    });
  }, { scope: root, dependencies: [drift], revertOnUpdate: true });

  return (
    <section ref={root} className="story" data-chapter={chapter} data-motion={drift ? 'on' : 'off'}>
      <div className="story-stage">
        <div className="ribbons" aria-hidden="true"><i /><i /><i /></div>
        <div className="scene-fill" role="img" aria-label={ALT[chapter]}>
          {webgl === false && <FlatBlocks />}
          {webgl && (
            <SceneBoundary><LoanScene progress={progress} chapter={chapter} drift={drift} /></SceneBoundary>
          )}
        </div>
        <ol className="story-dots" aria-hidden="true">
          {ALT.map((_, i) => <li key={i} className={i === chapter ? 'on' : undefined} />)}
        </ol>
        {!reduced && (
          <button type="button" className="motion-toggle" onClick={toggleMotion}>
            {paused ? 'Play motion' : 'Pause motion'}
          </button>
        )}
      </div>

      <div className="story-chapters">
        <div className="chapter chapter-hero">
          <div className="chapter-copy">
            <p className="kicker">Home loan health check and marketplace</p>
            <h1>
              <span className="line"><span>Know what your </span></span>
              <span className="line"><span>home loan </span></span>
              <span className="line"><span>really costs.</span></span>
            </h1>
            <p className="lead">Check the loan you have, or compare indicative offers for the one you want.</p>
            <div className="actions">
              <Link href="/check" className="btn btn-primary">Start my free loan check</Link>
              <Link href="/offers" className="btn btn-secondary">Compare offers</Link>
            </div>
          </div>
        </div>

        <div className="chapter">
          <div className="chapter-copy later">
            <p className="kicker">A sample loan</p>
            <h2>Every ₹100 you repay.</h2>
            <p>
              Borrow {rupees(SAMPLE.principal)} at {percent(SAMPLE.rate)} for {SAMPLE.months / 12} years and you repay
              {' '}{rupees(SAMPLE_TOTAL)}. Each block is one rupee in every hundred.
            </p>
            <p><span className="key key-p">{PRINCIPAL_SHARE} borrowed</span> <span className="key key-n">{INTEREST_SHARE} interest</span></p>
          </div>
        </div>

        <div className="chapter">
          <div className="chapter-copy later">
            <p className="kicker">The part you can question</p>
            <h2><span className="figure">{INTEREST_SHARE}</span> of them are interest.</h2>
            <p>That is the part your rate decides, and the reason to check it while many months are still left.</p>
          </div>
        </div>

        <div className="chapter">
          <div className="chapter-copy later">
            <p className="kicker">What a lower rate could keep</p>
            <h2>About <span className="figure">{SAVED_SHARE}</span> in every 100.</h2>
            <p>
              At {percent(SAMPLE.lowerRate)} instead of {percent(SAMPLE.rate)}, after {rupees(SAMPLE.switchingCost)} of
              switching costs. An illustration, not an offer: your numbers will differ, and staying can be the better choice.
            </p>
            <Link href="/check" className="btn btn-primary">Check my own numbers</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
