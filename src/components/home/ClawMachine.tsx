'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { Product } from '@/lib/types';
import { cutoutFor } from '@/lib/cutouts';

type Phase = 'idle' | 'down' | 'grab' | 'up' | 'carry' | 'release' | 'won' | 'missed';

const CHUTE_X = 8; // % from the left: where prizes drop out
const MIN_X = 22; // stays clear of the Prize chute on the left
const MAX_X = 91;
const REACH = 7.5; // how close (in %) the claw must be to grab a lighter

const STATUS_TEXT: Record<Phase, string> = {
  idle: 'READY',
  down: 'DROPPING',
  grab: 'CLAMPING',
  up: 'LIFTING',
  carry: 'CARRYING',
  release: 'DROP!',
  won: 'WINNER!',
  missed: 'MISSED',
};

/** Realistic arcade claw machine stocked with the product line. Move, drop, and whatever it grabs is your pick. */
export default function ClawMachine() {
  const { products, formatPrice, addToCart } = useStore();

  // Pile: one of each in-stock lighter, spread across the 3D floor deck with natural depth
  const pile = useMemo(() => {
    const stock = products.filter((p) => p.inStock && p.stockCount > 0).slice(0, 10);
    const span = MAX_X - MIN_X;
    return stock.map((p, i) => {
      const seed = (i * 37) % 11;
      return {
        product: p,
        x: MIN_X + (span / Math.max(stock.length - 1, 1)) * i,
        rot: (seed - 5) * 4,
        lift: 14 + (i % 2) * 14 + (seed % 3) * 4,
      };
    });
  }, [products]);

  const [clawX, setClawX] = useState(54);
  const [moveDir, setMoveDir] = useState<-1 | 0 | 1>(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [taken, setTaken] = useState<string | null>(null);
  const [prize, setPrize] = useState<Product | null>(null);
  const [lit, setLit] = useState(false);
  const [booting, setBooting] = useState(false);
  const [lightSweepKey, setLightSweepKey] = useState(0);
  const cabinetRef = useRef<HTMLDivElement | null>(null);
  const clawXRef = useRef(54);
  const busyRef = useRef(false);
  const moveTimer = useRef<number | null>(null);
  const tiltTimer = useRef<number | null>(null);
  const bootTimer = useRef<number | null>(null);
  const timers = useRef<number[]>([]);

  const busy = phase !== 'idle' && phase !== 'missed';
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  // Trigger arcade power-on light effect when the machine enters the viewport
  useEffect(() => {
    const el = cabinetRef.current;
    if (!el) return;

    const triggerBoot = () => {
      setLit(true);
      setBooting(true);
      setLightSweepKey((k) => k + 1);
      if (bootTimer.current !== null) window.clearTimeout(bootTimer.current);
      bootTimer.current = window.setTimeout(() => {
        setBooting(false);
      }, 1500);
    };

    if (typeof IntersectionObserver === 'undefined') {
      triggerBoot();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerBoot();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (bootTimer.current !== null) {
        window.clearTimeout(bootTimer.current);
        bootTimer.current = null;
      }
    };
  }, []);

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
    if (tiltTimer.current !== null) {
      window.clearTimeout(tiltTimer.current);
      tiltTimer.current = null;
    }
  }, []);

  const stopMove = useCallback(() => {
    if (moveTimer.current !== null) {
      window.clearInterval(moveTimer.current);
      moveTimer.current = null;
    }
    setMoveDir(0);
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
      setMoveDir(dir);
      updateClawX((x) => Math.min(MAX_X, Math.max(MIN_X, x + dir * 2.5)));
      if (tiltTimer.current !== null) window.clearTimeout(tiltTimer.current);
      tiltTimer.current = window.setTimeout(() => {
        if (moveTimer.current === null) setMoveDir(0);
      }, 170);
    },
    [updateClawX]
  );

  const startMove = (dir: -1 | 1) => {
    if (busyRef.current) return;
    nudge(dir);
    stopMove();
    setMoveDir(dir);
    moveTimer.current = window.setInterval(() => {
      if (busyRef.current) {
        stopMove();
        return;
      }
      setPhase('idle');
      updateClawX((x) => Math.min(MAX_X, Math.max(MIN_X, x + dir * 2.5)));
    }, 55);
  };

  const drop = async () => {
    if (busyRef.current || !pile.length) return;
    stopMove();
    busyRef.current = true;
    setLightSweepKey((k) => k + 1);

    const currentX = clawXRef.current;
    const target = pile
      .filter((l) => l.product.id !== taken)
      .map((l) => ({ ...l, d: Math.abs(l.x - currentX) }))
      .sort((a, b) => a.d - b.d)[0];
    const hit = target && target.d <= REACH;

    setPhase('down');
    await wait(860);
    setPhase('grab');
    await wait(360);

    if (hit) {
      setTaken(target.product.id);
      setPhase('up');
      await wait(860);
      setPhase('carry');
      updateClawX(CHUTE_X);
      await wait(1250);
      setPhase('release');
      await wait(650);
      setPrize(target.product);
      setPhase('won');
    } else {
      setPhase('up');
      await wait(860);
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
    updateClawX(54);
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
  const isActive = busy || moveDir !== 0;
  const statusTone = phase === 'missed' ? 'is-miss' : phase === 'won' ? 'is-win' : busy ? 'is-busy' : 'is-ready';

  if (!pile.length) return null;

  return (
    <section id="play" className="claw-section" aria-labelledby="claw-title">
      <div className="container claw-layout">
        <div className="claw-copy">
          <h2 id="claw-title" className="claw-title title-with-meme">
            <span>Aao aao, apna luck aazma lo!</span>
            <img src="/images/memes/confused-claw.jpg" alt="" aria-hidden="true" className="title-meme" />
          </h2>
          <p className="claw-sub">Slide the claw over a lighter and hit drop. Jo pakda gaya, woh tumhara!</p>
          <p className="claw-keys">On a keyboard? Arrow keys to move, space to drop.</p>
        </div>

        <div
          ref={cabinetRef}
          className={`claw-cabinet${lit ? ' is-lit' : ''}${booting ? ' is-booting' : ''}${isActive ? ' is-active' : ''}${phase === 'won' ? ' is-won' : ''}`}
        >
          {/* Illuminated Arcade Marquee Canopy */}
          <div className="claw-marquee-hood" aria-hidden="true">
            <div className="claw-marquee-bulbs">
              {Array.from({ length: 11 }).map((_, i) => (
                <span
                  key={i}
                  className={`claw-bulb${isActive || booting ? ' is-chasing' : ''}`}
                  style={{ animationDelay: `${i * 0.08}s` }}
                />
              ))}
            </div>
            <div className="claw-marquee">
              <div className="claw-marquee-brand">
                <span className="claw-marquee-sub">ARCADE EDITION</span>
                <span className="claw-marquee-main">Chikchik Pick-a-Lighter</span>
              </div>
              <div className={`claw-led-screen ${statusTone}`}>
                <span className="claw-led-dot" />
                <span className="claw-led-text">{STATUS_TEXT[phase]}</span>
              </div>
            </div>
          </div>

          {/* Recessed Glass Display Chamber */}
          <div className="claw-bezel">
            <div
              className="claw-glass"
              tabIndex={0}
              role="application"
              aria-label="Claw machine. Use left and right arrow keys to move the claw, space to drop."
              onKeyDown={onKey}
            >
              {/* Interior arcade lighting, ceiling spot, side LED tubes & 3D floor */}
              <div className="claw-spotlight" aria-hidden="true" />
              <div className="claw-led-tube claw-led-tube--l" aria-hidden="true" />
              <div className="claw-led-tube claw-led-tube--r" aria-hidden="true" />
              <div className="claw-floor" aria-hidden="true" />
              {lightSweepKey > 0 && (
                <div key={lightSweepKey} className="claw-light-sweep" aria-hidden="true" />
              )}

              {/* Twin chrome gantry rail */}
              <div className="claw-rail" aria-hidden="true" />

              {/* Acrylic prize drop chute */}
              <div className="claw-chute" aria-hidden="true">
                <div className="claw-chute-hole" />
                <span>PRIZE</span>
              </div>

              {/* Sliding Trolley + Chrome 3-Prong Claw */}
              <div
                className={`claw ${clawDown ? 'is-down' : ''} ${clawClosed ? 'is-closed' : ''} ${isCarrying ? 'is-carrying' : ''} ${moveDir === -1 ? 'is-sway-l' : moveDir === 1 ? 'is-sway-r' : ''}`}
                style={{ left: `${clawX}%` }}
                aria-hidden="true"
              >
                <span className="claw-trolley">
                  <span className="claw-trolley-wheel" />
                  <span className="claw-trolley-wheel" />
                </span>
                <span className="claw-cable" />
                <span className="claw-head">
                  <span className="claw-collar" />
                  <span className="claw-hub" />
                  <span className="claw-prong claw-prong--m" />
                  <span className="claw-prong claw-prong--l" />
                  <span className="claw-prong claw-prong--r" />
                  {holding && <img src={cutoutFor(holding.product)} alt="" className="claw-held" />}
                </span>
              </div>

              {/* Pile of lighters resting on the 3D floor */}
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

              {/* Curved glass glare overlay */}
              <div className="claw-glass-glare" aria-hidden="true" />

              {phase === 'missed' && <p className="claw-toast" role="status">Arey, missed! Line it up over a lighter and go again.</p>}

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
          </div>

          {/* Centered Arcade Control Deck */}
          <div className="claw-deck">
            <div className="claw-controls-pod">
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
                <ChevronLeft size={22} strokeWidth={2.8} />
              </button>

              <button type="button" className="claw-drop" onClick={drop} disabled={busy}>
                <span className="claw-drop-cap">
                  {phase === 'missed' ? 'TRY AGAIN' : 'DROP'}
                </span>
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
                <ChevronRight size={22} strokeWidth={2.8} />
              </button>
            </div>
          </div>

          {/* Lower Cabinet Apron: Dispenser Flap, Speaker Vent & Coin Slot */}
          <div className="claw-apron" aria-hidden="true">
            <div className="claw-dispenser">
              <span className="claw-dispenser-flap">PUSH</span>
            </div>
            <div className="claw-speaker">
              <span /><span /><span /><span /><span />
            </div>
            <div className="claw-coin-plate">
              <span className="claw-coin-slit" />
              <span className="claw-coin-label">₹5</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
