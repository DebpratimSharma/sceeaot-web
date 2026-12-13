"use client";

import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { useLenis } from "@/components/providers/SmoothScroll";
import { GalleryHeroSection } from "@/components/shared/GalleryHeroSection";

gsap.registerPlugin(Observer);

const SNAP_DURATION = 1.0;
const POST_SNAP_COOLDOWN_MS = 260;
const BOUNDARY_TOLERANCE_PX = 16;

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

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
}

interface ResolvedMember {
  id: string;
  name: string;
  designation: string;
  imagePath: string;
  linkedinUrl?: string;
}

interface YearCopy {
  line1: string;
  line2: string;
  description: string;
}

const YEAR_OPTIONS = ["2025-2026", "2024-2025", "2023-2024"] as const;

const YEAR_COPY: Record<string, YearCopy> = {
  "2025-2026": {
    line1: "The Next",
    line2: "Chapter",
    description:
      "The team that laid the foundation stone. Their enthusiasm, ideas, and efforts marked the beginning of a community that continues to grow.",
  },
  "2024-2025": {
    line1: "Building",
    line2: "Momentum",
    description:
      "Taking forward what was started, this team brought fresh perspectives, new initiatives, and greater opportunities for students to connect and collaborate.",
  },
  "2023-2024": {
    line1: "The",
    line2: "Originals",
    description:
      "The team that laid the foundation of SCEE. Their enthusiasm, ideas, and efforts marked the beginning of a community that continues to grow.",
  },
};

