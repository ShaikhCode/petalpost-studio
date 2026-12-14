"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Flower2,
  Mail,
  Maximize,
  Minimize,
  Music2,
  Pause,
  RotateCcw,
  X,
} from "lucide-react";
import type { Gift } from "../lib/gift";
import Bouquet from "./Bouquet";
import s from "./Recipient.module.css";

const dedications: Record<string, string> = {
  Romance: "With love",
  Appreciation: "With gratitude",
  Friendship: "To our friendship",
  Apology: "I’m sorry",
  Celebration: "Congratulations",
  Birthday: "Happy birthday",
};

// Original music-box motif, synthesized locally after an explicit click.
function chime(ctx: AudioContext) {
  const score = [
    62, 69, 73, 76, 78, 73, 69, 64, 59, 66, 71, 73, 76, 71, 66, 69,
  ];
  const start = ctx.currentTime;
  score.forEach((pitch, index) => {
    const note = ctx.createOscillator();
    const amp = ctx.createGain();
    const at = start + index * 0.6;
    note.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.065, at + 0.03);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 3);
    note.connect(amp).connect(ctx.destination);
    note.start(at);
    note.stop(at + 3);
  });
}

export default function Recipient({
  gift,
  onClose,
}: {
  gift: Gift;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDialogElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) silence();
    };
    const update = () =>
      setFullscreen(
        document.fullscreenEnabled
          ? document.fullscreenElement === root.current
          : null,
      );
    update();
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (audio.current && !document.hidden) chime(audio.current);
    }, 10800);
    return () => window.clearInterval(timer);
  }, [playing]);

  function silence() {
    void audio.current?.close().catch(() => {});
    audio.current = null;
    setPlaying(false);
  }

  async function music() {
    setStatus("");
    if (audio.current) return silence();
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      const limit = window.setTimeout(() => {
        if (audio.current === ctx && ctx?.state !== "running") {
          silence();
          setStatus("Music is unavailable in this browser.");
        }
      }, 3000);
      try {
        await ctx.resume();
      } finally {
        window.clearTimeout(limit);
      }
      if (ctx !== audio.current) return;
      if (ctx.state !== "running") throw new Error("Playback blocked");
      chime(ctx);
      setPlaying(true);
    } catch {
      if (ctx && audio.current !== ctx) return;
      silence();
      setStatus("Music is unavailable in this browser.");
    }
  }

  async function expand() {
    setStatus("");
    try {
      if (fullscreen) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {
      setStatus("Fullscreen is unavailable here.");
    }
  }

  const name = gift.to.trim() || "you";
  const duration = reduced ? 0 : 0.45;
  return (
    <div
      className={s.room}
      ref={root}
      data-paper={gift.paper}
      data-occasion={gift.occasion}
      data-open={open}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || letter.current?.open || document.fullscreenElement) return;
        onClose?.();
      }}
    >
      <div className={s.bar}>
        {onClose && (
          <button
            title="Close preview"
            aria-label="Close preview"
            onClick={onClose}
          >
            <X />
          </button>
        )}
        <span className={s.status} role="status">
          {status}
        </span>
        {open && (
          <button
            title="Replay"
            aria-label="Replay"
            onClick={() => {
              silence();
              setStatus("");
              setOpen(false);
            }}
          >
            <RotateCcw />
          </button>
        )}
        {gift.music && (
          <button
            aria-label={playing ? "Pause music" : "Play music"}
            title={playing ? "Pause music" : "Play music"}
            onClick={music}
          >
            {playing ? <Pause /> : <Music2 />}
          </button>
        )}
        {fullscreen !== null && (
          <button
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={expand}
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.section
            key="sealed"
            className={s.sealed}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              y: reduced ? 0 : 45,
              transition: { duration: duration * 0.8, delay: duration },
            }}
            transition={{ duration }}
          >
            <h1>
              For <bdi>{name}</bdi>
            </h1>
            <button autoFocus className={s.open} onClick={() => setOpen(true)}>
              <span aria-hidden="true" className={s.envelope}>
                <motion.span className={s.card}
                  exit={{ y: reduced ? 0 : "-40%", transition: { delay: duration * 0.65, duration } }}>
                  <Flower2 strokeWidth={1.2} />
                </motion.span>
                <span className={s.pocket} />
                <motion.span className={s.flap} exit={{
                  rotateX: reduced ? 0 : 172,
                  transition: { duration: duration * 1.3, ease: "easeInOut" },
                }}>
                  <motion.span className={s.seal} exit={{ opacity: 0, transition: { duration: duration * 0.55 } }}>
                    <Flower2 size={30} strokeWidth={1.2} />
                  </motion.span>
                </motion.span>
              </span>
              <span className={s.action}>Open gift</span>
            </button>
          </motion.section>
        ) : (
          <motion.section
            key="opened"
            className={s.opened}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration }}
          >
            <h1>
              For <bdi>{name}</bdi>
            </h1>
            <motion.div
              className={s.flowers}
              initial={reduced ? false : { scale: 0.9, y: 52 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ duration: duration * 3, ease: "easeOut" }}
            >
              <Bouquet gift={gift} />
            </motion.div>
            <button
              autoFocus
              className={s.action}
              onClick={() => {
                letter.current?.showModal();
                letter.current?.scrollTo(0, 0);
              }}
            >
              <Mail size={18} /> Read letter
            </button>
          </motion.section>
        )}
      </AnimatePresence>
      <dialog ref={letter} aria-label="Personal letter" className={s.letter}>
        <button
          className={s.dismiss}
          aria-label="Close letter"
          onClick={() => letter.current?.close()}
        >
          <X />
        </button>
        <Flower2 aria-hidden="true" size={32} strokeWidth={1.2} />
        <small>{dedications[gift.occasion]}</small>
        <h2>
          For <bdi>{name}</bdi>
        </h2>
        <p dir="auto">{gift.note.trim() || "Some flowers never wilt."}</p>
        {gift.from.trim() && (
          <footer>
            — <bdi>{gift.from}</bdi>
          </footer>
        )}
      </dialog>
    </div>
  );
}
