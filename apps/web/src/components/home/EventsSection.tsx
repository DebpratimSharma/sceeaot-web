"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { Projector } from "lucide-react";
import AnimatedButton from "./AnimatedButton";
import { CinematicCarousel } from "./CinematicCarousel";
import { SectionDivider } from "./SectionDivider";

interface EventItem {
  id: string;
  title: string;
  imageSrc: string;
  status: string;
  date?: string;
  eventStartDate?: string;
  eventEndDate?: string;
  registrationStartDate?: string;
  description: string;
  registrationLink?: string;
  detailsLink?: string;
}

interface PublicEventsData {
  ongoingEvents: EventItem[];
  pastEvents: EventItem[];
}

const FALLBACK_BANNER = "https://bywh0yntxo.ufs.sh/f/k4bR25DaT9RhPMuxAlfbY9dtjrPTuZONcCWVk0BKfF5aXIoD";

function getEventTimestamp(event: EventItem): number {
  const dateStr = event.eventStartDate || event.eventEndDate || event.registrationStartDate;
  if (!dateStr) return 0;
  const ts = Date.parse(dateStr);
  return Number.isNaN(ts) ? 0 : ts;
}

function getRecentEvents(items: EventItem[], limit = 4): EventItem[] {
  return [...items]
    .sort((a, b) => getEventTimestamp(b) - getEventTimestamp(a))
    .slice(0, limit);
}

