'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Volume2, VolumeX, X, ShoppingBag, ExternalLink, Share2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { Product } from '@/lib/types';
import { cutoutFor } from '@/lib/cutouts';
import { trackBehavior } from '@/lib/behavior';
import styles from './SlotMachineModal.module.css';

type OutcomeKind = 'idle' | 'jackpot' | 'miss';

interface SpinOutcome {
  kind: OutcomeKind;
  featured: Product | null;
  landed: [Product, Product, Product] | null;
}

const MAX_SPINS = 3;
const REEL_DURATIONS_MS = [1200, 1800, 2500] as const;

const WINDOW_MS = 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'chikchik_slot_spins';

// Spins are limited to MAX_SPINS per rolling 24 hours: tracked in this browser (localStorage)
// and on the server per network address, so refreshing or switching browsers doesn't reset them.
type SpinState = { used: number; resetAt: number | null };
let spinState: SpinState = { used: 0, resetAt: null };
let serverSynced = false;

function readLocal(): SpinState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as SpinState | null;
    if (raw && raw.resetAt && raw.resetAt > Date.now()) return { used: Math.min(MAX_SPINS, raw.used), resetAt: raw.resetAt };
  } catch {
    // storage unavailable
  }
  return { used: 0, resetAt: null };
}

function writeLocal(s: SpinState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // storage unavailable
  }
}

/** The stricter of two states wins: more spins used, and the later reset time. */
function merge(a: SpinState, b: SpinState): SpinState {
  const used = Math.max(a.used, b.used);
  const resetAt = used === 0 ? null : Math.max(a.resetAt ?? 0, b.resetAt ?? 0) || Date.now() + WINDOW_MS;
  return { used, resetAt };
}

