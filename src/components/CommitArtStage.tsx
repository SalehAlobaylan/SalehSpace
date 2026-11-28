"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

interface CommitArtStageProps {
  imageUrl: string | null;
  fallbackHeroUrl: string | null;
  title: string;
  subtitle?: string;
  isOverview: boolean;
  isFallback?: boolean;
}

const MOTES = [
  { left: "14%", top: "20%", size: 4, delay: "0s", duration: "7s" },
  { left: "82%", top: "18%", size: 3, delay: "1.4s", duration: "8.5s" },
  { left: "74%", top: "76%", size: 4, delay: "0.7s", duration: "6.8s" },
  { left: "22%", top: "78%", size: 3, delay: "2.1s", duration: "9s" },
  { left: "52%", top: "12%", size: 3, delay: "1.1s", duration: "7.6s" },
  { left: "88%", top: "48%", size: 4, delay: "2.8s", duration: "8.2s" },
];

export default function CommitArtStage({
  imageUrl,
  fallbackHeroUrl,
  title,
  isOverview,
  isFallback = false,
}: CommitArtStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const activeSrc = imageUrl || fallbackHeroUrl;

  useEffect(() => {
    if (!activeSrc) return;
    const img = new Image();
    img.src = activeSrc;
    if (img.complete) {
      setLoadedSrc(activeSrc);
    }
  }, [activeSrc]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 6.5,
      ry: nx * 8,
      gx: 50 + nx * 24,
      gy: 50 + ny * 24,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  if (!activeSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center space-y-2 px-6">
          <Sparkles className="w-6 h-6 text-[#40E0D0] mx-auto opacity-80" />
          <p className="text-sm font-mono text-[#FDF4E3]/70">
            Illustration pending sync
          </p>
        </div>
      </div>
    );
  }

  const isReady = loadedSrc === activeSrc;

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
      style={{ perspective: "1200px" }}
    >
      {/* Dynamic Sunlit Turquoise + Warm Honey Backlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700 ease-out"
        style={{
          background: `radial-gradient(ellipse 62% 58% at ${tilt.gx}% ${tilt.gy}%, rgba(64, 224, 208, 0.24) 0%, rgba(255, 183, 3, 0.12) 38%, rgba(11, 122, 117, 0) 74%)`,
        }}
      />

      {/* Subtle Floating Sunlit Motes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {MOTES.map((m, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-[#FDF4E3]/70 animate-pulse"
            style={{
              left: m.left,
              top: m.top,
              width: `${m.size}px`,
              height: `${m.size}px`,
              animationDelay: m.delay,
              animationDuration: m.duration,
              boxShadow: "0 0 12px rgba(255, 183, 3, 0.65)",
            }}
          />
        ))}
      </div>

      {/* Borderless 2.5D Feathered Art Print */}
      <div
        className="relative w-full h-full max-w-[820px] max-h-[580px] flex items-center justify-center p-2 md:p-5 transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
        }}
      >
        <div
          className={`relative flex items-center justify-center max-w-full max-h-full transition-all duration-500 ease-out ${
            isReady ? "opacity-100 scale-100" : "opacity-0 scale-[0.985]"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={activeSrc}
            src={activeSrc}
            alt={title}
            onLoad={() => setLoadedSrc(activeSrc)}
            draggable={false}
            className={`max-w-full max-h-[540px] w-auto h-auto object-contain transition-transform duration-700 ${
              isOverview ? "scale-[1.01]" : "scale-100"
            }`}
            style={{
              maskImage:
                "radial-gradient(ellipse 76% 76% at 50% 50%, black 52%, rgba(0,0,0,0.72) 72%, transparent 98%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 76% 76% at 50% 50%, black 52%, rgba(0,0,0,0.72) 72%, transparent 98%)",
              filter: "drop-shadow(0 24px 48px rgba(4, 52, 50, 0.24))",
            }}
          />
        </div>

        {/* Quiet indicator only when falling back to Hero mural for an un-illustrated chapter */}
        {isFallback && !isOverview && (
          <div className="pointer-events-none absolute bottom-4 right-5 px-2.5 py-1 rounded-full bg-[#096965]/75 backdrop-blur-md border border-[#40E0D0]/25 text-[10px] font-mono text-[#FDF4E3]/80">
            World Mural · chapter art pending
          </div>
        )}
      </div>
    </div>
  );
}
