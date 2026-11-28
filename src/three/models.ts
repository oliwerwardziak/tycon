import * as THREE from 'three';
import { RESOURCES } from '../game/constants';
import { MachineState, ResourceId, ToyId } from '../game/types';
import { MaterialLibrary } from './materials';

function enableShadow(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function matStd(color: number, roughness = 0.5, metalness = 0.1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createStarBadge(level: number, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const count = Math.max(0, level - 1);
  for (let i = 0; i < count; i++) {
    const pip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.4,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    pip.position.set((i - (count - 1) / 2) * 0.14, 0, 0);
    g.add(pip);
  }
  void mats;
  return g;
}

/**
 * 3D MODELE SUROWCÓW (6 typów) - kompozycje wieloczęściowe
 */
export function createResourceMesh(resId: ResourceId, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  if (resId === 'wood') {
    const barkMat = matStd(0x78350f, 0.88, 0.02);
    const coreMat = matStd(0xd97706, 0.72, 0.02);
    const positions: [number, number, number][] = [
      [-0.07, 0.06, 0],
      [0.07, 0.06, 0],
      [0, 0.17, 0],
    ];
    positions.forEach(([x, y, z]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), barkMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(x, y, z);
      g.add(log);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.345, 10), coreMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(x, y, z);
      g.add(cap);
    });
  } else if (resId === 'plastic') {
    const pMat = matStd(0x0ea5e9, 0.25, 0.05);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.22), pMat);
    base.position.y = 0.065;
    g.add(base);
    [
      [-0.07, -0.05],
      [0.07, -0.05],
      [-0.07, 0.05],
      [0.07, 0.05],
    ].forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), pMat);
      stud.position.set(sx, 0.15, sz);
      g.add(stud);
    });
  } else if (resId === 'fabric') {
    const fabMat = matStd(0xec4899, 0.92, 0.0);
    const spoolMat = matStd(0x9d174d, 0.7, 0.05);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12), fabMat);
    roll.rotation.z = Math.PI / 2;
    roll.position.y = 0.11;
    g.add(roll);
    [-0.145, 0.145].forEach((sx) => {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 12), spoolMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(sx, 0.11, 0);
      g.add(flange);
    });
  } else if (resId === 'paint') {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.22, 12), mats.brushedMetal);
    bucket.position.y = 0.11;
    g.add(bucket);
    const paintTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.112, 0.03, 12),
      matStd(0xa855f7, 0.15, 0.05)
    );
    paintTop.position.y = 0.215;
    g.add(paintTop);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 14, Math.PI), mats.chromeTrim);
    handle.position.y = 0.2;
    g.add(handle);
  } else if (resId === 'metal') {
    const ingot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.12, 4), mats.brushedMetal);
    ingot.rotation.y = Math.PI / 4;
    ingot.position.y = 0.06;
    g.add(ingot);
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), mats.chromeTrim);
    gear.position.set(0, 0.14, 0);
    g.add(gear);
  } else {
    // electronics
    const pcbMat = new THREE.MeshStandardMaterial({ map: mats.pcbTex, roughness: 0.4, metalness: 0.3 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.24), pcbMat);
    board.position.y = 0.02;
    g.add(board);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.12), mats.rubberBlack);
    chip.position.y = 0.06;
    g.add(chip);
    const goldPin = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.03, 0.03),
      matStd(0xfacc15, 0.2, 0.9)
    );
    goldPin.position.set(0, 0.05, 0.09);
    g.add(goldPin);
  }

  enableShadow(g);
  return g;
}

/**
 * 3D MODELE WSZYSTKICH 11 ZABAWEK (3-12 częściowe kompozycje)
 */
