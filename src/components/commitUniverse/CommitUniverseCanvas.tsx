"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { CommitStory } from "@/lib/commitStoryTypes";
import {
  buildOverviewConstellation,
  createSculptureForStory,
  type KineticSculpture,
  type OverviewCrystal,
} from "./sculptures";

interface CommitUniverseCanvasProps {
  stories: CommitStory[];
  focusedStoryId: string | null;
  hoveredRepo?: string | null;
  onSelectStory: (storyId: string | null) => void;
  isActive?: boolean;
}

export default function CommitUniverseCanvas({
  stories,
  focusedStoryId,
  hoveredRepo = null,
  onSelectStory,
  isActive = true,
}: CommitUniverseCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverPill, setHoverPill] = useState<{
    title: string;
    repo: string;
    x: number;
    y: number;
  } | null>(null);

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  const hoveredRepoRef = useRef(hoveredRepo);
  hoveredRepoRef.current = hoveredRepo;

  const onSelectStoryRef = useRef(onSelectStory);
  onSelectStoryRef.current = onSelectStory;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 8.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Warm sunlit gallery lighting (zero harsh shadows)
    const ambient = new THREE.AmbientLight(0xfdf4e3, 1.15);
    const keyLight = new THREE.DirectionalLight(0xfff4d6, 1.6);
    keyLight.position.set(5, 7, 6);
    const rimLight = new THREE.DirectionalLight(0x40e0d0, 1.35);
    rimLight.position.set(-6, 3, -5);
    scene.add(ambient, keyLight, rimLight);

    // Subtle floating golden starlight dust
    const dustCount = 55;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 10;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfdf4e3,
      size: 0.045,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Build either focused kinetic sculpture OR overview constellation
    const focusedStory = focusedStoryId
      ? stories.find((s) => s.id === focusedStoryId) ?? null
      : null;

    let activeSculpture: KineticSculpture | null = null;
    let overview: {
      group: THREE.Group;
      crystals: OverviewCrystal[];
      update: (t: number, hoveredId: string | null, hoveredRepo: string | null) => void;
    } | null = null;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    if (focusedStory) {
      activeSculpture = createSculptureForStory(focusedStory);
      rootGroup.add(activeSculpture.group);
      camera.position.set(0, 1.05, 7.1);
    } else {
      overview = buildOverviewConstellation(stories);
      rootGroup.add(overview.group);
      camera.position.set(0, 1.25, 8.6);
    }

    // Gentle directed mouse parallax + Overview crystal picking (touch-first safe)
    const isCoarsePointer =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const mouse = { x: 0, y: 0 };
    const pointerNdc = new THREE.Vector2(-10, -10);
    const raycaster = new THREE.Raycaster();
    let hoveredStoryId: string | null = null;

    const pickCrystalAtClient = (clientX: number, clientY: number) => {
      if (!overview) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerNdc.set(nx, ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        overview.crystals.map((c) => c.hitTarget),
        false
      );
      if (hits.length === 0) return null;
      const sid = hits[0].object.userData?.storyId as string | undefined;
      return overview.crystals.find((c) => c.story.id === sid) ?? null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (overview) {
        const found = pickCrystalAtClient(e.clientX, e.clientY);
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
        if (hoveredStoryId !== null) {
          hoveredStoryId = null;
          container.style.cursor = "default";
          setHoverPill(null);
        }
      }
    };

    const handlePointerLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
      hoveredStoryId = null;
      container.style.cursor = "default";
      setHoverPill(null);
    };

    const handleClick = (e: MouseEvent) => {
      if (!overview) return;
      const found = pickCrystalAtClient(e.clientX, e.clientY);
      const targetId = found?.story.id ?? hoveredStoryId;
      if (targetId) {
        onSelectStoryRef.current(targetId);
      }
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    container.addEventListener("click", handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Smooth animation loop with tab-visibility pause
    let rafId = 0;
    const startTime = performance.now();
    const baseCamX = camera.position.x;
    const baseCamY = camera.position.y;
    const baseCamZ = camera.position.z;

    // Gentle entrance scale-in
    rootGroup.scale.setScalar(0.92);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isActiveRef.current || document.hidden) return;

      const t = (performance.now() - startTime) * 0.001;

      // Smooth scale-in entrance
      rootGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);

      // Gentle directed camera parallax
      camera.position.x += (baseCamX + mouse.x * 0.65 - camera.position.x) * 0.05;
      camera.position.y += (baseCamY + mouse.y * 0.42 - camera.position.y) * 0.05;
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0, 0);

      dustPoints.rotation.y = t * 0.025;

      if (activeSculpture) {
        activeSculpture.update(t);
      } else if (overview) {
        overview.update(t, hoveredStoryId, hoveredRepoRef.current);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      container.removeEventListener("click", handleClick);
      setHoverPill(null);
      renderer.dispose();
    };
  }, [stories, focusedStoryId]);

  return (
    <div className="relative w-full h-full select-none">
      <div ref={containerRef} className="w-full h-full" />

      {/* Quiet hover-only glass title pill in Overview */}
      {hoverPill && !focusedStoryId && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[125%] px-3 py-1.5 rounded-lg bg-[#086A66]/90 backdrop-blur-md border border-[#40E0D0]/35 shadow-sm max-w-[260px]"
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
  );
}
