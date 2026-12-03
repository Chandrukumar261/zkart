import * as THREE from "three";
import type { MaterialFinish, ModelArchetype } from "../catalog-types";

export function buildProceduralProductGroup(
  archetype: ModelArchetype,
  finish: MaterialFinish,
): THREE.Group {
  const group = new THREE.Group();

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.primaryColor),
    metalness: finish.metalness,
    roughness: finish.roughness,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.secondaryColor),
    metalness: Math.max(0.1, finish.metalness * 0.6),
    roughness: Math.min(0.85, finish.roughness + 0.18),
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.accentColor),
    metalness: 0.75,
    roughness: 0.22,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#e8eef7"),
    metalness: 0.0,
    roughness: 0.06,
    transmission: 0.65,
    thickness: 0.2,
    clearcoat: 1.0,
  });

  if (archetype === "headphones") {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.085, 24, 64, Math.PI * 1.15),
      secondaryMat,
    );
    band.rotation.z = -Math.PI * 0.075;
    band.position.y = 0.26;
    band.castShadow = true;
    group.add(band);

    const archPad = new THREE.Mesh(
      new THREE.TorusGeometry(0.79, 0.045, 16, 48, Math.PI * 0.85),
      accentMat,
    );
    archPad.rotation.z = Math.PI * 0.075;
    archPad.position.y = 0.26;
    group.add(archPad);

    for (const side of [-1, 1]) {
      const yoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.42, 20),
        accentMat,
      );
      yoke.position.set(side * 0.84, 0.14, 0);
      yoke.rotation.z = side * 0.14;
      yoke.castShadow = true;
      group.add(yoke);

      const cupOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.45, 0.22, 48),
        primaryMat,
      );
      cupOuter.rotation.z = Math.PI / 2;
      cupOuter.position.set(side * 0.82, -0.18, 0);
      cupOuter.castShadow = true;
      group.add(cupOuter);

      const trimRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.39, 0.022, 16, 48),
        accentMat,
      );
      trimRing.rotation.y = Math.PI / 2;
      trimRing.position.set(side * 0.93, -0.18, 0);
      group.add(trimRing);

      const cushion = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.11, 24, 48),
        secondaryMat,
      );
      cushion.rotation.y = Math.PI / 2;
      cushion.position.set(side * 0.67, -0.18, 0);
      group.add(cushion);
    }
  } else if (archetype === "desk-lamp") {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.6, 0.12, 48),
      primaryMat,
    );
    base.position.set(-0.35, -0.82, 0);
    base.castShadow = true;
    group.add(base);

    const lowerArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.15, 0.08),
      primaryMat,
    );
    lowerArm.position.set(-0.32, -0.22, 0);
    lowerArm.rotation.z = -0.18;
    lowerArm.castShadow = true;
    group.add(lowerArm);

    const joint = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.12, 32),
      accentMat,
    );
    joint.rotation.x = Math.PI / 2;
    joint.position.set(-0.22, 0.34, 0);
    group.add(joint);

    const upperArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.065, 0.065),
      primaryMat,
    );
    upperArm.position.set(0.22, 0.6, 0);
    upperArm.rotation.z = 0.45;
    upperArm.castShadow = true;
    group.add(upperArm);

    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.38, 0.34, 48),
      secondaryMat,
    );
    shade.position.set(0.62, 0.8, 0);
    shade.rotation.z = -0.35;
    shade.castShadow = true;
    group.add(shade);

    const diffuser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.04, 48),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(finish.accentColor),
        emissive: new THREE.Color(finish.accentColor),
        emissiveIntensity: 0.7,
        roughness: 0.2,
      }),
    );
    diffuser.position.set(0.66, 0.66, 0);
    diffuser.rotation.z = -0.35;
    group.add(diffuser);
  } else if (archetype === "smart-speaker") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.56, 1.75, 56),
      primaryMat,
    );
    body.castShadow = true;
    group.add(body);

    const footing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.52, 0.12, 48),
      secondaryMat,
    );
    footing.position.y = -0.92;
    group.add(footing);

    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.51, 0.54, 0.08, 48),
      secondaryMat,
    );
    topCap.position.y = 0.89;
    group.add(topCap);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.41, 0.025, 16, 48),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(finish.accentColor),
        emissive: new THREE.Color(finish.accentColor),
        emissiveIntensity: 0.85,
      }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.94;
    group.add(halo);
  } else if (archetype === "espresso-machine") {
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.35, 1.1),
      primaryMat,
    );
    chassis.position.set(0, 0.05, -0.08);
    chassis.castShadow = true;
    group.add(chassis);

    const dripTray = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 0.14, 0.48),
      secondaryMat,
    );
    dripTray.position.set(0, -0.56, 0.65);
    dripTray.castShadow = true;
    group.add(dripTray);

    const groupHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.22, 0.25, 40),
      accentMat,
    );
    groupHead.position.set(0, 0.28, 0.58);
    group.add(groupHead);

    const portafilter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.55, 20),
      secondaryMat,
    );
    portafilter.rotation.x = Math.PI / 2;
    portafilter.position.set(0, 0.14, 0.88);
    group.add(portafilter);

    const gauge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.06, 36),
      glassMat,
    );
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0.34, 0.56, 0.48);
    group.add(gauge);
  } else if (archetype === "chronograph-watch") {
    const watchCase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.74, 0.24, 64),
      primaryMat,
    );
    watchCase.rotation.x = Math.PI / 2;
    watchCase.castShadow = true;
    group.add(watchCase);

    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.085, 24, 64),
      accentMat,
    );
    bezel.position.z = 0.1;
    group.add(bezel);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.63, 0.63, 0.04, 48),
      secondaryMat,
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.z = 0.08;
    group.add(dial);

    const crystal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.63, 0.63, 0.03, 48),
      glassMat,
    );
    crystal.rotation.x = Math.PI / 2;
    crystal.position.z = 0.13;
    group.add(crystal);

    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.18, 24),
      accentMat,
    );
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.84, 0, 0);
    group.add(crown);

    for (const dir of [-1, 1]) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.85, 0.11),
        secondaryMat,
      );
      strap.position.set(0, dir * 1.05, -0.02);
      strap.rotation.x = dir * 0.18;
      group.add(strap);
    }
  } else {
    // ergonomic-chair
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.14, 0.96),
      primaryMat,
    );
    seat.position.set(0, -0.08, 0.06);
    seat.castShadow = true;
    group.add(seat);

    const backrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.05, 0.12),
      primaryMat,
    );
    backrest.position.set(0, 0.52, -0.42);
    backrest.rotation.x = -0.12;
    backrest.castShadow = true;
    group.add(backrest);

    const piston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.65, 24),
      secondaryMat,
    );
    piston.position.set(0, -0.45, 0);
    group.add(piston);

    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.06, 0.65),
        secondaryMat,
      );
      leg.position.set(Math.sin(angle) * 0.3, -0.78, Math.cos(angle) * 0.3);
      leg.rotation.y = angle;
      group.add(leg);
    }

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.06, 0.56),
        accentMat,
      );
      arm.position.set(side * 0.58, 0.24, 0.02);
      group.add(arm);
    }
  }

  return group;
}