function formatWait(resetAt: number | null) {
  const ms = Math.max(0, (resetAt ?? Date.now()) - Date.now());
  const h = Math.floor(ms / 3600000);
  const m = Math.ceil((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
}

function playTone(
  ctx: AudioContext | null,
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0
) {
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

export default function SlotMachineModal() {
  const { isJackpotOpen, products } = useStore();
  const [spins, setSpins] = useState<SpinState>(() => (typeof window === 'undefined' ? spinState : (spinState = merge(spinState, readLocal()))));

  const apply = useCallback((next: SpinState) => {
    spinState = next;
    writeLocal(next);
    setSpins(next);
  }, []);

  // Reconcile this browser's count with the server's count for this network.
  useEffect(() => {
    if (!isJackpotOpen || serverSynced) return;
    fetch('/api/slot/spins', { cache: 'no-store' })
      .then((r) => r.json())
      .then((srv: { used?: number; resetAt?: number | null }) => {
        serverSynced = true;
        apply(merge(spinState, { used: srv.used ?? 0, resetAt: srv.resetAt ?? null }));
      })
      .catch(() => undefined);
  }, [isJackpotOpen, apply]);

  const pool = useMemo(() => {
    const inStock = products.filter((p) => p.inStock && p.stockCount > 0);
    return inStock.length >= 2 ? inStock : products;
  }, [products]);

  const consumeSpin = useCallback(() => {
    const local = merge(spinState, readLocal());
    if (local.used >= MAX_SPINS) {
      apply(local);
      return false;
    }
    apply({ used: local.used + 1, resetAt: local.resetAt ?? Date.now() + WINDOW_MS });
    // The server has the final say; if it reports the spins are gone (another browser), lock here too.
    fetch('/api/slot/spins', { method: 'POST' })
      .then((r) => r.json())
      .then((srv: { used?: number; resetAt?: number | null }) => {
        if (typeof srv.used === 'number') apply(merge(spinState, { used: srv.used, resetAt: srv.resetAt ?? null }));
      })
      .catch(() => undefined);
    return true;
  }, [apply]);

  if (!isJackpotOpen || pool.length === 0) return null;

  return (
    <SlotMachineDialog
      pool={pool}
      spinsLeft={Math.max(0, MAX_SPINS - spins.used)}
      resetAt={spins.resetAt}
      onConsumeSpin={consumeSpin}
    />
  );
}

function SlotMachineDialog({
  pool,
  spinsLeft,
  resetAt,
  onConsumeSpin,
}: {
  pool: Product[];
  spinsLeft: number;
  resetAt: number | null;
  onConsumeSpin: () => boolean;
}) {
  const {
    setIsJackpotOpen,
    formatPrice,
    addToCart,
    showToast,
  } = useStore();

  const handleShare = useCallback(async () => {
    const shareUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/jackpot`
      : 'https://chikchik.club/jackpot';
    const shareTitle = 'Chikchik 777 Slot Machine — Spin & Win a Free Designer Lighter!';
    const shareText =
      'Try your luck on the Chikchik 777 Slot Machine! 🎰🔥 You get 3 spins — match 3 retro lighters to win a FREE solid metal lighter:';

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        showToast('Slot machine link copied—send it to your gang!', 'success');
      }
    } catch {
      // User cancelled native share sheet
    }
  }, [showToast]);

  const initialLanded: [Product, Product, Product] = [
    pool[0],
    pool[1 % pool.length],
    pool[2 % pool.length],
  ];

  const [strips, setStrips] = useState<[Product[], Product[], Product[]]>(() => [
    [initialLanded[0]],
    [initialLanded[1]],
    [initialLanded[2]],
  ]);
  const [offsets, setOffsets] = useState<[number, number, number]>([0, 0, 0]);
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [outcome, setOutcome] = useState<SpinOutcome>({
    kind: 'idle',
    featured: null,
    landed: null,
  });

  const outOfSpins = spinsLeft <= 0;

  const currentShownRef = useRef<[Product, Product, Product]>(initialLanded);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    rafRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafRef.current = [];
  }, []);

  // Lock page scroll while open and clear scheduled timers on unmount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      clearScheduled();
    };
  }, [clearScheduled]);

  const getAudioCtx = useCallback(() => {
    if (muted || typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtxRef.current = new Ctx();
      }
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [muted]);

  // Random roll per reel, guaranteeing all 3 reels never land on the same product
  const rollReels = useCallback((): [Product, Product, Product] => {
    const pickAny = () => pool[Math.floor(Math.random() * pool.length)];
    const a = pickAny();
    const b = pickAny();
    if (a.id === b.id) {
      const others = pool.filter((p) => p.id !== a.id);
      if (others.length > 0) {
        const c = others[Math.floor(Math.random() * others.length)];
        return [a, b, c];
      }
    }
    return [a, b, pickAny()];
  }, [pool]);

  const spin = useCallback(() => {
    if (spinning || outOfSpins || pool.length === 0) return;
    if (!onConsumeSpin()) return;
    trackBehavior('slot_spin', { label: '777 Slot Machine' });

    clearScheduled();
    const ctx = getAudioCtx();

    // Mechanical lever pull + ratchet click sound
    setLeverPulled(true);
    playTone(ctx, 150, 0.08, 'sawtooth', 0.05, 0);
    playTone(ctx, 260, 0.09, 'triangle', 0.06, 0.06);

    const targets = rollReels();
    const prev = currentShownRef.current;

    const reelSteps: [number, number, number] = [
      12 + Math.floor(Math.random() * 5),
      18 + Math.floor(Math.random() * 6),
      25 + Math.floor(Math.random() * 7),
    ];

    const nextStrips = ([0, 1, 2] as const).map((reelIdx) => {
      const steps = reelSteps[reelIdx];
      const items: Product[] = [prev[reelIdx]];
      for (let i = 1; i < steps; i++) {
        items.push(pool[Math.floor(Math.random() * pool.length)]);
      }
      items.push(targets[reelIdx]);
      return items;
    }) as [Product[], Product[], Product[]];

    setSpinning(true);
    setOutcome({ kind: 'idle', featured: null, landed: null });
    setAnimate(false);
    setStrips(nextStrips);
    setOffsets([0, 0, 0]);

    // Spring lever back up
    timersRef.current.push(
      window.setTimeout(() => setLeverPulled(false), 420)
    );

    // Double rAF guarantees the 0-offset frame paints before starting CSS transition
    const raf1 = window.requestAnimationFrame(() => {
      const raf2 = window.requestAnimationFrame(() => {
        setAnimate(true);
        setOffsets(reelSteps);
      });
      rafRef.current.push(raf2);
    });
    rafRef.current.push(raf1);

    // Mechanical drum-stop thud for each reel
    REEL_DURATIONS_MS.forEach((ms, idx) => {
      timersRef.current.push(
        window.setTimeout(() => {
          playTone(ctx, 140 + idx * 45, 0.1, 'triangle', 0.08);
          playTone(ctx, 90, 0.08, 'sine', 0.07, 0.02);
        }, ms - 40)
      );
    });

    // Resolve after final drum locks in
    timersRef.current.push(
      window.setTimeout(() => {
        currentShownRef.current = targets;
        setSpinning(false);

        // Never award a jackpot
        playTone(ctx, 220, 0.14, 'triangle', 0.05, 0);
        setOutcome({ kind: 'miss', featured: null, landed: targets });
      }, REEL_DURATIONS_MS[2] + 90)
    );
  }, [spinning, outOfSpins, pool, onConsumeSpin, clearScheduled, getAudioCtx, rollReels]);

  // Keyboard shortcuts while open: Escape to close, Space to spin
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsJackpotOpen(false);
      } else if (e.key === ' ' && !spinning && !outOfSpins) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') {
          e.preventDefault();
          spin();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setIsJackpotOpen, spinning, outOfSpins, spin]);

  const handlePackItUp = (product: Product) => {
    addToCart(product, product.sizes[0]);
    setIsJackpotOpen(false);
  };

  return (
    <div
      className={`modal-backdrop ${styles.backdrop}`}
      onClick={() => setIsJackpotOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-machine-title"
    >
      <div className={styles.stage} onClick={(e) => e.stopPropagation()}>
        {/* Floating controls above machine */}
        <div className={styles.topControls}>
          <button
            type="button"
            className={styles.roundBtn}
            onClick={handleShare}
            aria-label="Share Chikchik 777 slot machine"
            title="Share slot machine"
          >
            <Share2 size={16} />
          </button>
          <button
            type="button"
            className={styles.roundBtn}
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute slot machine sounds' : 'Mute slot machine sounds'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button
            type="button"
            className={styles.roundBtn}
            onClick={() => setIsJackpotOpen(false)}
            aria-label="Close slot machine"
          >
            <X size={19} />
          </button>
        </div>

        {/* 3D Slot Machine Assembly */}
        <div className={styles.machineAssembly}>
          <div className={styles.machineBody}>
            {/* Top Dome / Crown Light */}
            <div className={styles.crownCap} aria-hidden="true">
              <div className={`${styles.beacon} ${spinning ? styles.beaconSpin : ''}`} />
            </div>

            {/* Illuminated 3D Marquee Arch */}
            <div className={styles.marqueeHood}>
              <div className={styles.marqueeTrim}>
                <div className={styles.bulbRow} aria-hidden="true">
                  {Array.from({ length: 11 }).map((_, i) => (
                    <span
                      key={i}
                      className={`${styles.bulb} ${spinning ? styles.bulbChase : ''}`}
                      style={{ animationDelay: `${i * 0.08}s` }}
                    />
                  ))}
                </div>

                <div className={styles.marqueeFace}>
                  <span className={styles.marqueeBrand}>CHIKCHIK</span>
                  <h2 id="slot-machine-title" className={styles.marqueeTitle}>
                    777
                  </h2>
                </div>

                <div className={styles.bulbRow} aria-hidden="true">
                  {Array.from({ length: 11 }).map((_, i) => (
                    <span
                      key={i}
                      className={`${styles.bulb} ${spinning ? styles.bulbChase : ''}`}
                      style={{ animationDelay: `${(10 - i) * 0.08}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Digital LED Counter Strip */}
            <div className={styles.ledBar}>
              <div className={styles.ledModule}>
                <span className={styles.ledLabel}>SPINS LEFT</span>
                <span className={styles.ledDigits} aria-live="polite">
                  {spinsLeft} / {MAX_SPINS}
                </span>
              </div>
              <div className={styles.tokenPips} aria-hidden="true">
                {Array.from({ length: MAX_SPINS }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`${styles.tokenPip} ${idx < spinsLeft ? styles.tokenPipActive : styles.tokenPipSpent}`}
                  />
                ))}
              </div>
              <div className={styles.ledModule}>
                <span className={styles.ledLabel}>GOAL</span>
                <span className={styles.ledDigitsGold}>3X MATCH</span>
              </div>
            </div>

            {/* Recessed Chrome Bezel + Curved 3D Glass + Drum Reels */}
            <div className={styles.bezelOuter}>
              <div className={styles.bezelInner}>
                {/* Curved glass specular reflection overlay */}
                <div className={styles.glassSheen} aria-hidden="true" />
                {/* Red laser payline */}
                <div className={styles.payline} aria-hidden="true">
                  <span className={styles.paylineArrowL} />
                  <span className={styles.paylineArrowR} />
                </div>

                <div className={styles.reelsRow}>
                  {([0, 1, 2] as const).map((reelIdx) => (
                    <div key={reelIdx} className={styles.drumWindow}>
                      <div className={styles.drumShadeTop} aria-hidden="true" />
                      <div className={styles.drumShadeBottom} aria-hidden="true" />
                      <div
                        className={styles.drumStrip}
                        style={{
                          transform: `translateY(-${offsets[reelIdx] * 100}%)`,
                          transition: animate
                            ? `transform ${REEL_DURATIONS_MS[reelIdx]}ms cubic-bezier(0.12, 0.86, 0.18, 1)`
                            : 'none',
                        }}
                      >
                        {strips[reelIdx].map((lighter, idx) => (
                          <div key={`${reelIdx}-${idx}-${lighter.id}`} className={styles.drumCell}>
                            <img
                              src={cutoutFor(lighter)}
                              alt={lighter.title}
                              className={styles.drumImg}
                              draggable={false}
                            />
                            <span className={styles.drumLabel}>{lighter.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Angled 3D Control Deck */}
            <div className={styles.controlDeck}>
              <div className={styles.deckSurface}>
                <div className={styles.coinSlot} aria-hidden="true">
                  <span className={styles.coinSlit} />
                  <span className={styles.coinText}>₹5</span>
                </div>

                <button
                  type="button"
                  className={`${styles.spinButton3d} ${outOfSpins && !spinning ? styles.spinButtonDisabled : ''}`}
                  onClick={spin}
                  disabled={spinning || outOfSpins}
                >
                  <span className={styles.spinButtonCap}>
                    {spinning ? 'SPINNING...' : outOfSpins ? 'NO SPINS LEFT' : 'PULL / SPIN'}
                  </span>
                </button>
              </div>
            </div>

            {/* Machine Status / Result Readout */}
            <div className={styles.readoutTray} role="status" aria-live="polite">
              {outcome.kind === 'idle' && (
                outOfSpins && !spinning ? (
                  <div className={`${styles.readoutCard} ${styles.readoutCardEnded}`}>
                    <div>
                      <span className={styles.readoutTagEnded}>NO SPINS LEFT</span>
                      <p className={styles.readoutText}>
                        You&apos;ve used all {MAX_SPINS} spins. New spins unlock in {formatWait(resetAt)}.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className={styles.readoutHint}>
                    {spinning
                      ? 'Drums rolling...'
                      : `You have ${spinsLeft} ${spinsLeft === 1 ? 'spin' : 'spins'} left. Pull the chrome arm or hit SPIN!`}
                  </p>
                )
              )}

              {outcome.kind === 'jackpot' && outcome.featured && (
                <div className={styles.readoutCard}>
                  <div>
                    <span className={styles.readoutTag}>JACKPOT — 3 OF A KIND!</span>
                    <p className={styles.readoutText}>
                      All three reels lined up on <strong>{outcome.featured.title}</strong> ({formatPrice(outcome.featured.price)})!
                    </p>
                  </div>
                  <div className={styles.readoutBtns}>
                    <button
                      type="button"
                      className={styles.btnBuy}
                      onClick={() => handlePackItUp(outcome.featured!)}
                    >
                      <ShoppingBag size={14} /> Pack it up
                    </button>
                    <Link
                      href={`/product/${outcome.featured.slug}`}
                      className={styles.btnView}
                      onClick={() => setIsJackpotOpen(false)}
                    >
                      View <ExternalLink size={13} />
                    </Link>
                  </div>
                </div>
              )}

              {outcome.kind === 'miss' && outcome.landed && (
                <div className={`${styles.readoutCard} ${outOfSpins ? styles.readoutCardEnded : ''}`}>
                  <div>
                    <span className={outOfSpins ? styles.readoutTagEnded : styles.readoutTag}>
                      {outOfSpins ? 'NO SPINS LEFT' : 'NO MATCH'}
                    </span>
                    <p className={styles.readoutText}>
                      {outOfSpins
                        ? `All ${MAX_SPINS} spins used. New spins unlock in ${formatWait(resetAt)} — meanwhile, check out what landed:`
                        : `No 3x match this round. ${spinsLeft} ${spinsLeft === 1 ? 'spin' : 'spins'} left!`}
                    </p>
                  </div>
                  <div className={styles.chipRow}>
                    {Array.from(
                      new Map(outcome.landed.map((item) => [item.id, item])).values()
                    ).map((item) => (
                      <Link
                        key={item.id}
                        href={`/product/${item.slug}`}
                        className={styles.lighterChip}
                        onClick={() => setIsJackpotOpen(false)}
                      >
                        {item.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Metallic Coin Payout Chute & Lighter Legend */}
            <div className={styles.coinTray}>
              <span className={styles.coinTrayLabel}>LIGHTERS ON THE REELS</span>
              <div className={styles.lighterLegend}>
                {pool.map((lighter) => (
                  <Link
                    key={lighter.id}
                    href={`/product/${lighter.slug}`}
                    className={styles.legendThumb}
                    title={`${lighter.title} — ${formatPrice(lighter.price)}`}
                    onClick={() => setIsJackpotOpen(false)}
                  >
                    <img src={cutoutFor(lighter)} alt={lighter.title} />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* 3D Realistic Mechanical Pull Arm (Desktop) */}
          <button
            type="button"
            className={`${styles.leverUnit} ${leverPulled ? styles.leverUnitPulled : ''} ${outOfSpins && !spinning ? styles.leverUnitDisabled : ''}`}
            onClick={spin}
            disabled={spinning || outOfSpins}
            aria-label="Pull slot machine lever"
            title={outOfSpins ? 'No spins left' : 'Pull lever to spin'}
          >
            <span className={styles.leverMount}>
              <span className={styles.leverBolt} />
            </span>
            <span className={styles.leverShaft}>
              <span className={styles.leverBall} />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
