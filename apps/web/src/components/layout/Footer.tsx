"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "The Team", href: "/team" },
] as const;

const socialLinks = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/iei-students-chapter-of-ee-academy-of-technology",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61552070552351",
  },
  {
    label: "X (Twitter)",
    href: "https://x.com/sceeaot",
  },
  {
    label: "Instagram",
    href: "https://instagram.com/sceeaot",
  },
] as const;

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const footerEl = footerRef.current;
    const videoEl = videoRef.current;
    if (!footerEl || !videoEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          videoEl.play().catch(() => {});
        } else {
          videoEl.pause();
        }
      },
      { rootMargin: "200px 0px" }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      className="relative min-h-screen md:h-screen w-full overflow-hidden bg-black text-white [contain:layout_style]"
    >
      {/* Background Video */}
      <video
        ref={videoRef}
        loop
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom transform-gpu"
      >
        <source src="/videos/footer-bg.webm" type="video/webm" />
      </video>

      {/* Foreground Content (no z-index so mix-blend-mode: overlay blends with the video) */}
      <div className="relative flex min-h-screen md:h-full w-full flex-col justify-between px-6 pt-10 pb-6 sm:px-8 md:px-10 md:pt-12 md:pb-7">
        {/* Top Row: Brand Info & Navigation Columns */}
        <div className="flex flex-col justify-between gap-12 md:flex-row md:items-start">
          {/* Left: Logo & Chapter Name */}
          <div className="flex flex-col items-start">
            <Link
              href="/"
              aria-label="SCEE AOT home"
              className="inline-block transition-transform duration-200 hover:scale-105"
            >
              <img
                src="/scee_logo.png"
                alt="SCEE Logo"
                className="block h-8 w-auto md:h-9"
              />
            </Link>
            <p className="mt-4 max-w-[380px] font-familjen text-[15px] leading-[1.45] tracking-[-0.01em] text-white/40 sm:text-[16px]">
              IEI Students&apos; Chapter of Electrical Engineering,
              <br />
              Academy of Technology
            </p>
          </div>

          {/* Right: Quick Links, Get In Touch & Social */}
          <div className="flex flex-col gap-10 font-inter sm:flex-row sm:gap-16 lg:gap-24">
            {/* Quick Links */}
            <div className="flex flex-col">
              <span className="mb-3 font-inter text-[11px] font-normal uppercase tracking-[0.06em] text-white/40">
                QUICK LINKS
              </span>
              <nav aria-label="Footer Quick Links" className="flex flex-col gap-1.5">
                {quickLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="font-inter text-[15px] leading-[22px] text-white/85 transition-colors duration-200 hover:text-white sm:text-[16px]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Get In Touch & Social */}
            <div className="flex flex-col gap-8">
              <div className="flex flex-col">
                <span className="mb-3 font-inter text-[11px] font-normal uppercase tracking-[0.06em] text-white/40">
                  GET IN TOUCH
                </span>
                <div className="flex flex-col gap-1.5 font-inter text-[15px] leading-[22px] text-white/85 sm:text-[16px]">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-[12px] text-white/40">E:</span>
                    <a
                      href="mailto:sceeaot@gmail.com"
                      className="transition-colors duration-200 hover:text-white"
                    >
                      sceeaot@gmail.com
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-[12px] text-white/40">W:</span>
                    <a
                      href="https://chat.whatsapp.com/DuI1NQ4y1hpGp33mL0lWp8?mode=ac_t"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors duration-200 hover:text-white"
                    >
                      Join our WhatsApp Group
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="mb-3 font-inter text-[11px] font-normal uppercase tracking-[0.06em] text-white/40">
                  SOCIAL
                </span>
                <div className="grid grid-cols-2 gap-x-10 gap-y-1.5 font-inter text-[15px] leading-[22px] text-white/85 sm:text-[16px]">
                  {socialLinks.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors duration-200 hover:text-white"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Display Wordmark & Credits */}
        <div className="mt-16 flex w-full flex-col gap-4 md:mt-20 md:gap-5">
          <svg
            viewBox="0 0 1360 199.5546875"
            aria-hidden="true"
            className="block h-auto w-full select-none pointer-events-none transform-gpu"
            style={{
              opacity: 1,
              mixBlendMode: "overlay",
              transform: "translateZ(0)",
            }}
          >
            <text
              x="-18"
              y="189"
              textAnchor="start"
              textLength="1382"
              lengthAdjust="spacingAndGlyphs"
              fill="#FFFFFF"
              style={{
                fontFamily: 'var(--font-familjen), "Familjen Grotesk", sans-serif',
                fontSize: "250px",
                fontWeight: 400,
                letterSpacing: "-0.04em",
              }}
            >
              IEI SCEE AOT
            </text>
          </svg>

          <div className="flex flex-col items-center justify-between gap-2 text-center font-inter text-[11px] font-normal uppercase tracking-[0.04em] text-white/85 sm:flex-row sm:text-[12px]">
            <span>DESIGNED BY ABHINANDAN</span>
            <span>@SCEEAOT</span>
            <span>DEVELOPED BY DEBPRATIM</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
