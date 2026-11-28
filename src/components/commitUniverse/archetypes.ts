import * as THREE from "three";
import type { SceneAccent, SceneArchetype, VignetteMotif } from "@/lib/commitSceneTypes";

export const PALETTE = {
  oceanTeal: 0x0b7a75,
  lightTeal: 0x12948e,
  turquoise: 0x40e0d0,
  cream: 0xfdf4e3,
  parchment: 0xf6e5c6,
  amber: 0xffb703,
  honey: 0xffcf56,
  coral: 0xf4a261,
  mint: 0x7ef2d4,
  rose: 0xff9eaa,
} as const;

export function resolveAccentHex(accent: SceneAccent): number {
  switch (accent) {
    case "amber":
      return PALETTE.amber;
    case "cream":
      return PALETTE.cream;
    case "teal":
    case "cyan":
      return PALETTE.turquoise;
    case "emerald":
      return PALETTE.mint;
    case "rose":
      return PALETTE.coral;
    default:
      return PALETTE.turquoise;
  }
}

let cachedGlowTexture: THREE.CanvasTexture | null = null;
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(0.32, "rgba(255, 238, 195, 0.48)");
    grad.addColorStop(0.68, "rgba(64, 224, 208, 0.14)");
    grad.addColorStop(1, "rgba(64, 224, 208, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  cachedGlowTexture = new THREE.CanvasTexture(canvas);
  return cachedGlowTexture;
}

function makeGlow(color: number, size: number, opacity = 0.36): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

function ceramic(color: number, emissive = 0x000000, emissiveIntensity = 0.14) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.34,
    metalness: 0.08,
    emissive,
    emissiveIntensity,
  });
}

function brass(color: number = PALETTE.amber, emissiveIntensity = 0.25) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.26,
    metalness: 0.45,
    emissive: color,
    emissiveIntensity,
  });
}

function frostedGlass(color: number, opacity = 0.62) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity,
    emissive: color,
    emissiveIntensity: 0.16,
  });
}

/** Builds a recognizable stylized paper airplane mesh */
function buildPaperPlaneMesh(color: number): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.28);
  shape.lineTo(-0.2, -0.18);
  shape.lineTo(0, -0.09);
  shape.lineTo(0.2, -0.18);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const wings = new THREE.Mesh(extrude, ceramic(color, PALETTE.amber, 0.2));
  wings.rotation.x = Math.PI / 2;
  g.add(wings);

  // Subtle folded keel underneath
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.26), brass(PALETTE.amber, 0.3));
  keel.position.set(0, -0.04, 0.02);
  g.add(keel);
  return g;
}

function normalizeMotif(archetype: SceneArchetype): VignetteMotif {
  switch (archetype) {
    case "gateway":
      return "golden_arch";
    case "compute_hub":
      return "clockwork_gears";
    case "database":
      return "vault_lock";
    case "radar_dome":
      return "radar_sweep";
    case "shield_wall":
      return "salvo_arcs";
    case "ui_panel":
      return "feed_cards";
    case "ai_node":
      return "ai_blossom";
    case "queue_broker":
      return "data_stream";
    default:
      return archetype;
  }
}

export interface BuiltMotif {
  group: THREE.Group;
  animate: (t: number) => void;
}

/**
 * Sculpted, joyful, recognizable miniature 3D vignettes representing what commits ACTUALLY contain.
 */
