import * as THREE from "three";
import type { CommitStory } from "@/lib/commitStoryTypes";

export type SculptureKind =
  | "globe_flights"
  | "topographic_atlas"
  | "radar_salvo"
  | "prism_gateway"
  | "glass_feed"
  | "map_layers";

export interface KineticSculpture {
  group: THREE.Group;
  update: (t: number) => void;
}

const TURQUOISE = 0x40e0d0;
const HONEY = 0xffb703;
const CREAM = 0xfdf4e3;
const SOFT_TEAL = 0x1aa69a;

export function inferSculptureKind(story: CommitStory): SculptureKind {
  const titleRepo = `${story.repo_name} ${story.title}`.toLowerCase();
  const hay = `${titleRepo} ${story.explanation}`.toLowerCase();
  if (/opensky|flight|aircraft|tracking/.test(hay)) return "globe_flights";
  if (/salvo|defense|shrapnel|sensor|radar|benchmark/.test(hay)) return "radar_salvo";
  if (/dawha|tribal|historical/.test(titleRepo) || /tribal/.test(hay)) return "topographic_atlas";
  if (/gateway|unify|compute|sse|stream|python|go\b/.test(titleRepo)) return "prism_gateway";
  if (/feed|diagnostic|studio|ranking/.test(hay)) return "glass_feed";
  return "map_layers";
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
  grad.addColorStop(0, `rgba(${r},${g},${b},0.65)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function addSoftHalo(parent: THREE.Object3D, hex: number, scale: number, y = 0) {
  const mat = new THREE.SpriteMaterial({
    map: makeGlowTexture(hex),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.75,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.position.set(0, y, 0);
  parent.add(sprite);
  return sprite;
}

function makeThinRing(radius: number, color: number, opacity = 0.65, segments = 96): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineLoop(geo, mat);
}

// ---------------------------------------------------------------------------
// 1. GLOBE FLIGHTS (OpenSky Live Tracking & Map Overhaul)
// ---------------------------------------------------------------------------
function buildGlobeFlights(): KineticSculpture {
  const group = new THREE.Group();
  addSoftHalo(group, TURQUOISE, 6.2, 0);

  const globeGroup = new THREE.Group();
  globeGroup.rotation.z = 0.2;
  group.add(globeGroup);

  const R = 1.85;
  // Translucent glass sphere core
  const glassCore = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.96, 40, 32),
    new THREE.MeshPhysicalMaterial({
      color: SOFT_TEAL,
      transparent: true,
      opacity: 0.16,
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 1,
      depthWrite: false,
    })
  );
  globeGroup.add(glassCore);

  // Fine latitude rings
  [-0.62, -0.32, 0, 0.32, 0.62].forEach((lat, idx) => {
    const r = Math.cos(lat * Math.PI * 0.5) * R;
    const y = Math.sin(lat * Math.PI * 0.5) * R;
    const ring = makeThinRing(r, idx === 2 ? CREAM : TURQUOISE, idx === 2 ? 0.6 : 0.32);
    ring.position.y = y;
    globeGroup.add(ring);
  });

  // Fine meridian rings
  for (let i = 0; i < 6; i++) {
    const mer = makeThinRing(R, TURQUOISE, 0.25);
    mer.rotation.x = Math.PI / 2;
    mer.rotation.z = (i / 6) * Math.PI;
    globeGroup.add(mer);
  }

  // Great-circle flight arcs + gliding golden light beacons
  const flightSpecs = [
    { start: [0.4, 0.7], end: [2.2, -0.2], speed: 0.22, phase: 0.0 },
    { start: [-0.8, 0.3], end: [1.1, 0.8], speed: 0.18, phase: 0.35 },
    { start: [1.9, 0.45], end: [3.8, -0.35], speed: 0.25, phase: 0.65 },
    { start: [2.8, -0.5], end: [4.9, 0.5], speed: 0.2, phase: 0.15 },
    { start: [-1.8, -0.2], end: [0.5, -0.55], speed: 0.23, phase: 0.8 },
  ];

  const toVec = (lon: number, lat: number, rad: number) =>
    new THREE.Vector3(
      Math.cos(lat) * Math.cos(lon) * rad,
      Math.sin(lat) * rad,
      Math.cos(lat) * Math.sin(lon) * rad
    );

  const flyers: Array<{ curve: THREE.QuadraticBezierCurve3; dot: THREE.Mesh; speed: number; phase: number }> = [];

  for (const spec of flightSpecs) {
    const p0 = toVec(spec.start[0], spec.start[1], R * 1.01);
    const p2 = toVec(spec.end[0], spec.end[1], R * 1.01);
    const mid = p0.clone().add(p2).normalize().multiplyScalar(R * 1.38);
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);

    const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineBasicMaterial({ color: HONEY, transparent: true, opacity: 0.48 })
    );
    globeGroup.add(arcLine);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshBasicMaterial({ color: CREAM })
    );
    addSoftHalo(dot, HONEY, 0.42);
    globeGroup.add(dot);
    flyers.push({ curve, dot, speed: spec.speed, phase: spec.phase });
  }

  // Outer celestial hairline ring
  const outerRing = makeThinRing(R * 1.35, CREAM, 0.28);
  outerRing.rotation.x = 0.25;
  group.add(outerRing);

  return {
    group,
    update: (t: number) => {
      globeGroup.rotation.y = t * 0.16;
      outerRing.rotation.y = -t * 0.08;
      for (const f of flyers) {
        const u = (t * f.speed + f.phase) % 1;
        f.curve.getPoint(u, f.dot.position);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 2. TOPOGRAPHIC ATLAS (Dawha Historical Tribal Atlas)
// ---------------------------------------------------------------------------
function buildTopographicAtlas(): KineticSculpture {
  const group = new THREE.Group();
  addSoftHalo(group, HONEY, 6.0, 0.2);

  // Sculpted desert-dune / cartographic elevation contour ribbons
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.y = -0.35;
  group.add(ribbonGroup);

  const lines: Array<{ line: THREE.Line; zPos: number; basePts: THREE.Vector3[] }> = [];
  const rows = 15;
  const cols = 48;
  const width = 4.8;
  const depth = 3.2;

  for (let r = 0; r < rows; r++) {
    const nz = r / (rows - 1) - 0.5;
    const zPos = nz * depth;
    const pts: THREE.Vector3[] = [];
    for (let c = 0; c < cols; c++) {
      const nx = c / (cols - 1) - 0.5;
      const x = nx * width;
      const dist = Math.hypot(nx * 1.4, nz * 1.6);
      const ridge =
        Math.exp(-dist * dist * 3.2) * 0.85 +
        Math.sin(nx * 5.2 + nz * 2.4) * 0.18 * Math.max(0, 1 - dist);
      pts.push(new THREE.Vector3(x, ridge, zPos));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const isAccent = r % 3 === 0;
    const mat = new THREE.LineBasicMaterial({
      color: isAccent ? HONEY : r % 2 === 0 ? CREAM : TURQUOISE,
      transparent: true,
      opacity: isAccent ? 0.72 : 0.38,
    });
    const line = new THREE.Line(geo, mat);
    ribbonGroup.add(line);
    lines.push({ line, zPos, basePts: pts });
  }

  // Delicate floating brass astrolabe / compass above the terrain
  const astrolabe = new THREE.Group();
  astrolabe.position.y = 1.25;
  group.add(astrolabe);

  const ringA = makeThinRing(1.05, HONEY, 0.75);
  const ringB = makeThinRing(0.74, CREAM, 0.55);
  ringB.rotation.x = Math.PI * 0.28;
  const ringC = makeThinRing(0.42, TURQUOISE, 0.65);
  ringC.rotation.z = Math.PI * 0.35;
  astrolabe.add(ringA, ringB, ringC);

  // Fine compass needle diamond
  const needleGeo = new THREE.ConeGeometry(0.06, 0.95, 4);
  const needleN = new THREE.Mesh(
    needleGeo,
    new THREE.MeshBasicMaterial({ color: HONEY })
  );
  needleN.rotation.z = -Math.PI / 2;
  needleN.position.x = 0.48;
  const needleS = new THREE.Mesh(
    needleGeo,
    new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.7 })
  );
  needleS.rotation.z = Math.PI / 2;
  needleS.position.x = -0.48;
  const needleGroup = new THREE.Group();
  needleGroup.add(needleN, needleS);
  astrolabe.add(needleGroup);

  return {
    group,
    update: (t: number) => {
      ribbonGroup.rotation.y = Math.sin(t * 0.22) * 0.14;
      astrolabe.position.y = 1.25 + Math.sin(t * 0.9) * 0.08;
      ringB.rotation.y = t * 0.35;
      ringC.rotation.x = t * 0.42;
      needleGroup.rotation.y = Math.sin(t * 0.65) * 0.45 + t * 0.18;

      for (let i = 0; i < lines.length; i++) {
        const { line, basePts } = lines[i];
        const pos = line.geometry.attributes.position as THREE.BufferAttribute;
        for (let j = 0; j < basePts.length; j++) {
          const bp = basePts[j];
          const wave = Math.sin(t * 0.9 + bp.x * 0.9 + bp.z * 0.7) * 0.055;
          pos.setY(j, bp.y + wave);
        }
        pos.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 3. RADAR SALVO (3D Defense Simulation, Sensor Coverage & AI Benchmark)
// ---------------------------------------------------------------------------
function buildRadarSalvo(): KineticSculpture {
  const group = new THREE.Group();
  group.position.y = -0.55;
  addSoftHalo(group, TURQUOISE, 6.4, 0.9);

  // Concentric razor-thin coverage rings
  [0.8, 1.5, 2.25, 2.95].forEach((r, idx) => {
    const ring = makeThinRing(r, idx === 3 ? CREAM : TURQUOISE, idx === 3 ? 0.5 : 0.34);
    group.add(ring);
  });

  // Translucent crystalline sensor hemisphere
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshPhysicalMaterial({
      color: TURQUOISE,
      transparent: true,
      opacity: 0.12,
      roughness: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  group.add(dome);

  // Silky sweeping radar fan
  const sweepGeo = new THREE.CircleGeometry(2.9, 32, 0, Math.PI * 0.24);
  sweepGeo.rotateX(-Math.PI / 2);
  const sweep = new THREE.Mesh(
    sweepGeo,
    new THREE.MeshBasicMaterial({
      color: TURQUOISE,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  sweep.position.y = 0.02;
  group.add(sweep);

  // Graceful golden parabolic trajectories + animated intercept pulses
  const trajectories: Array<{
    curve: THREE.QuadraticBezierCurve3;
    pulse: THREE.Mesh;
    speed: number;
    phase: number;
  }> = [];

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.45;
    const start = new THREE.Vector3(Math.cos(angle) * 2.9, 0.05, Math.sin(angle) * 2.9);
    const end = new THREE.Vector3(Math.cos(angle + 0.5) * 0.35, 1.15 + (i % 2) * 0.35, Math.sin(angle + 0.5) * 0.35);
    const ctrl = start.clone().lerp(end, 0.45);
    ctrl.y += 1.55;
    const curve = new THREE.QuadraticBezierCurve3(start, ctrl, end);

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(42)),
      new THREE.LineBasicMaterial({ color: HONEY, transparent: true, opacity: 0.55 })
    );
    group.add(line);

    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 12, 12),
      new THREE.MeshBasicMaterial({ color: CREAM })
    );
    addSoftHalo(pulse, HONEY, 0.46);
    group.add(pulse);
    trajectories.push({ curve, pulse, speed: 0.28 + i * 0.04, phase: i * 0.25 });
  }

  return {
    group,
    update: (t: number) => {
      sweep.rotation.y = -t * 0.75;
      group.rotation.y = t * 0.09;
      for (const tr of trajectories) {
        const u = (t * tr.speed + tr.phase) % 1;
        tr.curve.getPoint(u, tr.pulse.position);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 4. PRISM GATEWAY (Unify Go Gateway with Python Sim Compute Hub)
// ---------------------------------------------------------------------------
function buildPrismGateway(): KineticSculpture {
  const group = new THREE.Group();
  addSoftHalo(group, HONEY, 5.8, 0);

  // Central suspended brushed-gold & frosted-glass prism ring (the unified gateway)
  const ringGroup = new THREE.Group();
  group.add(ringGroup);

  const outerHalo = makeThinRing(1.18, HONEY, 0.85);
  outerHalo.rotation.z = Math.PI / 2;
  const innerHalo = makeThinRing(0.86, CREAM, 0.65);
  innerHalo.rotation.z = Math.PI / 2;
  const glassLens = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.045, 20, 72),
    new THREE.MeshPhysicalMaterial({
      color: CREAM,
      emissive: HONEY,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  glassLens.rotation.y = Math.PI / 2;
  ringGroup.add(outerHalo, innerHalo, glassLens);

  // 4 slender turquoise input streams converging through the prism into 1 unified golden stream
  const streamPulses: Array<{ curve: THREE.CatmullRomCurve3; dot: THREE.Mesh; speed: number; phase: number }> = [];
  const offsets = [
    [-2.8, 1.15, -0.7],
    [-2.8, 0.4, 0.9],
    [-2.8, -0.45, -0.8],
    [-2.8, -1.15, 0.65],
  ];

  offsets.forEach(([x0, y0, z0], idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3(-1.25, y0 * 0.45, z0 * 0.45),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1.35, Math.sin(idx * 1.5) * 0.16, Math.cos(idx * 1.5) * 0.16),
      new THREE.Vector3(2.9, Math.sin(idx * 1.5) * 0.24, Math.cos(idx * 1.5) * 0.24),
    ]);

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
      new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? TURQUOISE : CREAM,
        transparent: true,
        opacity: 0.52,
      })
    );
    group.add(line);

    for (let p = 0; p < 2; p++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 12),
        new THREE.MeshBasicMaterial({ color: p === 0 ? HONEY : CREAM })
      );
      addSoftHalo(dot, p === 0 ? HONEY : TURQUOISE, 0.4);
      group.add(dot);
      streamPulses.push({
        curve,
        dot,
        speed: 0.26,
        phase: idx * 0.18 + p * 0.5,
      });
    }
  });

  return {
    group,
    update: (t: number) => {
      ringGroup.rotation.x = t * 0.32;
      group.rotation.y = Math.sin(t * 0.25) * 0.22;
      for (const sp of streamPulses) {
        const u = (t * sp.speed + sp.phase) % 1;
        sp.curve.getPoint(u, sp.dot.position);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 5. GLASS FEED (Feed Diagnostic Studio & Workspace UX)
// ---------------------------------------------------------------------------
function buildGlassFeed(): KineticSculpture {
  const group = new THREE.Group();
  addSoftHalo(group, TURQUOISE, 5.8, 0);

  const panes: THREE.Group[] = [];
  const count = 5;

  for (let i = 0; i < count; i++) {
    const pane = new THREE.Group();
    const x = (i - (count - 1) / 2) * 0.85;
    const z = -Math.abs(i - 2) * 0.35;
    pane.position.set(x, 0, z);
    pane.rotation.y = -0.28 + i * 0.05;

    const geo = new THREE.BoxGeometry(1.15, 1.55, 0.025);
    const glass = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        color: i === 2 ? CREAM : TURQUOISE,
        transparent: true,
        opacity: i === 2 ? 0.22 : 0.13,
        roughness: 0.15,
        depthWrite: false,
      })
    );
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: i === 2 ? HONEY : CREAM,
        transparent: true,
        opacity: i === 2 ? 0.85 : 0.42,
      })
    );
    pane.add(glass, edges);
    group.add(pane);
    panes.push(pane);
  }

  // Luminous golden diagnostic signal wave weaving through the glass panes
  const wavePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    wavePts.push(new THREE.Vector3((u - 0.5) * 4.8, 0, 0.35));
  }
  const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePts);
  const waveLine = new THREE.Line(
    waveGeo,
    new THREE.LineBasicMaterial({ color: HONEY, transparent: true, opacity: 0.85 })
  );
  group.add(waveLine);

  return {
    group,
    update: (t: number) => {
      group.rotation.y = Math.sin(t * 0.25) * 0.15;
      panes.forEach((p, idx) => {
        p.position.y = Math.sin(t * 1.0 + idx * 0.65) * 0.18;
      });
      const pos = waveLine.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= 60; i++) {
        const x = pos.getX(i);
        pos.setY(i, Math.sin(x * 1.45 - t * 2.1) * 0.42 * Math.cos(x * 0.35));
      }
      pos.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// 6. MAP LAYERS (Redesigned Map Panels & Coverage Inventory)
// ---------------------------------------------------------------------------
function buildMapLayers(): KineticSculpture {
  const group = new THREE.Group();
  addSoftHalo(group, TURQUOISE, 5.8, 0);

  const layers: THREE.Group[] = [];
  const yLevels = [-0.7, 0, 0.7];

  yLevels.forEach((y, idx) => {
    const layer = new THREE.Group();
    layer.position.y = y;

    const geo = new THREE.BoxGeometry(2.8 - idx * 0.22, 0.025, 2.0 - idx * 0.16);
    const plate = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        color: idx === 1 ? TURQUOISE : CREAM,
        transparent: true,
        opacity: 0.14,
        roughness: 0.15,
        depthWrite: false,
      })
    );
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: idx === 2 ? HONEY : CREAM,
        transparent: true,
        opacity: idx === 2 ? 0.82 : 0.42,
      })
    );
    const ring = makeThinRing(0.62 - idx * 0.1, idx === 2 ? HONEY : TURQUOISE, 0.62);
    ring.position.y = 0.03;

    layer.add(plate, frame, ring);
    group.add(layer);
    layers.push(layer);
  });

  group.rotation.x = 0.35;

  return {
    group,
    update: (t: number) => {
      group.rotation.y = t * 0.18;
      layers.forEach((l, idx) => {
        l.position.y = yLevels[idx] + Math.sin(t * 0.95 + idx * 0.9) * 0.08;
      });
    },
  };
}

export function createSculptureForStory(story: CommitStory): KineticSculpture {
  const kind = inferSculptureKind(story);
  switch (kind) {
    case "globe_flights":
      return buildGlobeFlights();
    case "topographic_atlas":
      return buildTopographicAtlas();
    case "radar_salvo":
      return buildRadarSalvo();
    case "prism_gateway":
      return buildPrismGateway();
    case "glass_feed":
      return buildGlassFeed();
    case "map_layers":
    default:
      return buildMapLayers();
  }
}

// ---------------------------------------------------------------------------
// OVERVIEW CONSTELLATION: Serene Harmonic Ribbon of Cut-Crystal Chapter Prisms
// ---------------------------------------------------------------------------
export interface OverviewCrystal {
  story: CommitStory;
  mesh: THREE.Group;
  hitTarget: THREE.Mesh;
  basePos: THREE.Vector3;
  baseScale: number;
}

export function buildOverviewConstellation(stories: CommitStory[]): {
  group: THREE.Group;
  crystals: OverviewCrystal[];
  update: (t: number, hoveredId: string | null, hoveredRepo: string | null) => void;
} {
  const group = new THREE.Group();
  const crystals: OverviewCrystal[] = [];
  const count = Math.max(1, stories.length);

  // Subtle sunlit celestial frame rings in background
  const bgRing1 = makeThinRing(3.55, TURQUOISE, 0.24);
  bgRing1.rotation.x = 0.52;
  const bgRing2 = makeThinRing(2.35, CREAM, 0.2);
  bgRing2.rotation.x = 0.52;
  bgRing2.rotation.z = 0.25;
  group.add(bgRing1, bgRing2);

  // Place each commit as a refined cut-crystal prism along a sweeping harmonic wave
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0.5 : i / (count - 1);
    const angle = (u - 0.5) * Math.PI * 1.15;
    const x = Math.sin(angle) * 3.15;
    const z = Math.cos(angle) * 1.15 - 0.45;
    const y = Math.sin(u * Math.PI * 2 - 0.5) * 0.68;
    curvePts.push(new THREE.Vector3(x, y, z));
  }

  if (curvePts.length >= 2) {
    const ribbonCurve = new THREE.CatmullRomCurve3(curvePts);
    const ribbonLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ribbonCurve.getPoints(96)),
      new THREE.LineBasicMaterial({ color: TURQUOISE, transparent: true, opacity: 0.45 })
    );
    group.add(ribbonLine);
  }

  stories.forEach((story, idx) => {
    const pos = curvePts[idx];
    const holder = new THREE.Group();
    holder.position.copy(pos);

    const isArch = story.category === "architecture";
    const accentHex = isArch ? HONEY : TURQUOISE;

    const crystalGeo = new THREE.OctahedronGeometry(0.38, 0);
    crystalGeo.scale(0.82, 1.32, 0.82);

    const crystalFill = new THREE.Mesh(
      crystalGeo,
      new THREE.MeshPhysicalMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 0.32,
        roughness: 0.12,
        metalness: 0.1,
        clearcoat: 1,
        depthWrite: false,
      })
    );
    const crystalWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(crystalGeo),
      new THREE.LineBasicMaterial({ color: CREAM, transparent: true, opacity: 0.85 })
    );

    const miniHalo = makeThinRing(0.54, accentHex, 0.45);
    miniHalo.rotation.x = 0.65;

    addSoftHalo(holder, accentHex, 1.55);

    // Invisible generous hit-sphere for smooth hovering/clicking
    const hitTarget = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitTarget.userData = { storyId: story.id };

    holder.add(crystalFill, crystalWire, miniHalo, hitTarget);
    group.add(holder);

    crystals.push({
      story,
      mesh: holder,
      hitTarget,
      basePos: pos.clone(),
      baseScale: idx === 0 ? 1.15 : 0.96,
    });
  });

  return {
    group,
    crystals,
    update: (t: number, hoveredId: string | null, hoveredRepo: string | null) => {
      bgRing1.rotation.y = t * 0.07;
      bgRing2.rotation.y = -t * 0.1;

      crystals.forEach((c, idx) => {
        const isHighlighted =
          hoveredId === c.story.id || (hoveredRepo !== null && c.story.repo_name === hoveredRepo);
        const targetScale = isHighlighted ? c.baseScale * 1.24 : c.baseScale;
        c.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
        c.mesh.position.y = c.basePos.y + Math.sin(t * 0.95 + idx * 0.85) * 0.1;
        c.mesh.rotation.y = t * (isHighlighted ? 0.9 : 0.35) + idx;
      });
    },
  };
}
