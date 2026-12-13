"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Calendar, Users } from "lucide-react";
import { GalleryHeroSection } from "@/components/shared/GalleryHeroSection";

interface EventItem {
  id: string;
  title: string;
  imageSrc: string;
  status: string;
  date?: string;
  mode?: string;
  fees?: string;
  teamSize?: string;
  description: string;
  registrationLink?: string;
  detailsLink?: string;
}

interface PublicEventsData {
  ongoingEvents: EventItem[];
  pastEvents: EventItem[];
}

function EventGridCard({ event }: { event: EventItem }) {
  const isOpen = event.status?.toLowerCase() === "open";
  const primaryHref = event.registrationLink || event.detailsLink;
  const primaryLabel =
    isOpen && event.registrationLink
      ? "Register Now"
      : event.detailsLink
        ? "Explore Event"
        : "View Details";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white transition-shadow duration-300 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#e5e2dd]">
        {event.imageSrc && (
          <img
            src={event.imageSrc}
            alt={event.title}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span
          className={`absolute top-3.5 right-3.5 rounded-full px-3 py-1 font-martian text-[10px] uppercase tracking-[0.16em] backdrop-blur-md ${
            isOpen
              ? "bg-emerald-500/90 text-white"
              : "bg-[#1c1d20]/80 text-white/90"
          }`}
        >
          {event.status}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <h3 className="font-familjen font-normal text-[28px] leading-[32px] tracking-[-0.8px] text-[#1c1d20]">
            {event.title}
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-inter text-[12px] text-[#666668]">
            {event.date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                {event.date}
              </span>
            )}
            {event.teamSize && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" />
                {event.teamSize}
              </span>
            )}
            {event.mode && (
              <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5 font-martian text-[10px] uppercase tracking-[0.12em]">
                {event.mode}
              </span>
            )}
          </div>

          <p className="mt-4 line-clamp-3 font-inter text-[14px] leading-[22px] text-[#666668]">
            {event.description}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--line)]/60">
          {primaryHref && (
            <a
              href={primaryHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1d20] px-4 py-2 font-martian text-[11px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-black"
            >
              <span>{primaryLabel}</span>
              <ArrowUpRight className="size-3.5" />
            </a>
          )}
          {event.detailsLink && event.registrationLink && (
            <a
              href={event.detailsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 font-martian text-[11px] uppercase tracking-[0.14em] text-[#424347] transition-colors hover:border-[#1c1d20] hover:text-[#1c1d20]"
            >
              <span>Guide</span>
              <ArrowUpRight className="size-3.5" />
            </a>
          )}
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

  return (
    <main className="site-shell min-h-screen bg-[#f0efed] text-[#424347] overflow-x-clip">
      <GalleryHeroSection
        jsonPath="/data/events-gallery.json"
        title="Discover Our Events"
        subtitle="Workshops, hackathons, ideathons, and experiences built for curiosity."
        nextSectionId="events-archive"
      />

      <section
        id="events-archive"
        className="mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-28 lg:px-16"
      >
        <div className="border-b border-[var(--line)] pb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-martian text-[12px] uppercase tracking-[0.14em] text-[#666668] transition-colors hover:text-[#1c1d20]"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Home</span>
          </Link>
          <h2 className="mt-4 font-familjen font-normal text-[40px] leading-[44px] md:text-[64px] md:leading-[68px] tracking-[-2.5px] md:tracking-[-3.5px] text-[#424347]">
            Events &amp; Workshops
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 pt-12 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[16/14] rounded-2xl bg-[#e3e0dc] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-14 flex flex-col gap-16">
            {eventsData.ongoingEvents.length > 0 && (
              <div>
                <div className="mb-6 flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <h3 className="font-familjen font-normal text-[28px] md:text-[36px] tracking-[-1.2px] text-[#424347]">
                    Ongoing &amp; Upcoming
                  </h3>
                  <span className="font-martian text-[11px] uppercase tracking-[0.16em] text-[#666668]">
                    {eventsData.ongoingEvents.length} Active
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {eventsData.ongoingEvents.map((event) => (
                    <EventGridCard key={event.id} event={event} />
                  ))}
                </div>
              </div>
            )}

            {eventsData.pastEvents.length > 0 && (
              <div>
                <div className="mb-6 flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <h3 className="font-familjen font-normal text-[28px] md:text-[36px] tracking-[-1.2px] text-[#424347]">
                    Past Events
                  </h3>
                  <span className="font-martian text-[11px] uppercase tracking-[0.16em] text-[#666668]">
                    {eventsData.pastEvents.length} Archived
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {eventsData.pastEvents.map((event) => (
                    <EventGridCard key={event.id} event={event} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