export function createMotifMesh(
  rawArchetype: SceneArchetype,
  accent: SceneAccent,
  scale = 1
): BuiltMotif {
  const motif = normalizeMotif(rawArchetype);
  const group = new THREE.Group();
  const accentHex = resolveAccentHex(accent);
  const phase = Math.random() * Math.PI * 2;
  const animators: Array<(t: number) => void> = [];

  // Warm soft glow aura behind each miniature
  const glow = makeGlow(accentHex, 1.9, 0.34);
  glow.position.y = 0.25;
  group.add(glow);

  switch (motif) {
    case "paper_plane_fleet": {
      // Stylized cream & amber paper airplanes gliding along a glowing turquoise flight loop
      const loopCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0.75, 0.2, 0),
          new THREE.Vector3(0.25, 0.55, 0.72),
          new THREE.Vector3(-0.7, 0.35, 0.2),
          new THREE.Vector3(-0.3, 0.05, -0.7),
          new THREE.Vector3(0.45, 0.25, -0.55),
        ],
        true
      );
      const trailPts = loopCurve.getPoints(64);
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
      const trail = new THREE.Line(
        trailGeo,
        new THREE.LineBasicMaterial({ color: PALETTE.turquoise, transparent: true, opacity: 0.7 })
      );
      group.add(trail);

      const plane1 = buildPaperPlaneMesh(PALETTE.cream);
      const plane2 = buildPaperPlaneMesh(PALETTE.honey);
      plane2.scale.setScalar(0.78);
      group.add(plane1, plane2);

      const tmpPos = new THREE.Vector3();
      const tmpLook = new THREE.Vector3();
      animators.push((t) => {
        const u1 = (t * 0.16 + phase * 0.1) % 1;
        loopCurve.getPointAt(u1, tmpPos);
        loopCurve.getPointAt((u1 + 0.02) % 1, tmpLook);
        plane1.position.copy(tmpPos);
        plane1.lookAt(tmpLook);

        const u2 = (u1 + 0.5) % 1;
        loopCurve.getPointAt(u2, tmpPos);
        loopCurve.getPointAt((u2 + 0.02) % 1, tmpLook);
        plane2.position.copy(tmpPos);
        plane2.lookAt(tmpLook);
      });
      break;
    }

    case "mini_globe": {
      // Translucent turquoise globe with golden latitude/meridian rings & glowing location pins
      const globePivot = new THREE.Group();
      globePivot.position.y = 0.28;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 28, 28),
        frostedGlass(PALETTE.turquoise, 0.62)
      );
      globePivot.add(sphere);

      const eq = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.018, 10, 48),
        brass(PALETTE.parchment, 0.25)
      );
      eq.rotation.x = Math.PI / 2;
      globePivot.add(eq);

      const mer = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.015, 10, 48),
        brass(PALETTE.amber, 0.35)
      );
      globePivot.add(mer);

      // Little glowing map pins on the globe surface
      const pinCoords = [
        [0.32, 0.35, 0.24],
        [-0.36, 0.22, 0.3],
        [0.12, -0.25, 0.44],
      ];
      pinCoords.forEach(([x, y, z]) => {
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 14, 14),
          ceramic(PALETTE.amber, PALETTE.amber, 0.75)
        );
        pin.position.set(x, y, z);
        globePivot.add(pin);
      });

      group.add(globePivot);
      animators.push((t) => {
        globePivot.rotation.y = t * 0.35 + phase;
        globePivot.rotation.z = 0.22;
      });
      break;
    }

    case "parchment_atlas": {
      // Layered warm archival parchment map plates with glowing amber migration path
      const plates: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(1.15 - i * 0.14, 0.045, 0.82 - i * 0.1),
          ceramic(i === 2 ? PALETTE.cream : PALETTE.parchment, PALETTE.amber, 0.08 + i * 0.04)
        );
        plate.position.set((i - 1) * 0.08, i * 0.13, (1 - i) * 0.06);
        plate.rotation.y = (i - 1) * 0.14;
        group.add(plate);
        plates.push(plate);
      }

      // Glowing migration route curving across top map plate
      const route = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.31, 0.14),
        new THREE.Vector3(-0.08, 0.44, -0.04),
        new THREE.Vector3(0.18, 0.36, 0.1),
        new THREE.Vector3(0.36, 0.42, -0.14),
      ]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(route, 28, 0.022, 8, false),
        brass(PALETTE.amber, 0.65)
      );
      group.add(tube);

      animators.push((t) => {
        plates.forEach((p, idx) => {
          p.position.y = idx * 0.13 + Math.sin(t * 1.3 + phase + idx * 0.5) * 0.02;
        });
      });
      break;
    }

    case "compass_rose": {
      // Handcrafted spinning brass & cream compass dial
      const housing = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.05, 14, 40),
        brass(PALETTE.amber, 0.3)
      );
      housing.rotation.x = Math.PI / 2.3;
      housing.position.y = 0.25;
      group.add(housing);

      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32),
        ceramic(PALETTE.cream, PALETTE.turquoise, 0.12)
      );
      face.rotation.x = Math.PI / 2.3 - Math.PI / 2;
      face.position.y = 0.25;
      group.add(face);

      const needle = new THREE.Group();
      needle.position.y = 0.28;
      const north = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.34, 4),
        ceramic(PALETTE.coral, PALETTE.coral, 0.5)
      );
      north.rotation.x = Math.PI / 2;
      north.position.z = 0.16;
      const south = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.34, 4),
        ceramic(PALETTE.turquoise, PALETTE.turquoise, 0.4)
      );
      south.rotation.x = -Math.PI / 2;
      south.position.z = -0.16;
      needle.add(north, south);
      group.add(needle);

      animators.push((t) => {
        needle.rotation.y = Math.sin(t * 0.9 + phase) * 0.9 + t * 0.25;
      });
      break;
    }

    case "radar_sweep": {
      // Warm glowing turquoise sensor dome with sweeping honey-amber light beam
      const baseRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.03, 12, 40),
        brass(PALETTE.parchment, 0.25)
      );
      baseRing.rotation.x = Math.PI / 2;
      group.add(baseRing);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.54, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        frostedGlass(PALETTE.turquoise, 0.45)
      );
      group.add(dome);

      const sweepPivot = new THREE.Group();
      const fan = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.58, 4),
        frostedGlass(PALETTE.amber, 0.55)
      );
      fan.rotation.z = -Math.PI / 2;
      fan.position.set(0.28, 0.12, 0);
      sweepPivot.add(fan);
      group.add(sweepPivot);

      animators.push((t) => {
        sweepPivot.rotation.y = t * 1.45 + phase;
      });
      break;
    }

    case "salvo_arcs": {
      // Graceful golden-coral parabolic trajectories meeting a glowing turquoise canopy
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
        frostedGlass(PALETTE.turquoise, 0.42)
      );
      canopy.position.y = 0.05;
      group.add(canopy);

      const sparks: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number }> = [];
      const arcAngles = [0, 2.1, 4.2];
      arcAngles.forEach((ang, i) => {
        const start = new THREE.Vector3(Math.cos(ang) * 0.95, 0, Math.sin(ang) * 0.95);
        const peak = new THREE.Vector3(Math.cos(ang) * 0.48, 0.95, Math.sin(ang) * 0.48);
        const end = new THREE.Vector3(Math.cos(ang) * 0.14, 0.42, Math.sin(ang) * 0.14);
        const curve = new THREE.CatmullRomCurve3([start, peak, end]);
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)),
          new THREE.LineBasicMaterial({
            color: i % 2 === 0 ? PALETTE.amber : PALETTE.coral,
            transparent: true,
            opacity: 0.72,
          })
        );
        group.add(line);

        const spark = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 14, 14),
          ceramic(PALETTE.honey, PALETTE.amber, 0.85)
        );
        group.add(spark);
        sparks.push({ mesh: spark, curve, offset: i * 0.33 });
      });

      const tmp = new THREE.Vector3();
      animators.push((t) => {
        for (const s of sparks) {
          const u = (t * 0.55 + s.offset + phase * 0.1) % 1;
          s.curve.getPointAt(u, tmp);
          s.mesh.position.copy(tmp);
        }
      });
      break;
    }

    case "feed_cards": {
      // 3 joyful rounded floating cream/turquoise cards gently shuffling in mid-air
      const cards: THREE.Mesh[] = [];
      const colors = [PALETTE.cream, PALETTE.turquoise, PALETTE.parchment];
      for (let i = 0; i < 3; i++) {
        const card = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.46, 0.055),
          ceramic(colors[i], i === 1 ? PALETTE.turquoise : PALETTE.amber, 0.16)
        );
        card.position.set((i - 1) * 0.22, 0.28 + (i - 1) * 0.12, (i - 1) * 0.24);
        card.rotation.y = -0.25 + i * 0.12;
        // Tiny amber accent bar on each card
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.05, 0.065),
          brass(PALETTE.amber, 0.45)
        );
        bar.position.set(-0.08, 0.11, 0.005);
        card.add(bar);
        group.add(card);
        cards.push(card);
      }
      animators.push((t) => {
        cards.forEach((c, idx) => {
          c.position.y = 0.28 + (idx - 1) * 0.12 + Math.sin(t * 1.4 + phase + idx * 1.1) * 0.08;
        });
      });
      break;
    }

    case "equalizer_bars": {
      // 5 playful rising & falling honey, turquoise, and coral benchmark/ranking columns
      const bars: Array<{ mesh: THREE.Mesh; baseH: number; speed: number }> = [];
      const barColors = [
        PALETTE.turquoise,
        PALETTE.amber,
        PALETTE.cream,
        PALETTE.coral,
        PALETTE.turquoise,
      ];
      for (let i = 0; i < 5; i++) {
        const baseH = 0.35 + ((i * 2 + 1) % 5) * 0.14;
        const bar = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.085, baseH, 8, 16),
          ceramic(barColors[i], barColors[i], 0.3)
        );
        bar.position.set((i - 2) * 0.24, baseH * 0.5, 0);
        group.add(bar);
        bars.push({ mesh: bar, baseH, speed: 1.5 + i * 0.28 });
      }
      animators.push((t) => {
        bars.forEach((b, i) => {
          const factor = 0.72 + (Math.sin(t * b.speed + phase + i) * 0.5 + 0.5) * 0.65;
          b.mesh.scale.y = factor;
          b.mesh.position.y = (b.baseH * factor) * 0.5 + 0.05;
        });
      });
      break;
    }

    case "golden_arch": {
      // Warm welcoming golden archway with converging glowing turquoise streams
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.09, 16, 40, Math.PI),
        brass(PALETTE.amber, 0.35)
      );
      arch.position.y = 0.15;
      group.add(arch);

      const leftPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.22, 16),
        ceramic(PALETTE.cream, PALETTE.amber, 0.15)
      );
      leftPillar.position.set(-0.55, 0.05, 0);
      const rightPillar = leftPillar.clone();
      rightPillar.position.set(0.55, 0.05, 0);
      group.add(leftPillar, rightPillar);

      // Glowing stream orb passing continuously through the arch
      const runner = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 18, 18),
        ceramic(PALETTE.turquoise, PALETTE.turquoise, 0.75)
      );
      group.add(runner);
      animators.push((t) => {
        const u = ((t * 0.55 + phase * 0.1) % 1) * 2 - 1;
        runner.position.set(0, 0.32 + Math.sin((u + 1) * Math.PI) * 0.12, u * 0.85);
      });
      break;
    }

    case "data_stream": {
      // Undulating river of glowing turquoise & honey pearls (SSE / realtime stream)
      const pearls: THREE.Mesh[] = [];
      for (let i = 0; i < 7; i++) {
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 16, 16),
          ceramic(
            i % 2 === 0 ? PALETTE.turquoise : PALETTE.honey,
            i % 2 === 0 ? PALETTE.turquoise : PALETTE.amber,
            0.55
          )
        );
        group.add(pearl);
        pearls.push(pearl);
      }
      animators.push((t) => {
        pearls.forEach((p, i) => {
          const x = (i - 3) * 0.22;
          const y = 0.28 + Math.sin(t * 2.4 + i * 0.7 + phase) * 0.2;
          const z = Math.cos(t * 1.8 + i * 0.6 + phase) * 0.18;
          p.position.set(x, y, z);
        });
      });
      break;
    }

    case "ai_blossom": {
      // Warm glowing honey core with blooming turquoise & cream petals
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 24, 24),
        ceramic(PALETTE.honey, PALETTE.amber, 0.7)
      );
      core.position.y = 0.3;
      group.add(core);

      const petalGroup = new THREE.Group();
      petalGroup.position.y = 0.3;
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6;
        const petal = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.09, 0.22, 8, 16),
          ceramic(i % 2 === 0 ? PALETTE.turquoise : PALETTE.cream, PALETTE.turquoise, 0.25)
        );
        petal.position.set(Math.cos(ang) * 0.36, 0.04, Math.sin(ang) * 0.36);
        petal.rotation.z = -Math.cos(ang) * 0.65;
        petal.rotation.x = Math.sin(ang) * 0.65;
        petalGroup.add(petal);
      }
      group.add(petalGroup);

      animators.push((t) => {
        petalGroup.rotation.y = t * 0.45 + phase;
        const breathe = 1 + Math.sin(t * 1.8 + phase) * 0.06;
        petalGroup.scale.setScalar(breathe);
      });
      break;
    }

    case "vault_lock": {
      // Stacked warm ceramic discs crowned with a smooth golden padlock charm
      for (let i = 0; i < 2; i++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.16, 28),
          ceramic(i === 0 ? PALETTE.parchment : PALETTE.turquoise, PALETTE.turquoise, 0.18)
        );
        disc.position.y = 0.08 + i * 0.2;
        group.add(disc);
      }
      const shackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.04, 12, 28, Math.PI),
        brass(PALETTE.amber, 0.45)
      );
      shackle.position.y = 0.42;
      group.add(shackle);
      animators.push((t) => {
        shackle.rotation.y = Math.sin(t * 1.1 + phase) * 0.35;
      });
      break;
    }

    case "mobile_charm": {
      // Sleek rounded cream handheld frame with floating turquoise screen bubble
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.84, 0.08),
        ceramic(PALETTE.cream, PALETTE.amber, 0.14)
      );
      body.position.y = 0.42;
      body.rotation.y = -0.25;
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.68, 0.09),
        frostedGlass(PALETTE.turquoise, 0.78)
      );
      body.add(screen);
      group.add(body);
      animators.push((t) => {
        body.position.y = 0.42 + Math.sin(t * 1.4 + phase) * 0.06;
        body.rotation.y = -0.25 + Math.sin(t * 0.8 + phase) * 0.2;
      });
      break;
    }

    case "clockwork_gears":
    default: {
      // Two joyful interlocking brass & turquoise gears turning smoothly in sync
      const buildGear = (r: number, color: number) => {
        const gear = new THREE.Group();
        const wheel = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.085, 12, 28),
          ceramic(color, color, 0.25)
        );
        gear.add(wheel);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          const tooth = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.1, 0.12),
            brass(color, 0.25)
          );
          tooth.position.set(Math.cos(a) * (r + 0.09), Math.sin(a) * (r + 0.09), 0);
          tooth.rotation.z = a;
          gear.add(tooth);
        }
        return gear;
      };

      const g1 = buildGear(0.32, PALETTE.amber);
      g1.position.set(-0.22, 0.38, 0);
      const g2 = buildGear(0.24, PALETTE.turquoise);
      g2.position.set(0.36, 0.26, 0.06);
      group.add(g1, g2);

      animators.push((t) => {
        g1.rotation.z = t * 0.65 + phase;
        g2.rotation.z = -t * 0.85 + phase;
      });
      break;
    }
  }

  group.scale.setScalar(scale);

  return {
    group,
    animate: (t: number) => {
      for (const fn of animators) fn(t);
    },
  };
}
