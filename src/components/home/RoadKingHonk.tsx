'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Volume2, ArrowRight } from 'lucide-react';

const HONK_CALLOUTS = [
  'POOO-POOO-POOOO!! 🎺',
  'HORN OK PLEASE!! 🚛',
  'SIDE DE BHAI!! 🔊',
  'PAIN-PAIN-PAAAAIN!! 🎺',
];

/**
 * Synthesizes an authentic, funny raspy Indian lorry multi-tone pressure air horn
 * using Web Audio API (zero external audio files, instant playback).
 */
function playIndianLorryHorn(ctx: AudioContext, variant: number) {
  const now = ctx.currentTime;

  // Master compressor + horn nasal resonance filter for authentic brassy air-horn rasp
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.42, now);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'peaking';
  bandpass.frequency.setValueAtTime(1250, now);
  bandpass.Q.setValueAtTime(2.4, now);
  bandpass.gain.setValueAtTime(7, now);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(3400, now);

  // Subtle waveshaper for air-horn reed buzz/distortion
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i * 2) / 256 - 1;
    curve[i] = Math.tanh(x * 2.6);
  }
  shaper.curve = curve;

  shaper.connect(bandpass);
  bandpass.connect(lowpass);
  lowpass.connect(master);
  master.connect(ctx.destination);

  // Play one air-horn blast with slight compressor pitch scoop & dual detuned reeds
  const blast = (freqs: number[], start: number, dur: number, vol = 0.35) => {
    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.linearRampToValueAtTime(vol, start + 0.028);
    noteGain.gain.setValueAtTime(vol * 0.94, start + Math.max(0.03, dur - 0.04));
    noteGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    noteGain.connect(shaper);

    freqs.forEach((f) => {
      // Pair of slightly detuned sawtooth oscillators = classic raspy truck horn
      [-4.5, 4.5].forEach((detuneCents) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.95, start);
        osc.frequency.exponentialRampToValueAtTime(f, start + 0.035);
        osc.detune.setValueAtTime(detuneCents, start);
        osc.connect(noteGain);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    });
  };

  const mode = variant % 3;

  if (mode === 0) {
    // 1. Classic hilarious Indian musical truck horn ("Dhoom / highway pressure horn" riff!)
    // Quick upbeat brass melody: C5-C5-C5-F5-A5, C5-C5-C5-F5-A5
    const notes: [number, number, number][] = [
      [523.25, 0.00, 0.11],
      [523.25, 0.12, 0.11],
      [523.25, 0.24, 0.11],
      [698.46, 0.36, 0.24],
      [880.00, 0.62, 0.16],
      [523.25, 0.82, 0.10],
      [523.25, 0.93, 0.10],
      [523.25, 1.04, 0.10],
      [698.46, 1.16, 0.24],
      [880.00, 1.42, 0.36],
    ];
    notes.forEach(([f, t, d]) => blast([f, f * 0.5], now + t, d, 0.32));
    return 1850;
  }

  if (mode === 1) {
    // 2. Classic Tata 407 "PAIN-PAIN-PAAAAIN!" triple pressure-horn blast
    blast([415, 523, 622], now + 0.00, 0.16, 0.28);
    blast([415, 523, 622], now + 0.21, 0.16, 0.28);
    blast([392, 494, 587], now + 0.43, 0.68, 0.32);
    return 1180;
  }

  // 3. Bouncy Bollywood highway 6-note truck horn jingle!
  const jingle: [number, number, number][] = [
    [587.33, 0.00, 0.12],
    [659.25, 0.13, 0.12],
    [783.99, 0.26, 0.14],
    [659.25, 0.42, 0.12],
    [783.99, 0.56, 0.14],
    [880.00, 0.72, 0.44],
  ];
  jingle.forEach(([f, t, d]) => blast([f, f * 0.5], now + t, d, 0.32));
  return 1250;
}

export default function RoadKingHonk() {
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const [honking, setHonking] = useState(false);
  const [honkCount, setHonkCount] = useState(0);
  const [callout, setCallout] = useState(HONK_CALLOUTS[0]);

  const handleHonk = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current) {
        audioRef.current = new AudioCtx();
      }
      if (audioRef.current.state === 'suspended') {
        audioRef.current.resume();
      }

      const nextCount = honkCount + 1;
      setHonkCount(nextCount);
      setCallout(HONK_CALLOUTS[(nextCount - 1) % HONK_CALLOUTS.length]);
      setHonking(true);

      const durMs = playIndianLorryHorn(audioRef.current, nextCount - 1);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setHonking(false), durMs);
    } catch {
      setHonking(false);
    }
  };

  return (
    <section className="honk-section" aria-labelledby="honk-title">
      <div className="container honk-layout">
        <div className={`honk-media ${honking ? 'is-honking' : ''}`}>
          <img
            src="/images/road-king-highway.jpg"
            alt="Road King Indian truck art flip-top lighter standing on an Indian highway"
            width={768}
            height={1024}
            loading="lazy"
          />
          {honking && (
            <span className="honk-bubble" role="status" aria-live="polite">
              {callout}
            </span>
          )}
        </div>

        <div className="honk-copy">
          <p className="honk-eyebrow">HORN OK PLEASE &middot; NH-44</p>
          <h2 id="honk-title" className="honk-title">
            Road King. Seedha highway se, right into your pocket.
          </h2>
          <p className="honk-sub">
            Every dhaba chai stop, painted bumper and midnight highway run—packed into solid metal. Go on, hit the horn once, hear it for yourself.
          </p>

          <div className="honk-actions">
            <button
              type="button"
              className={`honk-btn ${honking ? 'is-active' : ''}`}
              onClick={handleHonk}
            >
              <Volume2 size={20} strokeWidth={2.5} />
              {honking ? 'HONKING!!' : 'Hit the Horn'}
            </button>

            <Link href="/product/road-king-flip-top-lighter" className="honk-shop-link">
              See Road King <ArrowRight size={16} />
            </Link>
          </div>

          {honkCount > 0 && (
            <p className="honk-counter">
              You blasted the horn {honkCount} {honkCount === 1 ? 'time' : 'times'} — hit it again for a different tune!
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
