"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { motion } from "framer-motion";
import { useLenis } from "@/components/providers/SmoothScroll";
import { GalleryHeroSection } from "@/components/shared/GalleryHeroSection";
import { AnimatedButton } from "@/components/ui/AnimatedButton";

gsap.registerPlugin(Observer);

const SNAP_DURATION = 0.85;
const POST_SNAP_COOLDOWN_MS = 320;
const BOUNDARY_TOLERANCE_PX = 24;

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

interface EventItem {
  id: string;
  title: string;
  imageSrc: string;
  status: string;
  date?: string;
  registrationStartDate?: string;
  registrationEndDate?: string;
  eventStartDate?: string;
  eventEndDate?: string;
  registrationDeadline?: string;
  mode?: string;
  fees?: string;
  teamSize?: string;
  description: string;
  gallery?: string;
  registrationLink?: string;
  detailsLink?: string;
  certificateLink?: string;
}

interface PublicEventsData {
  ongoingEvents: EventItem[];
  pastEvents: EventItem[];
}

type EventPhase = "coming_soon" | "live" | "concluded";

interface EventAction {
  label: string;
  href?: string;
}

function parseTimestamp(value?: string): number | null {
  if (!value) return null;
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? null : ts;
}

function getEventPhase(event: EventItem, now: number): EventPhase {
  const status = event.status?.trim().toLowerCase() ?? "";

  if (status === "coming soon" || status === "upcoming") {
    return "coming_soon";
  }

  if (status === "closed" || status === "concluded" || status === "ended" || status === "past") {
    return "concluded";
  }

  const endTs = parseTimestamp(event.eventEndDate) ?? parseTimestamp(event.eventStartDate);
  if (endTs !== null && now > endTs) {
    return "concluded";
  }

  const startTs =
    parseTimestamp(event.registrationStartDate) ?? parseTimestamp(event.eventStartDate);
  if (startTs !== null && now < startTs) {
    return "coming_soon";
  }

  return "live";
}

function getEventActions(event: EventItem, phase: EventPhase): EventAction[] {
  if (phase === "coming_soon") {
    return [];
  }

  if (phase === "live") {
    return [
      { label: "REGISTER NOW", href: event.registrationLink || undefined },
      { label: "VIEW DETAILS", href: event.detailsLink || event.registrationLink || undefined },
    ];
  }

  return [
    { label: "VIEW GALLERY", href: event.gallery || undefined },
    { label: "GET CERTIFICATE", href: event.certificateLink || undefined },
  ];
}

