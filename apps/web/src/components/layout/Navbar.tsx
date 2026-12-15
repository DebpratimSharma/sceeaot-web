"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValueEvent } from "framer-motion";
import { ArrowRight, Images, Volume2, VolumeX } from "lucide-react";
import { homeAssets } from "@/components/home/content";

export interface NavbarProps {
  className?: string;
  menuOpen?: boolean;
  onMenuToggle?: () => void;
  muted?: boolean;
  onMuteToggle?: () => void;
}

export function Navbar({
  className = "",
  menuOpen: controlledMenuOpen,
  onMenuToggle,
  muted: controlledMuted,
  onMuteToggle,
}: NavbarProps) {
  const [internalMenuOpen, setInternalMenuOpen] = useState(false);
  const [internalMuted, setInternalMuted] = useState(false);
  const [isLightHeader, setIsLightHeader] = useState(false);
  const [isDarkOverride, setIsDarkOverride] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const isMenuOpen = controlledMenuOpen !== undefined ? controlledMenuOpen : internalMenuOpen;
  const isMuted = controlledMuted !== undefined ? controlledMuted : internalMuted;
  const effectiveIsLight = isLightHeader && !isDarkOverride;
  const useLightControls = effectiveIsLight || isMenuOpen;
  const hideNavbar = isFooterVisible && !isMenuOpen;

  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Synchronize logo vanishing with hero section elements
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.5,
    restSpeed: 0.5,
  });

  // Fades and slides out the logo as you scroll past hero start
  const logoOpacity = useTransform(smoothScrollY, [0, 180], [1, 0]);
  const logoY = useTransform(smoothScrollY, [0, 180], [0, -25]);
  const logoPointerEvents = useTransform(smoothScrollY, (v) => (v < 180 ? "auto" : "none"));

  // Track when the hero image fades out into the light section
  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextIsLight = latest > 140;
    setIsLightHeader((prev) => (prev === nextIsLight ? prev : nextIsLight));
  });

  // Listen for showreel video section activation to invert navbar colors to initial dark-hero style
  useEffect(() => {
    const handleShowreel = (e: Event) => {
      const custom = e as CustomEvent<{ active: boolean }>;
      setIsDarkOverride(Boolean(custom.detail?.active));
    };
    window.addEventListener("showreel-toggle", handleShowreel);
    return () => window.removeEventListener("showreel-toggle", handleShowreel);
  }, []);

  // Hydrate persisted mute state & listen for global mute state changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem("scee-site-muted");
      if (saved === "true") {
        setInternalMuted(true);
      }
    } catch {
      // Ignore storage access errors
    }

    const handleMuteChange = (e: Event) => {
      const custom = e as CustomEvent<{ muted: boolean }>;
      if (custom.detail && typeof custom.detail.muted === "boolean") {
        setInternalMuted(custom.detail.muted);
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "scee-site-muted" && e.newValue !== null) {
        setInternalMuted(e.newValue === "true");
      }
    };
    window.addEventListener("site-mute-change", handleMuteChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("site-mute-change", handleMuteChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    setIsLightHeader(window.scrollY > 140);
  }, []);

  // Slide navbar up and hide when the footer enters the viewport
  useEffect(() => {
    const footerEl =
      document.getElementById("site-footer") ?? document.querySelector("footer");
    if (!footerEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  const handleToggleMenu = () => {
    if (onMenuToggle) {
      onMenuToggle();
    } else {
      setInternalMenuOpen((prev) => !prev);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    if (onMuteToggle) {
      onMuteToggle();
    } else {
      setInternalMuted(nextMuted);
    }
    try {
      localStorage.setItem("scee-site-muted", String(nextMuted));
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(
      new CustomEvent("site-mute-change", {
        detail: { muted: nextMuted },
      })
    );
  };

  const closeMenu = () => {
    if (onMenuToggle && isMenuOpen) {
      onMenuToggle();
    } else {
      setInternalMenuOpen(false);
    }
  };

  // Close menu on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        isMenuOpen &&
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isMenuOpen) {
        closeMenu();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  // Prevent background scrolling when sidebar menu is open without modifying body overflow
  // (changing body overflow breaks position:sticky scroll sections and shifts scrollbar layout)
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleWheel = (e: WheelEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };

    const handleScrollKeys = (e: KeyboardEvent) => {
      const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
      if (!scrollKeys.includes(e.key)) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
    };

    window.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false, capture: true });
    window.addEventListener("keydown", handleScrollKeys, { capture: true });

    return () => {
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("touchmove", handleTouchMove, { capture: true });
      window.removeEventListener("keydown", handleScrollKeys, { capture: true });
    };
  }, [isMenuOpen]);

  // Smooth scroll handler for anchor links (falls back to home route from subpages)
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    closeMenu();
    if (href.startsWith("#")) {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      } else {
        e.preventDefault();
        window.location.assign(`/${href}`);
      }
    }
  };

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 left-0 right-0 z-50 pointer-events-none px-7 pt-7 pb-4 md:px-12 md:pt-8 lg:px-16 max-[700px]:p-[18px] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        hideNavbar ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
      } ${className}`}
    >
      <div className="relative flex items-center justify-between w-full">
        {/* Brand Logo - vanishes as hero elements fade out */}
        <motion.a
          className="brand pointer-events-auto"
          href="#top"
          onClick={(e) => handleNavClick(e, "#top")}
          aria-label="SCEE AOT home"
          style={{
            opacity: logoOpacity,
            y: logoY,
            pointerEvents: logoPointerEvents,
          }}
        >
          <img
            className="block h-7 md:h-8 w-auto transition-transform hover:scale-105"
            src={homeAssets.logo}
            alt="SCEE Logo"
          />
        </motion.a>

        {/* Permanent Action Controls (elevated above sidebar so they morph smoothly in place) */}
        <div
          className={`relative z-[80] flex items-center gap-2.5 ${
            hideNavbar ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          {/* Sound Toggle (Circular Icon Button) */}
          <button
            type="button"
            className={`size-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer ${useLightControls
              ? "bg-[#1c1d20]/10 text-[#1c1d20] border-transparent hover:bg-[#1c1d20]/20"
              : "bg-[#1c1d20]/80 border-white/20 text-white/90 hover:bg-black hover:border-white/40"
              }`}
            onClick={handleToggleMute}
            aria-label={isMuted ? "Unmute sound" : "Mute sound"}
          >
            {isMuted ? (
              <VolumeX className="size-4" strokeWidth={1.4} />
            ) : (
              <Volume2 className="size-4" strokeWidth={1.4} />
            )}
          </button>

          {/* WRITE TO US (Pill Button: white on dark hero, #1c1d20 on light background or open menu) */}
          <a
            href="mailto:sceeaot@gmail.com"
            className={`rounded-full font-inter font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-center px-4 md:px-5 py-2 transition-all duration-300 hover:scale-105 active:scale-95 shadow-sm inline-flex items-center justify-center ${useLightControls
              ? "bg-[#1c1d20] text-[#FFFFFF] hover:bg-black"
              : "bg-white text-[#1C1D20] hover:bg-white/90"
              }`}
          >
            WRITE TO US
          </a>

          {/* MENU (Morphs smoothly between = and ×) */}
          <button
            type="button"
            className={`rounded-full px-3.5 md:px-4 py-2 font-inter font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-center flex items-center justify-center gap-2 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer border ${useLightControls
              ? "text-[#1C1D20] border-[#1c1d20]/30 hover:bg-[#1c1d20]/5 hover:border-[#1c1d20]/60"
              : "text-white border-white/20 hover:bg-black hover:border-white/40"
              }`}
            onClick={handleToggleMenu}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Close Menu" : "Open Menu"}
          >
            <span>MENU</span>
            <span className="relative flex flex-col items-center justify-center w-3 h-3">
              <motion.span
                initial={false}
                animate={
                  isMenuOpen
                    ? { rotate: 45, y: 0 }
                    : { rotate: 0, y: -2.25 }
                }
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute h-[1px] w-full block rounded-full transition-colors duration-300 ${useLightControls ? "bg-[#1c1d20]" : "bg-white"
                  }`}
              />
              <motion.span
                initial={false}
                animate={
                  isMenuOpen
                    ? { rotate: -45, y: 0 }
                    : { rotate: 0, y: 2.25 }
                }
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute h-[1px] w-full block rounded-full transition-colors duration-300 ${useLightControls ? "bg-[#1c1d20]" : "bg-white"
                  }`}
              />
            </span>
          </button>
        </div>

        {/* Sidebar Navigation Drawer (Fullscreen on Mobile, Right Sidebar on Desktop) */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.aside
              key="menu-sidebar"
              ref={menuRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-2.5 md:left-auto md:top-3 md:right-3 md:bottom-3 z-[70] h-[calc(100dvh-1.25rem)] md:h-[calc(100dvh-1.5rem)] w-[calc(100%-1.25rem)] md:w-[384px] lg:w-[408px] bg-white text-[#1c1d20] shadow-2xl flex flex-col justify-between p-6 md:p-10 pointer-events-auto overflow-y-auto overflow-x-hidden border border-[var(--line)] rounded-2xl"
              aria-label="Navigation Menu"
            >
              {/* Spacer to preserve vertical balance under the elevated navbar controls */}
              <div className="h-9 shrink-0" aria-hidden="true" />

              {/* Navigation Links */}
              <nav className="my-auto py-8 sm:py-10 flex flex-col items-start w-full">
                <div className="flex flex-col w-full gap-2.5 sm:gap-3 group/links">
                  {[
                    { href: "#about", label: "About Us" },
                    { href: "/events", label: "Events" },
                    { href: "/team", label: "The Team" },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="group flex items-center justify-between w-full font-familjen font-normal text-[40px] leading-[48px] md:text-[56px] md:leading-[68px] tracking-[-0.6px] text-[#424347] transition-all duration-200 group-hover/links:opacity-40 hover:!opacity-100"
                    >
                      <span>{item.label}</span>
                      <ArrowRight
                        className="size-4 sm:size-5 text-[#1c1d20] opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 shrink-0"
                        strokeWidth={1.6}
                      />
                    </a>
                  ))}
                </div>

                {/* VIEW OUR GALLERY Pill Button */}
                <a
                  href="https://drive.google.com/drive/folders/1RawkgELoOl6BvUNoYWbLbEe-VXSc-NbU"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 sm:mt-6 inline-flex items-center gap-2.5 rounded-full border border-[#1c1d20]/35 hover:border-[#1c1d20] px-5 py-2.5 font-inter font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#424347] hover:bg-black/[0.04] active:scale-95 transition-all duration-200"
                >
                  <Images className="size-4 stroke-[1.6]" />
                  <span>VIEW OUR GALLERY</span>
                </a>
              </nav>

              {/* Bottom Info Section: Get In Touch & Social */}
              <div className="shrink-0 flex flex-col gap-5 pt-5">
                {/* GET IN TOUCH */}
                <div className="flex flex-col gap-2">
                  <span className="font-inter font-normal text-[12px] leading-[16px] tracking-normal text-[#9A9792]">
                    GET IN TOUCH
                  </span>
                  <div className="flex flex-col gap-1.5 font-inter font-normal text-[18px] leading-[28px] tracking-normal text-[#424347]">
                    <div className="flex items-center gap-2">
                      <span className="font-inter font-normal text-[12px] leading-[16px] tracking-normal text-[#9A9792] w-5">E:</span>
                      <a
                        href="mailto:sceeaot@gmail.com"
                        className="hover:text-black transition-colors"
                      >
                        sceeaot@gmail.com
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-inter font-normal text-[12px] leading-[16px] tracking-normal text-[#9A9792] w-5">W:</span>
                      <a
                        href="https://chat.whatsapp.com/DuI1NQ4y1hpGp33mL0lWp8?mode=ac_t"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-black transition-colors"
                      >
                        Join our WhatsApp Group
                      </a>
                    </div>
                  </div>
                </div>

                {/* SOCIAL */}
                <div className="flex flex-col gap-2">
                  <span className="font-inter font-normal text-[12px] leading-[16px] tracking-normal text-[#9A9792]">
                    SOCIAL
                  </span>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 font-inter font-normal text-[18px] leading-[28px] tracking-normal text-[#424347]">
                    <a
                      href="https://www.linkedin.com/company/iei-students-chapter-of-ee-academy-of-technology"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-black transition-colors"
                    >
                      LinkedIn
                    </a>
                    <a
                      href="https://www.facebook.com/profile.php?id=61552070552351"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-black transition-colors"
                    >
                      Facebook
                    </a>
                    <a
                      href="https://x.com/sceeaot"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-black transition-colors"
                    >
                      X (Twitter)
                    </a>
                    <a
                      href="https://instagram.com/sceeaot"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-black transition-colors"
                    >
                      Instagram
                    </a>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

export const Header = Navbar;