function truncateWords(text: string, maxWords = 16): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(" ")}...`;
}

const FALLBACK_EVENTS: EventItem[] = [
  {
    id: "iotricitys3",
    title: "IoTRICITY S3",
    status: "Open",
    eventStartDate: "2026-09-27T10:00:00Z",
    imageSrc: "https://bywh0yntxo.ufs.sh/f/k4bR25DaT9RhPMuxAlfbY9dtjrPTuZONcCWVk0BKfF5aXIoD",
    description: "It is our IoT ideathon where students turn innovative ideas into real-world solutions.",
    registrationLink: "https://forms.gle/GNrYWHxSsFScuGir5",
    detailsLink: "https://iotricitys3.notion.site/IoTRICITY-Season-3-Hackers-Guide-3dfb2a0148308038b7bacbba80dd2fff",
  },
  {
    id: "devora26",
    title: "DEVORA’26",
    status: "Open",
    eventStartDate: "2026-05-16T00:00:00Z",
    imageSrc: "https://bywh0yntxo.ufs.sh/f/k4bR25DaT9RhfnXK7zj14bJIcPdXvHT6olKN3mD0ZL2A8tGC",
    description: "An AI-focused offline workshop organized by SCEE, Academy of Technology, dedicated to exploring the future of Artificial Intelligence.",
    registrationLink: "https://unstop.com/o/HhkN3w9?lb=wxAAm5Pv",
  },
  {
    id: "escaypes1",
    title: "Escaype",
    status: "Closed",
    eventStartDate: "2026-04-12T00:00:00Z",
    imageSrc: "https://bywh0yntxo.ufs.sh/f/k4bR25DaT9RhScWmbhXIVw9RnD3rbBysMQk8HYEpA6XtviLd",
    description: "A completely virtual eSports event organized by IEI Students' Chapter EE featuring Valorant, BGMI, and Free Fire.",
    registrationLink: "https://forms.gle/XK3H3s4NUWfBhsD69",
    detailsLink: "https://escaype.sceeaot.in",
  },
  {
    id: "iotricitys2",
    title: "IOTricity S2",
    status: "Open",
    eventStartDate: "2025-08-30T00:00:00Z",
    imageSrc: "https://bywh0yntxo.ufs.sh/f/k4bR25DaT9Rh21FrIwtvh6KipNB1PlcXbs3dEYI79S0CgMzH",
    description: "The season 2 of hybrid hackathon event, the first of its kind at AOT campus focusing on IoT.",
    registrationLink: "https://unstop.com/o/jlaz2pf",
    detailsLink: "https://iotricity.sceeaot.vercel.app",
  },
];

function EventCard({ event }: { event: EventItem; index: number }) {
  const resolvedImg = event.imageSrc || FALLBACK_BANNER;
  const [imgSrc, setImgSrc] = useState(resolvedImg);

  useEffect(() => {
    setImgSrc(resolvedImg);
  }, [resolvedImg]);

  const actionLink = event.registrationLink || event.detailsLink || "#";
  const actionLabel =
    event.status === "Open" && event.registrationLink
      ? "REGISTER NOW"
      : event.detailsLink
        ? "EXPLORE EVENT"
        : "VIEW DETAILS";

  const rawDescription =
    event.id === "iotricitys3"
      ? "It is our IoT ideathon where students turn innovative ideas into real-world solutions."
      : event.description;
  const description = truncateWords(rawDescription, 16);

  return (
    <div className="w-[min(560px,80vw)] md:w-[490px] lg:w-[560px] shrink-0 select-none flex flex-col">
      {/* Event Image */}
      <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#d7d4d0] shadow-sm shrink-0">
        <img
          src={imgSrc}
          alt={event.title}
          loading="eager"
          decoding="async"
          onError={() => {
            setImgSrc(FALLBACK_BANNER);
          }}
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>

      {/* Info Row: Title on Left, Description & Action on Right */}
      <div className="mt-5 sm:mt-6 grid grid-cols-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-start gap-4 sm:gap-6">
        {/* Title */}
        <div className="min-w-0 w-full sm:max-w-[270px]">
          <h3 className="m-0 min-h-[1.9em] max-w-full break-words font-familjen font-normal text-[42px] leading-[40px] sm:text-[52px] sm:leading-[48px] md:text-[64px] md:leading-[64.8px] tracking-[-4px] text-[#424347]">
            {event.title}
          </h3>
        </div>

        {/* Description & Action Link */}
        <div className="flex flex-col items-end min-w-0">
          <p className="m-0 w-full min-h-[4.6em] font-inter font-normal text-[14px] leading-[20px] tracking-normal text-[#424347] text-right">
            {description}
          </p>
          <AnimatedButton
            theme="light"
            href={actionLink}
            target={actionLink.startsWith("http") ? "_blank" : undefined}
            rel={actionLink.startsWith("http") ? "noopener noreferrer" : undefined}
            className="mt-4 w-full max-w-[240px] font-martian font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#424347]"
          >
            {actionLabel}
          </AnimatedButton>
        </div>
      </div>
    </div>
  );
}

export function EventsSection() {
  const [events, setEvents] = useState<EventItem[]>(FALLBACK_EVENTS);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollRange, setScrollRange] = useState(0);

  // Load live data from /data/public-events.json
  useEffect(() => {
    let isMounted = true;
    async function loadEvents() {
      try {
        const res = await fetch("/data/public-events.json");
        if (!res.ok) return;
        const data: PublicEventsData = await res.json();
        if (!isMounted) return;
        const combined = getRecentEvents([...(data.ongoingEvents || []), ...(data.pastEvents || [])], 4);
        if (combined.length > 0) {
          setEvents(combined);
        }
      } catch (err) {
        console.error("Failed to load events data:", err);
      }
    }
    loadEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute horizontal scroll range based on track width vs container width
  useEffect(() => {
    function updateScrollRange() {
      if (!trackRef.current) return;
      const parent = trackRef.current.parentElement;
      const parentWidth = parent ? parent.clientWidth : (typeof window !== "undefined" && window.innerWidth >= 768 ? window.innerWidth * 0.52 : 360);
      const totalWidth = trackRef.current.offsetWidth;
      const range = Math.max(0, totalWidth - parentWidth);
      setScrollRange(range);
    }

    updateScrollRange();
    const ro = new ResizeObserver(() => updateScrollRange());
    if (trackRef.current) ro.observe(trackRef.current);
    if (trackRef.current?.parentElement) ro.observe(trackRef.current.parentElement);

    const timer = setTimeout(updateScrollRange, 400);
    window.addEventListener("resize", updateScrollRange);

    return () => {
      ro.disconnect();
      clearTimeout(timer);
      window.removeEventListener("resize", updateScrollRange);
    };
  }, [events]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Fast critically-damped spring smooths browser 1px scrollY quantization into sub-pixel motion without lag
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 400,
    damping: 40,
    restDelta: 0.0005,
    restSpeed: 0.0005,
  });

  // 1. Horizontal events track translation: scrolls events across the right column until all are revealed
  const trackX = useTransform(smoothProgress, [0, 0.38, 1], [0, -scrollRange, -scrollRange]);

  // 2. Events Stage horizontal translation: slides left out of view as the next full screen enters
  const stageX = useTransform(smoothProgress, [0, 0.38, 0.48, 1], ["0%", "0%", "-100%", "-100%"]);

  // 3. Next Experience full screen horizontal translation: slides from 100% to 0% in the exact same motion
  const nextScreenX = useTransform(smoothProgress, [0, 0.38, 0.48, 1], ["100%", "100%", "0%", "0%"]);

  // 4. Smooth GPU-composited morph from white READY FOR YOUR NEXT EXPERIENCE? screen into the 3D elliptical carousel
  const carouselOpacity = useTransform(smoothProgress, [0.49, 0.58, 1], [0, 1, 1]);
  const carouselProgress = useTransform(smoothProgress, [0.50, 1], [0, 1]);
  const lightThemeOpacity = useTransform(smoothProgress, [0.49, 0.57, 1], [0, 1, 1]);
  const darkThemeOpacity = useTransform(smoothProgress, [0.49, 0.57, 1], [1, 0, 0]);
  const headingScale = useTransform(smoothProgress, [0.49, 0.58, 1], [1, 0.48, 0.48]);

  // Pointer events toggling to prevent interactions with off-screen panels
  const stagePointerEvents = useTransform(smoothProgress, (v) => (v < 0.47 ? "auto" : "none"));
  const nextScreenPointerEvents = useTransform(smoothProgress, (v) => (v > 0.37 ? "auto" : "none"));

  // Invert navbar colors when the dark CinematicCarousel is visible under the navbar
  const lastNavbarDarkRef = useRef(false);
  const syncNavbarTheme = (progressValue: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const isSectionUnderNavbar = Boolean(rect && rect.top <= 80 && rect.bottom > 80);
    const shouldInvert = progressValue >= 0.53 && isSectionUnderNavbar;
    if (shouldInvert !== lastNavbarDarkRef.current) {
      lastNavbarDarkRef.current = shouldInvert;
      window.dispatchEvent(
        new CustomEvent("showreel-toggle", { detail: { active: shouldInvert } })
      );
    }
  };

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    syncNavbarTheme(latest);
  });

  useEffect(() => {
    const handleScroll = () => syncNavbarTheme(smoothProgress.get());
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (lastNavbarDarkRef.current) {
        lastNavbarDarkRef.current = false;
        window.dispatchEvent(
          new CustomEvent("showreel-toggle", { detail: { active: false } })
        );
      }
    };
  }, [smoothProgress]);

  return (
    <section ref={containerRef} className="relative h-[680vh] w-full" id="events">
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-gradient-to-b from-[var(--background)] to-[#d1d1c7]">
        {/* PANEL 1: Events Section Stage (Left Pinned Column + Right Sliding Events Track) */}
        <motion.div
          style={{ x: stageX, pointerEvents: stagePointerEvents }}
          className="absolute inset-0 size-full flex flex-col pt-12 md:pt-20 bg-gradient-to-b from-[var(--background)] to-[#d1d1c7] z-10 will-change-transform"
        >
          {/* Gap partition: Top Horizontal Line with scroll-rotating cross right at the vertical divider intersection */}
          <SectionDivider
            className="my-0"
            animateLine={false}
            scrollProgress={smoothProgress}
            rotateRange={[0, 0.38]}
            badgeClassName="left-1/2 -translate-x-1/2 md:left-[48%] z-30"
          />

          {/* Content Area: Left pinned column and Right horizontally sliding track */}
          <div className="flex-1 w-full h-full flex flex-col md:flex-row relative overflow-hidden">
            {/* Left Column: Fixed / Pinned Heading & View All Events */}
            <div className="w-full md:w-[48%] h-auto md:h-full flex flex-col justify-center px-8 md:px-14 lg:px-24 py-6 md:py-0 border-b md:border-b-0 md:border-r border-[var(--line)] shrink-0 z-20">
              <div className="max-w-[460px] mx-auto flex flex-col items-center text-center">
                <h2 className="m-0 font-familjen font-normal text-[52px] leading-[48px] md:text-[100px] md:leading-[90px] tracking-[-5px] text-[#424347] text-center">
                  Discover<br />Our Events
                </h2>

                <AnimatedButton
                  theme="light"
                  href="/events"
                  className="mt-5 w-full max-w-[240px] font-martian font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#424347]"
                >
                  VIEW ALL EVENTS
                </AnimatedButton>
              </div>
            </div>

            {/* Right Column: Horizontally Sliding Events Track */}
            <div className="w-full md:w-[52%] flex-1 h-full overflow-hidden flex items-stretch relative">
              <motion.div
                ref={trackRef}
                style={{ x: trackX }}
                className="h-full w-max shrink-0 flex items-stretch gap-8 md:gap-10 lg:gap-12 pl-8 md:pl-12 lg:pl-14 pr-0 will-change-transform"
              >
                {events.slice(0, 4).map((event, index) => (
                  <div key={event.id || index} className="h-full flex items-center gap-8 md:gap-10 lg:gap-12 shrink-0">
                    <EventCard event={event} index={index} />
                    <div
                      aria-hidden="true"
                      className="w-px h-full shrink-0 bg-gradient-to-b from-[var(--line)] via-[var(--line)]/80 to-transparent"
                    />
                  </div>
                ))}

                {/* End-of-track CTA Panel anchoring to /events */}
                <div className="w-screen md:w-[52vw] h-full shrink-0 flex flex-col items-center justify-center text-center px-8 md:px-12 select-none">
                  <h3 className="m-0 max-w-[540px] font-familjen font-normal text-[36px] leading-[36px] md:text-[50px] md:leading-[45px] tracking-[-2.5px] text-[#424347] text-center">
                    Explore more events, workshops, and experiences.
                  </h3>
                  <AnimatedButton
                    theme="light"
                    href="/events"
                    className="mt-8 w-[230px] sm:w-[250px] font-martian font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#424347]"
                  >
                    VIEW ALL EVENTS
                  </AnimatedButton>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* PANEL 2: Full Screen Experience Screen -> Morphs into 3D Elliptical Carousel */}
        <motion.div
          style={{
            x: nextScreenX,
            pointerEvents: nextScreenPointerEvents,
          }}
          className="absolute inset-0 size-full flex items-center justify-center px-6 md:px-12 z-20 border-l border-[var(--line)] bg-white will-change-transform select-none overflow-hidden"
        >
          {/* Embedded 3D Elliptical Carousel Layer (fades in smoothly during morph, carrying #030101 background) */}
          <motion.div
            style={{ opacity: carouselOpacity }}
            className="absolute inset-0 size-full pointer-events-none z-0"
          >
            <CinematicCarousel embedded externalProgress={carouselProgress} />
          </motion.div>

          {/* Centered Large Typography: Morphs into the center of the elliptical carousel */}
          <motion.div
            style={{ scale: headingScale }}
            className="relative z-10 flex flex-col items-center justify-center text-center px-4 max-w-5xl my-auto select-none pointer-events-none will-change-transform"
          >
            <motion.h2
              style={{ opacity: darkThemeOpacity }}
              className="m-0 text-[clamp(44px,7.5vw,108px)] font-normal leading-[0.88] sm:leading-[0.90] tracking-[-0.04em] uppercase font-display text-[#1c1d20]"
            >
              READY<br />
              FOR YOUR NEXT<br />
              EXPERIENCE?
            </motion.h2>
            <motion.h2
              aria-hidden="true"
              style={{ opacity: lightThemeOpacity }}
              className="m-0 absolute inset-0 px-4 text-[clamp(44px,7.5vw,108px)] font-normal leading-[0.88] sm:leading-[0.90] tracking-[-0.04em] uppercase font-display text-white"
            >
              READY<br />
              FOR YOUR NEXT<br />
              EXPERIENCE?
            </motion.h2>
          </motion.div>

          {/* Bottom Center Pill Button: VIEW SHOWREEL (no action) */}
          <div className="absolute bottom-8 sm:bottom-10 md:bottom-12 left-0 right-0 flex items-center justify-center z-20">
            <button
              type="button"
              className="group relative inline-flex items-center justify-center rounded-full bg-transparent hover:bg-white/[0.06] transition-transform duration-300 text-[10px] sm:text-[11px] font-mono tracking-[0.14em] uppercase cursor-pointer active:scale-95"
              aria-label="View Showreel"
            >
              <motion.span
                style={{ opacity: darkThemeOpacity }}
                className="inline-flex items-center gap-2.5 px-5 py-2 sm:px-6 sm:py-2.5 rounded-full border border-[#1c1d20]/30 text-[#1c1d20]"
              >
                <Projector className="size-3.5 sm:size-4 stroke-[1.6] transition-transform duration-200 group-hover:scale-110" />
                <span className="font-medium">VIEW SHOWREEL</span>
              </motion.span>
              <motion.span
                aria-hidden="true"
                style={{ opacity: lightThemeOpacity }}
                className="absolute inset-0 inline-flex items-center justify-center gap-2.5 px-5 py-2 sm:px-6 sm:py-2.5 rounded-full border border-white/45 text-white"
              >
                <Projector className="size-3.5 sm:size-4 stroke-[1.6] transition-transform duration-200 group-hover:scale-110" />
                <span className="font-medium">VIEW SHOWREEL</span>
              </motion.span>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
