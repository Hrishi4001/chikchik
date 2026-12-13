'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Play, Pause, ArrowRight } from 'lucide-react';

const HONK_AUDIO_SRC = '/audio/road-king-horn.mp3';

const HONK_CALLOUTS = [
  'POOO-POOO-POOOO!! 🎺',
  'HORN OK PLEASE!! 🚛',
  'SIDE DE BHAI!! 🔊',
  'PAIN-PAIN-PAAAAIN!! 🎺',
];

export default function RoadKingHonk() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [honking, setHonking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [honkCount, setHonkCount] = useState(0);
  const [callout, setCallout] = useState(HONK_CALLOUTS[0]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.onended = null;
        audioRef.current.onpause = null;
        audioRef.current.onerror = null;
        audioRef.current = null;
      }
    };
  }, []);

  const handleHonkToggle = () => {
    try {
      const existing = audioRef.current;
      if (existing && !existing.paused && !existing.ended) {
        existing.pause();
        setHonking(false);
        setPaused(true);
        return;
      }

      if (!audioRef.current) {
        const audio = new Audio(HONK_AUDIO_SRC);
        audio.preload = 'auto';
        audio.onended = () => {
          setHonking(false);
          setPaused(false);
        };
        audio.onpause = () => {
          if (!audio.ended) {
            setHonking(false);
            setPaused(true);
          }
        };
        audio.onerror = () => {
          setHonking(false);
          setPaused(false);
        };
        audioRef.current = audio;
      }

      const audio = audioRef.current;
      const isFreshPlay = audio.ended || audio.currentTime === 0;
      if (audio.ended) {
        audio.currentTime = 0;
      }

      if (isFreshPlay) {
        const nextCount = honkCount + 1;
        setHonkCount(nextCount);
        setCallout(HONK_CALLOUTS[(nextCount - 1) % HONK_CALLOUTS.length]);
      }

      setHonking(true);
      setPaused(false);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setHonking(false);
          setPaused(false);
        });
      }
    } catch {
      setHonking(false);
      setPaused(false);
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
              onClick={handleHonkToggle}
              aria-pressed={honking}
            >
              {honking ? (
                <>
                  <Pause size={20} strokeWidth={2.5} />
                  Pause Horn
                </>
              ) : (
                <>
                  <Play size={20} strokeWidth={2.5} />
                  {paused ? 'Resume Horn' : 'Play Horn'}
                </>
              )}
            </button>

            <Link href="/product/road-king-flip-top-lighter" className="honk-shop-link">
              See Road King <ArrowRight size={16} />
            </Link>
          </div>

          {honkCount > 0 && (
            <p className="honk-counter">
              You blasted the horn {honkCount} {honkCount === 1 ? 'time' : 'times'} — hit it again!
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
