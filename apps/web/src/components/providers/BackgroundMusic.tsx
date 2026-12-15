"use client";

import { useEffect, useRef } from "react";

const AUDIO_SRC = "/audio/bg-music.mp3";
const TIME_STORAGE_KEY = "scee-bg-music-time";
const TARGET_VOLUME = 0.35;
const FADE_IN_MS = 800;
const FADE_OUT_MS = 500;

export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const isMutedRef = useRef(false);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    let initialMuted = false;
    try {
      initialMuted = localStorage.getItem("scee-site-muted") === "true";
    } catch {
      // Ignore storage access errors
    }
    isMutedRef.current = initialMuted;

    let savedTime = 0;
    try {
      const rawTime = sessionStorage.getItem(TIME_STORAGE_KEY);
      const parsed = rawTime ? Number.parseFloat(rawTime) : 0;
      if (Number.isFinite(parsed) && parsed > 0) {
        savedTime = parsed;
      }
    } catch {
      // Ignore storage access errors
    }

    let hasRestoredTime = false;
    const restoreSavedTime = () => {
      if (hasRestoredTime || savedTime <= 0) return;
      if (audio.readyState >= 1) {
        hasRestoredTime = true;
        const maxTime = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : savedTime;
        audio.currentTime = savedTime >= maxTime ? savedTime % maxTime : savedTime;
      }
    };

    const persistCurrentTime = () => {
      if (audio.currentTime <= 0) return;
      try {
        sessionStorage.setItem(TIME_STORAGE_KEY, String(audio.currentTime));
      } catch {
        // Ignore storage access errors
      }
    };

    const audio = new Audio();
    audio.loop = true;
    audio.preload = initialMuted ? "none" : "auto";
    audio.volume = 0;
    audio.muted = initialMuted;
    audio.addEventListener("loadedmetadata", restoreSavedTime);
    audio.addEventListener("timeupdate", persistCurrentTime);
    if (!initialMuted) {
      audio.src = AUDIO_SRC;
    }
    audioRef.current = audio;

    const cancelFade = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const fadeVolume = (to: number, durationMs: number, onComplete?: () => void) => {
      cancelFade();
      const from = audio.volume;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        // Smooth easeInOutSine curve
        const eased = -(Math.cos(Math.PI * progress) - 1) / 2;
        audio.volume = Math.max(0, Math.min(1, from + (to - from) * eased));

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          onComplete?.();
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    const startAndFadeIn = () => {
      if (isMutedRef.current) return;
      if (!audio.src) {
        audio.preload = "auto";
        audio.src = AUDIO_SRC;
      }
      restoreSavedTime();
      audio.muted = false;
      audio
        .play()
        .then(() => {
          hasStartedRef.current = true;
          fadeVolume(TARGET_VOLUME, FADE_IN_MS);
        })
        .catch(() => {
          // Autoplay blocked until first user interaction
        });
    };

    const handleFirstInteraction = () => {
      if (hasStartedRef.current || isMutedRef.current) return;
      startAndFadeIn();
    };

    // Attempt immediate playback; fall back to first interaction if blocked
    startAndFadeIn();
    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });
    window.addEventListener("touchstart", handleFirstInteraction, { passive: true });

    const handleMuteChange = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      if (!custom.detail || typeof custom.detail.muted !== "boolean") return;

      const nextMuted = custom.detail.muted;
      isMutedRef.current = nextMuted;

      if (nextMuted) {
        persistCurrentTime();
        fadeVolume(0, FADE_OUT_MS, () => {
          audio.pause();
          audio.muted = true;
          persistCurrentTime();
        });
      } else {
        startAndFadeIn();
      }
    };

    window.addEventListener("site-mute-change", handleMuteChange);
    window.addEventListener("pagehide", persistCurrentTime);

    return () => {
      cancelFade();
      persistCurrentTime();
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
      window.removeEventListener("site-mute-change", handleMuteChange);
      window.removeEventListener("pagehide", persistCurrentTime);
      audio.removeEventListener("loadedmetadata", restoreSavedTime);
      audio.removeEventListener("timeupdate", persistCurrentTime);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  return null;
}
