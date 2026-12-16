"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import type { BeaconMap, CommitStory } from "@/lib/commitStoryTypes";
import { formatProjectName } from "@/lib/clippingDisplay";
import { trackClick } from "@/lib/trackClick";

interface LivingMuralCanvasProps {
  muralUrl: string;
  stories: CommitStory[];
  beacons?: BeaconMap;
  focusedStoryId: string | null;
  hoveredRepo?: string | null;
  onSelectStory: (storyId: string | null) => void;
  onStepStory?: (dir: -1 | 1) => void;
  locale?: "en" | "ar";
  isRTL?: boolean;
  isActive?: boolean;
}

interface MuralRegion {
  /** Normalized plane coordinates: x in [-0.5, 0.5], y in [-0.5, 0.5] */
  x: number;
  y: number;
  /** Camera zoom factor (1 = full mural, ~2.0 = focused vignette) */
  zoom: number;
}

interface PanHudState {
  canPan: boolean;
  offLeft: number;
  offRight: number;
  viewStart: number; // 0..1
  viewWidth: number; // 0..1
}

function inferFallbackMuralRegion(story: CommitStory, index: number, total: number): MuralRegion {
  const titleRepo = `${story.repo_name} ${story.title}`.toLowerCase();
  const hay = `${titleRepo} ${story.explanation}`.toLowerCase();

  if (/dawha|tribal|historical/.test(titleRepo) || /tribal/.test(hay)) {
    return { x: -0.32, y: -0.02, zoom: 1.92 };
  }
  if (/gateway|unify|compute|sse|stream|python|go\b/.test(titleRepo)) {
    return { x: -0.15, y: -0.1, zoom: 1.98 };
  }
  if (/opensky|flight|aircraft|tracking/.test(hay)) {
    return { x: 0.04, y: 0.24, zoom: 2.05 };
  }
  if (/sensor|salvo|benchmark/.test(hay)) {
    return { x: 0.2, y: 0.16, zoom: 2.05 };
  }
  if (/defense|shrapnel|radar|simulation/.test(hay)) {
    return { x: 0.12, y: 0.02, zoom: 1.88 };
  }
  if (/feed|diagnostic|studio|ranking/.test(hay)) {
    return { x: 0.36, y: -0.04, zoom: 2.0 };
  }
  if (/map panels|coverage inventory|panels/.test(hay)) {
    return { x: 0.33, y: -0.22, zoom: 2.1 };
  }

  const u = total <= 1 ? 0.5 : index / (total - 1);
  return {
    x: (u - 0.5) * 0.62,
    y: Math.sin(u * Math.PI * 2) * 0.14,
    zoom: 1.85,
  };
}

