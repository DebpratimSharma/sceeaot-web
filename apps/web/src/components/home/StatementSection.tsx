"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { AnimatedButton } from "./AnimatedButton";
import { useHeroScrollProgress } from "./HeroSection";
import { SectionDivider } from "./SectionDivider";

const STATEMENT_TEXT =
  "We are a community where people, ideas, and experiences come together to create something more.";
const STATEMENT_WORDS = STATEMENT_TEXT.split(" ");

interface RevealWordProps {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  rangeStart: number;
  rangeEnd: number;
}

function RevealWord({
  word,
  index,
  total,
  progress,
  rangeStart,
  rangeEnd,
}: RevealWordProps) {
  const step = (rangeEnd - rangeStart) / total;
  const start = rangeStart + index * step;
  const end = Math.min(rangeEnd, start + step * 1.8);
  const opacity = useTransform(progress, [start, end], [0.22, 1]);

  return (
    <motion.span style={{ opacity }} className="inline indent-0 will-change-[opacity]">
      {word}
    </motion.span>
  );
}

export function StatementSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const heroProgress = useHeroScrollProgress();
  const { scrollYProgress: fallbackProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "center center"],
  });

  const isInsideHero = heroProgress !== null;
  const progress = heroProgress ?? fallbackProgress;
  const textRangeStart = isInsideHero ? 0.42 : 0.05;
  const textRangeEnd = isInsideHero ? 0.88 : 0.85;
  const lineRange: [number, number] = isInsideHero ? [0.5, 0.9] : [0.1, 0.85];
  const rotateRange: [number, number] = isInsideHero ? [0.65, 0.92] : [0.25, 0.9];

  return (
    <section
      ref={sectionRef}
      className="flex h-full w-full flex-col justify-center overflow-hidden px-7 pt-20 pb-8 md:px-12 md:pt-24 md:pb-10 lg:px-16 lg:pt-28 lg:pb-12 max-[700px]:px-[18px] max-[700px]:pt-16 max-[700px]:pb-5 [@media(max-height:850px)]:pt-16 [@media(max-height:850px)]:pb-5 md:[@media(max-height:850px)]:pt-20 md:[@media(max-height:850px)]:pb-6 lg:[@media(max-height:850px)]:pt-20 lg:[@media(max-height:850px)]:pb-6 [@media(max-height:720px)]:pt-14 [@media(max-height:720px)]:pb-3 md:[@media(max-height:720px)]:pt-16 md:[@media(max-height:720px)]:pb-4 lg:[@media(max-height:720px)]:pt-16 lg:[@media(max-height:720px)]:pb-4 [@media(max-height:620px)]:pt-12 [@media(max-height:620px)]:pb-2 md:[@media(max-height:620px)]:pt-14 md:[@media(max-height:620px)]:pb-3 lg:[@media(max-height:620px)]:pt-14 lg:[@media(max-height:620px)]:pb-3 md:gap-24"
    >
      {/* Upper Horizontal Section */}
      <div className="flex w-full flex-col items-start justify-between gap-3 pt-2 md:flex-row md:gap-8 md:pt-4 [@media(max-height:850px)]:pt-0">
        {/* Left: About Label */}
        <div className="shrink-0 font-inter font-normal text-[14px] leading-[20px] md:pt-2.5 md:text-[16px] md:leading-[22px] tracking-[-0.18px] text-[#424347] [@media(max-height:850px)]:md:pt-1.5">
          ABOUT
        </div>

        {/* Right: Statement Heading with editorial first-line indent */}
        <div className="max-w-[1400px]">
          <h2 className="m-0 font-familjen font-normal text-[43.2px] leading-[1.02] tracking-[-0.045em] text-[#424347] md:text-[96px] md:leading-[86.4px] md:tracking-[-4.8px] md:indent-[clamp(72px,7.2vw,112px)] [@media(max-height:850px)]:md:text-[76.8px] [@media(max-height:850px)]:md:leading-[72px] [@media(max-height:720px)]:md:text-[57.6px] [@media(max-height:720px)]:md:leading-[55.2px] [@media(max-height:620px)]:md:text-[45.6px] [@media(max-height:620px)]:md:leading-[45.6px]">
            {STATEMENT_WORDS.map((word, index) => (
              <span key={`${word}-${index}`}>
                <RevealWord
                  word={word}
                  index={index}
                  total={STATEMENT_WORDS.length}
                  progress={progress}
                  rangeStart={textRangeStart}
                  rangeEnd={textRangeEnd}
                />
                {index < STATEMENT_WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </h2>
        </div>
      </div>

      {/* Animated Divider with Scroll-Rotating Plus Icon in the Middle */}
      <SectionDivider
        scrollProgress={progress}
        lineRange={lineRange}
        rotateRange={rotateRange}
        className="my-2.5 md:my-4 lg:my-5 [@media(max-height:850px)]:my-[7px] md:[@media(max-height:850px)]:my-2.5 [@media(max-height:720px)]:my-[5px] md:[@media(max-height:720px)]:my-1.5 [@media(max-height:620px)]:my-[3px]"
      />

      {/* Lower Horizontal Section: Left & Right */}
      <div className="grid grid-cols-1 items-start gap-6 pb-2 md:grid-cols-2 md:gap-12 md:pb-4 lg:gap-16 lg:pb-6 [@media(max-height:850px)]:gap-4 [@media(max-height:850px)]:pb-1 md:[@media(max-height:850px)]:gap-8 [@media(max-height:720px)]:gap-3 [@media(max-height:720px)]:pb-0 md:[@media(max-height:720px)]:gap-6">
        {/* Lower Left: Slogan */}
        <div>
          <p className="m-0 font-inter font-normal text-[16px] leading-[22px] tracking-[-0.18px] text-[#424347]">
            WE CONNECT. WE EXPLORE.
            <br />
            WE CREATE. WE GROW.
          </p>
        </div>

        {/* Lower Right: Description & Underlined View Events Link */}
        <div className="flex flex-col items-start md:pl-6 lg:pl-28 xl:pl-44 [@media(max-height:720px)]:md:pl-4 [@media(max-height:720px)]:lg:pl-16">
          <p className="m-0 max-w-[540px] font-inter font-normal text-[16px] leading-[22px] tracking-[-0.18px] text-[#424347]">
            Our mission is to make every initiative count, as a chance to learn something new, meet someone different, or experience something memorable.
          </p>

          <AnimatedButton
            theme="light"
            href="#events"
            className="mt-5 w-full max-w-[260px] pb-1.5 font-martian font-normal text-[14px] leading-[20px] tracking-[-0.16px] text-[#424347] [@media(max-height:850px)]:mt-3 [@media(max-height:720px)]:mt-2 [@media(max-height:620px)]:mt-1.5 [@media(max-height:720px)]:pb-1"
          >
            VIEW EVENTS
          </AnimatedButton>
        </div>
      </div>
    </section>
  );
}
