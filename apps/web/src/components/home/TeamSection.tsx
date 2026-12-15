"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight } from "lucide-react";

interface Student {
  name: string;
  imagePath: string;
  links?: string[];
}

interface TeamMemberRef {
  studentId: string;
  designation: string;
  imagePath?: string;
}

interface Member {
  name: string;
  designation: string;
  imagePath: string;
  links?: string[];
}

interface Department {
  name: string;
  gridCols?: string;
  members: Member[];
}

interface YearTeam {
  year: string;
  departments?: Department[];
}

interface RawDepartment {
  name: string;
  gridCols?: string;
  members: TeamMemberRef[];
}

interface RawYearTeam {
  year: string;
  departments?: RawDepartment[];
}

interface TeamDataFile {
  students: Record<string, Student>;
  teams: RawYearTeam[];
  previousConvenors?: TeamMemberRef[];
}

interface TeamSlide {
  image: string;
  name: string;
  role: string;
  department?: string;
}

const CACHE_NAME = "scee-team-images-v1";
// Duration (in milliseconds) each image stays visible before advancing in the slideshow
const SLIDE_DURATION_MS = 1200;
const TEAM_NAMES: Record<string, string> = {
  "2025-2026": "The Next Chapter",
  "2024-2025": "Building Momentum",
  "2023-2024": "The Originals",
};
let memoryTeamData: YearTeam[] | null = null;
let memoryPreloaded = false;

// Preload into browser Image memory and CacheStorage
async function cacheAndPreloadImages(urls: string[]): Promise<void> {
  if (!urls.length) return;

  // 1. Save in CacheStorage if available
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cache = await window.caches.open(CACHE_NAME);
      await Promise.allSettled(
        urls.map(async (url) => {
          try {
            const match = await cache.match(url);
            if (!match) {
              const res = await fetch(url, { mode: "cors" });
              if (res.ok) {
                await cache.put(url, res);
              }
            }
          } catch {
            // Ignore individual fetch failure in CacheStorage
          }
        })
      );
    } catch {
      // Ignore cache storage error
    }
  }

  // 2. Preload into browser image memory cache
  const preloadPromises = urls.map(
    (url) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.src = url;
        if (img.complete) {
          resolve();
        } else {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }
      })
  );

  // Allow up to 3.5 seconds maximum so slow network won't block rendering
  await Promise.race([
    Promise.allSettled(preloadPromises),
    new Promise((resolve) => setTimeout(resolve, 3500)),
  ]);
}

function extractSlidesFromYear(team: YearTeam): TeamSlide[] {
  const slides: TeamSlide[] = [];

  if (team.departments) {
    for (const dept of team.departments) {
      for (const member of dept.members) {
        if (member.imagePath) {
          slides.push({
            image: member.imagePath,
            name: member.name,
            role: member.designation || dept.name,
            department: dept.name,
          });
        }
      }
    }
  }

  return slides;
}

interface TeamSlideshowCardProps {
  team: YearTeam;
  slides: TeamSlide[];
  scrollYProgress: MotionValue<number>;
}

