"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { useLenis } from "@/components/providers/SmoothScroll";

gsap.registerPlugin(Observer);

const SNAP_DURATION = 1.0;
const POST_SNAP_COOLDOWN_MS = 260;
const BOUNDARY_TOLERANCE_PX = 16;

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function HomeScrollSnap() {
  const lenis = useLenis();
  const isSnappingRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const safetyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!lenis) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;

    const getBoundaries = () => {
      const heroEl = document.getElementById("top");
      const teamEl = document.getElementById("team");
      const eventsEl = document.getElementById("events");
      if (!heroEl || !teamEl || !eventsEl) return null;

      const vh = window.innerHeight;
      const heroEnd = heroEl.offsetTop + heroEl.offsetHeight - vh;
      const teamTop = teamEl.offsetTop;
      const teamBottom = Math.max(teamTop, teamEl.offsetTop + teamEl.offsetHeight - vh);
      const eventsTop = eventsEl.offsetTop;

      return { heroEnd, teamTop, teamBottom, eventsTop };
    };

    const clearSafetyTimer = () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };

    const finishSnap = () => {
      clearSafetyTimer();
      isSnappingRef.current = false;
      cooldownUntilRef.current = performance.now() + POST_SNAP_COOLDOWN_MS;
    };

    const snapTo = (targetY: number) => {
      if (isSnappingRef.current || performance.now() < cooldownUntilRef.current) {
        return;
      }

      isSnappingRef.current = true;
      clearSafetyTimer();
      safetyTimerRef.current = window.setTimeout(finishSnap, SNAP_DURATION * 1000 + 300);

      lenis.scrollTo(targetY, {
        duration: SNAP_DURATION,
        lock: true,
        easing: easeOutQuart,
        onComplete: finishSnap,
      });
    };

    const observer = Observer.create({
      target: window,
      type: "wheel",
      tolerance: 10,
      preventDefault: false,
      onDown: () => {
        if (!desktopQuery.matches) return;
        const bounds = getBoundaries();
        if (!bounds) return;

        const y = lenis.scroll;
        const { heroEnd, teamTop, teamBottom, eventsTop } = bounds;

        // StatementSection finished -> snap to TeamSection
        if (y >= heroEnd - BOUNDARY_TOLERANCE_PX && y < teamTop - BOUNDARY_TOLERANCE_PX) {
          snapTo(teamTop);
          return;
        }

        // Bottom of TeamSection -> snap full-screen to EventsSection
        if (y >= teamBottom - BOUNDARY_TOLERANCE_PX && y < eventsTop - BOUNDARY_TOLERANCE_PX) {
          snapTo(eventsTop);
        }
      },
      onUp: () => {
        if (!desktopQuery.matches) return;
        const bounds = getBoundaries();
        if (!bounds) return;

        const y = lenis.scroll;
        const { heroEnd, teamTop, teamBottom, eventsTop } = bounds;

        // Top of EventsSection -> snap back to TeamSection
        if (y <= eventsTop + BOUNDARY_TOLERANCE_PX && y > teamBottom + BOUNDARY_TOLERANCE_PX) {
          snapTo(teamBottom);
          return;
        }

        // Top of TeamSection -> snap back to end of StatementSection
        if (y <= teamTop + BOUNDARY_TOLERANCE_PX && y > heroEnd + BOUNDARY_TOLERANCE_PX) {
          snapTo(heroEnd);
        }
      },
    });

    return () => {
      clearSafetyTimer();
      isSnappingRef.current = false;
      observer.kill();
    };
  }, [lenis]);

  return null;
}
