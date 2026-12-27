"use client";

import React from "react";

export interface WahbBackdropProps {
  mode?: "pods" | "news";
  cardIndex?: number;
  isPlaying?: boolean;
}

const MOBILE_REPEAT_CYCLES = [0, 1, 2] as const;

/**
 * 1. WAHB — "Broadcast Studio & Morning Editorial Press" on SalehSpace Sunlit Teal
 * Rich 4-layer engraved tapestry built exclusively from Wahb's world:
 *  - Layer 1: Broadcast Studio (Condenser Microphone on boom arm, radiating acoustic arcs, Studio Headphones)
 *  - Layer 2: Morning Editorial Press (Folded Broadsheet Spread, 3->1 Wire Convergence, Bookmark Ribbon & Vertical Flip-Deck Stack)
 *  - Layer 3: Karaoke Cadence & Segmented Chapter Horizon (CH 01 / 02 / 03 gliding with cardIndex)
 *  - Layer 4: Mode-Reactive Atmosphere (Pods: audio-scene-v1 ribbons + studio glow | News: broadsheet press emphasis)
 *
 * Responsive Architecture:
 *  - Mobile (priority, < md): Dedicated portrait 420×860 composition with zero horizontal cropping,
 *    stacked across 3 vertical cycles so all motifs stay visible from first fold down the entire page.
 *  - Desktop (>= md): Full-bleed 1440×560 hero composition + soft lower-page continuation band.
 */
