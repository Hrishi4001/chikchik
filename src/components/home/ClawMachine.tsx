'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { Product } from '@/lib/types';
import { cutoutFor } from '@/lib/cutouts';

type Phase = 'idle' | 'down' | 'grab' | 'up' | 'carry' | 'release' | 'won' | 'missed';

const CHUTE_X = 7; // % from the left: where prizes drop out
const MIN_X = 16;
const MAX_X = 94;
const REACH = 6.5; // how close (in %) the claw must be to grab a lighter
const SLIP_CHANCE = 0.2; // the claw is a claw: sometimes it slips

/** Arcade claw machine stocked with the product line. Move, drop, and whatever it grabs is your pick. */
export default function ClawMachine() {
  const { products, formatPrice, addToCart } = useStore();

  // Pile: one of each in-stock lighter, spread across the floor with a little chaos
  const pile = useMemo(() => {
    const stock = products.filter((p) => p.inStock && p.stockCount > 0).slice(0, 10);
    const span = MAX_X - MIN_X;
    return stock.map((p, i) => {
      const seed = (i * 37) % 11;
      return {
        product: p,
        x: MIN_X + (span / Math.max(stock.length - 1, 1)) * i,
        rot: (seed - 5) * 4,
        lift: (i % 2) * 14 + (seed % 3) * 4
      };
    });
  }, [products]);

  const [clawX, setClawX] = useState(50);
  const [phase, setPhase] = useState<Phase>('idle');
  const [taken, setTaken] = useState<string | null>(null); // id in the claw or already won
  const [prize, setPrize] = useState<Product | null>(null);
  const moveTimer = useRef<number | null>(null);
  const timers = useRef<number[]>([]);

  const busy = phase !== 'idle' && phase !== 'missed';
  const wait = (ms: number) => new Promise<void>((r) => timers.current.push(window.setTimeout(r, ms)));

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const nudge = useCallback(
    (dir: -1 | 1) => {
      if (busy) return;
      setPhase('idle');
      setClawX((x) => Math.min(MAX_X, Math.max(MIN_X, x + dir * 2.5)));
    },
    [busy]
  );

  const startMove = (dir: -1 | 1) => {
    nudge(dir);
    stopMove();
    moveTimer.current = window.setInterval(() => nudge(dir), 60);
  };
  const stopMove = () => {
    if (moveTimer.current) window.clearInterval(moveTimer.current);
    moveTimer.current = null;
  };

  const drop = async () => {
    if (busy || !pile.length) return;
    const target = pile
      .filter((l) => l.product.id !== taken)
      .map((l) => ({ ...l, d: Math.abs(l.x - clawX) }))
      .sort((a, b) => a.d - b.d)[0];
    const hit = target && target.d <= REACH;

    setPhase('down');
    await wait(850);
    setPhase('grab');
    await wait(350);

    if (hit && Math.random() > SLIP_CHANCE) {
      setTaken(target.product.id);
      setPhase('up');
      await wait(850);
      setPhase('carry');
      setClawX(CHUTE_X);
      await wait(1250);
      setPhase('release');
      await wait(650);
      setPrize(target.product);
      setPhase('won');
    } else {
      setPhase('up');
      await wait(850);
      setPhase('missed');
    }
  };

  const reset = () => {
    setPrize(null);
    setTaken(null);
    setClawX(50);
    setPhase('idle');
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); nudge(1); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(); }
  };

  const clawDown = phase === 'down' || phase === 'grab';
  const clawClosed = phase === 'grab' || phase === 'up' || phase === 'carry';
  const holding = taken && (phase === 'up' || phase === 'carry' || phase === 'grab') ? pile.find((l) => l.product.id === taken) : null;
  const isCarrying = phase === 'carry' || phase === 'release';

  if (!pile.length) return null;

  return (
    <section id="play" className="claw-section" aria-labelledby="claw-title">
      <div className="container claw-layout">
        <div className="claw-copy">
          <h2 id="claw-title" className="claw-title">Can&rsquo;t pick one? Let the claw decide.</h2>
          <p className="claw-sub">Move the claw over a lighter and hit drop. Whatever it grabs is yours to take home, if it holds on.</p>
          <p className="claw-keys">On a keyboard: arrow keys to move, space to drop.</p>
        </div>

        <div className="claw-cabinet">
          <div className="claw-marquee" aria-hidden="true">Chikchik Pick-a-Lighter</div>

          <div
            className="claw-glass"
            tabIndex={0}
            role="application"
            aria-label="Claw machine. Use left and right arrow keys to move the claw, space to drop."
            onKeyDown={onKey}
          >
            <div className="claw-rail" aria-hidden="true" />
            <div className="claw-chute" aria-hidden="true"><span>Prize</span></div>

            {/* Claw */}
            <div
              className={`claw ${clawDown ? 'is-down' : ''} ${clawClosed ? 'is-closed' : ''} ${isCarrying ? 'is-carrying' : ''}`}
              style={{ left: `${clawX}%` }}
              aria-hidden="true"
            >
              <span className="claw-cable" />
              <span className="claw-head">
                <span className="claw-hub" />
                <span className="claw-prong claw-prong--l" />
                <span className="claw-prong claw-prong--r" />
                {holding && <img src={cutoutFor(holding.product)} alt="" className="claw-held" />}
              </span>
            </div>

            {/* Pile */}
            {pile.map((l) =>
              l.product.id === taken ? null : (
                <img
                  key={l.product.id}
                  src={cutoutFor(l.product)}
                  alt={l.product.title}
                  className="claw-lighter"
                  style={{ left: `${l.x}%`, bottom: `${l.lift}px`, transform: `translateX(-50%) rotate(${l.rot}deg)` }}
                  draggable={false}
                />
              )
            )}

            {/* Prize falling down the chute */}
            {phase === 'release' && taken && (() => {
              const l = pile.find((x) => x.product.id === taken);
              return l ? <img src={cutoutFor(l.product)} alt="" className="claw-falling" style={{ left: `${CHUTE_X}%` }} aria-hidden="true" /> : null;
            })()}

            {phase === 'missed' && <p className="claw-toast" role="status">So close. It slipped. Go again.</p>}

            {phase === 'won' && prize && (
              <div className="claw-prize" role="dialog" aria-label={`You got ${prize.title}`}>
                <img src={cutoutFor(prize)} alt="" className="claw-prize-img" />
                <div className="claw-prize-body">
                  <p className="claw-prize-kicker">The claw picked</p>
                  <p className="claw-prize-name">{prize.title}</p>
                  <p className="claw-prize-price">{formatPrice(prize.price)}</p>
                  <div className="claw-prize-actions">
                    <button type="button" className="claw-btn claw-btn--pink" onClick={() => addToCart(prize, prize.sizes[0])}>
                      Add to bag
                    </button>
                    <Link href={`/product/${prize.slug}`} className="claw-btn claw-btn--paper">See it</Link>
                  </div>
                  <button type="button" className="claw-again" onClick={reset}>Play again</button>
                </div>
              </div>
            )}
          </div>

          <div className="claw-controls">
            <button
              type="button"
              className="claw-arrow"
              aria-label="Move claw left"
              disabled={busy}
              onPointerDown={() => startMove(-1)}
              onPointerUp={stopMove}
              onPointerLeave={stopMove}
              onPointerCancel={stopMove}
            >
              <ChevronLeft size={22} strokeWidth={2.5} />
            </button>
            <button type="button" className="claw-drop" onClick={drop} disabled={busy}>
              {phase === 'missed' ? 'Try again' : 'Drop'}
            </button>
            <button
              type="button"
              className="claw-arrow"
              aria-label="Move claw right"
              disabled={busy}
              onPointerDown={() => startMove(1)}
              onPointerUp={stopMove}
              onPointerLeave={stopMove}
              onPointerCancel={stopMove}
            >
              <ChevronRight size={22} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
