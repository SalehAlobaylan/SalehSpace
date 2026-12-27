"use client";

import { useEffect, useRef, useState } from "react";

interface EmadLiveMapLoopProps {
  src: string;
  alt: string;
  className?: string;
}

interface WindParticle {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

const BEACONS = [
  { x: 0.466, y: 0.528, color: "rgba(11, 122, 117, ", phase: 0.0, maxR: 22 },
  { x: 0.616, y: 0.413, color: "rgba(217, 138, 78, ", phase: 0.35, maxR: 16 },
  { x: 0.558, y: 0.625, color: "rgba(14, 139, 133, ", phase: 0.65, maxR: 20 },
  { x: 0.216, y: 0.35, color: "rgba(11, 122, 117, ", phase: 0.18, maxR: 16 },
];

export default function EmadLiveMapLoop({ src, alt, className = "" }: EmadLiveMapLoopProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: WindParticle[] = Array.from({ length: 28 }, () => ({
      x: (Math.random() * 2 - 1) * 0.9,
      y: (Math.random() * 2 - 1) * 0.9,
      speed: 0.008 + Math.random() * 0.009,
      len: 0.14 + Math.random() * 0.14,
      alpha: 0.38 + Math.random() * 0.45,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    const angle = 0.22; // ~102 deg bearing (ESE)
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    const draw = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      if (isVisible && !reducedMotion && w > 0 && h > 0) {
        const t = (now % 8000) / 8000;
        const lensX = w * 0.541;
        const lensY = h * 0.418;
        const lensR = Math.min(w, h) * 0.098;

        ctx.save();
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.clip();

        for (const p of particles) {
          p.x += dx * p.speed;
          p.y += dy * p.speed;
          if (p.x > 1.05 || p.y > 1.05) {
            p.x = -1.05 + Math.random() * 0.4;
            p.y = (Math.random() * 2 - 1) * 0.95;
          }
          const px = lensX + p.x * lensR;
          const py = lensY + p.y * lensR;
          const tx = px - dx * p.len * lensR;
          const ty = py - dy * p.len * lensR;

          const grad = ctx.createLinearGradient(tx, ty, px, py);
          grad.addColorStop(0, "rgba(11, 122, 117, 0)");
          grad.addColorStop(1, `rgba(11, 122, 117, ${(p.alpha * 0.72).toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
        ctx.restore();

        // Subtle Atmos spyglass rim pulse
        ctx.save();
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(11, 122, 117, ${(0.18 + 0.14 * Math.sin(t * Math.PI * 2)).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // Pulsing telemetry beacons on Riyadh, QA Gulf Watch & Presence clusters
        for (const b of BEACONS) {
          const localT = (t * 2 + b.phase) % 1;
          const radius = 4 + localT * b.maxR;
          const alpha = (1 - localT) * 0.55;
          ctx.beginPath();
          ctx.arc(w * b.x, h * b.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `${b.color}${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      if (isVisible && !reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    if (isVisible && !reducedMotion) {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isVisible, reducedMotion]);

  const animate = isVisible && !reducedMotion;

  return (
    <div ref={containerRef} className={`relative w-full overflow-hidden bg-[#DCE4E8] ${className}`}>
      <style>{`
        @keyframes emadCutoutDrift {
          0% { transform: scale(1.01) translate3d(0%, 0%, 0); }
          50% { transform: scale(1.04) translate3d(-0.7%, -0.4%, 0); }
          100% { transform: scale(1.01) translate3d(0%, 0%, 0); }
        }
        @keyframes emadLoopHairline {
          0% { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
      `}</style>
      <div
        className="relative w-full"
        style={{
          animation: animate ? "emadCutoutDrift 8s ease-in-out infinite" : "none",
          willChange: animate ? "transform" : "auto",
        }}
      >
        <img
          src={src}
          alt={alt}
          className="block h-auto w-full select-none object-cover"
          loading="lazy"
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>

      {/* Seamless 8s loop progress hairline */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-black/15">
        <div
          className="h-full w-full origin-left bg-[#B7D36B]"
          style={{
            animation: animate ? "emadLoopHairline 8s linear infinite" : "none",
            transform: animate ? undefined : "scaleX(0)",
          }}
        />
      </div>
    </div>
  );
}