function FullscreenEventSection({
  event,
  index,
}: {
  event: EventItem;
  index: number;
}) {
  const isAlternateDark = index % 2 === 1;
  const phase = getEventPhase(event, Date.now());
  const actions = getEventActions(event, phase);
  const metadataItems = [
    { label: "DATE", value: event.date },
    { label: "MODE", value: event.mode },
    { label: "TEAM SIZE", value: event.teamSize },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value));

  return (
    <article
      style={{ zIndex: index + 1 }}
      className="relative lg:sticky lg:top-0 min-h-screen lg:h-screen w-full bg-[#f0efed] border-t border-[var(--line)] overflow-x-clip lg:will-change-transform"
    >
      {/* Center vertical divider on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-[var(--line)]"
      />

      {/* Automatically rotating '+' icon at the intersection between consecutive events */}
      {index > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:flex absolute top-0 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[#666668] select-none"
        >
          <motion.span
            className="inline-flex items-center justify-center will-change-transform"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          >
            <svg
              className="size-5 md:size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="square"
            >
              <line x1="12" y1="3" x2="12" y2="21" />
              <line x1="3" y1="12" x2="21" y2="12" />
            </svg>
          </motion.span>
        </div>
      )}

      <div className="grid h-full min-h-screen w-full grid-cols-1 lg:grid-cols-2">
        {/* Left Column: Event Poster / Image */}
        <div
          className={`flex items-center justify-center px-6 pt-24 pb-8 sm:px-10 md:px-14 lg:py-16 xl:px-20 ${
            isAlternateDark ? "bg-[#020101]" : "bg-[#f0efed]"
          }`}
        >
          <div className="relative aspect-[16/10] w-full max-w-[580px] overflow-hidden rounded-xl bg-[#e5e2dd] shadow-[0_14px_40px_-14px_rgba(28,29,32,0.22)]">
            {event.imageSrc && (
              <img
                src={event.imageSrc}
                alt={event.title}
                loading="eager"
                decoding="async"
                className="size-full object-cover"
              />
            )}
          </div>
        </div>

        {/* Right Column: Title, Subtitle, Metadata, Actions */}
        <div className="flex items-center justify-center px-6 pt-8 pb-16 sm:px-10 md:px-14 lg:py-16 xl:px-20">
          <div className="flex w-full max-w-[440px] flex-col">
            <h2 className="font-familjen font-normal text-[40px] leading-[1.04] sm:text-[48px] lg:text-[54px] xl:text-[60px] tracking-[-0.04em] text-[#424347]">
              {event.title}
            </h2>

            <p className="mt-4 font-inter font-normal text-[14px] sm:text-[15px] leading-[1.55] text-[#666668]">
              {event.description}
            </p>

            {metadataItems.length > 0 && (
              <dl className="mt-8 lg:mt-10 flex flex-col">
                {metadataItems.map((item) => (
                  <div
                    key={item.label}
                    className="border-b border-[var(--line)] py-3.5 first:pt-0"
                  >
                    <dt className="font-inter font-normal text-[10px] sm:text-[11px] uppercase tracking-[0.08em] text-[#88888a]">
                      {item.label}
                    </dt>
                    <dd className="mt-1 font-familjen font-normal text-[18px] sm:text-[20px] leading-[1.3] tracking-[-0.02em] text-[#424347]">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {phase === "coming_soon" ? (
              <div className="mt-8 lg:mt-10">
                <span className="inline-block font-martian text-[12px] uppercase tracking-[0.08em] text-[#88888a]">
                  COMING SOON
                </span>
              </div>
            ) : (
              <div className="mt-8 lg:mt-10 grid w-full grid-cols-2 items-center gap-5 sm:gap-8">
                {actions.map((action) => {
                  const hasHref = Boolean(action.href);
                  return (
                    <AnimatedButton
                      key={action.label}
                      theme="light"
                      href={action.href || "#"}
                      target={hasHref ? "_blank" : undefined}
                      rel={hasHref ? "noopener noreferrer" : undefined}
                      onClick={(e) => {
                        if (!hasHref) e.preventDefault();
                      }}
                      className={`w-full md:w-full font-martian text-[11px] sm:text-[12px] uppercase tracking-[0.04em] text-[#424347] ${
                        hasHref ? "" : "opacity-55 cursor-not-allowed"
                      }`}
                    >
                      {action.label}
                    </AnimatedButton>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function EventsPage() {
  const [eventsData, setEventsData] = useState<PublicEventsData>({
    ongoingEvents: [],
    pastEvents: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetch("/data/public-events.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicEventsData | null) => {
        if (!isMounted || !data) return;
        setEventsData({
          ongoingEvents: Array.isArray(data.ongoingEvents) ? data.ongoingEvents : [],
          pastEvents: Array.isArray(data.pastEvents) ? data.pastEvents : [],
        });
      })
      .catch((err) => {
        console.error("[EventsPage] Failed to load events data:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const allEvents = [...eventsData.ongoingEvents, ...eventsData.pastEvents];
  const lenis = useLenis();
  const isSnappingRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const safetyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!lenis || loading || allEvents.length === 0) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;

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
        force: true,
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
        const archiveEl = document.getElementById("events-archive");
        if (!archiveEl) return;

        const vh = window.innerHeight;
        const archiveTop = archiveEl.offsetTop;
        const maxIndex = allEvents.length - 1;
        const y = lenis.scroll;
        const relativeY = y - archiveTop;

        // Entering events archive from bottom of hero
        if (y >= archiveTop - vh * 0.35 && y < archiveTop - BOUNDARY_TOLERANCE_PX) {
          snapTo(archiveTop);
          return;
        }

        // Moving to the next fullscreen event
        if (
          y >= archiveTop - BOUNDARY_TOLERANCE_PX &&
          y < archiveTop + maxIndex * vh - BOUNDARY_TOLERANCE_PX
        ) {
          const currentIndex = Math.max(
            0,
            Math.min(maxIndex - 1, Math.floor((relativeY + BOUNDARY_TOLERANCE_PX) / vh))
          );
          snapTo(archiveTop + (currentIndex + 1) * vh);
        }
      },
      onUp: () => {
        if (!desktopQuery.matches) return;
        const archiveEl = document.getElementById("events-archive");
        if (!archiveEl) return;

        const vh = window.innerHeight;
        const archiveTop = archiveEl.offsetTop;
        const maxIndex = allEvents.length - 1;
        const y = lenis.scroll;
        const relativeY = y - archiveTop;

        // Returning from footer back to the last event
        if (
          y > archiveTop + maxIndex * vh + BOUNDARY_TOLERANCE_PX &&
          y <= archiveTop + allEvents.length * vh
        ) {
          snapTo(archiveTop + maxIndex * vh);
          return;
        }

        // Moving to the previous fullscreen event
        if (
          y > archiveTop + BOUNDARY_TOLERANCE_PX &&
          y <= archiveTop + maxIndex * vh + BOUNDARY_TOLERANCE_PX
        ) {
          const currentIndex = Math.max(
            1,
            Math.min(maxIndex, Math.ceil((relativeY - BOUNDARY_TOLERANCE_PX) / vh))
          );
          snapTo(archiveTop + (currentIndex - 1) * vh);
        }
      },
    });

    return () => {
      clearSafetyTimer();
      observer.kill();
    };
  }, [lenis, loading, allEvents.length]);

  return (
    <main className="site-shell min-h-screen bg-[#f0efed] text-[#424347] overflow-x-clip">
      <GalleryHeroSection
        jsonPath="/data/events-gallery.json"
        title="Discover Our Events"
        subtitle="Workshops, hackathons, ideathons, and experiences built for curiosity."
        nextSectionId="events-archive"
      />

      <section id="events-archive" className="relative w-full">
        {loading ? (
          <div className="grid min-h-[100dvh] w-full grid-cols-1 lg:grid-cols-2 border-t border-[var(--line)]">
            <div className="flex items-center justify-center px-6 py-16 lg:px-20">
              <div className="aspect-[16/10] w-full max-w-[580px] rounded-xl bg-[#e3e0dc] animate-pulse" />
            </div>
            <div className="flex items-center justify-center px-6 py-16 lg:px-20">
              <div className="w-full max-w-[440px] space-y-4">
                <div className="h-14 w-3/4 rounded bg-[#e3e0dc] animate-pulse" />
                <div className="h-16 w-full rounded bg-[#e3e0dc] animate-pulse" />
                <div className="h-12 w-full rounded bg-[#e3e0dc] animate-pulse mt-8" />
                <div className="h-12 w-full rounded bg-[#e3e0dc] animate-pulse" />
              </div>
            </div>
          </div>
        ) : (
          allEvents.map((event, index) => (
            <FullscreenEventSection key={event.id} event={event} index={index} />
          ))
        )}
      </section>
    </main>
  );
}