function TeamSlideshowCard({
  team,
  slides,
  scrollYProgress,
}: TeamSlideshowCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const rotateX = useTransform(scrollYProgress, [0, 1], [-45, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [36, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.75], [0.45, 1]);
  const veilOpacity = useTransform(scrollYProgress, [0, 0.85], [0.9, 0]);

  useEffect(() => {
    if (!isHovered || slides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);

    return () => {
      clearInterval(interval);
    };
  }, [isHovered, slides.length]);

  if (!slides.length) return null;

  const currentSlide = slides[currentIndex];
  const teamName = TEAM_NAMES[team.year] ?? `Team ${team.year}`;

  return (
    <motion.figure
      style={{
        rotateX,
        y,
        opacity,
        transformOrigin: "top center",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative m-0 aspect-[.8] w-[min(350px,29vw)] max-[700px]:w-[45vw] overflow-hidden rounded-md bg-[#d7d4d0] select-none cursor-pointer will-change-transform"
    >
      {/* Slideshow image with smooth fade transition */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.img
          key={currentSlide.image}
          src={currentSlide.image}
          alt={currentSlide.name}
          decoding="async"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
          className="absolute inset-0 size-full object-cover"
        />
      </AnimatePresence>

      {/* GPU-composited bottom veil that fades out on scroll instead of animating maskImage */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: veilOpacity }}
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/40 to-transparent z-[15]"
      />

      {/* Bottom gradient overlay matching reference */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/75 via-black/25 to-transparent transition-colors duration-300 group-hover:from-black/85 group-hover:via-black/45 z-10" />

      {/* Bottom caption: year at rest, expands on hover to show member details + arrow */}
      <figcaption className="absolute inset-x-4 bottom-4 z-20 flex items-end justify-between gap-2 text-[#f0efed]">
        <div className="min-w-0 flex-1">
          <span
            className={`block font-inter font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#F0EFED] transition-all duration-300 ${
              isHovered ? "mb-0.5" : ""
            }`}
          >
            {team.year}
          </span>

          <div
            className={`grid transition-all duration-300 ease-out ${
              isHovered ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="flex flex-col">
                <span className="text-[14px] sm:text-[21px] font-semibold uppercase tracking-tight text-white leading-tight truncate">
                  {teamName}
                </span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${currentSlide.role}-${currentSlide.department ?? ""}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="text-[11px] sm:text-[15px] text-white/75 truncate mt-0.5"
                  >
                    {currentSlide.role}
                    {currentSlide.department && currentSlide.department !== currentSlide.role && (
                      <span className="text-white/55"> • {currentSlide.department}</span>
                    )}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        <ArrowRight
          className={`size-5 shrink-0 text-white/90 transition-all duration-300 ${
            isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"
          }`}
          strokeWidth={1.75}
        />
      </figcaption>
    </motion.figure>
  );
}

export function TeamSection() {
  const [teams, setTeams] = useState<YearTeam[]>(memoryTeamData || []);
  const [isReady, setIsReady] = useState(memoryPreloaded);
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: cardsRef,
    offset: ["start 0.92", "center 0.72"],
  });

  useEffect(() => {
    let isMounted = true;
    let observer: IntersectionObserver | null = null;

    async function loadTeamDataAndCache() {
      if (memoryTeamData && memoryPreloaded) {
        setTeams(memoryTeamData);
        setIsReady(true);
        return;
      }

      try {
        const res = await fetch("/data/team.json");
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data: TeamDataFile = await res.json();

        const students = data.students ?? {};
        const resolveMember = (ref: TeamMemberRef): Member | null => {
          const student = students[ref.studentId];
          if (!student) return null;
          return {
            name: student.name,
            designation: ref.designation,
            imagePath: ref.imagePath ?? student.imagePath,
            links: student.links,
          };
        };

        const resolvedTeams: YearTeam[] = data.teams.map((t) => ({
          year: t.year,
          departments: t.departments?.map((d) => ({
            name: d.name,
            gridCols: d.gridCols,
            members: d.members
              .map(resolveMember)
              .filter((m): m is Member => m !== null),
          })),
        }));

        if (!resolvedTeams.some((t) => t.year === "2023-2024")) {
          const ref2023 = data.previousConvenors?.find(
            (pc) => pc.designation === "2023-2024"
          );
          const studentId = ref2023?.studentId ?? "arpan-das";
          const student = students[studentId];
          if (student) {
            resolvedTeams.push({
              year: "2023-2024",
              departments: [
                {
                  name: "Team Leads",
                  members: [
                    {
                      name: student.name,
                      designation: "Convener",
                      imagePath: ref2023?.imagePath ?? student.imagePath,
                      links: student.links,
                    },
                  ],
                },
              ],
            });
          }
        }

        const visibleTeams = resolvedTeams.slice(0, 3);

        if (!isMounted) return;
        setTeams(visibleTeams);
        memoryTeamData = visibleTeams;

        // Collect first slide per year for fast reveal, and remaining URLs for deferred caching
        const firstSlideUrls: string[] = [];
        const remainingUrls: string[] = [];
        for (const t of visibleTeams) {
          let foundFirst = false;
          if (t.departments) {
            for (const d of t.departments) {
              for (const m of d.members) {
                if (m.imagePath) {
                  if (!foundFirst) {
                    firstSlideUrls.push(m.imagePath);
                    foundFirst = true;
                  } else {
                    remainingUrls.push(m.imagePath);
                  }
                }
              }
            }
          }
        }
        if (data.previousConvenors) {
          for (const pc of data.previousConvenors) {
            const imagePath = pc.imagePath ?? students[pc.studentId]?.imagePath;
            if (imagePath) remainingUrls.push(imagePath);
          }
        }

        // Preload only the first slide per year before revealing cards
        await cacheAndPreloadImages(firstSlideUrls);

        if (isMounted) {
          memoryPreloaded = true;
          setIsReady(true);
        }

        // Defer caching remaining slideshow images until near viewport or browser idle
        if (remainingUrls.length > 0 && isMounted) {
          const startDeferredCache = () => {
            if (isMounted) {
              void cacheAndPreloadImages(remainingUrls);
            }
          };

          if (sectionRef.current && "IntersectionObserver" in window) {
            observer = new IntersectionObserver(
              (entries) => {
                if (entries[0]?.isIntersecting) {
                  observer?.disconnect();
                  observer = null;
                  startDeferredCache();
                }
              },
              { rootMargin: "600px" }
            );
            observer.observe(sectionRef.current);
          } else {
            startDeferredCache();
          }
        }
      } catch (err) {
        console.error("Failed to load team data or cache images:", err);
        if (isMounted) {
          setIsReady(true);
        }
      }
    }

    loadTeamDataAndCache();

    return () => {
      isMounted = false;
      observer?.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="pb-14 md:pb-20 lg:min-h-screen lg:flex lg:flex-col lg:justify-center overflow-hidden"
      id="team"
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        className="px-5 pb-[30px] pt-[100px] text-center"
      >
        <h2 className="m-0 font-familjen font-normal text-[44px] leading-[48px] md:text-[72px] md:leading-[88px] tracking-[-4px] text-[#424347]">Meet the Team</h2>
        <p className="m-0 mt-[3px] font-inter font-normal text-[16px] leading-[22px] tracking-[-0.18px] text-[#666668] text-center">The people who bring it all together</p>
      </motion.div>

      <div
        ref={cardsRef}
        style={{ perspective: "1100px" }}
        className="flex flex-wrap justify-center gap-3 sm:gap-4 max-[700px]:gap-[10px] px-4 max-[700px]:px-[14px]"
      >
        {!isReady ? (
          // Elegant skeleton placeholders while preloading and caching images
          [0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="relative aspect-[.8] w-[min(350px,29vw)] max-[700px]:w-[45vw] overflow-hidden rounded-md bg-neutral-200 dark:bg-neutral-800 animate-pulse flex flex-col justify-end p-3.5"
            >
              <div className="h-3.5 w-16 rounded bg-neutral-300 dark:bg-neutral-700" />
            </div>
          ))
        ) : (
          // Render each corresponding year's team container slideshow
          teams.map((team) => {
            const slides = extractSlidesFromYear(team);
            return (
              <TeamSlideshowCard
                key={team.year}
                team={team}
                slides={slides}
                scrollYProgress={scrollYProgress}
              />
            );
          })
        )}
      </div>
    </section>
  );
}