export function WahbNewsprintBackdrop({
  mode = "pods",
  cardIndex = 0,
  isPlaying = true,
}: WahbBackdropProps) {
  const isNews = mode === "news";
  const clampedIdx = ((cardIndex % 3) + 3) % 3;

  // Desktop gliding chapter illumination window across 3 episode chapters
  const activeChapterRects = [
    { x: 256, w: 216, label: "CH 01 · ٠٨:٣٢" },
    { x: 612, w: 236, label: "CH 02 · ١١:٢٤" },
    { x: 984, w: 216, label: "CH 03 · ٠٩:٤٨" },
  ];
  const activeSlice = activeChapterRects[clampedIdx] ?? activeChapterRects[0];
  const notchOffsetY = clampedIdx * 52;

  // Mobile portrait gliding chapter window scaled cleanly inside 0..420
  const mobileChapterRects = [
    { x: 34, w: 108, label: "CH 01 · ٠٨:٣٢" },
    { x: 156, w: 108, label: "CH 02 · ١١:٢٤" },
    { x: 278, w: 108, label: "CH 03 · ٠٩:٤٨" },
  ];
  const activeMobileSlice = mobileChapterRects[clampedIdx] ?? mobileChapterRects[0];
  const mobileNotchOffsetY = clampedIdx * 42;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Crisp broadsheet vertical column hairlines spanning east to west */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: isNews ? 1 : 0.72,
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(253, 244, 227, 0.044) 0px, rgba(253, 244, 227, 0.044) 1px, transparent 1px, transparent 112px)",
        }}
      />

      {/* Ambient radial light tuned to Wahb Press Red & Warm Newsprint */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: isNews ? 0.55 : 1,
          backgroundImage:
            "radial-gradient(circle 560px at 82% 24%, rgba(230, 57, 70, 0.17), transparent 68%), radial-gradient(circle 500px at 14% 22%, rgba(253, 244, 227, 0.08), transparent 70%)",
        }}
      />

      {/* Slow-drifting translucent AudioScene ribbon bands (Pods mode, zero bounce, 22-26s) */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          isNews ? "opacity-0" : "opacity-100"
        }`}
      >
        <div
          className={`wahb-ribbon-a absolute -top-10 -right-[8%] h-[168px] w-[72%] md:w-[56%] rounded-full ${
            !isPlaying ? "wahb-ribbon-paused" : ""
          }`}
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(230, 57, 70, 0.11) 35%, rgba(253, 244, 227, 0.06) 72%, transparent 100%)",
          }}
        />
        <div
          className={`wahb-ribbon-b absolute top-[350px] -left-[10%] h-[142px] w-[70%] md:w-[52%] rounded-full ${
            !isPlaying ? "wahb-ribbon-paused" : ""
          }`}
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(253, 244, 227, 0.07) 40%, rgba(230, 57, 70, 0.08) 76%, transparent 100%)",
          }}
        />
      </div>

      {/* ── MOBILE PORTRAIT REPEATING TAPESTRY (< md, ZERO CROPPING, FULL-PAGE DEPTH) ── */}
      <div className="block md:hidden absolute inset-0 flex flex-col overflow-hidden">
        {MOBILE_REPEAT_CYCLES.map((cycle) => {
          const swap = cycle % 2 === 1;
          return (
            <svg
              key={`wahb-mob-${cycle}`}
              className="w-full h-[860px] shrink-0"
              viewBox="0 0 420 860"
              fill="none"
              preserveAspectRatio="xMidYMin meet"
            >
              {/* Left & Right Vertical Flip-Deck Folio Rails + Live 3-Step Press Red Registration Track */}
              <g opacity="0.24">
                <path d="M 14 28 V 832" stroke="#FDF4E3" strokeWidth="1" />
                <path d="M 9 28 H 19 M 9 832 H 19" stroke="#FDF4E3" strokeWidth="1" />
                <path d="M 406 28 V 832" stroke="#FDF4E3" strokeWidth="1" />
                <path d="M 401 28 H 411 M 401 832 H 411" stroke="#FDF4E3" strokeWidth="1" />
              </g>
              <g opacity="0.65">
                {[0, 1, 2].map((step) => (
                  <React.Fragment key={`mstep-${step}`}>
                    <line x1="14" y1={342 + step * 42} x2="14" y2={370 + step * 42} stroke="#FDF4E3" strokeWidth="1.6" strokeOpacity="0.24" strokeLinecap="round" />
                    <line x1="406" y1={342 + step * 42} x2="406" y2={370 + step * 42} stroke="#FDF4E3" strokeWidth="1.6" strokeOpacity="0.24" strokeLinecap="round" />
                  </React.Fragment>
                ))}
                <g
                  style={{
                    transform: `translateY(${mobileNotchOffsetY}px)`,
                    transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <line x1="14" y1="342" x2="14" y2="370" stroke="#E63946" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="8" y1="356" x2="12" y2="356" stroke="#FDF4E3" strokeWidth="1.1" />
                  <line x1="406" y1="342" x2="406" y2="370" stroke="#E63946" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="408" y1="356" x2="412" y2="356" stroke="#FDF4E3" strokeWidth="1.1" />
                </g>
              </g>

              {/* UPPER BAND: Condenser Broadcast Microphone (left/right alternating) & Folded Broadsheet Spread */}
              <g
                transform={swap ? "translate(232 24)" : "translate(24 24)"}
                className="transition-opacity duration-500"
                style={{ opacity: isNews ? 0.24 : 0.36 }}
              >
                {/* Articulated studio boom arm */}
                <path d="M 10 18 L 56 54 L 74 54 L 74 78" stroke="#FDF4E3" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="56" cy="54" r="3.2" stroke="#E63946" strokeWidth="1.2" />
                {/* Condenser capsule */}
                <rect x="60" y="84" width="28" height="50" rx="14" stroke="#FDF4E3" strokeWidth="1.4" fill="#FDF4E3" fillOpacity="0.06" />
                <line x1="65" y1="98" x2="83" y2="98" stroke="#FDF4E3" strokeWidth="0.95" strokeOpacity="0.7" />
                <line x1="64" y1="106" x2="84" y2="106" stroke="#E63946" strokeWidth="1.15" />
                <line x1="65" y1="114" x2="83" y2="114" stroke="#FDF4E3" strokeWidth="0.95" strokeOpacity="0.7" />
                <line x1="67" y1="122" x2="81" y2="122" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.55" />
                {/* Shock mount & stem */}
                <path d="M 52 114 V 126 C 52 140, 61 148, 74 148 C 87 148, 96 140, 96 126 V 114" stroke="#FDF4E3" strokeWidth="1.25" strokeLinecap="round" />
                <line x1="74" y1="148" x2="74" y2="166" stroke="#FDF4E3" strokeWidth="1.25" />
                <line x1="58" y1="166" x2="90" y2="166" stroke="#E63946" strokeWidth="1.4" strokeLinecap="round" />
                {/* Radiating acoustic arcs */}
                <path d="M 106 90 A 36 36 0 0 1 106 126" stroke="#E63946" strokeWidth="1.35" strokeLinecap="round" />
                <path d="M 120 78 A 52 52 0 0 1 120 138" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="5 5" strokeLinecap="round" />
                <path d="M 136 64 A 70 70 0 0 1 136 152" stroke="#FDF4E3" strokeWidth="0.95" strokeDasharray="3 6" strokeOpacity="0.75" strokeLinecap="round" />
                <text x="36" y="186" fill="#FDF4E3" fontSize="9" fontFamily="monospace" letterSpacing="1.1">
                  PODS · STUDIO
                </text>
              </g>

              {/* Folded Broadsheet Newspaper Spread + 3->1 Wire Convergence */}
              <g
                transform={swap ? "translate(34 46)" : "translate(282 46)"}
                className="transition-opacity duration-500"
                style={{ opacity: isNews ? 0.4 : 0.28 }}
              >
                <rect x="8" y="7" width="84" height="100" rx="4" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.7" />
                <rect x="0" y="0" width="84" height="100" rx="4" stroke="#FDF4E3" strokeWidth="1.35" fill="#FDF4E3" fillOpacity="0.05" />
                <rect x="10" y="10" width="38" height="5.5" rx="1.5" fill="#E63946" fillOpacity="0.78" />
                <line x1="54" y1="13" x2="74" y2="13" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.7" />
                <line x1="10" y1="22" x2="74" y2="22" stroke="#FDF4E3" strokeWidth="1.05" />
                <line x1="10" y1="33" x2="68" y2="33" stroke="#FDF4E3" strokeWidth="2" strokeLinecap="round" />
                <line x1="10" y1="42" x2="54" y2="42" stroke="#FDF4E3" strokeWidth="2" strokeLinecap="round" />
                <rect x="10" y="52" width="28" height="20" rx="2" stroke="#E63946" strokeWidth="1.05" />
                <line x1="45" y1="54" x2="74" y2="54" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
                <line x1="45" y1="62" x2="70" y2="62" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
                <line x1="45" y1="70" x2="74" y2="70" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
                <line x1="10" y1="84" x2="74" y2="84" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.65" />
                <line x1="10" y1="91" x2="58" y2="91" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.65" />
                {/* 3->1 wire threads */}
                <path d="M 86 24 C 102 24, 108 50, 128 50" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="3 4" />
                <path d="M 86 50 L 128 50" stroke="#E63946" strokeWidth="1.15" />
                <path d="M 86 76 C 102 76, 108 50, 128 50" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="3 4" />
                <text x="6" y="120" fill="#FDF4E3" fontSize="9" fontFamily="monospace" letterSpacing="1.1">
                  NEWS · 3→1
                </text>
              </g>

              {/* MID BAND: 5-Line Karaoke Cadence & Gliding Press Red Chapter Horizon (full width 34..386) */}
              <g>
                <g opacity="0.11" stroke="#FDF4E3" strokeWidth="1.05" strokeLinecap="round">
                  <line x1="34" y1="352" x2="140" y2="352" />
                  <line x1="160" y1="352" x2="292" y2="352" />
                  <line x1="312" y1="352" x2="386" y2="352" />
                </g>
                <g opacity="0.18" stroke="#FDF4E3" strokeWidth="1.15" strokeLinecap="round">
                  <line x1="34" y1="378" x2="188" y2="378" />
                  <line x1="210" y1="378" x2="386" y2="378" />
                </g>
                {/* Active chapter horizon */}
                <g opacity="0.25" stroke="#FDF4E3" strokeWidth="1.25" strokeLinecap="round">
                  <line x1="34" y1="404" x2="142" y2="404" />
                  <line x1="156" y1="404" x2="264" y2="404" />
                  <line x1="278" y1="404" x2="386" y2="404" />
                </g>
                {[34, 142, 156, 264, 278, 386].map((x) => (
                  <line key={`mtk-${x}`} x1={x} y1="398" x2={x} y2="410" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.28" />
                ))}
                <g
                  style={{
                    transform: `translateX(${activeMobileSlice.x}px)`,
                    transition: "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <line x1="0" y1="404" x2={activeMobileSlice.w} y2="404" stroke="#E63946" strokeWidth="2.6" strokeOpacity="0.7" strokeLinecap="round" />
                  <line x1="0" y1="395" x2="0" y2="413" stroke="#E63946" strokeWidth="1.4" strokeOpacity="0.75" />
                  <line x1={activeMobileSlice.w} y1="395" x2={activeMobileSlice.w} y2="413" stroke="#E63946" strokeWidth="1.4" strokeOpacity="0.75" />
                  <text x="8" y="393" fill="#FDF4E3" fontSize="8.8" fontFamily="monospace" letterSpacing="0.9" opacity="0.58">
                    {activeMobileSlice.label}
                  </text>
                </g>
                <g opacity="0.18" stroke="#FDF4E3" strokeWidth="1.15" strokeLinecap="round">
                  <line x1="34" y1="430" x2="218" y2="430" />
                  <line x1="240" y1="430" x2="386" y2="430" />
                </g>
                <g opacity="0.11" stroke="#FDF4E3" strokeWidth="1.05" strokeLinecap="round">
                  <line x1="34" y1="456" x2="128" y2="456" />
                  <line x1="150" y1="456" x2="284" y2="456" />
                  <line x1="306" y1="456" x2="386" y2="456" />
                </g>
              </g>

              {/* LOWER BAND: Open-Back Studio Headphones & Stacked Vertical Flip-Deck (تقليب) */}
              <g
                transform={swap ? "translate(320 634)" : "translate(96 634)"}
                className="transition-opacity duration-500"
                style={{ opacity: isNews ? 0.24 : 0.36 }}
              >
                <path d="M -32 8 A 32 32 0 0 1 32 8" stroke="#FDF4E3" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M -27 8 A 27 27 0 0 1 27 8" stroke="#E63946" strokeWidth="0.95" strokeOpacity="0.8" strokeLinecap="round" />
                <rect x="-38" y="6" width="11" height="24" rx="5" stroke="#FDF4E3" strokeWidth="1.3" fill="#FDF4E3" fillOpacity="0.06" />
                <rect x="27" y="6" width="11" height="24" rx="5" stroke="#FDF4E3" strokeWidth="1.3" fill="#FDF4E3" fillOpacity="0.06" />
                <rect x="-11" y="6" width="22" height="22" rx="6" stroke="#E63946" strokeWidth="1.2" strokeDasharray="44 16" />
                <path d="M -3 13 L 5 17 L -3 21 Z" fill="#FDF4E3" fillOpacity="0.8" />
                <text x="-30" y="50" fill="#FDF4E3" fontSize="8.8" fontFamily="monospace" letterSpacing="1.1">
                  AUDIO · LIVE
                </text>
              </g>

              <g
                transform={swap ? "translate(52 574)" : "translate(284 574)"}
                className="transition-opacity duration-500"
                style={{ opacity: isNews ? 0.38 : 0.28 }}
              >
                <rect x="14" y="14" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.6" />
                <rect x="7" y="7" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1.15" strokeOpacity="0.82" />
                <rect x="0" y="0" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1.4" fill="#FDF4E3" fillOpacity="0.05" />
                <path
                  d="M 46 0 V 26 L 52 20 L 58 26 V 0"
                  fill="#E63946"
                  fillOpacity="0.48"
                  stroke="#E63946"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path d="M 25 56 L 33 48 L 41 56" stroke="#E63946" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 25 65 L 33 57 L 41 65" stroke="#FDF4E3" strokeWidth="1.25" strokeOpacity="0.78" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="12" y1="82" x2="54" y2="82" stroke="#FDF4E3" strokeWidth="1.1" strokeOpacity="0.52" strokeLinecap="round" />
                <line x1="12" y1="82" x2="36" y2="82" stroke="#E63946" strokeWidth="1.8" strokeLinecap="round" />
              </g>

              {/* Soft horizontal press rule joining cycles */}
              <line x1="36" y1="796" x2="384" y2="796" stroke="#FDF4E3" strokeWidth="0.9" strokeDasharray="4 8" strokeOpacity="0.18" />
            </svg>
          );
        })}
      </div>

      {/* ── DESKTOP HERO & LOWER CONTINUATION (>= md) ── */}
      <svg
        className="hidden md:block absolute top-10 inset-x-0 h-[560px] w-full"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* ── LAYER 1: WEST BROADCAST STUDIO (CONDENSER MIC, ACOUSTIC ARCS & HEADPHONES) ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isNews ? 0.2 : 0.34 }}
        >
          {/* Suspended Studio Boom Arm & Condenser Broadcast Microphone (cx=138, cy=206) */}
          <g>
            {/* Articulated studio boom arm from top-west */}
            <path d="M 48 64 L 116 116 L 138 116 L 138 148" stroke="#FDF4E3" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="116" cy="116" r="3.5" stroke="#E63946" strokeWidth="1.2" />
            {/* Condenser microphone capsule (rounded pill) */}
            <rect x="122" y="156" width="32" height="58" rx="16" stroke="#FDF4E3" strokeWidth="1.45" fill="#FDF4E3" fillOpacity="0.06" />
            {/* Capsule internal grille hairlines */}
            <line x1="127" y1="172" x2="149" y2="172" stroke="#FDF4E3" strokeWidth="0.95" strokeOpacity="0.7" />
            <line x1="126" y1="181" x2="150" y2="181" stroke="#E63946" strokeWidth="1.15" />
            <line x1="127" y1="190" x2="149" y2="190" stroke="#FDF4E3" strokeWidth="0.95" strokeOpacity="0.7" />
            <line x1="129" y1="199" x2="147" y2="199" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.55" />
            {/* U-Yoke Shock Mount & Base Stem */}
            <path d="M 112 192 V 206 C 112 222, 123 232, 138 232 C 153 232, 164 222, 164 206 V 192" stroke="#FDF4E3" strokeWidth="1.3" strokeLinecap="round" />
            <line x1="138" y1="232" x2="138" y2="254" stroke="#FDF4E3" strokeWidth="1.3" />
            <line x1="120" y1="254" x2="156" y2="254" stroke="#E63946" strokeWidth="1.4" strokeLinecap="round" />

            {/* Concentric Broadcast Acoustic Arcs radiating eastward from the capsule */}
            <path d="M 176 164 A 42 42 0 0 1 176 206" stroke="#E63946" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M 192 150 A 62 62 0 0 1 192 220" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="5 5" strokeLinecap="round" />
            <path d="M 210 134 A 84 84 0 0 1 210 236" stroke="#FDF4E3" strokeWidth="0.95" strokeDasharray="3 6" strokeOpacity="0.75" strokeLinecap="round" />

            <text x="92" y="274" fill="#FDF4E3" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
              PODS · STUDIO
            </text>
          </g>

          {/* Architectural Open-Back Studio Headphones + Continuous Playback Mini-Square (lower west) */}
          <g transform="translate(138 424)">
            {/* Headband arc */}
            <path d="M -32 8 A 32 32 0 0 1 32 8" stroke="#FDF4E3" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M -27 8 A 27 27 0 0 1 27 8" stroke="#E63946" strokeWidth="0.95" strokeOpacity="0.75" strokeLinecap="round" />
            {/* Left & Right Earcups */}
            <rect x="-38" y="6" width="11" height="24" rx="5" stroke="#FDF4E3" strokeWidth="1.3" fill="#FDF4E3" fillOpacity="0.06" />
            <rect x="27" y="6" width="11" height="24" rx="5" stroke="#FDF4E3" strokeWidth="1.3" fill="#FDF4E3" fillOpacity="0.06" />
            {/* Continuous playback rounded-square indicator inside center */}
            <rect x="-11" y="6" width="22" height="22" rx="6" stroke="#E63946" strokeWidth="1.2" strokeDasharray="44 16" />
            <path d="M -3 13 L 5 17 L -3 21 Z" fill="#FDF4E3" fillOpacity="0.75" />
          </g>
        </g>

        {/* ── LAYER 2: EAST MORNING EDITORIAL PRESS (BROADSHEET, 3->1 WIRE CONVERGENCE & FLIP-DECK) ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isNews ? 0.38 : 0.26 }}
        >
          {/* Engraved Broadsheet Newspaper Spread (upper east flank, 4px Wahb radius) */}
          <g transform="translate(1246 72)">
            {/* Back folded press sheet */}
            <rect x="10" y="8" width="96" height="114" rx="4" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.7" />
            {/* Front broadsheet page */}
            <rect x="0" y="0" width="96" height="114" rx="4" stroke="#FDF4E3" strokeWidth="1.4" fill="#FDF4E3" fillOpacity="0.05" />
            {/* Press Red masthead bar & edition rule */}
            <rect x="12" y="12" width="44" height="6" rx="1.5" fill="#E63946" fillOpacity="0.75" />
            <line x1="64" y1="15" x2="84" y2="15" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="12" y1="26" x2="84" y2="26" stroke="#FDF4E3" strokeWidth="1.1" />
            {/* Editorial headline bars */}
            <line x1="12" y1="38" x2="78" y2="38" stroke="#FDF4E3" strokeWidth="2.1" strokeLinecap="round" />
            <line x1="12" y1="48" x2="62" y2="48" stroke="#FDF4E3" strokeWidth="2.1" strokeLinecap="round" />
            {/* Two-column broadsheet body & inset art box */}
            <rect x="12" y="60" width="32" height="24" rx="2" stroke="#E63946" strokeWidth="1.05" />
            <line x1="52" y1="62" x2="84" y2="62" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
            <line x1="52" y1="70" x2="80" y2="70" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
            <line x1="52" y1="78" x2="84" y2="78" stroke="#FDF4E3" strokeWidth="1" strokeOpacity="0.8" />
            <line x1="12" y1="96" x2="84" y2="96" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.65" />
            <line x1="12" y1="104" x2="66" y2="104" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.65" />
            <text x="12" y="136" fill="#FDF4E3" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
              NEWS · 3→1 SLIDE
            </text>
          </g>

          {/* 3->1 Converging News-Wire Threads (East edge -> Editorial Story Rule) */}
          <path d="M 1440 102 C 1390 102, 1372 132, 1344 132" stroke="#FDF4E3" strokeWidth="1.05" strokeDasharray="3 4" />
          <path d="M 1440 132 L 1344 132" stroke="#E63946" strokeWidth="1.2" />
          <path d="M 1440 162 C 1390 162, 1372 132, 1344 132" stroke="#FDF4E3" strokeWidth="1.05" strokeDasharray="3 4" />

          {/* Stacked Vertical Swipe-Deck Cards (تقليب) + Engraved Bookmark Ribbon (lower east) */}
          <g transform="translate(1254 344)">
            {/* Layered stacked vertical cards */}
            <rect x="14" y="14" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.6" />
            <rect x="7" y="7" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1.15" strokeOpacity="0.8" />
            <rect x="0" y="0" width="66" height="96" rx="8" stroke="#FDF4E3" strokeWidth="1.4" fill="#FDF4E3" fillOpacity="0.05" />
            {/* Ribbon Bookmark Tab (حفظ) */}
            <path
              d="M 46 0 V 26 L 52 20 L 58 26 V 0"
              fill="#E63946"
              fillOpacity="0.45"
              stroke="#E63946"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Upward swipe chevrons inside deck (تقليب) */}
            <path d="M 25 56 L 33 48 L 41 56" stroke="#E63946" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 25 65 L 33 57 L 41 65" stroke="#FDF4E3" strokeWidth="1.25" strokeOpacity="0.75" strokeLinecap="round" strokeLinejoin="round" />
            {/* Mini scrub bar at bottom of card */}
            <line x1="12" y1="82" x2="54" y2="82" stroke="#FDF4E3" strokeWidth="1.1" strokeOpacity="0.5" strokeLinecap="round" />
            <line x1="12" y1="82" x2="36" y2="82" stroke="#E63946" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>

        {/* ── VERTICAL FLIP-DECK FOLIO RAILS & LIVE 3-STEP PRESS RED REGISTRATION TRACK ── */}
        <g opacity="0.22">
          <path d="M 42 84 V 474" stroke="#FDF4E3" strokeWidth="1" />
          <path d="M 36 84 H 48 M 36 474 H 48" stroke="#FDF4E3" strokeWidth="1" />
          <path d="M 1398 84 V 474" stroke="#FDF4E3" strokeWidth="1" />
          <path d="M 1392 84 H 1404 M 1392 474 H 1404" stroke="#FDF4E3" strokeWidth="1" />
        </g>

        <g opacity="0.62">
          {[0, 1, 2].map((step) => (
            <React.Fragment key={step}>
              <line x1="42" y1={194 + step * 52} x2="42" y2={228 + step * 52} stroke="#FDF4E3" strokeWidth="1.6" strokeOpacity="0.22" strokeLinecap="round" />
              <line x1="1398" y1={194 + step * 52} x2="1398" y2={228 + step * 52} stroke="#FDF4E3" strokeWidth="1.6" strokeOpacity="0.22" strokeLinecap="round" />
            </React.Fragment>
          ))}
          <g
            style={{
              transform: `translateY(${notchOffsetY}px)`,
              transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <line x1="42" y1="194" x2="42" y2="228" stroke="#E63946" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="34" y1="211" x2="39" y2="211" stroke="#FDF4E3" strokeWidth="1.1" />
            <line x1="1398" y1="194" x2="1398" y2="228" stroke="#E63946" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="1401" y1="211" x2="1406" y2="211" stroke="#FDF4E3" strokeWidth="1.1" />
          </g>
        </g>

        {/* ── LAYER 3: KARAOKE TRANSCRIPT CADENCE & SEGMENTED CHAPTER HORIZON ── */}
        {/* Distant line (-2): 24% relative luminance */}
        <g opacity="0.09" stroke="#FDF4E3" strokeWidth="1.05" strokeLinecap="round">
          <line x1="230" y1="226" x2="428" y2="226" />
          <line x1="454" y1="226" x2="770" y2="226" />
          <line x1="798" y1="226" x2="1080" y2="226" />
          <line x1="1106" y1="226" x2="1220" y2="226" />
        </g>

        {/* Adjacent line (-1): 48% relative luminance */}
        <g opacity="0.15" stroke="#FDF4E3" strokeWidth="1.15" strokeLinecap="round">
          <line x1="224" y1="256" x2="486" y2="256" />
          <line x1="514" y1="256" x2="848" y2="256" />
          <line x1="876" y1="256" x2="1226" y2="256" />
        </g>

        {/* Center Active Chapter Horizon (segmented episode timeline + gliding Press Red chapter) */}
        <g>
          <g opacity="0.22" stroke="#FDF4E3" strokeWidth="1.25" strokeLinecap="round">
            <line x1="192" y1="286" x2="236" y2="286" />
            <line x1="256" y1="286" x2="472" y2="286" />
            <line x1="494" y1="286" x2="592" y2="286" />
            <line x1="612" y1="286" x2="848" y2="286" />
            <line x1="870" y1="286" x2="964" y2="286" />
            <line x1="984" y1="286" x2="1200" y2="286" />
            <line x1="1220" y1="286" x2="1264" y2="286" />
          </g>
          {/* Chapter slice boundary ticks */}
          {[256, 472, 612, 848, 984, 1200].map((x) => (
            <line key={x} x1={x} y1="279" x2={x} y2="293" stroke="#FDF4E3" strokeWidth="1.05" strokeOpacity="0.26" />
          ))}
          {/* Gliding Press Red Active Chapter Segment + Timecode Tag */}
          <g
            style={{
              transform: `translateX(${activeSlice.x}px)`,
              transition: "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <line x1="0" y1="286" x2={activeSlice.w} y2="286" stroke="#E63946" strokeWidth="2.6" strokeOpacity="0.65" strokeLinecap="round" />
            <line x1="0" y1="276" x2="0" y2="296" stroke="#E63946" strokeWidth="1.4" strokeOpacity="0.72" />
            <line x1={activeSlice.w} y1="276" x2={activeSlice.w} y2="296" stroke="#E63946" strokeWidth="1.4" strokeOpacity="0.72" />
            <text x="10" y="274" fill="#FDF4E3" fontSize="9.5" fontFamily="monospace" letterSpacing="1" opacity="0.52">
              {activeSlice.label}
            </text>
          </g>
        </g>

        {/* Adjacent line (+1): 48% relative luminance */}
        <g opacity="0.15" stroke="#FDF4E3" strokeWidth="1.15" strokeLinecap="round">
          <line x1="224" y1="316" x2="520" y2="316" />
          <line x1="548" y1="316" x2="884" y2="316" />
          <line x1="912" y1="316" x2="1226" y2="316" />
        </g>

        {/* Distant line (+2): 24% relative luminance */}
        <g opacity="0.09" stroke="#FDF4E3" strokeWidth="1.05" strokeLinecap="round">
          <line x1="230" y1="346" x2="444" y2="346" />
          <line x1="472" y1="346" x2="778" y2="346" />
          <line x1="806" y1="346" x2="1118" y2="346" />
          <line x1="1146" y1="346" x2="1220" y2="346" />
        </g>
      </svg>

      {/* Subtle desktop lower-page continuation band */}
      <svg
        className="hidden md:block absolute top-[760px] inset-x-0 h-[520px] w-full opacity-[0.65]"
        viewBox="0 0 1440 520"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <g opacity="0.18">
          <path d="M 42 40 V 460" stroke="#FDF4E3" strokeWidth="1" />
          <path d="M 1398 40 V 460" stroke="#FDF4E3" strokeWidth="1" />
          <line x1="180" y1="240" x2="540" y2="240" stroke="#FDF4E3" strokeWidth="1.1" strokeDasharray="6 8" />
          <line x1="620" y1="240" x2="880" y2="240" stroke="#E63946" strokeWidth="1.6" strokeOpacity="0.6" />
          <line x1="960" y1="240" x2="1260" y2="240" stroke="#FDF4E3" strokeWidth="1.1" strokeDasharray="6 8" />
        </g>
        <g transform="translate(120 176)" opacity="0.24">
          <rect x="0" y="0" width="76" height="94" rx="4" stroke="#FDF4E3" strokeWidth="1.2" />
          <rect x="10" y="10" width="32" height="5" rx="1.5" fill="#E63946" fillOpacity="0.7" />
          <line x1="10" y1="26" x2="64" y2="26" stroke="#FDF4E3" strokeWidth="1.5" />
          <line x1="10" y1="38" x2="52" y2="38" stroke="#FDF4E3" strokeWidth="1.1" />
        </g>
        <g transform="translate(1284 220)" opacity="0.24">
          <path d="M -28 6 A 28 28 0 0 1 28 6" stroke="#FDF4E3" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="-34" y="4" width="10" height="22" rx="4" stroke="#FDF4E3" strokeWidth="1.2" />
          <rect x="24" y="4" width="10" height="22" rx="4" stroke="#FDF4E3" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
}

/**
 * 2. SILAH LEGAL — "Connected Geometry" on SalehSpace Sunlit Teal
 * Ambient amber/turquoise glows + edge-to-edge dotted constellation lines,
 * dotted orbit circles, and tilted rounded squircles.
 */
export function SilahConnectedGeometryBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Original SalehSpace ambient glows tuned to Silah Legal Amber */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle 540px at 78% 22%, rgba(217, 119, 6, 0.18), transparent 68%), radial-gradient(circle 500px at 14% 85%, rgba(64, 224, 208, 0.14), transparent 70%)",
        }}
      />

      {/* ── MOBILE PORTRAIT REPEATING CONNECTED GEOMETRY (< md) ── */}
      <div className="block md:hidden absolute inset-0 flex flex-col overflow-hidden opacity-[0.23]">
        {MOBILE_REPEAT_CYCLES.map((cycle) => {
          const swap = cycle % 2 === 1;
          return (
            <svg
              key={`silah-mob-${cycle}`}
              className="w-full h-[860px] shrink-0"
              viewBox="0 0 420 860"
              fill="none"
              preserveAspectRatio="xMidYMin meet"
            >
              {/* Portrait zig-zag dashed constellation spanning 0..420 */}
              <g transform={swap ? "translate(420 0) scale(-1 1)" : undefined}>
                <line x1="0" y1="96" x2="132" y2="152" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="5 6" />
                <line x1="132" y1="152" x2="314" y2="82" stroke="#FB923C" strokeWidth="1.25" strokeDasharray="5 6" />
                <line x1="314" y1="82" x2="420" y2="144" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="5 6" />
                <line x1="132" y1="152" x2="72" y2="394" stroke="#FDF4E3" strokeWidth="1.05" strokeDasharray="5 6" />
                <line x1="72" y1="394" x2="328" y2="472" stroke="#FB923C" strokeWidth="1.25" strokeDasharray="5 6" />
                <line x1="328" y1="472" x2="146" y2="716" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="5 6" />
                <line x1="146" y1="716" x2="420" y2="782" stroke="#FB923C" strokeWidth="1.15" strokeDasharray="5 6" />
                <line x1="0" y1="752" x2="146" y2="716" stroke="#FDF4E3" strokeWidth="1.05" strokeDasharray="5 6" />

                {/* Constellation Nodes */}
                <circle cx="132" cy="152" r="4.5" fill="#FB923C" />
                <circle cx="314" cy="82" r="3.8" fill="#FDF4E3" />
                <circle cx="72" cy="394" r="4.5" fill="#FB923C" />
                <circle cx="328" cy="472" r="4" fill="#FDF4E3" />
                <circle cx="146" cy="716" r="4.5" fill="#FB923C" />

                {/* Dotted Orbit Circles */}
                <circle cx="352" cy="126" r="44" stroke="#FB923C" strokeWidth="1.25" strokeDasharray="4 6" />
                <circle cx="74" cy="594" r="52" stroke="#FDF4E3" strokeWidth="1.25" strokeDasharray="4 6" />

                {/* Tilted Rounded Squircles */}
                <rect
                  x="34"
                  y="112"
                  width="34"
                  height="34"
                  rx="11"
                  transform="rotate(14 34 112)"
                  stroke="#FB923C"
                  strokeWidth="1.2"
                />
                <rect
                  x="336"
                  y="398"
                  width="46"
                  height="46"
                  rx="14"
                  transform="rotate(-12 336 398)"
                  stroke="#FDF4E3"
                  strokeWidth="1.35"
                />
                <rect
                  x="312"
                  y="714"
                  width="36"
                  height="36"
                  rx="12"
                  transform="rotate(16 312 714)"
                  stroke="#FB923C"
                  strokeWidth="1.2"
                />
              </g>
            </svg>
          );
        })}
      </div>

      {/* ── DESKTOP HERO & LOWER CONTINUATION (>= md) ── */}
      <svg
        className="hidden md:block absolute top-14 inset-x-0 h-[440px] w-full opacity-[0.18]"
        viewBox="0 0 1440 440"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <line x1="0" y1="145" x2="220" y2="96" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="220" y1="96" x2="510" y2="215" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="510" y1="215" x2="860" y2="112" stroke="#FB923C" strokeWidth="1.1" strokeDasharray="5 6" />
        <line x1="860" y1="112" x2="1180" y2="228" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="1180" y1="228" x2="1440" y2="150" stroke="#FB923C" strokeWidth="1.1" strokeDasharray="5 6" />
        <circle cx="220" cy="96" r="4.5" fill="#FB923C" />
        <circle cx="510" cy="215" r="3.5" fill="#FDF4E3" />
        <circle cx="860" cy="112" r="4.5" fill="#FB923C" />
        <circle cx="1180" cy="228" r="3.5" fill="#FDF4E3" />
        {/* Dotted Orbit Rings & Tilted Squircles */}
        <circle cx="104" cy="306" r="54" stroke="#FDF4E3" strokeWidth="1.2" strokeDasharray="4 6" />
        <circle cx="1340" cy="84" r="46" stroke="#FB923C" strokeWidth="1.2" strokeDasharray="4 6" />
        <rect
          x="1296"
          y="296"
          width="48"
          height="48"
          rx="15"
          transform="rotate(-12 1296 296)"
          stroke="#FDF4E3"
          strokeWidth="1.3"
        />
        <rect
          x="148"
          y="48"
          width="34"
          height="34"
          rx="11"
          transform="rotate(14 148 48)"
          stroke="#FB923C"
          strokeWidth="1.1"
        />
      </svg>

      <svg
        className="hidden md:block absolute top-[780px] inset-x-0 h-[440px] w-full opacity-[0.13]"
        viewBox="0 0 1440 440"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <line x1="0" y1="220" x2="310" y2="128" stroke="#FB923C" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="310" y1="128" x2="720" y2="254" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="720" y1="254" x2="1120" y2="146" stroke="#FB923C" strokeWidth="1" strokeDasharray="5 6" />
        <line x1="1120" y1="146" x2="1440" y2="232" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
        <circle cx="310" cy="128" r="4" fill="#FB923C" />
        <circle cx="1120" cy="146" r="4" fill="#FDF4E3" />
        <circle cx="1312" cy="312" r="52" stroke="#FDF4E3" strokeWidth="1.2" strokeDasharray="4 6" />
        <rect x="118" y="274" width="44" height="44" rx="14" transform="rotate(-14 118 274)" stroke="#FB923C" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

export interface EmadBackdropProps {
  biome?: "riyadh" | "asir" | "jeddah" | "jubail";
  showViewshed?: boolean;
  showWind?: boolean;
}

/**
 * 3. EMAD — "Alloy Pearl, Balanced" Tactical-Cartographic Tapestry on SalehSpace Sunlit Teal
 * Richer 4-layer command composition:
 *  - Layer 1: Topographic Relief Contours (biome-reactive), 64px Graticule & Hexagonal Presence Clusters
 *  - Layer 2: 3-Tier Phased-Array Radar Domes & 120° Azimuth Coverage Sectors (viewshed-reactive)
 *  - Layer 3: Architectural Wireframe Interceptor Jets & 3-Ship UAV Drone Echelon + Intercept Reticle
 *  - Layer 4: Atmospheric Wind Streamline Vectors (wind-reactive)
 */
export function EmadAlloyPearlBackdrop({
  biome = "riyadh",
  showViewshed = true,
  showWind = true,
}: EmadBackdropProps) {
  // Desktop biome-reactive topographic relief curves spanning 0..1440
  const contourSets = {
    riyadh: [
      "M0 352 C 210 330, 420 364, 670 318 C 910 274, 1150 326, 1440 296",
      "M0 380 C 230 356, 440 392, 695 346 C 935 304, 1175 352, 1440 324",
      "M0 408 C 250 384, 465 418, 720 374 C 960 336, 1200 378, 1440 354",
      "M0 436 C 275 412, 490 442, 745 404 C 985 370, 1225 404, 1440 384",
    ],
    asir: [
      "M0 395 L 145 292 L 295 348 L 465 224 L 645 318 L 835 204 L 1030 306 L 1225 232 L 1440 286",
      "M0 422 L 155 324 L 305 376 L 475 260 L 655 348 L 845 242 L 1040 336 L 1235 268 L 1440 318",
      "M0 448 L 165 356 L 315 404 L 485 296 L 665 378 L 855 280 L 1050 366 L 1245 304 L 1440 350",
      "M0 474 L 175 388 L 325 432 L 495 332 L 675 408 L 865 318 L 1060 396 L 1255 340 L 1440 382",
    ],
    jeddah: [
      "M0 300 C 190 328, 360 396, 610 412 C 860 428, 1140 352, 1440 330",
      "M0 334 C 210 360, 390 422, 640 438 C 890 452, 1170 382, 1440 362",
      "M0 368 C 230 394, 420 448, 670 464 C 920 476, 1200 412, 1440 394",
      "M0 402 C 250 428, 450 474, 700 488 C 950 498, 1230 442, 1440 426",
    ],
    jubail: [
      "M0 336 C 260 316, 510 342, 780 382 C 1020 418, 1240 444, 1440 432",
      "M0 364 C 280 344, 530 370, 800 410 C 1040 444, 1260 468, 1440 456",
      "M0 392 C 300 372, 550 398, 820 438 C 1060 470, 1280 492, 1440 480",
      "M0 420 C 320 400, 570 426, 840 466 C 1080 496, 1300 514, 1440 504",
    ],
  }[biome];

  // Mobile portrait biome-reactive topographic contours spanning 0..420
  const mobileContourSets = {
    riyadh: [
      "M0 376 C 85 358, 175 390, 265 352 C 335 322, 385 356, 420 342",
      "M0 404 C 90 386, 185 416, 275 380 C 345 352, 390 382, 420 370",
      "M0 432 C 95 414, 195 442, 285 408 C 355 382, 395 408, 420 398",
    ],
    asir: [
      "M0 406 L 62 332 L 128 378 L 204 298 L 284 366 L 352 312 L 420 352",
      "M0 434 L 68 362 L 136 404 L 212 328 L 292 394 L 358 342 L 420 380",
      "M0 462 L 74 392 L 144 430 L 220 358 L 300 422 L 364 372 L 420 408",
    ],
    jeddah: [
      "M0 346 C 84 366, 152 414, 240 424 C 318 434, 372 378, 420 364",
      "M0 378 C 92 396, 162 440, 250 450 C 326 458, 378 406, 420 394",
      "M0 410 C 100 426, 172 466, 260 476 C 334 482, 384 434, 420 424",
    ],
    jubail: [
      "M0 360 C 98 346, 194 368, 288 398 C 346 416, 390 428, 420 420",
      "M0 388 C 104 374, 200 396, 294 424 C 352 442, 394 452, 420 444",
      "M0 416 C 110 402, 206 424, 300 450 C 358 466, 398 476, 420 468",
    ],
  }[biome];

  const hexPoints = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Precision 64px Cartesian Coordinate Grid + Ambient Lime / Graphite Depth */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle 560px at 84% 20%, rgba(183, 211, 107, 0.16), transparent 68%), radial-gradient(circle 520px at 14% 76%, rgba(32, 43, 45, 0.28), transparent 70%), linear-gradient(rgba(237, 240, 242, 0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(237, 240, 242, 0.055) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 64px 64px, 64px 64px",
        }}
      />

      {/* ── MOBILE PORTRAIT REPEATING TACTICAL TAPESTRY (< md) ── */}
      <div className="block md:hidden absolute inset-0 flex flex-col overflow-hidden">
        {MOBILE_REPEAT_CYCLES.map((cycle) => {
          const eastGradId = `emadMobEast-${cycle}`;
          const westGradId = `emadMobWest-${cycle}`;
          return (
            <svg
              key={`emad-mob-${cycle}`}
              className="w-full h-[860px] shrink-0"
              viewBox="0 0 420 860"
              fill="none"
              preserveAspectRatio="xMidYMin meet"
            >
              <defs>
                <radialGradient id={eastGradId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#B7D36B" stopOpacity="0.26" />
                  <stop offset="70%" stopColor="#B7D36B" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#B7D36B" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={westGradId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#EDF0F2" stopOpacity="0.24" />
                  <stop offset="75%" stopColor="#B7D36B" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#EDF0F2" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* LAYER 1: Biome-reactive topographic relief contours, crosshairs & hex clusters */}
              <g opacity="0.27">
                <path d={mobileContourSets[0]} stroke="#EDF0F2" strokeWidth="1.35" />
                <path d={mobileContourSets[1]} stroke="#B7D36B" strokeWidth="1.2" strokeDasharray="7 5" />
                <path d={mobileContourSets[2]} stroke="#EDF0F2" strokeWidth="1" strokeDasharray="4 6" strokeOpacity="0.72" />

                {/* Graticule + crosshairs */}
                {[
                  [64, 128],
                  [192, 256],
                  [352, 384],
                  [128, 512],
                  [320, 704],
                ].map(([x, y]) => (
                  <g key={`mc-${x}-${y}`} stroke="#EDF0F2" strokeWidth="1.1" strokeOpacity="0.55">
                    <line x1={x - 5} y1={y} x2={x + 5} y2={y} />
                    <line x1={x} y1={y - 5} x2={x} y2={y + 5} />
                  </g>
                ))}

                {/* Hexagonal operational presence cluster (lower east) */}
                <g stroke="#EDF0F2" strokeWidth="1.15" strokeOpacity="0.55">
                  <polygon points={hexPoints(326, 654, 20)} fill="#B7D36B" fillOpacity="0.08" />
                  <polygon points={hexPoints(361, 654, 20)} />
                  <polygon points={hexPoints(343, 624, 20)} stroke="#B7D36B" strokeOpacity="0.7" />
                  <polygon points={hexPoints(378, 624, 20)} fill="#EDF0F2" fillOpacity="0.06" />
                </g>
              </g>

              {/* LAYER 2: Primary Top-Right Radar Dome + Secondary Lower-Left Radar Node */}
              <g
                className="transition-opacity duration-500"
                style={{ opacity: showViewshed ? 0.36 : 0.14 }}
              >
                {/* Top-Right 3-Tier Phased-Array Radar (cx=336, cy=136) */}
                <g>
                  <path
                    d="M 336 136 L 238 94 A 106 106 0 0 0 256 206 Z"
                    fill={`url(#${eastGradId})`}
                    stroke="#B7D36B"
                    strokeWidth="1.25"
                    strokeOpacity="0.75"
                  />
                  <circle cx="336" cy="136" r="106" stroke="#EDF0F2" strokeWidth="1.15" strokeDasharray="5 5" />
                  <circle cx="336" cy="136" r="68" stroke="#B7D36B" strokeWidth="1.35" className="emad-radar-ring" />
                  <circle cx="336" cy="136" r="32" stroke="#EDF0F2" strokeWidth="1.1" strokeDasharray="3 4" />
                  {Array.from({ length: 12 }).map((_, i) => {
                    const rad = (i * 30 * Math.PI) / 180;
                    return (
                      <line
                        key={`mr-${i}`}
                        x1={336 + Math.cos(rad) * 101}
                        y1={136 + Math.sin(rad) * 101}
                        x2={336 + Math.cos(rad) * 111}
                        y2={136 + Math.sin(rad) * 111}
                        stroke={i % 3 === 0 ? "#B7D36B" : "#EDF0F2"}
                        strokeWidth={i % 3 === 0 ? "1.45" : "0.95"}
                      />
                    );
                  })}
                  <line x1="322" y1="136" x2="350" y2="136" stroke="#B7D36B" strokeWidth="1.2" />
                  <line x1="336" y1="122" x2="336" y2="150" stroke="#B7D36B" strokeWidth="1.2" />
                  <circle cx="336" cy="136" r="4" fill="#B7D36B" />
                </g>

                {/* Lower-Left Tactical Radar Node (cx=84, cy=656) */}
                <g>
                  <path
                    d="M 84 656 L 172 612 A 96 96 0 0 1 174 696 Z"
                    fill={`url(#${westGradId})`}
                    stroke="#EDF0F2"
                    strokeWidth="1.2"
                    strokeOpacity="0.68"
                  />
                  <circle cx="84" cy="656" r="96" stroke="#EDF0F2" strokeWidth="1.1" strokeDasharray="5 5" />
                  <circle cx="84" cy="656" r="58" stroke="#B7D36B" strokeWidth="1.25" className="emad-radar-ring" />
                  <circle cx="84" cy="656" r="26" stroke="#EDF0F2" strokeWidth="1.05" />
                  <circle cx="84" cy="656" r="3.8" fill="#EDF0F2" />
                  <text x="26" y="546" fill="#EDF0F2" fontSize="9.2" fontFamily="monospace" letterSpacing="1.1" opacity="0.88">
                    RADAR-W · 14KM
                  </text>
                </g>
              </g>

              {/* LAYER 3: Interceptor Jets, 3-Ship V-Tail UAV Drone Echelon & Intercept Reticle */}
              <g opacity="0.38">
                {/* Upper sky patrol corridor + CAP-01 Swept-Delta Jet */}
                <path d="M 420 72 C 306 58, 178 96, 0 82" stroke="#EDF0F2" strokeWidth="1.25" strokeDasharray="8 6" />
                <g transform="translate(116 84) rotate(-174)">
                  <line x1="20" y1="0" x2="54" y2="0" stroke="#B7D36B" strokeWidth="1.25" strokeDasharray="4 4" />
                  <path
                    d="M 20 0 L 7 -3.2 L -7 -17 L -13 -17 L -5.5 -3.6 L -15 -2.8 L -20 -8 L -23 -8 L -19 0 L -23 8 L -20 8 L -15 2.8 L -5.5 3.6 L -13 17 L -7 17 L 7 3.2 Z"
                    fill="#EDF0F2"
                    fillOpacity="0.18"
                    stroke="#EDF0F2"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <circle cx="0" cy="0" r="2" fill="#B7D36B" />
                </g>
                <text x="64" y="58" fill="#B7D36B" fontSize="9.2" fontFamily="monospace" letterSpacing="1">
                  CAP-01 · FL280
                </text>

                {/* Mid-band UAV Corridor + 3-Ship V-Tail Drone Echelon + WTA-LOCK Reticle */}
                <path d="M 0 364 C 66 352, 118 358, 172 376 C 228 394, 274 358, 326 346" stroke="#B7D36B" strokeWidth="1.3" strokeDasharray="4 5" />
                {/* Lead Drone + [ ] brackets */}
                <g transform="translate(172 376) rotate(14)">
                  <path
                    d="M 13 0 L 2 -1.8 L 0 -15 L -2.8 -15 L -2.8 -1.8 L -12 -1.4 L -16 -6 L -18 -6 L -14 0 L -18 6 L -16 6 L -12 1.4 L -2.8 1.8 L -2.8 15 L 0 15 L 2 1.8 Z"
                    fill="#B7D36B"
                    fillOpacity="0.24"
                    stroke="#B7D36B"
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                </g>
                <path
                  d="M 150 360 H 158 M 150 360 V 368 M 194 360 H 186 M 194 360 V 368 M 150 392 H 158 M 150 392 V 384 M 194 392 H 186 M 194 392 V 384"
                  stroke="#B7D36B"
                  strokeWidth="1.35"
                />
                <text x="142" y="352" fill="#B7D36B" fontSize="9" fontFamily="monospace" letterSpacing="1">
                  UAV-SWARM · 3×
                </text>
                {/* Wingman drones */}
                <g transform="translate(114 356) rotate(8)">
                  <path
                    d="M 10 0 L 1.4 -1.4 L 0 -11.5 L -2.2 -11.5 L -2.2 -1.4 L -9 -1.1 L -12 -4.5 L -13.5 -4.5 L -10.8 0 L -13.5 4.5 L -12 4.5 L -9 1.1 L -2.2 1.4 L -2.2 11.5 L 0 11.5 L 1.4 1.4 Z"
                    fill="#EDF0F2"
                    fillOpacity="0.16"
                    stroke="#EDF0F2"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </g>
                <g transform="translate(126 398) rotate(12)">
                  <path
                    d="M 10 0 L 1.4 -1.4 L 0 -11.5 L -2.2 -11.5 L -2.2 -1.4 L -9 -1.1 L -12 -4.5 L -13.5 -4.5 L -10.8 0 L -13.5 4.5 L -12 4.5 L -9 1.1 L -2.2 1.4 L -2.2 11.5 L 0 11.5 L 1.4 1.4 Z"
                    fill="#EDF0F2"
                    fillOpacity="0.16"
                    stroke="#EDF0F2"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Intercept link from top-right radar -> WTA-LOCK reticle */}
                <path d="M 336 136 Q 352 246, 326 346" stroke="#B7D36B" strokeWidth="1.1" strokeDasharray="3 5" strokeOpacity="0.72" />
                <g transform="translate(326 346)">
                  <circle cx="0" cy="0" r="16" stroke="#B7D36B" strokeWidth="1.3" strokeDasharray="4 4" />
                  <circle cx="0" cy="0" r="6.5" stroke="#EDF0F2" strokeWidth="1.15" />
                  <line x1="-10" y1="-10" x2="10" y2="10" stroke="#B7D36B" strokeWidth="1.25" />
                  <line x1="10" y1="-10" x2="-10" y2="10" stroke="#B7D36B" strokeWidth="1.25" />
                </g>
                <text x="276" y="324" fill="#EDF0F2" fontSize="8.8" fontFamily="monospace" letterSpacing="0.9" opacity="0.88">
                  WTA-LOCK · 96%
                </text>

                {/* Lower band Wingman Jet CAP-02 */}
                <path d="M 0 756 C 142 742, 276 776, 420 758" stroke="#B7D36B" strokeWidth="1.15" strokeDasharray="7 6" />
                <g transform="translate(274 762) rotate(-176)">
                  <line x1="16" y1="0" x2="46" y2="0" stroke="#EDF0F2" strokeWidth="1.1" strokeDasharray="3 4" />
                  <path
                    d="M 16 0 L 5.5 -2.6 L -6.5 -14 L -11 -14 L -4.5 -3 L -13 -2.2 L -16.5 -6.8 L -19 -6.8 L -15.5 0 L -19 6.8 L -16.5 6.8 L -13 2.2 L -4.5 3 L -11 14 L -6.5 14 L 5.5 2.6 Z"
                    fill="#EDF0F2"
                    fillOpacity="0.16"
                    stroke="#EDF0F2"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                </g>
                <text x="242" y="738" fill="#EDF0F2" fontSize="9" fontFamily="monospace" letterSpacing="1" opacity="0.85">
                  CAP-02 · M1.4
                </text>
              </g>

              {/* LAYER 4: Atmospheric Wind Streamlines */}
              <g
                className="transition-opacity duration-500"
                style={{ opacity: showWind ? 0.22 : 0.04 }}
                stroke="#EDF0F2"
                strokeWidth="1.15"
                strokeLinecap="round"
              >
                <path d="M 18 242 Q 124 228, 224 246 T 404 238" strokeDasharray="20 12" />
                <path d="M 16 816 Q 134 800, 254 820 T 406 812" strokeDasharray="18 12" />
              </g>
            </svg>
          );
        })}
      </div>

      {/* ── DESKTOP HERO & LOWER CONTINUATION (>= md) ── */}
      <svg
        className="hidden md:block absolute top-10 inset-x-0 h-[560px] w-full"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="emadSectorGradEast" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#B7D36B" stopOpacity="0.24" />
            <stop offset="70%" stopColor="#B7D36B" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#B7D36B" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="emadSectorGradWest" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EDF0F2" stopOpacity="0.22" />
            <stop offset="75%" stopColor="#B7D36B" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#EDF0F2" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ── LAYER 1: TOPOGRAPHIC RELIEF CONTOURS, GRATICULE CROSSHAIRS & HEX CLUSTERS ── */}
        <g opacity="0.24">
          {/* Biome-reactive elevation contour bands */}
          <path d={contourSets[0]} stroke="#EDF0F2" strokeWidth="1.4" />
          <path d={contourSets[1]} stroke="#B7D36B" strokeWidth="1.2" strokeDasharray="8 6" />
          <path d={contourSets[2]} stroke="#EDF0F2" strokeWidth="1.05" strokeOpacity="0.78" />
          <path d={contourSets[3]} stroke="#EDF0F2" strokeWidth="0.9" strokeDasharray="4 6" strokeOpacity="0.6" />

          {/* Graticule intersection crosshairs (+) */}
          {[
            [192, 128],
            [448, 128],
            [960, 128],
            [1216, 128],
            [320, 320],
            [704, 256],
            [1088, 384],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`} stroke="#EDF0F2" strokeWidth="1.1" strokeOpacity="0.55">
              <line x1={x - 6} y1={y} x2={x + 6} y2={y} />
              <line x1={x} y1={y - 6} x2={x} y2={y + 6} />
            </g>
          ))}

          {/* Hexagonal operational presence clusters (Map-as-Dashboard signature) */}
          <g stroke="#EDF0F2" strokeWidth="1.15" strokeOpacity="0.5">
            <polygon points={hexPoints(242, 444, 24)} fill="#B7D36B" fillOpacity="0.08" />
            <polygon points={hexPoints(284, 444, 24)} />
            <polygon points={hexPoints(263, 408, 24)} />
            <polygon points={hexPoints(305, 408, 24)} stroke="#B7D36B" strokeOpacity="0.65" />
            <polygon points={hexPoints(1188, 434, 22)} />
            <polygon points={hexPoints(1226, 434, 22)} fill="#EDF0F2" fillOpacity="0.06" />
            <polygon points={hexPoints(1207, 401, 22)} stroke="#B7D36B" strokeOpacity="0.6" />
          </g>
        </g>

        {/* ── LAYER 2: 3-TIER PHASED-ARRAY RADAR DOMES & AZIMUTH SECTORS ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: showViewshed ? 0.34 : 0.12 }}
        >
          {/* East Flank Primary 3-Tier SAM/SHORAD Radar Station (cx=1280, cy=184) */}
          <g>
            {/* 120° Phased-Array Azimuth Coverage Wedge */}
            <path
              d="M 1280 184 L 1144 126 A 148 148 0 0 0 1168 280 Z"
              fill="url(#emadSectorGradEast)"
              stroke="#B7D36B"
              strokeWidth="1.25"
              strokeOpacity="0.7"
            />
            {/* Tier 1 (14km), Tier 2 (7km), Tier 3 (2.2km) Concentric Range Rings */}
            <circle cx="1280" cy="184" r="148" stroke="#EDF0F2" strokeWidth="1.2" strokeDasharray="6 6" />
            <circle cx="1280" cy="184" r="96" stroke="#B7D36B" strokeWidth="1.35" className="emad-radar-ring" />
            <circle cx="1280" cy="184" r="46" stroke="#EDF0F2" strokeWidth="1.15" strokeDasharray="3 4" />
            {/* Azimuth Degree Ticks */}
            {Array.from({ length: 12 }).map((_, i) => {
              const deg = i * 30;
              const rad = (deg * Math.PI) / 180;
              const x1 = 1280 + Math.cos(rad) * 142;
              const y1 = 184 + Math.sin(rad) * 142;
              const x2 = 1280 + Math.cos(rad) * 154;
              const y2 = 184 + Math.sin(rad) * 154;
              return (
                <line
                  key={`er-${deg}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={i % 3 === 0 ? "#B7D36B" : "#EDF0F2"}
                  strokeWidth={i % 3 === 0 ? "1.5" : "1"}
                />
              );
            })}
            {/* Radar Axis Crosshair & Emitter Core */}
            <line x1="1264" y1="184" x2="1296" y2="184" stroke="#B7D36B" strokeWidth="1.2" />
            <line x1="1280" y1="168" x2="1280" y2="200" stroke="#B7D36B" strokeWidth="1.2" />
            <circle cx="1280" cy="184" r="4.5" fill="#B7D36B" />
          </g>

          {/* West Flank Secondary Tactical Radar Node (cx=142, cy=324) */}
          <g>
            {/* 110° Forward Coverage Sector */}
            <path
              d="M 142 324 L 252 268 A 124 124 0 0 1 256 374 Z"
              fill="url(#emadSectorGradWest)"
              stroke="#EDF0F2"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <circle cx="142" cy="324" r="124" stroke="#EDF0F2" strokeWidth="1.15" strokeDasharray="5 6" />
            <circle cx="142" cy="324" r="74" stroke="#B7D36B" strokeWidth="1.25" className="emad-radar-ring" />
            <circle cx="142" cy="324" r="32" stroke="#EDF0F2" strokeWidth="1.1" />
            <circle cx="142" cy="324" r="4" fill="#EDF0F2" />
            {/* Range readout label */}
            <text
              x="72"
              y="194"
              fill="#EDF0F2"
              fontSize="10"
              fontFamily="monospace"
              letterSpacing="1.2"
              opacity="0.85"
            >
              RADAR-W · 14KM
            </text>
          </g>
        </g>

        {/* ── LAYER 3: ARCHITECTURAL WIREFRAME INTERCEPTOR JETS & UAV DRONE SWARM ── */}
        <g opacity="0.34">
          {/* High-Altitude Jet Patrol Corridor (sweeping east-to-west across upper sky) */}
          <path
            d="M 1440 82 C 1180 68, 920 112, 660 98 C 430 86, 220 122, 0 106"
            stroke="#EDF0F2"
            strokeWidth="1.35"
            strokeDasharray="10 7"
          />
          <path
            d="M 1440 124 C 1210 114, 980 150, 740 142"
            stroke="#B7D36B"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />

          {/* Interceptor Jet 01 — Swept Delta-Wing Planform (heading west-northwest) */}
          <g transform="translate(968 100) rotate(-176)">
            {/* Heading vector lead */}
            <line x1="22" y1="0" x2="62" y2="0" stroke="#B7D36B" strokeWidth="1.3" strokeDasharray="4 4" />
            {/* Fuselage & delta wings */}
            <path
              d="M 22 0 L 8 -3.5 L -8 -19 L -14 -19 L -6 -4 L -17 -3 L -22 -9 L -25 -9 L -21 0 L -25 9 L -22 9 L -17 3 L -6 4 L -14 19 L -8 19 L 8 3.5 Z"
              fill="#EDF0F2"
              fillOpacity="0.16"
              stroke="#EDF0F2"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="0" r="2.2" fill="#B7D36B" />
          </g>
          <text
            x="930"
            y="72"
            fill="#B7D36B"
            fontSize="10"
            fontFamily="monospace"
            letterSpacing="1"
          >
            CAP-01 · FL280
          </text>

          {/* Interceptor Jet 02 — Wingman in echelon on West Flank */}
          <g transform="translate(248 108) rotate(-172)">
            <line x1="18" y1="0" x2="52" y2="0" stroke="#EDF0F2" strokeWidth="1.15" strokeDasharray="3 4" />
            <path
              d="M 18 0 L 6 -3 L -7 -15 L -12 -15 L -5 -3.5 L -14 -2.5 L -18 -7.5 L -21 -7.5 L -17 0 L -21 7.5 L -18 7.5 L -14 2.5 L -5 3.5 L -12 15 L -7 15 L 6 3 Z"
              fill="#EDF0F2"
              fillOpacity="0.14"
              stroke="#EDF0F2"
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
          </g>
          <text
            x="212"
            y="84"
            fill="#EDF0F2"
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1"
            opacity="0.85"
          >
            CAP-02 · M1.4
          </text>

          {/* Low-Altitude Autonomous UAV / Drone Corridor + Calculated Intercept Vector */}
          <path
            d="M 0 262 C 130 250, 228 242, 344 268 C 446 292, 526 248, 636 238"
            stroke="#B7D36B"
            strokeWidth="1.4"
            strokeDasharray="4 5"
          />

          {/* 3-Ship Fixed-Wing V-Tail UAV / Drone Echelon */}
          {/* Lead Drone (with [ ] acquisition bracket) */}
          <g transform="translate(344 268) rotate(14)">
            {/* Long-endurance straight UAV wings + V-tail */}
            <path
              d="M 14 0 L 2 -2 L 0 -17 L -3 -17 L -3 -2 L -13 -1.5 L -17 -6.5 L -19 -6.5 L -15 0 L -19 6.5 L -17 6.5 L -13 1.5 L -3 2 L -3 17 L 0 17 L 2 2 Z"
              fill="#B7D36B"
              fillOpacity="0.22"
              stroke="#B7D36B"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>
          {/* Target Acquisition Corner Brackets [ ] around Lead UAV */}
          <path
            d="M 320 252 H 328 M 320 252 V 260 M 368 252 H 360 M 368 252 V 260 M 320 284 H 328 M 320 284 V 276 M 368 284 H 360 M 368 284 V 276"
            stroke="#B7D36B"
            strokeWidth="1.4"
          />
          <text
            x="314"
            y="244"
            fill="#B7D36B"
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1"
          >
            UAV-SWARM · 3×
          </text>

          {/* Wingman Drone 2 */}
          <g transform="translate(278 246) rotate(8)">
            <path
              d="M 11 0 L 1.5 -1.6 L 0 -13 L -2.5 -13 L -2.5 -1.6 L -10 -1.2 L -13.5 -5 L -15 -5 L -12 0 L -15 5 L -13.5 5 L -10 1.2 L -2.5 1.6 L -2.5 13 L 0 13 L 1.5 1.6 Z"
              fill="#EDF0F2"
              fillOpacity="0.16"
              stroke="#EDF0F2"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </g>
          {/* Wingman Drone 3 */}
          <g transform="translate(292 292) rotate(12)">
            <path
              d="M 11 0 L 1.5 -1.6 L 0 -13 L -2.5 -13 L -2.5 -1.6 L -10 -1.2 L -13.5 -5 L -15 -5 L -12 0 L -15 5 L -13.5 5 L -10 1.2 L -2.5 1.6 L -2.5 13 L 0 13 L 1.5 1.6 Z"
              fill="#EDF0F2"
              fillOpacity="0.16"
              stroke="#EDF0F2"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </g>

          {/* Calculated Intercept Reticle (×) & Defense Link Vector from East Radar */}
          <path
            d="M 1280 184 Q 980 205, 636 238"
            stroke="#B7D36B"
            strokeWidth="1.15"
            strokeDasharray="3 6"
            strokeOpacity="0.7"
          />
          <g transform="translate(636 238)">
            <circle cx="0" cy="0" r="18" stroke="#B7D36B" strokeWidth="1.35" strokeDasharray="4 4" />
            <circle cx="0" cy="0" r="7" stroke="#EDF0F2" strokeWidth="1.2" />
            <line x1="-11" y1="-11" x2="11" y2="11" stroke="#B7D36B" strokeWidth="1.3" />
            <line x1="11" y1="-11" x2="-11" y2="11" stroke="#B7D36B" strokeWidth="1.3" />
          </g>
          <text
            x="660"
            y="232"
            fill="#EDF0F2"
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1"
            opacity="0.85"
          >
            WTA-LOCK · 96%
          </text>
        </g>

        {/* ── LAYER 4: ATMOSPHERIC WIND STREAMLINES (wind-reactive) ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: showWind ? 0.2 : 0.04 }}
          stroke="#EDF0F2"
          strokeWidth="1.2"
          strokeLinecap="round"
        >
          <path d="M 40 48 Q 220 34, 410 52 T 820 44 T 1360 56" strokeDasharray="24 14" />
          <path d="M 80 486 Q 310 468, 560 492 T 1040 478 T 1410 492" strokeDasharray="20 14" />
        </g>
      </svg>

      {/* Subtle desktop lower-page continuation band */}
      <svg
        className="hidden md:block absolute top-[820px] inset-x-0 h-[500px] w-full opacity-[0.6]"
        viewBox="0 0 1440 500"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <g opacity="0.2">
          <path d={contourSets[0]} stroke="#EDF0F2" strokeWidth="1.2" />
          <path d={contourSets[1]} stroke="#B7D36B" strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="144" cy="212" r="92" stroke="#EDF0F2" strokeWidth="1.1" strokeDasharray="5 6" />
          <circle cx="144" cy="212" r="52" stroke="#B7D36B" strokeWidth="1.2" />
          <polygon points={hexPoints(1272, 232, 24)} stroke="#B7D36B" strokeWidth="1.1" />
          <polygon points={hexPoints(1314, 232, 24)} stroke="#EDF0F2" strokeWidth="1.1" />
        </g>
      </svg>
    </div>
  );
}