export default function TeamPage() {
  const [teamData, setTeamData] = useState<TeamDataFile | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("2025-2026");
  const [displayedYear, setDisplayedYear] = useState<string>("2025-2026");
  const [isFading, setIsFading] = useState(false);
  const [loading, setLoading] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const innerLenisRef = useRef<Lenis | null>(null);
  const outerLenis = useLenis();
  const isSnappingRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const safetyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetch("/data/team.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TeamDataFile | null) => {
        if (!isMounted || !data) return;
        setTeamData(data);
      })
      .catch((err) => {
        console.error("[TeamPage] Failed to load team data:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (selectedYear === displayedYear) return;

    setIsFading(true);
    const timer = setTimeout(() => {
      setDisplayedYear(selectedYear);
      if (innerLenisRef.current) {
        innerLenisRef.current.scrollTo(0, { immediate: true });
      } else if (rightScrollRef.current) {
        rightScrollRef.current.scrollTop = 0;
      }
      setIsFading(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [selectedYear, displayedYear]);

  // Smooth scroll inside the right-side panel on desktop, handing off to page scroll at top/bottom bounds
  useEffect(() => {
    const wrapper = rightScrollRef.current;
    if (!wrapper || loading) return;

    const content = wrapper.firstElementChild as HTMLElement | null;
    if (!content) return;

    const innerLenis = new Lenis({
      wrapper,
      content,
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1.1,
    });
    innerLenisRef.current = innerLenis;

    const updateInnerLenis = (time: number) => {
      innerLenis.raf(time * 1000);
    };
    gsap.ticker.add(updateInnerLenis);

    const handleWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      const canScroll = wrapper.scrollHeight > wrapper.clientHeight + 1;
      const atTop = wrapper.scrollTop <= 1;
      const atBottom =
        wrapper.scrollTop + wrapper.clientHeight >= wrapper.scrollHeight - 1;

      if (!canScroll || (e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
        e.preventDefault();
        e.stopPropagation();
        if (outerLenis) {
          const heroEl = document.getElementById("gallery-hero");
          const teamEl = sectionRef.current;
          if (heroEl && teamEl && e.deltaY < 0 && atTop) {
            const heroEnd = heroEl.offsetTop + heroEl.offsetHeight - window.innerHeight;
            const teamTop = teamEl.offsetTop;
            if (
              outerLenis.scroll <= teamTop + BOUNDARY_TOLERANCE_PX &&
              outerLenis.scroll > heroEnd + BOUNDARY_TOLERANCE_PX
            ) {
              if (!isSnappingRef.current && performance.now() >= cooldownUntilRef.current) {
                isSnappingRef.current = true;
                outerLenis.scrollTo(heroEnd, {
                  duration: SNAP_DURATION,
                  lock: true,
                  easing: easeOutQuart,
                  onComplete: () => {
                    isSnappingRef.current = false;
                    cooldownUntilRef.current = performance.now() + POST_SNAP_COOLDOWN_MS;
                  },
                });
              }
              return;
            }
          }
          outerLenis.scrollTo(outerLenis.targetScroll + e.deltaY);
        } else {
          window.scrollBy({ top: e.deltaY, behavior: "auto" });
        }
      }
    };

    wrapper.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: false,
    });

    return () => {
      wrapper.removeEventListener("wheel", handleWheel, { capture: true });
      gsap.ticker.remove(updateInnerLenis);
      innerLenis.destroy();
      innerLenisRef.current = null;
    };
  }, [loading, outerLenis]);

  useEffect(() => {
    innerLenisRef.current?.resize();
  }, [displayedYear, loading]);

  // Sticky full-height snap between 3D gallery hero and #team-directory on desktop
  useEffect(() => {
    if (!outerLenis) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;

    const getBoundaries = () => {
      const heroEl = document.getElementById("gallery-hero");
      const teamEl = sectionRef.current;
      if (!heroEl || !teamEl) return null;

      const vh = window.innerHeight;
      const heroEnd = heroEl.offsetTop + heroEl.offsetHeight - vh;
      const teamTop = teamEl.offsetTop;
      return { heroEnd, teamTop };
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
      safetyTimerRef.current = window.setTimeout(
        finishSnap,
        SNAP_DURATION * 1000 + 300
      );

      outerLenis.scrollTo(targetY, {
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
      onDown: (self) => {
        if (!desktopQuery.matches) return;
        const wrapper = rightScrollRef.current;
        if (
          wrapper &&
          wrapper.contains(self.event?.target as Node) &&
          wrapper.scrollTop + wrapper.clientHeight < wrapper.scrollHeight - 1
        ) {
          return;
        }
        const bounds = getBoundaries();
        if (!bounds) return;

        const y = outerLenis.scroll;
        const { heroEnd, teamTop } = bounds;

        if (
          y >= heroEnd - BOUNDARY_TOLERANCE_PX &&
          y < teamTop - BOUNDARY_TOLERANCE_PX
        ) {
          snapTo(teamTop);
        }
      },
      onUp: (self) => {
        if (!desktopQuery.matches) return;
        const wrapper = rightScrollRef.current;
        if (
          wrapper &&
          wrapper.contains(self.event?.target as Node) &&
          wrapper.scrollTop > 1
        ) {
          return;
        }
        const bounds = getBoundaries();
        if (!bounds) return;

        const y = outerLenis.scroll;
        const { heroEnd, teamTop } = bounds;

        if (
          y <= teamTop + BOUNDARY_TOLERANCE_PX &&
          y > heroEnd + BOUNDARY_TOLERANCE_PX
        ) {
          snapTo(heroEnd);
        }
      },
    });

    return () => {
      clearSafetyTimer();
      isSnappingRef.current = false;
      observer.kill();
    };
  }, [outerLenis]);

  const handleSelectYear = (year: string) => {
    if (year === selectedYear) return;
    setSelectedYear(year);
  };

  const activeCopy = YEAR_COPY[displayedYear] ?? YEAR_COPY["2025-2026"];
  const members: ResolvedMember[] = [];

  if (teamData?.students) {
    if (displayedYear === "2023-2024") {
      const arpan = teamData.students["arpan-das"];
      if (arpan) {
        const linkedinUrl = arpan.links?.find((link) =>
          link.toLowerCase().includes("linkedin")
        );
        members.push({
          id: "2023-2024-arpan-das",
          name: arpan.name,
          designation: "Convener",
          imagePath: arpan.imagePath,
          linkedinUrl,
        });
      }
    } else {
      const activeTeam = teamData.teams?.find((t) => t.year === displayedYear);
      if (activeTeam?.departments) {
        for (const dept of activeTeam.departments) {
          for (const memberRef of dept.members) {
            const student = teamData.students[memberRef.studentId];
            const linkedinUrl = student?.links?.find((link) =>
              link.toLowerCase().includes("linkedin")
            );
            const normalizedRole = memberRef.designation.trim().toLowerCase();
            const isExecutive =
              normalizedRole === "convener" || normalizedRole === "treasurer";
            const displayDesignation =
              isExecutive || dept.name === "Team Leads"
                ? memberRef.designation
                : `${dept.name} ${memberRef.designation}`;
            members.push({
              id: `${dept.name}-${memberRef.studentId}`,
              name: student?.name ?? memberRef.studentId,
              designation: displayDesignation,
              imagePath: memberRef.imagePath || student?.imagePath || "",
              linkedinUrl,
            });
          }
        }
      }
    }
  }

  return (
    <main className="site-shell min-h-screen bg-[#f0efed] text-[#424347] overflow-x-clip">
      <GalleryHeroSection
        jsonPath="/data/teams-gallery.json"
        title="Meet the Team"
        subtitle="The student leaders, builders, and organizers driving SCEE AOT forward."
        nextSectionId="team-directory"
      />

      <section
        ref={sectionRef}
        id="team-directory"
        className="mx-auto w-full max-w-[1440px] px-6 py-0 md:px-10 lg:h-[100svh] lg:overflow-hidden lg:px-12"
      >
        <div className="flex flex-col gap-10 lg:h-full lg:flex-row lg:items-start lg:gap-12 xl:gap-16">
          {/* Left Side: Fixed Heading, Description & Year Navigation */}
          <aside className="w-full shrink-0 pt-16 md:pt-20 lg:w-[320px] lg:pt-24 xl:w-[360px]">
            <div
              className={`transition-opacity duration-200 ease-out ${
                isFading ? "opacity-0" : "opacity-100"
              }`}
            >
              <h2 className="font-familjen font-normal text-[48px] leading-[46px] md:text-[64px] md:leading-[60px] tracking-[-2.5px] md:tracking-[-3.2px] text-[#424347]">
                {activeCopy.line1}
                <br />
                {activeCopy.line2}
              </h2>

              <p className="mt-4 max-w-[300px] font-inter font-normal text-[14px] leading-[20px] tracking-[-0.14px] text-[#666668]">
                {activeCopy.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              {YEAR_OPTIONS.map((year) => {
                const isActive = year === selectedYear;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => handleSelectYear(year)}
                    className={`rounded-full px-4 py-1.5 font-inter text-[13px] leading-[18px] tracking-[-0.14px] transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? "bg-[#1c1d20] text-white border border-[#1c1d20]"
                        : "border border-[#424347]/50 bg-transparent text-[#424347] hover:border-[#1c1d20] hover:text-[#1c1d20]"
                    }`}
                  >
                    {year}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Side: Independently Scrollable 4-Column Portrait Grid */}
          <div
            ref={rightScrollRef}
            data-lenis-prevent
            className="min-w-0 flex-1 lg:h-full lg:overflow-y-auto [transform:translateZ(0)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-24"
          >
            {loading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[0.82] rounded-lg bg-[#e3e0dc] animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div
                className={`grid w-full grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 transition-opacity duration-200 ease-out ${
                  isFading ? "opacity-0" : "opacity-100"
                }`}
              >
                {members.map((member, index) => (
                  <article
                    key={`${member.id}-${index}`}
                    className="relative aspect-[0.82] w-full overflow-hidden rounded-lg bg-[#d7d4d0]"
                  >
                    {member.imagePath ? (
                      <img
                        src={member.imagePath}
                        alt={member.name}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center font-familjen text-2xl text-[#666668]">
                        {member.name.charAt(0)}
                      </div>
                    )}

                    {/* Bottom Gradient Overlay */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                    />

                    {/* Bottom Content: Name + Designation (Left) & LinkedIn (Right) */}
                    <div className="absolute inset-x-3.5 bottom-3.5 z-10 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-inter font-medium text-[15px] leading-[19px] tracking-[-0.18px] text-white">
                          {member.name}
                        </h3>
                        <p className="mt-0.5 truncate font-inter font-normal text-[11px] leading-[15px] text-white/75">
                          {member.designation}
                        </p>
                      </div>

                      {member.linkedinUrl && (
                        <a
                          href={member.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${member.name} LinkedIn`}
                          className="shrink-0 hover:scale-110 transition-all duration-200 ease-in-out"
                        >
                          <img
                            src="/images/LinkedIn Link.svg"
                            alt=""
                            className="size-7"
                          />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
