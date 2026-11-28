import * as THREE from "three";
import { PALETTE } from "./archetypes";
import type { Vec3 } from "./layoutEngine";

export interface ActiveFlowCurve {
  key: string;
  storyId: string;
  storyIndex: number;
  curve: THREE.CatmullRomCurve3;
  line: THREE.Line;
  phase: number;
  speed: number;
}

/**
 * Silky turquoise & golden constellation ribbons with drifting luminous firefly motes.
 */
export class FlowParticleSystem {
  public readonly group = new THREE.Group();
  private readonly instanced: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly tmpVec = new THREE.Vector3();
  private curves: ActiveFlowCurve[] = [];
  private readonly maxParticles: number;

  constructor(maxParticles = 160) {
    this.maxParticles = maxParticles;
    const geo = new THREE.SphereGeometry(0.055, 10, 10);
    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.honey,
      transparent: true,
      opacity: 0.95,
    });
    this.instanced = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.instanced.count = 0;
    this.group.add(this.instanced);
  }

  public rebuild(
    items: Array<{
      key: string;
      storyId: string;
      storyIndex: number;
      from: Vec3;
      to: Vec3;
      highlight?: boolean;
    }>
  ) {
    for (const c of this.curves) {
      this.group.remove(c.line);
      c.line.geometry.dispose();
      (c.line.material as THREE.Material).dispose();
    }
    this.curves = [];

    items.forEach((item, idx) => {
      const start = new THREE.Vector3(item.from.x, item.from.y + 0.2, item.from.z);
      const end = new THREE.Vector3(item.to.x, item.to.y + 0.2, item.to.z);
      const mid = start.clone().lerp(end, 0.5);
      const dist = start.distanceTo(end);
      mid.y += Math.min(1.5, 0.35 + dist * 0.2);

      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const pts = curve.getPoints(32);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: item.highlight ? PALETTE.turquoise : PALETTE.cream,
        transparent: true,
        opacity: item.highlight ? 0.72 : 0.32,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.group.add(line);

      this.curves.push({
        key: item.key,
        storyId: item.storyId,
        storyIndex: item.storyIndex,
        curve,
        line,
        phase: (idx * 0.27) % 1,
        speed: item.highlight ? 0.36 : 0.22,
      });
    });
  }

  public update(elapsed: number, visibleMaxIndex: number, focusedStoryId: string | null) {
    let instanceIdx = 0;

    for (const c of this.curves) {
      const isVisible =
        focusedStoryId !== null
          ? c.storyId === focusedStoryId
          : c.storyIndex < visibleMaxIndex;
      c.line.visible = isVisible;
      if (!isVisible) continue;

      const particlesPerCurve = focusedStoryId !== null ? 2 : 1;
      for (let p = 0; p < particlesPerCurve; p++) {
        if (instanceIdx >= this.maxParticles) break;
        const u = (elapsed * c.speed + c.phase + p * 0.5) % 1;
        c.curve.getPointAt(u, this.tmpVec);
        this.dummy.position.copy(this.tmpVec);
        const breathe = 0.85 + Math.sin(elapsed * 4 + instanceIdx) * 0.2;
        this.dummy.scale.setScalar((focusedStoryId !== null ? 1.15 : 0.9) * breathe);
        this.dummy.updateMatrix();
        this.instanced.setMatrixAt(instanceIdx, this.dummy.matrix);
        instanceIdx += 1;
      }
    }

    this.instanced.count = instanceIdx;
    if (instanceIdx > 0) {
      this.instanced.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    for (const c of this.curves) {
      c.line.geometry.dispose();
      (c.line.material as THREE.Material).dispose();
    }
    this.instanced.geometry.dispose();
    (this.instanced.material as THREE.Material).dispose();
  }
}
