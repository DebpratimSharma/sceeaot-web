import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Events | SCEE AOT",
  description:
    "Explore workshops, hackathons, ideathons, and flagship events organized by SCEE AOT - Students Chapter of Electrical Engineering at Academy of Technology.",
  alternates: {
    canonical: "https://sceeaot.vercel.app/events",
  },
};

export default function EventsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
