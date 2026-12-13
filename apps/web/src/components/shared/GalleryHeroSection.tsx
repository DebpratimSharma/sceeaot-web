"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import InfiniteGallery, { type ImageItem } from "@/components/ui/3d-gallery-photography";

export interface GalleryHeroSectionProps {
  /** Path to the JSON file in /public containing image URLs or { src, alt } objects */
  jsonPath: string;
  /** Centered hero heading */
  title: string;
  /** Centered hero subtitle */
  subtitle: string;
  /** Number of floating cards visible at once in the 3D scene */
  visibleCount?: number;
  /** Optional anchor id for the content section below */
  nextSectionId?: string;
}

export function GalleryHeroSection({
  jsonPath,
  title,
  subtitle,
  visibleCount = 10,
  nextSectionId,
}: GalleryHeroSectionProps) {
  const scrollSceneRef = useRef<HTMLElement>(null);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [absorptionProgress, setAbsorptionProgress] = useState(0);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const displayedProgressRef = useRef(0);
  const targetProgressRef = useRef(0);

  useEffect(() => {
    let isMounted = true;

    fetch(jsonPath)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!isMounted || !Array.isArray(data)) return;
        const validItems: ImageItem[] = [];
        for (const item of data) {
          if (typeof item === "string" && item.trim().length > 0) {
            validItems.push(item);
          } else if (
            item &&
            typeof item === "object" &&
            "src" in item &&
            typeof (item as { src: unknown }).src === "string" &&
            (item as { src: string }).src.trim().length > 0
          ) {
            const obj = item as { src: string; alt?: unknown };
            validItems.push({
              src: obj.src,
              alt: typeof obj.alt === "string" ? obj.alt : undefined,
            });
          }
        }
        setImages(validItems);
      })
      .catch((err) => {
        console.error(`[GalleryHeroSection] Failed to load gallery JSON (${jsonPath}):`, err);
        if (isMounted) setImages([]);
      });

    return () => {
      isMounted = false;
    };
  }, [jsonPath]);

  // Smooth scroll-driven absorptionProgress + Navbar dark-hero state sync
  useEffect(() => {
    let scrollFrame = 0;
    let animationFrame = 0;

    const animateProgress = () => {
      const current = displayedProgressRef.current;
      const target = targetProgressRef.current;
      const difference = target - current;

      if (Math.abs(difference) < 0.0001) {
        displayedProgressRef.current = target;
        setAbsorptionProgress(target);
        animationFrame = 0;
        return;
      }

      const next = current + difference * 0.075;
      displayedProgressRef.current = next;
      setAbsorptionProgress(next);
      animationFrame = requestAnimationFrame(animateProgress);
    };

    const updateProgress = () => {
      scrollFrame = 0;
      const scene = scrollSceneRef.current;
      if (!scene) return;

      const start = scene.offsetTop;
      const travel = Math.max(scene.offsetHeight - window.innerHeight, 1);
      targetProgressRef.current = Math.min(
        Math.max((window.scrollY - start) / travel, 0),
        1
      );

      if (!animationFrame) {
        animationFrame = requestAnimationFrame(animateProgress);
      }

      const rect = scene.getBoundingClientRect();
      setIsOffscreen((prev) => {
        const next = rect.bottom <= 0;
        return prev === next ? prev : next;
      });
      window.dispatchEvent(
        new CustomEvent("showreel-toggle", {
          detail: { active: rect.bottom > 96 },
        })
      );
    };

    const handleScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      if (animationFrame) cancelAnimationFrame(animationFrame);
      window.dispatchEvent(
        new CustomEvent("showreel-toggle", {
          detail: { active: false },
        })
      );
    };
  }, []);

  const handleScrollToContent = () => {
    if (!nextSectionId) return;
    const target = document.getElementById(nextSectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="gallery-hero"
      ref={scrollSceneRef}
      className="relative h-[400vh] w-full bg-black text-white"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#080808]">
        <div className="absolute inset-0 z-0 bg-black" />

        {/* Centered Title & Subtitle (brightens as cards absorb) */}
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 transition-opacity duration-75"
          style={{ opacity: 0.2 + absorptionProgress * 0.8 }}
        >
          <div className="flex max-w-[460px] flex-col items-center justify-center gap-3 text-center text-white">
          
            <h1 className="font-familjen font-normal text-[44px] leading-[48px] md:text-[72px] md:leading-[88px] tracking-[-2.5px] md:tracking-[-4px] text-white">
              {title}
            </h1>
            <p className="font-inter text-[15px] leading-[22px] md:text-[16px] tracking-[-0.18px] text-white/90">
              {subtitle}
            </p>
          </div>
        </div>

        {/* 3D Floating Cloth Gallery */}
        <InfiniteGallery
          images={images}
          speed={1}
          zSpacing={3}
          visibleCount={visibleCount}
          absorptionProgress={absorptionProgress}
          paused={isOffscreen}
          falloff={{ near: 0.8, far: 14 }}
          className="relative z-20 h-full w-full overflow-hidden"
        />

        {/* Subtle Bottom Scroll / Skip Controls */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-7 z-30 flex items-center justify-between px-7 md:px-12 lg:px-16 transition-opacity duration-300"
          style={{ opacity: Math.max(0, 1 - absorptionProgress * 3) }}
        >
          <div className="flex items-center gap-2 font-martian text-[11px] uppercase tracking-[0.16em] text-white/55">
            <span>Scroll to explore</span>
            <ArrowDown className="size-3.5 animate-bounce" />
          </div>

          {nextSectionId && (
            <button
              type="button"
              onClick={handleScrollToContent}
              className="pointer-events-auto rounded-full border border-white/20 bg-white/5 px-4 py-1.5 font-martian text-[11px] uppercase tracking-[0.16em] text-white/80 backdrop-blur-md transition-colors hover:border-white/45 hover:bg-white/10 cursor-pointer"
            >
              Skip
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