function makeGlowTexture(hex: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.92)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.32)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function LivingMuralCanvas({
  muralUrl,
  stories,
  beacons,
  focusedStoryId,
  hoveredRepo = null,
  onSelectStory,
  onStepStory,
  locale = "en",
  isRTL = false,
  isActive = true,
}: LivingMuralCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const panControlRef = useRef<{
    nudge: (dir: -1 | 1) => void;
    jumpToNormX: (normX: number) => void;
  } | null>(null);

  const [hoverPill, setHoverPill] = useState<{
    title: string;
    repo: string;
    x: number;
    y: number;
  } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [muralAspect, setMuralAspect] = useState<number>(4 / 3);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number } | null>(null);
  const [panHud, setPanHud] = useState<PanHudState>({
    canPan: false,
    offLeft: 0,
    offRight: 0,
    viewStart: 0,
    viewWidth: 1,
  });

  // On tablet/desktop (>= 768px), size the framed mural card to the largest
  // rectangle matching the mural's natural aspect ratio (e.g. 4:3 or 16:9)
  // that fits inside the available stage, preventing horizontal/vertical cropping.
  // On mobile (< 768px), keep w-full h-full with inertial pan.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const computeFrame = () => {
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setFrameSize(null);
        return;
      }
      const style = window.getComputedStyle(stage);
      const padX =
        parseFloat(style.paddingLeft || "0") + parseFloat(style.paddingRight || "0");
      const padY =
        parseFloat(style.paddingTop || "0") + parseFloat(style.paddingBottom || "0");
      const availW = Math.max(0, stage.clientWidth - padX);
      const availH = Math.max(0, Math.min(stage.clientHeight - padY, 860));
      if (availW < 40 || availH < 40) return;

      const bezel = 12;
      const innerMaxW = Math.max(100, availW - bezel);
      const innerMaxH = Math.max(100, availH - bezel);

      let innerW = innerMaxW;
      let innerH = innerW / muralAspect;
      if (innerH > innerMaxH) {
        innerH = innerMaxH;
        innerW = innerH * muralAspect;
      }

      const nextW = Math.floor(innerW + bezel);
      const nextH = Math.floor(innerH + bezel);
      setFrameSize((prev) =>
        prev && Math.abs(prev.width - nextW) <= 1 && Math.abs(prev.height - nextH) <= 1
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    computeFrame();
    const ro = new ResizeObserver(computeFrame);
    ro.observe(stage);
    window.addEventListener("resize", computeFrame);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", computeFrame);
    };
  }, [muralAspect]);

  const hasPersistedBeacons = useMemo(
    () => Boolean(beacons && Object.keys(beacons).length > 0),
    [beacons]
  );

  const storyRegions = useMemo(() => {
    const map = new Map<string, MuralRegion>();
    const fallbackEntries: Array<{ id: string; x: number; y: number; zoom: number }> = [];

    stories.forEach((s, idx) => {
      const saved = beacons?.[s.id];
      if (saved) {
        map.set(s.id, {
          x: saved.x - 0.5,
          y: 0.5 - saved.y,
          zoom: saved.zoom,
        });
      } else if (!hasPersistedBeacons) {
        const reg = inferFallbackMuralRegion(s, idx, stories.length);
        fallbackEntries.push({ id: s.id, ...reg });
      }
    });

    // Guarantee fallback beacons on legacy volumes never stack/overlap
    if (fallbackEntries.length > 1) {
      const minDist = 0.095;
      for (let pass = 0; pass < 10; pass++) {
        for (let i = 0; i < fallbackEntries.length; i++) {
          for (let j = i + 1; j < fallbackEntries.length; j++) {
            const a = fallbackEntries[i];
            const b = fallbackEntries[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            if (dist < minDist) {
              if (dist < 0.0001) {
                dx = 0.015;
                dy = 0.008;
                dist = Math.hypot(dx, dy);
              }
              const push = (minDist - dist) * 0.52;
              const ux = dx / dist;
              const uy = dy / dist;
              a.x = Math.max(-0.42, Math.min(0.42, a.x - ux * push));
              a.y = Math.max(-0.4, Math.min(0.4, a.y - uy * push));
              b.x = Math.max(-0.42, Math.min(0.42, b.x + ux * push));
              b.y = Math.max(-0.4, Math.min(0.4, b.y + uy * push));
            }
          }
        }
      }
    }

    for (const entry of fallbackEntries) {
      map.set(entry.id, { x: entry.x, y: entry.y, zoom: entry.zoom });
    }
    return map;
  }, [stories, beacons, hasPersistedBeacons]);

  // Normalized beacon dots for the 3px panorama scrubber
  const scrubberDots = useMemo(() => {
    const dots: Array<{ id: string; u: number; isArch: boolean }> = [];
    stories.forEach((s) => {
      const reg = storyRegions.get(s.id);
      if (reg) {
        dots.push({
          id: s.id,
          u: Math.max(0.03, Math.min(0.97, reg.x + 0.5)),
          isArch: s.category === "architecture",
        });
      }
    });
    return dots;
  }, [stories, storyRegions]);

  const focusedIdRef = useRef(focusedStoryId);
  focusedIdRef.current = focusedStoryId;

  const hoveredRepoRef = useRef(hoveredRepo);
  hoveredRepoRef.current = hoveredRepo;

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  const onSelectStoryRef = useRef(onSelectStory);
  onSelectStoryRef.current = onSelectStory;

  const storyRegionsRef = useRef(storyRegions);
  storyRegionsRef.current = storyRegions;

  const storiesRef = useRef(stories);
  storiesRef.current = stories;

  const localeRef = useRef(locale);
  localeRef.current = locale;

  const beaconsKey = useMemo(() => JSON.stringify(beacons || {}), [beacons]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setLoaded(false);
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 220);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);

    const isMobilePointer =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobilePointer,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobilePointer ? 1.5 : 2)
    );
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const planeH = 9;
    let planeW = 16;
    const muralGroup = new THREE.Group();
    scene.add(muralGroup);

    const loader = new THREE.TextureLoader();
    let disposed = false;
    let muralTexture: THREE.Texture | null = null;

    const planeGeo = new THREE.PlaneGeometry(1, planeH, 1, 1);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.scale.x = planeW;
    muralGroup.add(planeMesh);

    const beaconTex = makeGlowTexture(0xffb703);
    const turquoiseTex = makeGlowTexture(0x40e0d0);
    const beaconsGroup = new THREE.Group();
    beaconsGroup.position.z = 0.08;
    muralGroup.add(beaconsGroup);

    const isCoarsePointer =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(pointer: coarse)").matches);

    const beaconEntries: Array<{
      story: CommitStory;
      holder: THREE.Group;
      halo: THREE.Sprite;
      ring: THREE.Mesh;
      ripple: THREE.Mesh;
      hitTarget: THREE.Mesh;
    }> = [];

    storiesRef.current.forEach((story) => {
      const reg = storyRegionsRef.current.get(story.id);
      if (!reg) return;

      const holder = new THREE.Group();
      holder.position.set(reg.x * planeW, reg.y * planeH, 0);

      const isArch = story.category === "architecture";
      const accentColor = isArch ? 0xffb703 : 0x40e0d0;

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: isArch ? beaconTex : turquoiseTex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.scale.set(0.88, 0.88, 1);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 20),
        new THREE.MeshBasicMaterial({
          color: 0xfdf8ee,
          transparent: true,
          opacity: 0.96,
        })
      );
      core.position.z = 0.025;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.15, 0.21, 32),
        new THREE.MeshBasicMaterial({
          color: isArch ? 0xffb703 : 0x0b7a75,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        })
      );
      ring.position.z = 0.018;

      // Subtle breathing outer ripple ring so beacons clearly invite tapping
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.26, 32),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ripple.position.z = 0.01;

      const hitTarget = new THREE.Mesh(
        new THREE.CircleGeometry(isCoarsePointer ? 1.15 : 0.65, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitTarget.userData = { storyId: story.id };

      holder.add(halo, ripple, ring, core, hitTarget);
      beaconsGroup.add(holder);
      beaconEntries.push({ story, holder, halo, ring, ripple, hitTarget });
    });

    const repositionBeacons = () => {
      for (const b of beaconEntries) {
        const reg = storyRegionsRef.current.get(b.story.id);
        if (reg) {
          b.holder.position.set(reg.x * planeW, reg.y * planeH, 0);
        }
      }
    };

    loader.load(muralUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      const img = tex.image as { width?: number; height?: number } | undefined;
      if (img?.width && img?.height) {
        const aspect = img.width / img.height;
        planeW = planeH * aspect;
        planeMesh.scale.x = planeW;
        repositionBeacons();
        setMuralAspect((prev) => (Math.abs(prev - aspect) > 0.01 ? aspect : prev));
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      muralTexture = tex;
      planeMat.map = tex;
      planeMat.needsUpdate = true;
      setLoaded(true);
    });

    const dustCount = 30;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * planeH;
      dustPos[i * 3 + 2] = 0.25 + Math.random() * 0.6;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfff3d1,
      size: 0.08,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    muralGroup.add(dustPoints);

    const getBaseDistance = () => {
      const fovRad = (camera.fov * Math.PI) / 180;
      const distH = (planeH * 0.5) / Math.tan(fovRad / 2);
      const distW = (planeW * 0.5) / (Math.tan(fovRad / 2) * camera.aspect);
      return Math.min(distH, distW);
    };

    const camState = {
      x: 0,
      y: 0,
      z: getBaseDistance(),
      tiltX: 0,
      tiltY: 0,
    };
    camera.position.set(0, 0, camState.z);
    camera.lookAt(0, 0, 0);

    const mouse = { x: 0, y: 0 };
    const pointerNdc = new THREE.Vector2(-10, -10);
    const raycaster = new THREE.Raycaster();
    let hoveredStoryId: string | null = null;
    let overviewPanX = 0;
    let panVelocityX = 0;
    let dragState: {
      startX: number;
      lastX: number;
      startPanX: number;
      moved: boolean;
    } | null = null;

    // Expose programmatic edge-peek & scrubber controls to React HUD
    panControlRef.current = {
      nudge: (dir: -1 | 1) => {
        const baseZ = getBaseDistance();
        const fovRad = (camera.fov * Math.PI) / 180;
        const visibleW = 2 * baseZ * Math.tan(fovRad / 2) * camera.aspect;
        const maxPan = Math.max(0, (planeW - visibleW) * 0.49);
        const halfVis = visibleW * 0.46;

        // Jump smoothly to the nearest off-screen beacon in that direction if one exists
        const candidates = beaconEntries
          .map((b) => b.holder.position.x)
          .filter((bx) => (dir === -1 ? bx < camState.x - halfVis : bx > camState.x + halfVis))
          .sort((a, b) => (dir === -1 ? b - a : a - b));

        panVelocityX = 0;
        if (candidates.length > 0) {
          overviewPanX = THREE.MathUtils.clamp(candidates[0], -maxPan, maxPan);
        } else {
          overviewPanX = THREE.MathUtils.clamp(
            overviewPanX + dir * visibleW * 0.65,
            -maxPan,
            maxPan
          );
        }
      },
      jumpToNormX: (normX: number) => {
        const baseZ = getBaseDistance();
        const fovRad = (camera.fov * Math.PI) / 180;
        const visibleW = 2 * baseZ * Math.tan(fovRad / 2) * camera.aspect;
        const maxPan = Math.max(0, (planeW - visibleW) * 0.49);
        panVelocityX = 0;
        overviewPanX = THREE.MathUtils.clamp((normX - 0.5) * planeW, -maxPan, maxPan);
      },
    };

    const pickBeaconAtClient = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerNdc.set(nx, ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        beaconEntries.map((b) => b.hitTarget),
        false
      );
      if (hits.length === 0) return null;
      const sid = hits[0].object.userData?.storyId as string | undefined;
      return beaconEntries.find((b) => b.story.id === sid) ?? null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (!focusedIdRef.current) {
        const found = pickBeaconAtClient(e.clientX, e.clientY);
        if (found) {
          hoveredStoryId = found.story.id;
          container.style.cursor = "pointer";
          setHoverPill({
            title:
              localeRef.current === "ar" && found.story.title_ar
                ? found.story.title_ar
                : found.story.title,
            repo: formatProjectName(found.story, localeRef.current),
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
        if (hoveredStoryId !== null) {
          hoveredStoryId = null;
          container.style.cursor = "default";
          setHoverPill(null);
        }
      } else if (hoveredStoryId !== null) {
        hoveredStoryId = null;
        container.style.cursor = "default";
        setHoverPill(null);
      }
    };

    const handlePointerLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
      hoveredStoryId = null;
      container.style.cursor = "default";
      setHoverPill(null);
    };

    // Physics-grade inertial 1-finger pan across wide murals in Overview
    const handleTouchStart = (e: TouchEvent) => {
      if (focusedIdRef.current || e.touches.length !== 1) return;
      panVelocityX = 0;
      dragState = {
        startX: e.touches[0].clientX,
        lastX: e.touches[0].clientX,
        startPanX: overviewPanX,
        moved: false,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!dragState || focusedIdRef.current || e.touches.length !== 1) return;
      const curX = e.touches[0].clientX;
      const totalDx = curX - dragState.startX;
      const stepDx = curX - dragState.lastX;
      dragState.lastX = curX;
      if (Math.abs(totalDx) > 8) dragState.moved = true;

      const rect = container.getBoundingClientRect();
      if (rect.width > 0) {
        const worldPerPx = (planeW * 0.85) / rect.width;
        overviewPanX = dragState.startPanX - totalDx * worldPerPx;
        panVelocityX = -stepDx * worldPerPx * 0.72;
      }
    };

    const handleTouchEnd = () => {
      if (dragState) {
        setTimeout(() => {
          dragState = null;
        }, 40);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (focusedIdRef.current || dragState?.moved) return;
      const hit = pickBeaconAtClient(e.clientX, e.clientY);
      const targetStory =
        hit?.story ??
        (hoveredStoryId
          ? storiesRef.current.find((s) => s.id === hoveredStoryId) ?? null
          : null);
      if (targetStory) {
        trackClick("mural:beacon", targetStory.title, { repo: targetStory.repo_name });
        onSelectStoryRef.current(targetStory.id);
      }
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    container.addEventListener("click", handleClick);
    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: true });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 100);
        const h = Math.max(entry.contentRect.height, 100);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let lastHudKey = "";

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isActiveRef.current || document.hidden) return;

      const t = (performance.now() - startTime) * 0.001;

      if (planeMat.map && planeMat.opacity < 1) {
        planeMat.opacity = Math.min(1, planeMat.opacity + 0.06);
      }

      const fid = focusedIdRef.current;
      const focusedRegion = fid ? storyRegionsRef.current.get(fid) : null;
      const baseZ = getBaseDistance();

      const targetZoom = focusedRegion ? focusedRegion.zoom : 1.0;
      const targetZ = baseZ / targetZoom;

      const fovRad = (camera.fov * Math.PI) / 180;
      const visibleH = 2 * targetZ * Math.tan(fovRad / 2);
      const visibleW = visibleH * camera.aspect;
      const maxPanX = Math.max(0, (planeW - visibleW) * 0.49);
      const maxPanY = Math.max(0, (planeH - visibleH) * 0.49);

      if (!focusedRegion) {
        // Apply smooth inertial glide after touch release
        if (!dragState && Math.abs(panVelocityX) > 0.002) {
          overviewPanX += panVelocityX;
          panVelocityX *= 0.91;
        } else if (!dragState) {
          panVelocityX = 0;
        }
        overviewPanX = THREE.MathUtils.clamp(overviewPanX, -maxPanX, maxPanX);
      }

      const rawX = focusedRegion ? focusedRegion.x * planeW : overviewPanX;
      const rawY = focusedRegion ? focusedRegion.y * planeH : 0;
      const mx = isCoarsePointer ? 0 : mouse.x;
      const my = isCoarsePointer ? 0 : mouse.y;

      const targetX =
        THREE.MathUtils.clamp(rawX, -maxPanX, maxPanX) +
        mx * (focusedRegion ? 0.25 : 0.18);
      const targetY =
        THREE.MathUtils.clamp(rawY, -maxPanY, maxPanY) +
        my * (focusedRegion ? 0.16 : 0.12);

      camState.x += (targetX - camState.x) * 0.075;
      camState.y += (targetY - camState.y) * 0.075;
      camState.z += (targetZ - camState.z) * 0.075;

      camera.position.set(camState.x, camState.y, camState.z);
      camera.lookAt(camState.x * 0.94, camState.y * 0.94, 0);

      const targetTiltY = mx * 0.028;
      const targetTiltX = -my * 0.022;
      camState.tiltY += (targetTiltY - camState.tiltY) * 0.06;
      camState.tiltX += (targetTiltX - camState.tiltX) * 0.06;
      muralGroup.rotation.y = camState.tiltY;
      muralGroup.rotation.x = camState.tiltX;

      // Update Overview edge-peek counts & 3px scrubber bar state (throttled on change)
      if (!fid && planeW > 0) {
        const canPan = maxPanX > 0.35;
        let offLeft = 0;
        let offRight = 0;
        const leftBound = camState.x - visibleW * 0.47;
        const rightBound = camState.x + visibleW * 0.47;
        for (const b of beaconEntries) {
          const bx = b.holder.position.x;
          if (bx < leftBound) offLeft += 1;
          else if (bx > rightBound) offRight += 1;
        }
        const viewWidth = Math.min(1, visibleW / planeW);
        const viewStart = Math.max(
          0,
          Math.min(1 - viewWidth, (camState.x - visibleW * 0.5) / planeW + 0.5)
        );
        const hudKey = `${canPan ? 1 : 0}:${offLeft}:${offRight}:${Math.round(viewStart * 100)}:${Math.round(viewWidth * 100)}`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          setPanHud({ canPan, offLeft, offRight, viewStart, viewWidth });
        }
      }

      const showBeacons = !fid;
      beaconsGroup.visible = showBeacons;
      if (showBeacons) {
        const touchBoost = isCoarsePointer ? 1.18 : 1.0;
        beaconEntries.forEach((b, idx) => {
          const isHot =
            hoveredStoryId === b.story.id ||
            (hoveredRepoRef.current !== null && b.story.repo_name === hoveredRepoRef.current);
          const pulse = 1 + Math.sin(t * 2.4 + idx * 0.9) * 0.12;
          const targetS = (isHot ? 1.38 : touchBoost) * pulse;
          b.holder.scale.lerp(new THREE.Vector3(targetS, targetS, 1), 0.14);
          (b.halo.material as THREE.SpriteMaterial).opacity = isHot ? 0.98 : 0.72;

          // Expanding soft concentric ripple wave
          const phase = (t * 0.55 + idx * 0.23) % 1;
          const ripScale = 1 + phase * 1.15;
          b.ripple.scale.set(ripScale, ripScale, 1);
          (b.ripple.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * (isHot ? 0.65 : 0.42);
        });
      }

      dustPoints.position.x = Math.sin(t * 0.18) * 0.28;
      dustPoints.position.y = Math.cos(t * 0.15) * 0.18;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      panControlRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      container.removeEventListener("click", handleClick);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      muralTexture?.dispose();
      beaconTex.dispose();
      turquoiseTex.dispose();
      renderer.dispose();
      setHoverPill(null);
    };
  }, [muralUrl, beaconsKey]);

  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    panControlRef.current?.jumpToNormX(normX);
  };

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full flex items-center justify-center p-0 md:p-2 select-none"
    >
      <div
        style={
          frameSize
            ? { width: `${frameSize.width}px`, height: `${frameSize.height}px` }
            : undefined
        }
        className={`relative shrink-0 ${
          frameSize ? "" : "w-full h-full"
        } rounded-2xl p-1 md:p-1.5 bg-[#FDF4E3]/15 border border-[#FDF4E3]/30 shadow-[0_14px_34px_rgba(4,54,51,0.25)] md:backdrop-blur-sm overflow-hidden`}
      >
        <div
          ref={containerRef}
          className="relative w-full h-full rounded-xl overflow-hidden bg-[#FDF8EE]/10"
        />

        {/* Focus Spotlight Vignette */}
        <div
          className={`pointer-events-none absolute inset-1 md:inset-1.5 rounded-xl transition-opacity duration-700 ${
            focusedStoryId ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(ellipse 72% 72% at 50% 50%, transparent 56%, rgba(8, 72, 68, 0.28) 100%)",
          }}
        />

        {!loaded && (
          <div className="pointer-events-none absolute inset-1 md:inset-1.5 rounded-xl bg-[#0E8B85]/40 animate-pulse" />
        )}

        {/* OVERVIEW OFF-SCREEN EDGE PEEK INDICATORS (origin-aware bloom, auto-hide when edge reached) */}
        {!focusedStoryId && panHud.canPan && panHud.offLeft > 0 && (
          <button
            type="button"
            onClick={() => panControlRef.current?.nudge(-1)}
            aria-label="Pan left to see more clippings"
            className="tactile-press motion-hud-in origin-left absolute left-2.5 top-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-0.5 pl-1.5 pr-2 py-1 rounded-full bg-[#075B57]/82 backdrop-blur-md border border-[#FDF4E3]/35 text-[#FDF4E3] text-[11px] font-mono shadow-md hover:border-[#40E0D0] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-[#40E0D0]" />
            <span>{panHud.offLeft}</span>
          </button>
        )}

        {!focusedStoryId && panHud.canPan && panHud.offRight > 0 && (
          <button
            type="button"
            onClick={() => panControlRef.current?.nudge(1)}
            aria-label="Pan right to see more clippings"
            className="tactile-press motion-hud-in origin-right absolute right-2.5 top-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-0.5 pl-2 pr-1.5 py-1 rounded-full bg-[#075B57]/82 backdrop-blur-md border border-[#FDF4E3]/35 text-[#FDF4E3] text-[11px] font-mono shadow-md hover:border-[#40E0D0] cursor-pointer"
          >
            <span>{panHud.offRight}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#40E0D0]" />
          </button>
        )}

        {/* OVERVIEW 3px PANORAMA POSITION SCRUBBER (visible only when horizontally pannable) */}
        {!focusedStoryId && panHud.canPan && (
          <div
            onClick={handleScrubberClick}
            className="absolute bottom-3 left-6 right-6 z-20 py-2 cursor-pointer"
            aria-label="Panorama position"
          >
            <div className="relative h-1 rounded-full bg-[#075B57]/60 backdrop-blur-sm border border-[#FDF4E3]/20">
              {/* Viewport slice thumb */}
              <div
                className="absolute top-0 bottom-0 rounded-full bg-[#FDF4E3]/85 transition-all duration-100"
                style={{
                  left: `${panHud.viewStart * 100}%`,
                  width: `${panHud.viewWidth * 100}%`,
                }}
              />
              {/* Tiny beacon position dots */}
              {scrubberDots.map((dot) => (
                <span
                  key={dot.id}
                  className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${
                    dot.isArch ? "bg-[#FFB703]" : "bg-[#40E0D0]"
                  }`}
                  style={{ left: `${dot.u * 100}%` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* IN-CANVAS FOCUS CONTROLS: Quiet Back-to-Overview Pill + Subtle Edge Steppers */}
        {focusedStoryId && (
          <>
            <button
              type="button"
              onClick={() => onSelectStory(null)}
              className={`tactile-press motion-hud-in absolute top-3 ${
                isRTL ? "right-3 flex-row-reverse origin-top-right" : "left-3 origin-top-left"
              } z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#075B57]/82 backdrop-blur-md border border-[#FDF4E3]/30 text-[11px] font-mono text-[#FDF4E3] hover:border-[#40E0D0] cursor-pointer`}
            >
              <ArrowLeft className={`w-3 h-3 text-[#40E0D0] ${isRTL ? "rotate-180" : ""}`} />
              <span>{locale === "ar" ? "الكل" : "Overview"}</span>
            </button>

            {onStepStory && (
              <>
                <button
                  type="button"
                  onClick={() => onStepStory(isRTL ? 1 : -1)}
                  aria-label="Previous clipping"
                  className="tactile-press motion-hud-in origin-left absolute left-2.5 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-[#075B57]/70 backdrop-blur-md border border-[#FDF4E3]/25 text-[#FDF4E3]/90 hover:border-[#40E0D0] hover:text-[#40E0D0] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStepStory(isRTL ? -1 : 1)}
                  aria-label="Next clipping"
                  className="tactile-press motion-hud-in origin-right absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-[#075B57]/70 backdrop-blur-md border border-[#FDF4E3]/25 text-[#FDF4E3]/90 hover:border-[#40E0D0] hover:text-[#40E0D0] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </>
        )}

        {/* Quiet Hover-Only Title Pill on Desktop Overview */}
        {hoverPill && !focusedStoryId && (
          <div
            className="pointer-events-none motion-hud-in origin-bottom absolute z-20 -translate-x-1/2 -translate-y-[130%] px-3 py-1.5 rounded-lg bg-[#096E69]/92 backdrop-blur-md border border-[#FDF4E3]/35 shadow-sm max-w-[260px]"
            style={{ left: hoverPill.x, top: hoverPill.y }}
          >
            <div className="text-xs font-medium text-[#FDF4E3] truncate">
              {hoverPill.title}
            </div>
            <div className="text-[10px] font-mono text-[#40E0D0]">
              {hoverPill.repo}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
