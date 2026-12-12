'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { Product } from '@/lib/types';
import { cutoutFor } from '@/lib/cutouts';

type Phase = 'idle' | 'down' | 'grab' | 'up' | 'carry' | 'release' | 'won' | 'missed';

const CHUTE_X = 7; // % from the left: where prizes drop out
const MIN_X = 21; // stays clear of the 14% Prize chute on the left
const MAX_X = 92;
const REACH = 7.5; // how close (in %) the claw must be to grab a lighter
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
  const clawXRef = useRef(50);
  const busyRef = useRef(false);
  const moveTimer = useRef<number | null>(null);
  const timers = useRef<number[]>([]);

  const busy = phase !== 'idle' && phase !== 'missed';
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const updateClawX = useCallback((next: number | ((prev: number) => number)) => {
    setClawX((prev) => {
      const val = typeof next === 'function' ? next(prev) : next;
      clawXRef.current = val;
      return val;
    });
  }, []);

  const clearAllTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const stopMove = useCallback(() => {
    if (moveTimer.current !== null) {
      window.clearInterval(moveTimer.current);
      moveTimer.current = null;
    }
  }, []);

  const wait = (ms: number) => new Promise<void>((r) => {
    timers.current.push(window.setTimeout(r, ms));
  });

  useEffect(() => {
    window.addEventListener('pointerup', stopMove);
    window.addEventListener('pointercancel', stopMove);
    return () => {
      window.removeEventListener('pointerup', stopMove);
      window.removeEventListener('pointercancel', stopMove);
      stopMove();
      clearAllTimers();
    };
  }, [stopMove, clearAllTimers]);

  const nudge = useCallback(
    (dir: -1 | 1) => {
      if (busyRef.current) return;
      setPhase('idle');
      updateClawX((x) => Math.min(MAX_X, Math.max(MIN_X, x + dir * 2.5)));
    },
    [updateClawX]
  );

  const startMove = (dir: -1 | 1) => {
    if (busyRef.current) return;
    nudge(dir);
    stopMove();
    moveTimer.current = window.setInterval(() => {
      if (busyRef.current) {
        stopMove();
        return;
      }
      setPhase('idle');
      updateClawX((x) => Math.min(MAX_X, Math.max(MIN_X, x + dir * 2.5)));
    }, 60);
  };

  const drop = async () => {
    if (busyRef.current || !pile.length) return;
    stopMove();
    busyRef.current = true;

    const currentX = clawXRef.current;
    const target = pile
      .filter((l) => l.product.id !== taken)
      .map((l) => ({ ...l, d: Math.abs(l.x - currentX) }))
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
      updateClawX(CHUTE_X);
      await wait(1250);
      setPhase('release');
      await wait(650);
      setPrize(target.product);
      setPhase('won');
    } else {
      setPhase('up');
      await wait(850);
      busyRef.current = false;
      setPhase('missed');
    }
  };

  const reset = () => {
    stopMove();
    clearAllTimers();
    busyRef.current = false;
    setPrize(null);
    setTaken(null);
    updateClawX(50);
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
          <h2 id="claw-title" className="claw-title title-with-meme">
            <span>Aao aao, apna luck aazma lo!</span>
            <img src="/images/memes/confused-claw.jpg" alt="" aria-hidden="true" className="title-meme" />
          </h2>
          <p className="claw-sub">Slide the claw over a lighter and hit drop. Jo pakda gaya, woh tumhara—if it doesn&rsquo;t slip on the way up!</p>
          <p className="claw-keys">On a keyboard? Arrow keys to move, space to drop.</p>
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

            {phase === 'missed' && <p className="claw-toast" role="status">Arey, so close! It slipped. Go again, next one&rsquo;s yours.</p>}

            {phase === 'won' && prize && (
              <div className="claw-prize" role="dialog" aria-label={`You got ${prize.title}`}>
                <img src={cutoutFor(prize)} alt="" className="claw-prize-img" />
                <div className="claw-prize-body">
                  <p className="claw-prize-kicker">Look what you pulled</p>
                  <p className="claw-prize-name">{prize.title}</p>
                  <p className="claw-prize-price">{formatPrice(prize.price)}</p>
                  <div className="claw-prize-actions">
                    <button type="button" className="claw-btn claw-btn--pink" onClick={() => addToCart(prize, prize.sizes[0])}>
                      Pack it up
                    </button>
                    <Link href={`/product/${prize.slug}`} className="claw-btn claw-btn--paper">Have a look</Link>
                  </div>
                  <button type="button" className="claw-again" onClick={reset}>Try another round</button>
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