export function createToyMesh(toyId: ToyId, mats: MaterialLibrary, packed = false): THREE.Group {
  if (packed) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), mats.giftBoxMat);
    box.position.y = 0.14;
    g.add(box);
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.29, 0.06), mats.ribbonRed);
    rib1.position.y = 0.145;
    g.add(rib1);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.29, 0.33), mats.ribbonRed);
    rib2.position.y = 0.145;
    g.add(rib2);
    const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 12), mats.ribbonRed);
    bow1.position.set(-0.04, 0.31, 0);
    bow1.rotation.y = Math.PI / 4;
    g.add(bow1);
    const bow2 = bow1.clone();
    bow2.position.x = 0.04;
    bow2.rotation.y = -Math.PI / 4;
    g.add(bow2);
    enableShadow(g);
    return g;
  }

  const g = new THREE.Group();
  const red = matStd(0xdc2626, 0.35, 0.1);
  const yellow = matStd(0xfacc15, 0.35, 0.1);
  const blue = matStd(0x2563eb, 0.35, 0.1);
  const green = matStd(0x10b981, 0.35, 0.1);
  const brown = matStd(0x92400e, 0.78, 0.05);
  const tan = matStd(0xfde68a, 0.85, 0.02);
  const pink = matStd(0xec4899, 0.45, 0.05);
  const white = matStd(0xf8fafc, 0.35, 0.05);
  const orange = matStd(0xf97316, 0.3, 0.15);

  switch (toyId) {
    case 'train': {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.2), mats.rubberBlack);
      chassis.position.y = 0.06;
      g.add(chassis);
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), red);
      boiler.rotation.z = Math.PI / 2;
      boiler.position.set(0.05, 0.15, 0);
      g.add(boiler);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.18), yellow);
      cab.position.set(-0.1, 0.18, 0);
      g.add(cab);
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.1, 10), mats.rubberBlack);
      chimney.position.set(0.12, 0.25, 0);
      g.add(chimney);
      [-0.12, 0.0, 0.12].forEach((wx) => {
        [-0.105, 0.105].forEach((wz) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 10), mats.brushedMetal);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, 0.045, wz);
          g.add(wheel);
        });
      });
      break;
    }
    case 'bear': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), brown);
      torso.scale.set(1, 1.15, 0.9);
      torso.position.y = 0.14;
      g.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), tan);
      belly.position.set(0, 0.13, 0.06);
      g.add(belly);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), brown);
      head.position.y = 0.31;
      g.add(head);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), tan);
      snout.position.set(0, 0.29, 0.08);
      g.add(snout);
      [-0.075, 0.075].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brown);
        ear.position.set(ex, 0.39, 0);
        g.add(ear);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.07, 4, 6), brown);
        arm.position.set(ex * 1.6, 0.18, 0.02);
        arm.rotation.z = ex > 0 ? -0.5 : 0.5;
        g.add(arm);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.06, 4, 6), brown);
        leg.position.set(ex * 0.9, 0.05, 0.06);
        leg.rotation.x = Math.PI / 2;
        g.add(leg);
      });
      break;
    }
    case 'blocks': {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), red);
      b1.position.set(-0.08, 0.07, 0.04);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), blue);
      b2.position.set(0.08, 0.07, -0.02);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), yellow);
      b3.position.set(0, 0.21, 0.01);
      b3.rotation.y = 0.35;
      const b4 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.13, 4), green);
      b4.position.set(0, 0.345, 0.01);
      b4.rotation.y = Math.PI / 4;
      g.add(b1, b2, b3, b4);
      break;
    }
    case 'doll': {
      const skin = matStd(0xfed7aa, 0.7, 0.02);
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 12), pink);
      skirt.position.y = 0.11;
      g.add(skirt);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.11, 10), pink);
      torso.position.y = 0.24;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), skin);
      head.position.y = 0.35;
      g.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), yellow);
      hair.position.set(0, 0.36, -0.01);
      g.add(hair);
      [-0.08, 0.08].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.08, 4, 6), skin);
        arm.position.set(ax, 0.23, 0);
        arm.rotation.z = ax > 0 ? -0.4 : 0.4;
        g.add(arm);
      });
      break;
    }
    case 'boardgame': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.28), brown);
      box.position.y = 0.025;
      g.add(box);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.24), tan);
      board.position.y = 0.055;
      g.add(board);
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 8), red);
      p1.position.set(-0.07, 0.105, 0.03);
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 8), blue);
      p2.position.set(0.06, 0.105, -0.04);
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), white);
      die.position.set(0.03, 0.088, 0.06);
      die.rotation.y = 0.4;
      g.add(p1, p2, die);
      break;
    }
    case 'racecar': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.18), red);
      body.position.y = 0.08;
      g.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.02, 0.05), white);
      stripe.position.y = 0.125;
      g.add(stripe);
      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.13), mats.darkSteel);
      cockpit.position.set(-0.02, 0.15, 0);
      g.add(cockpit);
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.19), mats.rubberBlack);
      spoiler.position.set(-0.16, 0.15, 0);
      g.add(spoiler);
      [-0.11, 0.11].forEach((wx) => {
        [-0.1, 0.1].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), mats.rubberBlack);
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.045, wz);
          g.add(w);
        });
      });
      break;
    }
    case 'windup_robot': {
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.14), mats.brushedMetal);
      torso.position.y = 0.18;
      g.add(torso);
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.15), blue);
      chest.position.y = 0.19;
      g.add(chest);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), mats.chromeTrim);
      head.position.y = 0.34;
      g.add(head);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.035, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 })
      );
      visor.position.set(0, 0.35, 0.06);
      g.add(visor);
      const key = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), yellow);
      key.position.set(0, 0.2, -0.1);
      key.rotation.y = Math.PI / 2;
      g.add(key);
      [-0.06, 0.06].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.08), mats.darkSteel);
        leg.position.set(lx, 0.05, 0);
        g.add(leg);
      });
      break;
    }
    case 'rc_car': {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.2), orange);
      hull.position.y = 0.09;
      g.add(hull);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.16), matStd(0x38bdf8, 0.15, 0.2));
      cab.position.set(-0.02, 0.165, 0);
      g.add(cab);
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), mats.chromeTrim);
      antenna.position.set(-0.14, 0.24, -0.06);
      g.add(antenna);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), red);
      tip.position.set(-0.14, 0.34, -0.06);
      g.add(tip);
      [-0.11, 0.11].forEach((wx) => {
        [-0.115, 0.115].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), mats.rubberBlack);
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.055, wz);
          g.add(w);
        });
      });
      break;
    }
    case 'pixelboy': {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.06), matStd(0xcbd5e1, 0.35, 0.15));
      shell.position.y = 0.17;
      shell.rotation.x = -0.2;
      g.add(shell);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.12, 0.01),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.65 })
      );
      screen.position.set(0, 0.22, 0.032);
      screen.rotation.x = -0.2;
      g.add(screen);
      const dpad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.015), mats.rubberBlack);
      dpad.position.set(-0.05, 0.1, 0.035);
      dpad.rotation.x = -0.2;
      g.add(dpad);
      const btnA = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.015, 8), pink);
      btnA.rotation.x = Math.PI / 2 - 0.2;
      btnA.position.set(0.05, 0.11, 0.035);
      g.add(btnA);
      break;
    }
    case 'drone': {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 8), mats.darkSteel);
      hub.position.y = 0.14;
      g.add(hub);
      const cam = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), matStd(0x38bdf8, 0.1, 0.5));
      cam.position.set(0, 0.1, 0.05);
      g.add(cam);
      const armAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
      armAngles.forEach((a) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.025), mats.brushedMetal);
        arm.position.set(Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1);
        arm.rotation.y = -a;
        g.add(arm);
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.008, 12), matStd(0x38bdf8, 0.25, 0.2));
        rotor.position.set(Math.cos(a) * 0.17, 0.17, Math.sin(a) * 0.17);
        g.add(rotor);
      });
      break;
    }
    case 'castle': {
      const stone = matStd(0x94a3b8, 0.85, 0.08);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), stone);
      keep.position.y = 0.1;
      g.add(keep);
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.03), brown);
      gate.position.set(0, 0.055, 0.12);
      g.add(gate);
      [
        [-0.12, -0.12],
        [0.12, -0.12],
        [-0.12, 0.12],
        [0.12, 0.12],
      ].forEach(([tx, tz]) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 8), stone);
        tower.position.set(tx, 0.13, tz);
        g.add(tower);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 8), red);
        roof.position.set(tx, 0.305, tz);
        g.add(roof);
      });
      break;
    }
  }

  enableShadow(g);
  return g;
}