export interface DawhaBackdropProps {
  activeCapture?: "tree" | "sources" | "home";
  activeTone?: "source" | "claim" | "interpretation" | "finding" | "question" | "disputed";
}

/**
 * 4. DAWHA — "Archival Parchment, Desert Atlas & Lineage Canopy" on SalehSpace Sunlit Teal
 * Rich 4-layer Arabian historical tapestry:
 *  - Layer 1: Wind-Sculpted Arabian Desert Dunes & 13-Region Historical Migration Atlas (epistemic glyphs)
 *  - Layer 2: Engraved 3-Camel Caravan, Oasis Palms & Bedouin Tent (بيت الشعر) along the dune crest
 *  - Layer 3: Branching Ancestral Tree (دَوْحة Canopy) with solid verified & dashed disputed branches
 *  - Layer 4: Engraved Brass Astrolabe Compass & Sharp 0px Stacked Manuscript Folios (live-reactive)
 */
export function DawhaArchivalBackdrop({
  activeCapture = "tree",
  activeTone = "disputed",
}: DawhaBackdropProps) {
  const isTreeFocus = activeCapture === "tree";
  const isSourcesFocus = activeCapture === "sources";
  const isHomeFocus = activeCapture === "home";
  const isDisputedAccent = activeTone === "disputed" || activeTone === "question";

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Subtle Warm Archival Meridian Grid + Burnished Brass & Terracotta Ambient Washes */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle 560px at 84% 20%, rgba(199, 157, 98, 0.22), transparent 68%), radial-gradient(circle 520px at 14% 78%, rgba(153, 68, 56, 0.19), transparent 70%), linear-gradient(rgba(243, 209, 156, 0.036) 1px, transparent 1px), linear-gradient(90deg, rgba(243, 209, 156, 0.036) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 88px 88px, 88px 88px",
        }}
      />

      {/* ── MOBILE PORTRAIT REPEATING ARABIAN ARCHIVAL TAPESTRY (< md) ── */}
      <div className="block md:hidden absolute inset-0 flex flex-col overflow-hidden">
        {MOBILE_REPEAT_CYCLES.map((cycle) => {
          const swap = cycle % 2 === 1;
          return (
            <svg
              key={`dawha-mob-${cycle}`}
              className="w-full h-[860px] shrink-0"
              viewBox="0 0 420 860"
              fill="none"
              preserveAspectRatio="xMidYMin meet"
            >
              {/* TOP-LEFT / ALTERNATING: Engraved 12-Tick Brass Astrolabe & 4-Point Compass Rose */}
              <g
                transform={swap ? "translate(232 0)" : undefined}
                className="transition-opacity duration-500"
                style={{ opacity: isHomeFocus ? 0.36 : 0.28 }}
              >
                <circle cx="94" cy="116" r="72" stroke="#C79D62" strokeWidth="1.2" />
                <circle cx="94" cy="116" r="54" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 5" />
                <circle cx="94" cy="116" r="30" stroke="#F3D19C" strokeWidth="1.1" />
                {Array.from({ length: 12 }).map((_, i) => {
                  const rad = (i * 30 * Math.PI) / 180;
                  return (
                    <line
                      key={`mast-${i}`}
                      x1={94 + Math.cos(rad) * 66}
                      y1={116 + Math.sin(rad) * 66}
                      x2={94 + Math.cos(rad) * 77}
                      y2={116 + Math.sin(rad) * 77}
                      stroke={i % 3 === 0 ? "#F3D19C" : "#FDF4E3"}
                      strokeWidth={i % 3 === 0 ? "1.45" : "0.95"}
                    />
                  );
                })}
                <path
                  d="M 94 88 L 99 111 L 122 116 L 99 121 L 94 144 L 89 121 L 66 116 L 89 111 Z"
                  stroke="#F3D19C"
                  strokeWidth="1.15"
                  fill="#C79D62"
                  fillOpacity="0.14"
                />
                <circle cx="94" cy="116" r="3" fill="#F3D19C" />
              </g>

              {/* TOP-RIGHT / ALTERNATING: Branching Ancestral Canopy (دَوْحة) */}
              <g
                transform={swap ? "translate(-218 0)" : undefined}
                className="transition-opacity duration-500"
                style={{ opacity: isTreeFocus ? 0.38 : 0.26 }}
              >
                <circle cx="332" cy="264" r="5" stroke="#F3D19C" strokeWidth="1.25" />
                <circle cx="332" cy="264" r="2" fill="#F3D19C" />
                <path d="M 332 259 C 332 222, 333 192, 330 156" stroke="#F3D19C" strokeWidth="1.65" strokeLinecap="round" />
                {/* Verified solid branches */}
                <path d="M 330 174 C 302 154, 280 136, 260 106" stroke="#F3D19C" strokeWidth="1.35" strokeLinecap="round" />
                <path d="M 330 164 C 358 144, 378 122, 396 92" stroke="#FDF4E3" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M 330 156 C 325 124, 320 96, 316 64" stroke="#F3D19C" strokeWidth="1.35" strokeLinecap="round" />
                <path d="M 316 64 C 296 46, 278 38, 256 32" stroke="#FDF4E3" strokeWidth="1.1" strokeLinecap="round" />
                <path d="M 316 64 C 338 46, 358 36, 382 28" stroke="#F3D19C" strokeWidth="1.1" strokeLinecap="round" />
                {/* Disputed terracotta dashed branch */}
                <path
                  d="M 330 132 C 356 122, 378 134, 404 122"
                  stroke="#E07A5F"
                  strokeWidth="1.35"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  strokeOpacity={isDisputedAccent ? 1 : 0.74}
                />
                <circle cx="404" cy="122" r="4.5" stroke="#E07A5F" strokeWidth="1.2" strokeDasharray="2 2" />
                {/* Canopy buds */}
                {[
                  [260, 106],
                  [396, 92],
                  [316, 64],
                  [256, 32],
                  [382, 28],
                ].map(([nx, ny], idx) => (
                  <g key={`mbud-${idx}`} transform={`translate(${nx} ${ny})`}>
                    <circle cx="0" cy="0" r="3.5" fill={idx % 2 === 0 ? "#F3D19C" : "#FDF4E3"} />
                    <circle cx="0" cy="0" r="7.5" stroke="#C79D62" strokeWidth="0.9" strokeOpacity="0.65" />
                  </g>
                ))}
              </g>

              {/* MID BAND: Arabian Desert Dunes, 3-Camel Caravan, Oasis Palms, Bedouin Tent & Migration Atlas */}
              <g
                className="transition-opacity duration-500"
                style={{ opacity: isHomeFocus ? 0.36 : 0.28 }}
              >
                <path d="M 0 432 C 88 398, 162 454, 254 416 C 322 388, 376 426, 420 408" stroke="#F3D19C" strokeWidth="1.4" />
                <path d="M 0 462 C 98 432, 178 482, 274 446 C 342 420, 386 452, 420 438" stroke="#FDF4E3" strokeWidth="1.1" strokeOpacity="0.82" />
                <path d="M 0 492 C 110 468, 198 510, 294 478 C 356 456, 394 480, 420 470" stroke="#C79D62" strokeWidth="1" strokeDasharray="7 5" />

                {/* Curved Arabian migration arc + epistemic glyphs */}
                <path d="M 24 388 C 118 332, 232 324, 392 288" stroke="#F3D19C" strokeWidth="1.25" strokeDasharray="5 5" />
                <path
                  d="M 216 332 C 266 356, 316 368, 368 352"
                  stroke="#E07A5F"
                  strokeWidth="1.2"
                  strokeDasharray="3 5"
                  strokeOpacity={isDisputedAccent ? 0.95 : 0.68}
                />
                {/* Documented ● */}
                <g transform="translate(68 364)">
                  <circle cx="0" cy="0" r="9.5" stroke="#F3D19C" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="0" cy="0" r="4" fill="#F3D19C" />
                  <text x="14" y="3.5" fill="#FDF4E3" fontSize="8.5" fontFamily="monospace" letterSpacing="0.9">
                    HIJAZ · موثق
                  </text>
                </g>
                {/* Interpreted ◐ */}
                <g transform="translate(216 332)">
                  <circle cx="0" cy="0" r="11" stroke="#C79D62" strokeWidth="1.1" strokeDasharray="4 4" />
                  <path d="M 0 -4.5 A 4.5 4.5 0 0 1 0 4.5 Z" fill="#F3D19C" />
                  <circle cx="0" cy="0" r="4.5" stroke="#FDF4E3" strokeWidth="1" />
                  <text x="15" y="3.5" fill="#F3D19C" fontSize="8.5" fontFamily="monospace" letterSpacing="0.9">
                    NAJD · AL-WASHM
                  </text>
                </g>
                {/* Disputed ◍ */}
                <g transform="translate(368 352)">
                  <circle cx="0" cy="0" r="9.5" stroke="#E07A5F" strokeWidth="1.3" strokeOpacity={isDisputedAccent ? 1 : 0.75} />
                  <circle cx="0" cy="0" r="3.6" fill="#E07A5F" />
                </g>
              </g>

              {/* Engraved 3-Camel Caravan + Bedouin Tent + Oasis Palms along dune crest */}
              <g opacity="0.38">
                {/* Bedouin Tent (بيت الشعر) */}
                <g transform="translate(52 414) scale(0.86)">
                  <path
                    d="M -26 14 L -12 0 L 14 -3 L 30 14 M -12 0 L -12 14 M 14 -3 L 14 14 M -26 14 L -36 18 M 30 14 L 40 18"
                    stroke="#F3D19C"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                {/* Twin Oasis Date Palms */}
                <g transform="translate(106 414) scale(0.86)">
                  <path d="M 0 18 Q -3 0, -1 -20" stroke="#F3D19C" strokeWidth="1.35" strokeLinecap="round" />
                  <path
                    d="M -1 -20 Q -14 -26, -20 -16 M -1 -20 Q -12 -30, -4 -34 M -1 -20 Q 12 -30, 18 -18 M -1 -20 Q 14 -22, 16 -10"
                    stroke="#F3D19C"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                  />
                  <path d="M 14 18 Q 18 6, 17 -8" stroke="#FDF4E3" strokeWidth="1.1" strokeLinecap="round" />
                  <path d="M 17 -8 Q 7 -13, 4 -6 M 17 -8 Q 16 -17, 24 -15 M 17 -8 Q 27 -11, 29 -2" stroke="#FDF4E3" strokeWidth="1.05" strokeLinecap="round" />
                </g>
                {/* 3-Camel Caravan */}
                <g transform="translate(332 410) scale(0.95)">
                  <path
                    d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
                    stroke="#F3D19C"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                <g transform="translate(274 420) scale(0.86)">
                  <path
                    d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
                    stroke="#FDF4E3"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                <g transform="translate(222 430) scale(0.78)">
                  <path
                    d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
                    stroke="#C79D62"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>

              {/* LOWER BAND: Sharp 0px Stacked Archival Manuscript Folios + Lower Desert Ridge */}
              <g
                transform={swap ? "translate(292 612)" : "translate(52 612)"}
                className="transition-opacity duration-500"
                style={{ opacity: isSourcesFocus ? 0.38 : 0.26 }}
              >
                <rect x="6" y="4" width="60" height="76" transform="rotate(14 36 42)" stroke="#C79D62" strokeWidth="1.05" strokeDasharray="3 4" />
                <rect x="2" y="2" width="60" height="76" transform="rotate(-5 32 40)" stroke="#FDF4E3" strokeWidth="1.05" />
                <rect x="0" y="0" width="60" height="76" stroke="#F3D19C" strokeWidth="1.25" />
                <line x1="11" y1="16" x2="48" y2="16" stroke="#E07A5F" strokeWidth="1.4" />
                <line x1="11" y1="28" x2="46" y2="28" stroke="#FDF4E3" strokeWidth="0.95" />
                <line x1="11" y1="38" x2="42" y2="38" stroke="#FDF4E3" strokeWidth="0.95" />
                <line x1="11" y1="48" x2="48" y2="48" stroke="#FDF4E3" strokeWidth="0.95" />
                <line x1="11" y1="58" x2="34" y2="58" stroke="#C79D62" strokeWidth="0.95" />
              </g>
              {/* Dependency thread & unresolved node */}
              <path
                d={swap ? "M 284 652 C 224 646, 152 676, 86 668" : "M 122 652 C 186 646, 258 676, 336 668"}
                stroke="#C79D62"
                strokeWidth="1.1"
                strokeDasharray="4 5"
                opacity="0.28"
              />
              <circle cx={swap ? 78 : 344} cy="668" r="8" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="3 3" opacity="0.3" />

              {/* Bottom dune wave tying cycles together */}
              <path d="M 0 792 C 122 764, 248 812, 420 778" stroke="#F3D19C" strokeWidth="1" strokeDasharray="6 7" opacity="0.22" />
            </svg>
          );
        })}
      </div>

      {/* ── DESKTOP HERO & LOWER CONTINUATION (>= md) ── */}
      <svg
        className="hidden md:block absolute top-10 inset-x-0 h-[560px] w-full"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* ── LAYER 1: ARABIAN DESERT DUNE CONTOURS & HISTORICAL MIGRATION ATLAS ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isHomeFocus ? 0.34 : 0.26 }}
        >
          {/* Sweeping wind-sculpted sand dune crests (Najd / Al-Nafud) */}
          <path
            d="M 0 388 C 190 344, 340 412, 560 368 C 770 326, 980 398, 1210 356 C 1315 336, 1385 350, 1440 340"
            stroke="#F3D19C"
            strokeWidth="1.45"
          />
          <path
            d="M 0 420 C 220 382, 395 446, 625 402 C 845 360, 1055 432, 1275 390 C 1355 374, 1405 384, 1440 376"
            stroke="#FDF4E3"
            strokeWidth="1.15"
            strokeOpacity="0.82"
          />
          <path
            d="M 0 452 C 250 420, 440 478, 680 436 C 905 398, 1110 462, 1330 424 C 1385 414, 1418 420, 1440 416"
            stroke="#C79D62"
            strokeWidth="1.05"
            strokeDasharray="8 6"
          />
          <path
            d="M 0 486 C 280 462, 490 508, 740 474 C 960 444, 1165 496, 1440 462"
            stroke="#FDF4E3"
            strokeWidth="0.9"
            strokeDasharray="3 6"
            strokeOpacity="0.65"
          />

          {/* Historical Arabian Peninsula Migration Arc across regions */}
          <path
            d="M 88 364 C 280 288, 495 270, 720 228 C 930 190, 1125 224, 1348 168"
            stroke="#F3D19C"
            strokeWidth="1.35"
            strokeDasharray="6 6"
          />
          {/* Secondary contested migration branch */}
          <path
            d="M 720 228 C 840 264, 960 286, 1098 258"
            stroke="#E07A5F"
            strokeWidth="1.25"
            strokeDasharray="3 5"
            strokeOpacity={isDisputedAccent ? 0.95 : 0.65}
          />

          {/* Spatial Epistemic Atlas Nodes (matching Dawha DESIGN.md 3.2B) */}
          {/* 1. Documented (● موثق) — Hijaz / West */}
          <g transform="translate(188 326)">
            <circle cx="0" cy="0" r="11" stroke="#F3D19C" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="0" cy="0" r="4.5" fill="#F3D19C" />
            <text x="16" y="4" fill="#FDF4E3" fontSize="9.5" fontFamily="monospace" letterSpacing="1">
              HIJAZ · موثق
            </text>
          </g>

          {/* 2. Interpreted (◐ مقروء) — Najd / Al-Washm center */}
          <g transform="translate(720 228)">
            <circle cx="0" cy="0" r="13" stroke="#C79D62" strokeWidth="1.15" strokeDasharray="4 4" />
            <path d="M 0 -5 A 5 5 0 0 1 0 5 Z" fill="#F3D19C" />
            <circle cx="0" cy="0" r="5" stroke="#FDF4E3" strokeWidth="1.1" />
            <text x="18" y="4" fill="#F3D19C" fontSize="9.5" fontFamily="monospace" letterSpacing="1">
              NAJD · AL-WASHM
            </text>
          </g>

          {/* 3. Disputed (◍ متنازع عليه) — Secondary branch */}
          <g transform="translate(1098 258)">
            <circle
              cx="0"
              cy="0"
              r="11"
              stroke="#E07A5F"
              strokeWidth="1.35"
              strokeOpacity={isDisputedAccent ? 1 : 0.72}
            />
            <circle cx="0" cy="0" r="4" fill="#E07A5F" />
          </g>

          {/* 4. Unresolved (○ غير محسوم) — Far East */}
          <g transform="translate(1188 192)">
            <circle cx="0" cy="0" r="9" stroke="#FDF4E3" strokeWidth="1.15" strokeDasharray="3 3" />
          </g>
        </g>

        {/* ── LAYER 2: ENGRAVED CAMEL CARAVAN, OASIS PALMS & BEDOUIN TENT (بيت الشعر) ── */}
        <g opacity="0.34">
          {/* 3-Camel Arabian Caravan striding east-to-west along the dune crest */}
          {/* Lead Camel */}
          <g transform="translate(302 372) scale(1.08)">
            <path
              d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
              stroke="#F3D19C"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          {/* Lead tether line */}
          <path d="M 326 356 Q 348 364, 366 354" stroke="#FDF4E3" strokeWidth="0.8" strokeDasharray="2 3" />
          {/* Second Camel */}
          <g transform="translate(238 380) scale(0.96)">
            <path
              d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
              stroke="#FDF4E3"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <path d="M 260 366 Q 272 372, 280 374" stroke="#FDF4E3" strokeWidth="0.8" strokeDasharray="2 3" />
          {/* Third Camel */}
          <g transform="translate(180 390) scale(0.86)">
            <path
              d="M -22 6 C -19 2, -16 -5, -10 -7 C -5 -9, -1 -4, 3 -3 C 7 -2, 10 -6, 13 -13 C 15 -17, 19 -17, 22 -15 C 23 -14, 21 -12, 18 -12 C 15 -11, 14 -4, 12 2 C 11 7, 13 13, 14 18 M 7 4 L 6 18 M -11 5 L -14 18 M -17 4 L -20 17 M -22 6 L -25 11"
              stroke="#C79D62"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Bedouin Tent (بيت الشعر) & Oasis Palms at documented settlement ridge */}
          <g transform="translate(88 370)">
            {/* Tent canopy & guy ropes */}
            <path
              d="M -26 14 L -12 0 L 14 -3 L 30 14 M -12 0 L -12 14 M 14 -3 L 14 14 M -26 14 L -36 18 M 30 14 L 40 18"
              stroke="#F3D19C"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="-22" y1="14" x2="26" y2="14" stroke="#FDF4E3" strokeWidth="0.9" strokeOpacity="0.65" />
          </g>
          {/* Twin Oasis Date Palms */}
          <g transform="translate(142 368)">
            {/* Tall Palm */}
            <path d="M 0 18 Q -3 0, -1 -20" stroke="#F3D19C" strokeWidth="1.3" strokeLinecap="round" />
            <path
              d="M -1 -20 Q -14 -26, -20 -16 M -1 -20 Q -12 -30, -4 -34 M -1 -20 Q 12 -30, 18 -18 M -1 -20 Q 14 -22, 16 -10 M -1 -20 Q -10 -16, -15 -8"
              stroke="#F3D19C"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            {/* Shorter Palm */}
            <path d="M 14 18 Q 18 6, 17 -8" stroke="#FDF4E3" strokeWidth="1.1" strokeLinecap="round" />
            <path
              d="M 17 -8 Q 7 -13, 4 -6 M 17 -8 Q 16 -17, 24 -15 M 17 -8 Q 27 -11, 29 -2"
              stroke="#FDF4E3"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* ── LAYER 3: BRANCHING ANCESTRAL TREE (دَوْحة CANOPY) ON EAST FLANK ── */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isTreeFocus ? 0.36 : 0.24 }}
        >
          {/* Root Seal & Primary Trunk */}
          <circle cx="1312" cy="434" r="6" stroke="#F3D19C" strokeWidth="1.3" />
          <circle cx="1312" cy="434" r="2.2" fill="#F3D19C" />
          <path d="M 1312 428 C 1312 380, 1314 342, 1310 296" stroke="#F3D19C" strokeWidth="1.8" strokeLinecap="round" />

          {/* Generation 1 Verified Branches (solid brass/parchment) */}
          <path d="M 1310 318 C 1272 292, 1244 268, 1218 228" stroke="#F3D19C" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M 1310 302 C 1346 276, 1372 246, 1396 208" stroke="#FDF4E3" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M 1310 296 C 1304 252, 1296 218, 1292 174" stroke="#F3D19C" strokeWidth="1.45" strokeLinecap="round" />

          {/* Generation 2 Sub-Branches */}
          <path d="M 1248 264 C 1218 258, 1192 262, 1168 252" stroke="#FDF4E3" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M 1292 174 C 1266 146, 1244 128, 1214 114" stroke="#F3D19C" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 1292 174 C 1322 144, 1348 124, 1378 106" stroke="#FDF4E3" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 1218 228 C 1198 198, 1184 176, 1166 154" stroke="#C79D62" strokeWidth="1.1" strokeLinecap="round" />

          {/* Generation 2 Disputed Branch (dashed terracotta — epistemic honesty!) */}
          <path
            d="M 1310 262 C 1348 248, 1376 262, 1412 246"
            stroke="#E07A5F"
            strokeWidth="1.35"
            strokeDasharray="4 4"
            strokeLinecap="round"
            strokeOpacity={isDisputedAccent ? 1 : 0.72}
          />
          <circle cx="1412" cy="246" r="5" stroke="#E07A5F" strokeWidth="1.25" strokeDasharray="2 2" />

          {/* Canopy Node Seals & Leaf Buds */}
          {[
            [1218, 228],
            [1396, 208],
            [1292, 174],
            [1214, 114],
            [1378, 106],
            [1166, 154],
            [1168, 252],
          ].map(([nx, ny], idx) => (
            <g key={`bud-${idx}`} transform={`translate(${nx} ${ny})`}>
              <circle cx="0" cy="0" r="4" fill={idx % 2 === 0 ? "#F3D19C" : "#FDF4E3"} />
              <circle cx="0" cy="0" r="8.5" stroke="#C79D62" strokeWidth="0.9" strokeOpacity="0.65" />
            </g>
          ))}
        </g>

        {/* ── LAYER 4: ENGRAVED BRASS ASTROLABE COMPASS & SHARP 0PX MANUSCRIPT FOLIOS ── */}
        {/* West-Flank Engraved Brass Astrolabe & Compass Rose (cx=128, cy=148) */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isHomeFocus ? 0.34 : 0.26 }}
        >
          <circle cx="128" cy="148" r="98" stroke="#C79D62" strokeWidth="1.2" />
          <circle cx="128" cy="148" r="76" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="4 5" />
          <circle cx="128" cy="148" r="42" stroke="#F3D19C" strokeWidth="1.1" />
          {/* 12 Astrolabe Degree Ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const rad = (i * 30 * Math.PI) / 180;
            const x1 = 128 + Math.cos(rad) * 90;
            const y1 = 148 + Math.sin(rad) * 90;
            const x2 = 128 + Math.cos(rad) * 104;
            const y2 = 148 + Math.sin(rad) * 104;
            return (
              <line
                key={`ast-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 3 === 0 ? "#F3D19C" : "#FDF4E3"}
                strokeWidth={i % 3 === 0 ? "1.5" : "0.95"}
              />
            );
          })}
          {/* 4-Point Compass Star */}
          <path
            d="M 128 112 L 135 141 L 164 148 L 135 155 L 128 184 L 121 155 L 92 148 L 121 141 Z"
            stroke="#F3D19C"
            strokeWidth="1.2"
            fill="#C79D62"
            fillOpacity="0.12"
          />
          <circle cx="128" cy="148" r="3.5" fill="#F3D19C" />
        </g>

        {/* Sharp 0px Stacked Manuscript Folios (quoting Dawha source-stack-visual) */}
        <g
          className="transition-opacity duration-500"
          style={{ opacity: isSourcesFocus ? 0.34 : 0.2 }}
        >
          {/* Upper-Center Stacked Archival Folios */}
          <g transform="translate(866 64)">
            {/* Back rotated sheet (0px sharp corners) */}
            <rect
              x="6"
              y="4"
              width="62"
              height="78"
              transform="rotate(14 37 43)"
              stroke="#C79D62"
              strokeWidth="1.05"
              strokeDasharray="3 4"
            />
            {/* Middle sheet */}
            <rect
              x="2"
              y="2"
              width="62"
              height="78"
              transform="rotate(-5 33 41)"
              stroke="#FDF4E3"
              strokeWidth="1.05"
            />
            {/* Front archival folio with ruled manuscript text lines */}
            <rect x="0" y="0" width="62" height="78" stroke="#F3D19C" strokeWidth="1.25" />
            <line x1="12" y1="16" x2="50" y2="16" stroke="#E07A5F" strokeWidth="1.4" />
            <line x1="12" y1="28" x2="48" y2="28" stroke="#FDF4E3" strokeWidth="0.95" />
            <line x1="12" y1="38" x2="44" y2="38" stroke="#FDF4E3" strokeWidth="0.95" />
            <line x1="12" y1="48" x2="50" y2="48" stroke="#FDF4E3" strokeWidth="0.95" />
            <line x1="12" y1="58" x2="36" y2="58" stroke="#C79D62" strokeWidth="0.95" />
          </g>
          {/* Dependency thread from Manuscript Folio -> Canopy Tree */}
          <path
            d="M 936 102 C 1020 96, 1098 118, 1214 114"
            stroke="#C79D62"
            strokeWidth="1.05"
            strokeDasharray="4 5"
          />
        </g>
      </svg>

      {/* Subtle desktop lower-page continuation band */}
      <svg
        className="hidden md:block absolute top-[820px] inset-x-0 h-[500px] w-full opacity-[0.6]"
        viewBox="0 0 1440 500"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <g opacity="0.2">
          <path d="M 0 264 C 240 220, 480 296, 760 248 C 1020 204, 1240 268, 1440 236" stroke="#F3D19C" strokeWidth="1.25" />
          <path d="M 0 304 C 280 264, 520 332, 800 288 C 1060 246, 1260 304, 1440 276" stroke="#C79D62" strokeWidth="1" strokeDasharray="7 6" />
          <circle cx="1312" cy="186" r="64" stroke="#C79D62" strokeWidth="1.1" strokeDasharray="4 5" />
          <rect x="116" y="132" width="52" height="66" stroke="#F3D19C" strokeWidth="1.1" />
        </g>
      </svg>
    </div>
  );
}
