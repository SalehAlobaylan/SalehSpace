"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { CommitStory } from "@/lib/commitStoryTypes";

interface LivingMuralCanvasProps {
  muralUrl: string;
  stories: CommitStory[];
  focusedStoryId: string | null;
  hoveredRepo?: string | null;
  onSelectStory: (storyId: string | null) => void;
  isActive?: boolean;
}

interface MuralRegion {
  /** Normalized plane coordinates: x in [-0.5, 0.5], y in [-0.5, 0.5] */
  x: number;
  y: number;
  /** Camera zoom factor (1 = full mural, ~2.0 = focused vignette) */
  zoom: number;
}

/**
 * Maps each commit story semantically to its corresponding region
 * in the panoramic *ligne claire* world mural.
 */
function inferMuralRegion(story: CommitStory, index: number, total: number): MuralRegion {
  const titleRepo = `${story.repo_name} ${story.title}`.toLowerCase();
  const hay = `${titleRepo} ${story.explanation}`.toLowerCase();

  // Left: Arabian desert dunes, Najdi watchtower, oases & ornate brass compass
  if (/dawha|tribal|historical/.test(titleRepo) || /tribal/.test(hay)) {
    return { x: -0.32, y: -0.02, zoom: 1.92 };
  }
  // Center-left: Golden-arched transit concourse & converging turquoise tracks/bridge
  if (/gateway|unify|compute|sse|stream|python|go\b/.test(titleRepo)) {
    return { x: -0.15, y: -0.1, zoom: 1.98 };
  }
  // Top-center sky: Airplanes gliding along dotted golden flight routes
  if (/opensky|flight|aircraft|tracking/.test(hay)) {
    return { x: 0.04, y: 0.24, zoom: 2.05 };
  }
  // Upper right-center hill: Sunlit observatory radar domes sweeping turquoise beams + golden arcs
  if (/sensor|salvo|benchmark/.test(hay)) {
    return { x: 0.2, y: 0.16, zoom: 2.05 };
  }
  // Center-right bay & coastal horizon: 3D Defense Simulation Engine & Map Workbench
  if (/defense|shrapnel|radar|simulation/.test(hay)) {
    return { x: 0.12, y: 0.02, zoom: 1.88 };
  }
  // Right studio terrace: Sunlit feed studio, story cards & golden wave console
  if (/feed|diagnostic|studio|ranking/.test(hay)) {
    return { x: 0.36, y: -0.04, zoom: 2.0 };
  }
  // Lower right atelier: Cartography drafting tables & layered maps
  if (/map panels|coverage inventory|panels/.test(hay)) {
    return { x: 0.33, y: -0.22, zoom: 2.1 };
  }

  // Graceful fallback spread across the mural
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
  focusedStoryId,
  hoveredRepo = null,
  onSelectStory,
  isActive = true,
}: LivingMuralCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverPill, setHoverPill] = useState<{
    title: string;
    repo: string;
    x: number;
    y: number;
  } | null>(null);
  const [loaded, setLoaded] = useState(false);

  const storyRegions = useMemo(() => {
    const map = new Map<string, MuralRegion>();
    stories.forEach((s, idx) => {
      map.set(s.id, inferMuralRegion(s, idx, stories.length));
    });
    return map;
  }, [stories]);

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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const planeW = 16;
    const planeH = 9;
    const muralGroup = new THREE.Group();
    scene.add(muralGroup);

    // Load panoramic illustration texture cleanly
    const loader = new THREE.TextureLoader();
    let disposed = false;
    let muralTexture: THREE.Texture | null = null;

    const planeGeo = new THREE.PlaneGeometry(planeW, planeH, 1, 1);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    muralGroup.add(planeMesh);

    loader.load(muralUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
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

    // Subtle sunlit location beacons for Overview picking (invisible in Focus mode)
    const beaconTex = makeGlowTexture(0xffb703);
    const turquoiseTex = makeGlowTexture(0x40e0d0);
    const beaconsGroup = new THREE.Group();
    beaconsGroup.position.z = 0.08;
    muralGroup.add(beaconsGroup);

    const beaconEntries: Array<{
      story: CommitStory;
      holder: THREE.Group;
      halo: THREE.Sprite;
      ring: THREE.Mesh;
      hitTarget: THREE.Mesh;
    }> = [];

    storiesRef.current.forEach((story) => {
      const reg = storyRegionsRef.current.get(story.id);
      if (!reg) return;

      const holder = new THREE.Group();
      holder.position.set(reg.x * planeW, reg.y * planeH, 0);

      const isArch = story.category === "architecture";
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: isArch ? beaconTex : turquoiseTex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.scale.set(0.85, 0.85, 1);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 20),
        new THREE.MeshBasicMaterial({
          color: 0xfdf8ee,
          transparent: true,
          opacity: 0.95,
        })
      );
      core.position.z = 0.02;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.15, 0.21, 32),
        new THREE.MeshBasicMaterial({
          color: isArch ? 0xffb703 : 0x0b7a75,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      ring.position.z = 0.015;

      const hitTarget = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitTarget.userData = { storyId: story.id };

      holder.add(halo, ring, core, hitTarget);
      beaconsGroup.add(holder);
      beaconEntries.push({ story, holder, halo, ring, hitTarget });
    });

    // Subtle floating warm sunlit dust motes in front of the mural
    const dustCount = 34;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * planeW;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * planeH;
      dustPos[i * 3 + 2] = 0.25 + Math.random() * 0.6;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfff3d1,
      size: 0.08,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    muralGroup.add(dustPoints);

    // Compute exact fit distance so the 16:9 mural always fills the frame cleanly
    const getBaseDistance = () => {
      const fovRad = (camera.fov * Math.PI) / 180;
      const distH = (planeH * 0.5) / Math.tan(fovRad / 2);
      const distW = (planeW * 0.5) / (Math.tan(fovRad / 2) * camera.aspect);
      // Cover-leaning fit so no empty gaps show when zooming, slight breath in Overview
      return Math.min(distH, distW) * 1.02;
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

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouse.x = nx;
      mouse.y = ny;
      pointerNdc.set(nx, ny);

      if (!focusedIdRef.current) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          beaconEntries.map((b) => b.hitTarget),
          false
        );
        if (hits.length > 0) {
          const sid = hits[0].object.userData?.storyId as string | undefined;
          const found = beaconEntries.find((b) => b.story.id === sid);
          if (found) {
            hoveredStoryId = found.story.id;
            container.style.cursor = "pointer";
            setHoverPill({
              title: found.story.title,
              repo: found.story.repo_name,
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
            return;
          }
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

    const handleClick = () => {
      if (!focusedIdRef.current && hoveredStoryId) {
        onSelectStoryRef.current(hoveredStoryId);
      }
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    container.addEventListener("click", handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 180);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isActiveRef.current || document.hidden) return;

      const t = clock.getElapsedTime();

      // Smooth fade-in once texture is ready
      if (planeMat.map && planeMat.opacity < 1) {
        planeMat.opacity = Math.min(1, planeMat.opacity + 0.06);
      }

      const baseZ = getBaseDistance();
      const fid = focusedIdRef.current;
      const focusedRegion = fid ? storyRegionsRef.current.get(fid) : null;

      // Clamp target pan so the camera never exposes blank space outside the 16:9 mural
      const targetZoom = focusedRegion ? focusedRegion.zoom : 1.0;
      const targetZ = baseZ / targetZoom;

      const fovRad = (camera.fov * Math.PI) / 180;
      const visibleH = 2 * targetZ * Math.tan(fovRad / 2);
      const visibleW = visibleH * camera.aspect;
      const maxPanX = Math.max(0, (planeW - visibleW) * 0.48);
      const maxPanY = Math.max(0, (planeH - visibleH) * 0.48);

      const rawX = focusedRegion ? focusedRegion.x * planeW : 0;
      const rawY = focusedRegion ? focusedRegion.y * planeH : 0;

      const targetX = THREE.MathUtils.clamp(rawX, -maxPanX, maxPanX) + mouse.x * (focusedRegion ? 0.25 : 0.18);
      const targetY = THREE.MathUtils.clamp(rawY, -maxPanY, maxPanY) + mouse.y * (focusedRegion ? 0.16 : 0.12);

      // Silky damped glide between chapters
      camState.x += (targetX - camState.x) * 0.055;
      camState.y += (targetY - camState.y) * 0.055;
      camState.z += (targetZ - camState.z) * 0.055;

      camera.position.set(camState.x, camState.y, camState.z);
      camera.lookAt(camState.x * 0.94, camState.y * 0.94, 0);

      // Gentle subtle 2.5D tactile tilt
      const targetTiltY = mouse.x * 0.028;
      const targetTiltX = -mouse.y * 0.022;
      camState.tiltY += (targetTiltY - camState.tiltY) * 0.06;
      camState.tiltX += (targetTiltX - camState.tiltX) * 0.06;
      muralGroup.rotation.y = camState.tiltY;
      muralGroup.rotation.x = camState.tiltX;

      // Animate Overview beacons (quietly hidden in Focus Mode so the art shines uninterrupted)
      const showBeacons = !fid;
      beaconsGroup.visible = showBeacons;
      if (showBeacons) {
        beaconEntries.forEach((b, idx) => {
          const isHot =
            hoveredStoryId === b.story.id ||
            (hoveredRepoRef.current !== null && b.story.repo_name === hoveredRepoRef.current);
          const pulse = 1 + Math.sin(t * 2.4 + idx * 0.9) * 0.14;
          const targetS = (isHot ? 1.38 : 1.0) * pulse;
          b.holder.scale.lerp(new THREE.Vector3(targetS, targetS, 1), 0.14);
          (b.halo.material as THREE.SpriteMaterial).opacity = isHot ? 0.98 : 0.68;
        });
      }

      // Gentle drift of sunlit dust motes
      dustPoints.position.x = Math.sin(t * 0.18) * 0.28;
      dustPoints.position.y = Math.cos(t * 0.15) * 0.18;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      container.removeEventListener("click", handleClick);
      muralTexture?.dispose();
      beaconTex.dispose();
      turquoiseTex.dispose();
      renderer.dispose();
      setHoverPill(null);
    };
  }, [muralUrl]);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-1 md:p-3 select-none">
      {/* Editorial Gallery-Mounted Panoramic Print Frame */}
      <div className="relative w-full h-full max-h-[600px] rounded-2xl p-1.5 bg-[#FDF4E3]/15 border border-[#FDF4E3]/30 shadow-[0_24px_60px_rgba(4,54,51,0.28)] backdrop-blur-sm overflow-hidden">
        <div
          ref={containerRef}
          className="relative w-full h-full rounded-xl overflow-hidden bg-[#FDF8EE]/10"
        />

        {/* Subtle warm spotlight vignette when zoomed into a specific chapter */}
        <div
          className={`pointer-events-none absolute inset-1.5 rounded-xl transition-opacity duration-700 ${
            focusedStoryId ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(ellipse 72% 72% at 50% 50%, transparent 56%, rgba(8, 72, 68, 0.28) 100%)",
          }}
        />

        {/* Subtle loading shimmer while texture streams in */}
        {!loaded && (
          <div className="pointer-events-none absolute inset-1.5 rounded-xl bg-[#0E8B85]/40 animate-pulse" />
        )}

        {/* Quiet hover-only glass title pill in Overview */}
        {hoverPill && !focusedStoryId && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[130%] px-3 py-1.5 rounded-lg bg-[#096E69]/92 backdrop-blur-md border border-[#FDF4E3]/35 shadow-sm max-w-[260px]"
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