export interface MachineAnimRefs {
  rotor?: THREE.Object3D;
  stamp?: THREE.Object3D;
  beacon?: THREE.Mesh;
  progressBar?: THREE.Mesh;
  beltMesh?: THREE.Mesh;
  brokenSign?: THREE.Object3D;
}

/**
 * 3D MODELE MASZYN FABRYCZNYCH (5 typów, 4-10 części każda)
 */
export function createMachineGroup(m: MachineState, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const animRefs: MachineAnimRefs = {};

  // Kierunek: 0 = +X, 1 = +Z, 2 = -X, 3 = -Z
  g.rotation.y = -m.dir * (Math.PI / 2);

  if (m.type === 'belt') {
    const legGeo = new THREE.BoxGeometry(0.1, 0.22, 0.1);
    [
      [-0.36, -0.34],
      [0.36, -0.34],
      [-0.36, 0.34],
      [0.36, 0.34],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.darkSteel);
      leg.position.set(lx, 0.11, lz);
      g.add(leg);
    });

    const railGeo = new THREE.BoxGeometry(0.96, 0.1, 0.07);
    [-0.38, 0.38].forEach((rz) => {
      const rail = new THREE.Mesh(railGeo, mats.brushedMetal);
      rail.position.set(0, 0.26, rz);
      g.add(rail);
    });

    // Powierzchnia taśmy
    const beltMat = mats.beltSurfaceMat.clone();
    const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.68), beltMat);
    beltMesh.position.y = 0.23;
    g.add(beltMesh);
    animRefs.beltMesh = beltMesh;
  } else if (m.type === 'spawner') {
    // Baza + nogi
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.86), mats.darkSteel);
    base.position.y = 0.11;
    g.add(base);
    // Korpus podajnika
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.45, 0.76), mats.spawnerBlue);
    body.position.y = 0.44;
    g.add(body);
    // Lej zasypowy (hopper) na górze
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.26, 4), mats.brushedMetal);
    hopper.rotation.y = Math.PI / 4;
    hopper.position.y = 0.79;
    g.add(hopper);
    // Zsyp wylotowy (+X)
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.44), mats.hazardMat);
    chute.position.set(0.42, 0.3, 0);
    g.add(chute);
    // Próbka surowca w leju
    const sample = createResourceMesh(m.resource, mats);
    sample.scale.setScalar(0.95);
    sample.position.y = 0.82;
    g.add(sample);
  } else if (m.type === 'assembler') {
    // Podstawa przemysłowa
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.92), mats.darkSteel);
    base.position.y = 0.11;
    g.add(base);
    // Stół roboczy
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), mats.assemblerAmber);
    table.position.y = 0.29;
    g.add(table);
    // Dwa filary bramy
    [-0.33, 0.33].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), mats.brushedMetal);
      pillar.position.set(-0.08, 0.65, pz);
      g.add(pillar);
    });
    // Belka górna
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.84), mats.darkSteel);
    beam.position.set(-0.08, 0.96, 0);
    g.add(beam);
    // Ruchomy tłok / prasa montażowa
    const stampGroup = new THREE.Group();
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 10), mats.chromeTrim);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), mats.hazardMat);
    head.position.y = -0.18;
    stampGroup.add(piston, head);
    stampGroup.position.set(-0.08, 0.78, 0);
    g.add(stampGroup);
    animRefs.stamp = stampGroup;

    // Obracające się koło zębate z boku
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), mats.chromeTrim);
    gear.rotation.x = Math.PI / 2;
    gear.position.set(-0.08, 0.56, 0.44);
    g.add(gear);
    animRefs.rotor = gear;

    // Wylot (+X)
    const outPort = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.46), mats.hazardMat);
    outPort.position.set(0.44, 0.28, 0);
    g.add(outPort);

    // Próbka produkowanej zabawki na daszku
    const preview = createToyMesh(m.recipe, mats, false);
    preview.scale.setScalar(0.75);
    preview.position.set(-0.08, 1.03, 0);
    g.add(preview);

    // Pasek postępu na froncie
    const barBg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.6), mats.rubberBlack);
    barBg.position.set(0.43, 0.16, 0);
    g.add(barBg);
    const barFill = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 })
    );
    barFill.position.set(0.435, 0.16, 0);
    barFill.scale.z = Math.max(0.01, m.progress);
    g.add(barFill);
    animRefs.progressBar = barFill;

    // Lampka statusu
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.8 })
    );
    beacon.position.set(-0.08, 1.08, 0.32);
    g.add(beacon);
    animRefs.beacon = beacon;
  } else if (m.type === 'packer') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.88), mats.darkSteel);
    base.position.y = 0.12;
    g.add(base);
    // Tunel pakujący
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.14), mats.packerEmerald);
    archL.position.set(0, 0.46, -0.34);
    const archR = archL.clone();
    archR.position.z = 0.34;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.84), mats.packerEmerald);
    roof.position.set(0, 0.74, 0);
    g.add(archL, archR, roof);

    // Taśma przelotowa w środku
    const innerBelt = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.52), mats.beltSurfaceMat);
    innerBelt.position.y = 0.25;
    g.add(innerBelt);

    // Szpulka ze wstążką na dachu
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), mats.ribbonRed);
    spool.rotation.x = Math.PI / 2;
    spool.position.set(0, 0.92, 0);
    g.add(spool);
    animRefs.rotor = spool;
  } else if (m.type === 'output') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.94), mats.darkSteel);
    base.position.y = 0.11;
    g.add(base);
    // Hala odbioru magazynu
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.84), mats.warehouseIndigo);
    hull.position.y = 0.52;
    g.add(hull);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.28, 4), mats.brushedMetal);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.97;
    g.add(roof);
    // Rampa wlotowa (-X)
    const dock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.54), mats.hazardMat);
    dock.position.set(-0.44, 0.28, 0);
    g.add(dock);
  }

  // Gwiazdki poziomu
  if (m.level > 1 && m.type !== 'belt') {
    const stars = createStarBadge(m.level, mats);
    stars.position.set(0, 1.18, 0);
    g.add(stars);
  }

  // Sygnalizator awarii
  if (m.broken) {
    const warn = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.brokenOverlay);
    warn.position.set(0, 1.32, 0);
    g.add(warn);
    animRefs.brokenSign = warn;
  }

  // Dodatkowy kolor surowca / stanu w userData
  g.userData.animRefs = animRefs;
  g.userData.machineSnapshot = `${m.type}|${m.dir}|${m.level}|${m.broken}|${m.resource}|${m.recipe}`;
  void RESOURCES;

  enableShadow(g);
  return g;
}

/**
 * 3D REGAŁ SKLEPOWY (11 stanowisk)
 */
export function createShopShelfGroup(
  toyId: ToyId,
  unlocked: boolean,
  stock: number,
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = matStd(unlocked ? 0x92400e : 0x475569, 0.72, 0.05);
  const trimMat = matStd(unlocked ? 0xf59e0b : 0x64748b, 0.4, 0.35);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.85), woodMat);
  base.position.y = 0.08;
  g.add(base);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.1), woodMat);
  back.position.set(0, 0.6, -0.36);
  g.add(back);

  // Dwie półki
  [0.42, 0.78].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.68), woodMat);
    shelf.position.set(0, sy, -0.04);
    g.add(shelf);
  });

  // Szyld górny
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 0.18), trimMat);
  header.position.set(0, 1.2, -0.32);
  g.add(header);

  // Wyłożone zabawki 3D na półkach (max 6)
  if (unlocked && stock > 0) {
    const count = Math.min(stock, 6);
    for (let i = 0; i < count; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const toyMesh = createToyMesh(toyId, mats, false);
      toyMesh.scale.setScalar(0.85);
      toyMesh.position.set((col - 1) * 0.36, row === 0 ? 0.81 : 0.45, 0.02);
      g.add(toyMesh);
    }
  }

  enableShadow(g);
  return g;
}

/**
 * 3D LADA KASOWA
 */
export function createCashierCounterGroup(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const woodMat = matStd(0xb45309, 0.65, 0.08);
  const topMat = matStd(0xfef3c7, 0.4, 0.05);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.85), woodMat);
  body.position.y = 0.425;
  g.add(body);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.95), topMat);
  counterTop.position.y = 0.89;
  g.add(counterTop);

  // Kasa fiskalna
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.36), mats.darkSteel);
  regBase.position.set(0.35, 1.04, 0);
  g.add(regBase);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 })
  );
  screen.position.set(0.35, 1.24, -0.08);
  g.add(screen);

  enableShadow(g);
  return g;
}

/**
 * 3D POSTAĆ (SPRZEDAWCA / KLIENT: dziecko, rodzic, kolekcjoner)
 */
export function createPersonGroup(
  shirtColor: string,
  type: 'kid' | 'parent' | 'collector' | 'seller',
  carryingToy: ToyId | null,
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();
  const scale = type === 'kid' ? 0.76 : 1.0;

  const skinMat = matStd(0xfed7aa, 0.75, 0.02);
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7, metalness: 0.05 });
  const pantsMat = matStd(0x1e3a8a, 0.8, 0.05);
  const hairMat = matStd(type === 'collector' ? 0x7c3aed : 0x451a03, 0.75, 0.05);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 4, 8), pantsMat);
  legL.position.set(-0.09, 0.18, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 4, 8), pantsMat);
  legR.position.set(0.09, 0.18, 0);
  g.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.2), shirtMat);
  torso.position.y = 0.56;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinMat);
  head.position.y = 0.92;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.y = 0.94;
  g.add(hair);

  if (type === 'collector') {
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 0.04),
      matStd(0x38bdf8, 0.1, 0.6)
    );
    glasses.position.set(0, 0.93, 0.13);
    g.add(glasses);
  }

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 4, 6), shirtMat);
  armL.position.set(-0.22, 0.58, 0);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 4, 6), shirtMat);
  armR.position.set(0.22, 0.58, 0);
  g.add(armL, armR);

  if (carryingToy) {
    const toy = createToyMesh(carryingToy, mats, false);
    toy.scale.setScalar(0.8);
    toy.position.set(0, 0.52, 0.28);
    g.add(toy);
    armL.rotation.x = -0.8;
    armR.rotation.x = -0.8;
  }

  g.scale.setScalar(scale);
  g.userData.animParts = { legL, legR, armL, armR };
  enableShadow(g);
  return g;
}
