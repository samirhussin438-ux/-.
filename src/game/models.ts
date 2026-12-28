import * as THREE from 'three';
import { CustomerArchetype, ProductId, ShopLevel } from './types';
import { MarketTextures } from './textures';

export type CharacterExpression = 'neutral' | 'happy' | 'angry' | 'surprised' | 'talk';
export type CharacterBuild = 'slim' | 'average' | 'broad' | 'elder';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  detailMeshes: THREE.Object3D[];
  shadowMeshes: THREE.Mesh[];
  expression: CharacterExpression;
  lodLow: boolean;
  isHoldingBox?: boolean;
  hasCane?: boolean;
  isFemale?: boolean;
  waveIndicator?: THREE.Mesh;
}

export interface ShopBuildResult {
  group: THREE.Group;
  streetLightMeshes: THREE.Mesh[];
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.Mesh[];
  productMeshes: Map<ProductId, THREE.Object3D[]>;
  signMesh: THREE.Mesh | null;
  staffRigs: CharacterRig[];
  branchGroup: THREE.Group | null;
}

export interface MarketWorldBuild {
  root: THREE.Group;
  stringBulbs: THREE.Mesh[];
  stringBulbMat: THREE.MeshStandardMaterial;
  colliders: THREE.Box2[];
  flagMesh?: THREE.Mesh;
  flagRestPos?: Float32Array;
}

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Stylized multi-part cinematic 3D character with:
 * - PBR woven cloth sheen + bump map textures
 * - Articulated palm + thumb + 4 sculpted fingers
 * - Distinct body builds (slim / average / broad / elder)
 * - Layered sculpted hair, mustache, full beard & patterned kufiyah
 * - Live facial expressions (neutral/happy/angry/surprised/talk) & blinking eyelids
 * - Distance LOD handles (detailMeshes / shadowMeshes) for mobile performance
 */
export function buildCharacter(opts: {
  skin: number;
  shirt: number;
  pants: number;
  vest?: number;
  hair: number;
  hasCap?: boolean;
  capColor?: number;
  hasFlatCap?: boolean;
  flatCapColor?: number;
  hasScarf?: boolean;
  hasBeard?: boolean;
  hasMustache?: boolean;
  hasGlasses?: boolean;
  hasKufiyah?: boolean;
  hasApron?: boolean;
  apronColor?: number;
  isFemale?: boolean;
  hasHijab?: boolean;
  hijabColor?: number;
  dressTex?: THREE.CanvasTexture;
  hasHoodie?: boolean;
  hasBackpack?: boolean;
  backpackColor?: number;
  hasHandbag?: boolean;
  heldProp?: 'cane' | 'box' | 'grocery_bag' | 'none';
  shoeColor?: number;
  isYoungClean?: boolean;
  build?: CharacterBuild;
  scale?: number;
  textures?: MarketTextures;
}): CharacterRig {
  const root = new THREE.Group();
  const build = opts.build ?? 'average';
  const buildWidth = build === 'broad' ? 1.16 : build === 'slim' ? 0.9 : build === 'elder' ? 1.03 : 1.0;
  const buildDepth = build === 'broad' ? 1.14 : build === 'slim' ? 0.92 : build === 'elder' ? 1.06 : 1.0;
  const s = opts.scale ?? (build === 'elder' ? 0.94 : build === 'broad' ? 1.05 : build === 'slim' ? 0.98 : 1.0);
  root.scale.setScalar(s);

  const detailMeshes: THREE.Object3D[] = [];
  const shadowMeshes: THREE.Mesh[] = [];
  const trackShadow = <T extends THREE.Mesh>(m: T): T => {
    m.castShadow = true;
    shadowMeshes.push(m);
    return m;
  };

  const clothBump = opts.textures?.clothBump;
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: opts.skin,
    roughness: 0.56,
    metalness: 0,
    sheen: 0.16,
    sheenRoughness: 0.85,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: opts.dressTex ? 0xffffff : opts.shirt,
    map: opts.dressTex ?? null,
    roughness: 0.84,
    metalness: 0,
    sheen: 0.45,
    sheenRoughness: 0.72,
    bumpMap: clothBump ?? null,
    bumpScale: clothBump ? 0.016 : 0,
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: opts.pants,
    roughness: 0.9,
    metalness: 0,
    sheen: 0.25,
    sheenRoughness: 0.82,
    bumpMap: clothBump ?? null,
    bumpScale: clothBump ? 0.018 : 0,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: opts.shoeColor ?? 0x26201c,
    roughness: 0.42,
    metalness: 0.14,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe3ddd2, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 0.88, metalness: 0.02 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.54, metalness: 0.18 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd4aa52, metalness: 0.82, roughness: 0.22 });

  // Soft contact shadow directly underfoot
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46 * buildWidth, 18),
    new THREE.MeshBasicMaterial({
      color: 0x16100c,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Pelvis/hips root for walk bounce & lateral hip shift
  const body = new THREE.Group();
  body.position.y = 0.86;
  root.add(body);

  // Rounded pelvis & stitched leather belt
  const pelvis = trackShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24 * buildWidth, 0.23 * buildWidth, 0.21, 14), pantsMat));
  pelvis.scale.set(1.12, 1, 0.78 * buildDepth);
  pelvis.position.y = 0.02;
  body.add(pelvis);

  if (!opts.isFemale) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255 * buildWidth, 0.255 * buildWidth, 0.068, 14), beltMat);
    belt.scale.set(1.12, 1, 0.8 * buildDepth);
    belt.position.y = 0.11;
    body.add(belt);

    const buckle = makeBox(0.082, 0.072, 0.032, buckleMat, false);
    buckle.position.set(0, 0.11, 0.205 * buildDepth);
    body.add(buckle);
  } else {
    // Full-length flared Palestinian thobe / embroidered dress
    const dressSkirtMat = new THREE.MeshPhysicalMaterial({
      color: opts.dressTex ? 0xffffff : opts.shirt,
      map: opts.dressTex ?? null,
      roughness: 0.88,
      sheen: 0.48,
      sheenRoughness: 0.72,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.015 : 0,
    });
    const skirt = trackShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.245 * buildWidth, 0.42 * buildWidth, 0.82, 18), dressSkirtMat),
    );
    skirt.scale.set(1.06, 1, 0.86 * buildDepth);
    skirt.position.y = -0.29;
    body.add(skirt);
  }

  // Articulated legs with knee, rounded calf & detailed sneaker (toe cap + lace band)
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.148 * buildWidth, 0.82, 0);

    const thigh = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.108 * Math.sqrt(buildWidth), 0.26, 6, 12), pantsMat));
    thigh.position.y = -0.2;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.4, 0);
    const calf = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.094 * Math.sqrt(buildWidth), 0.24, 6, 12), pantsMat));
    calf.position.y = -0.17;
    shin.add(calf);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095 * Math.sqrt(buildWidth), 0.018, 6, 12), pantsMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.285;
    shin.add(cuff);
    detailMeshes.push(cuff);

    const shoe = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.145, 5, 10), shoeMat));
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.08, 1.0, 0.78);
    shoe.position.set(0, -0.35, 0.068);
    shin.add(shoe);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), soleMat);
    toeCap.scale.set(1.05, 0.55, 0.75);
    toeCap.position.set(0, -0.365, 0.155);
    shin.add(toeCap);
    detailMeshes.push(toeCap);

    const sole = makeBox(0.19, 0.04, 0.295, soleMat, false);
    sole.position.set(0, -0.4, 0.06);
    shin.add(sole);

    leg.add(shin);
    root.add(leg);
    return { leg, shin };
  };
  const { leg: leftLeg, shin: leftShin } = makeLeg(-1);
  const { leg: rightLeg, shin: rightShin } = makeLeg(1);

  // Independent upper torso group for counter-twist, leaning & breathing
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  body.add(torso);

  const chest = trackShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.288 * buildWidth, 0.232 * buildWidth, 0.57, 14), shirtMat),
  );
  chest.scale.set(1.12, 1, 0.79 * buildDepth);
  chest.position.y = 0.29;
  torso.add(chest);

  // Stitched collar rim + slight front V placket
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 7, 14), shirtMat);
  collar.rotation.x = Math.PI / 2 + 0.1;
  collar.position.set(0, 0.57, 0.01);
  torso.add(collar);

  const pocket = makeBox(0.11, 0.11, 0.02, shirtMat, false);
  pocket.position.set(0.125 * buildWidth, 0.42, 0.215 * buildDepth);
  torso.add(pocket);
  detailMeshes.push(pocket);

  // Broad sculpted shoulders
  const shoulderCap = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.122 * buildDepth, 0.44 * buildWidth, 6, 12), shirtMat));
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.scale.set(1, 1, 0.9);
  shoulderCap.position.set(0, 0.51, 0);
  torso.add(shoulderCap);

  if (opts.vest !== undefined) {
    const vestMat = new THREE.MeshPhysicalMaterial({
      color: opts.vest,
      roughness: 0.68,
      metalness: 0.06,
      sheen: 0.35,
      sheenRoughness: 0.65,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.014 : 0,
    });
    const vestShell = trackShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.304 * buildWidth, 0.252 * buildWidth, 0.485, 14), vestMat),
    );
    vestShell.scale.set(1.12, 1, 0.81 * buildDepth);
    vestShell.position.y = 0.27;
    torso.add(vestShell);

    const zipper = makeBox(
      0.032,
      0.47,
      0.04,
      new THREE.MeshStandardMaterial({ color: 0xc2c7ce, metalness: 0.8, roughness: 0.22 }),
      false,
    );
    zipper.position.set(0, 0.27, 0.235 * buildDepth);
    torso.add(zipper);
  }

  if (opts.hasApron) {
    // Shopkeeper full 3D apron matching reference sheet (front bib, pocket, neck loop, waist straps)
    const apronMat = new THREE.MeshPhysicalMaterial({
      color: opts.apronColor ?? 0x242222,
      roughness: 0.85,
      sheen: 0.28,
      sheenRoughness: 0.75,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.018 : 0,
    });
    const bib = trackShadow(new THREE.Mesh(new THREE.BoxGeometry(0.38 * buildWidth, 0.36, 0.035), apronMat));
    bib.position.set(0, 0.36, 0.23 * buildDepth);
    const apronSkirt = trackShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26 * buildWidth, 0.3 * buildWidth, 0.46, 14, 1, false, -Math.PI * 0.55, Math.PI * 1.1), apronMat));
    apronSkirt.scale.set(1.12, 1, 0.82 * buildDepth);
    apronSkirt.position.set(0, -0.02, 0.02);
    const waistTie = new THREE.Mesh(new THREE.TorusGeometry(0.255 * buildWidth, 0.022, 6, 18), apronMat);
    waistTie.rotation.x = Math.PI / 2;
    waistTie.scale.set(1.12, 0.82 * buildDepth, 1);
    waistTie.position.y = 0.14;
    const neckLoop = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 6, 14, Math.PI), apronMat);
    neckLoop.position.set(0, 0.53, 0.12 * buildDepth);
    neckLoop.rotation.x = 0.65;
    const frontPocket = makeBox(0.26 * buildWidth, 0.16, 0.026, apronMat, false);
    frontPocket.position.set(0, 0.06, 0.245 * buildDepth);
    torso.add(bib, apronSkirt, waistTie, neckLoop, frontPocket);
    detailMeshes.push(frontPocket, neckLoop);
  }

  if (opts.hasHoodie) {
    // Cozy green pullover hoodie collar, drawstrings & front kangaroo pocket
    const hoodBack = trackShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), shirtMat));
    hoodBack.scale.set(1.15, 0.78, 0.92);
    hoodBack.position.set(0, 0.57, -0.14);
    hoodBack.rotation.x = -0.35;
    const kangaroo = makeBox(0.32 * buildWidth, 0.16, 0.04, shirtMat, false);
    kangaroo.position.set(0, 0.14, 0.22 * buildDepth);
    const drawMat = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.9 });
    const stringL = makeBox(0.016, 0.19, 0.016, drawMat, false);
    stringL.position.set(-0.06, 0.44, 0.23 * buildDepth);
    const stringR = stringL.clone();
    stringR.position.x = 0.06;
    torso.add(hoodBack, kangaroo, stringL, stringR);
    detailMeshes.push(stringL, stringR, kangaroo);
  }

  if (opts.hasBackpack) {
    // Square thermal delivery backpack matching reference courier
    const packMat = new THREE.MeshStandardMaterial({ color: opts.backpackColor ?? 0x1e2024, roughness: 0.62, metalness: 0.12 });
    const pack = trackShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46 * buildWidth, 0.52, 0.28), packMat));
    pack.position.set(0, 0.34, -0.29 * buildDepth);
    const flap = makeBox(0.47 * buildWidth, 0.06, 0.29, new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.5 }), false);
    flap.position.set(0, 0.58, -0.29 * buildDepth);
    torso.add(pack, flap);
    for (const sx of [-0.15, 0.15]) {
      const strap = makeBox(0.055, 0.42, 0.035, packMat, false);
      strap.position.set(sx * buildWidth, 0.38, 0.2 * buildDepth);
      torso.add(strap);
      detailMeshes.push(strap);
    }
  }

  if (opts.hasHandbag) {
    // Black leather shoulder handbag matching reference female shopper
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.38, metalness: 0.25 });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.014, 6, 18), bagMat);
    strap.rotation.y = Math.PI / 2;
    strap.scale.set(0.62, 1.05, 1);
    strap.position.set(-0.27 * buildWidth, 0.26, 0.04);
    const purse = trackShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.28), bagMat));
    purse.position.set(-0.3 * buildWidth, -0.02, 0.06);
    const clasp = makeBox(0.02, 0.03, 0.06, buckleMat, false);
    clasp.position.set(-0.36 * buildWidth, 0.04, 0.06);
    torso.add(strap, purse, clasp);
    detailMeshes.push(clasp);
  }

  if (opts.hasScarf) {
    const scarfMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4eee6,
      map: opts.textures?.kufiyahPattern ?? null,
      roughness: 0.9,
      sheen: 0.48,
      sheenRoughness: 0.78,
    });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19 * buildWidth, 0.062, 8, 20), scarfMat);
    scarf.rotation.x = Math.PI / 2 + 0.08;
    scarf.position.y = 0.59;
    torso.add(scarf);
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x9c2020, roughness: 0.88 });
    const tail = makeBox(0.115, 0.35, 0.042, accentMat, false);
    tail.position.set(0.11 * buildWidth, 0.42, 0.22 * buildDepth);
    tail.rotation.z = -0.14;
    tail.rotation.x = -0.06;
    torso.add(tail);
    const fringe = makeBox(0.115, 0.045, 0.042, new THREE.MeshStandardMaterial({ color: 0x1a1715 }), false);
    fringe.position.set(0.135 * buildWidth, 0.24, 0.21 * buildDepth);
    torso.add(fringe);
  }

  // Articulated arms with elbow hinge, cuff & sculpted hand with palm + thumb + 4 fingers!
  const makeHand = (side: -1 | 1): THREE.Group => {
    const hand = new THREE.Group();
    hand.position.y = -0.255;

    const palm = trackShadow(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.095, 0.046), skinMat));
    palm.position.y = -0.032;
    hand.add(palm);

    // 4 subtle tapered fingers
    for (let f = 0; f < 4; f++) {
      const fx = -0.032 + f * 0.021;
      const fLen = f === 1 || f === 2 ? 0.068 : 0.056;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, fLen, 3, 6), skinMat);
      finger.position.set(fx, -0.098 - (fLen - 0.056) * 0.35, 0.004);
      hand.add(finger);
      detailMeshes.push(finger);
    }

    // Opposable thumb on inner side
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.048, 3, 6), skinMat);
    thumb.position.set(-side * 0.055, -0.052, 0.018);
    thumb.rotation.z = side * 0.65;
    thumb.rotation.x = -0.35;
    hand.add(thumb);
    detailMeshes.push(thumb);

    return hand;
  };

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.345 * buildWidth, 0.5, 0);

    const upper = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.2, 6, 10), shirtMat));
    upper.position.y = -0.14;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.27, 0);

    const hasLongSleeve = opts.vest !== undefined || opts.isFemale || opts.hasHoodie;
    const forearmMat = hasLongSleeve ? shirtMat : skinMat;
    const lower = trackShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.195, 6, 10), forearmMat));
    lower.position.y = -0.125;
    forearm.add(lower);

    const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 5, 10), opts.vest !== undefined ? shirtMat : shirtMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = opts.vest !== undefined ? -0.225 : -0.025;
    forearm.add(wristCuff);
    detailMeshes.push(wristCuff);

    const hand = makeHand(side);
    forearm.add(hand);

    arm.add(forearm);
    torso.add(arm);
    return { arm, forearm, hand };
  };
  const { arm: leftArm, forearm: leftForearm, hand: leftHand } = makeArm(-1);
  const { arm: rightArm, forearm: rightForearm, hand: rightHand } = makeArm(1);

  // Real 3D handheld props matching the reference sheet!
  if (opts.heldProp === 'cane') {
    const caneWood = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.55 });
    const shaft = trackShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.017, 0.92, 8), caneWood));
    shaft.position.set(0.02, -0.44, 0.08);
    shaft.rotation.x = 0.22;
    const crook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 6, 10, Math.PI), caneWood);
    crook.position.set(0.02, -0.02, 0.04);
    crook.rotation.y = Math.PI / 2;
    rightHand.add(shaft, crook);
  } else if (opts.heldProp === 'grocery_bag') {
    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, -0.12, 0.04);
    const bagShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshPhysicalMaterial({ color: 0xf4f7f5, transparent: true, opacity: 0.42, roughness: 0.25 }),
    );
    bagShell.scale.set(0.9, 1.15, 0.72);
    bagShell.position.y = -0.14;
    const fruits: [number, number, number, number][] = [
      [-0.04, -0.18, 0.02, 0xf27f24],
      [0.05, -0.16, -0.02, 0x3b8c42],
      [0.0, -0.11, 0.04, 0xd93829],
      [-0.03, -0.1, -0.03, 0xe8cb38],
    ];
    for (const [fx, fy, fz, fc] of fruits) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 7), new THREE.MeshStandardMaterial({ color: fc, roughness: 0.55 }));
      fr.position.set(fx, fy, fz);
      bagGroup.add(fr);
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 5, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    handle.position.y = -0.02;
    bagGroup.add(bagShell, handle);
    rightHand.add(bagGroup);
  } else if (opts.heldProp === 'box') {
    const parcelMat = new THREE.MeshStandardMaterial({ color: 0xc29968, roughness: 0.88 });
    const box = trackShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.34), parcelMat));
    box.position.set(0, 0.26, 0.44 * buildDepth);
    const tape = makeBox(0.06, 0.31, 0.35, new THREE.MeshStandardMaterial({ color: 0xe3caa2, roughness: 0.65 }), false);
    tape.position.set(0, 0.26, 0.44 * buildDepth);
    torso.add(box, tape);
  }

  // Neck + expressive cinematic head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.11, 0.15, 12), skinMat);
  neck.position.y = 0.625;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.7;
  torso.add(head);

  const cranium = trackShadow(new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 16), skinMat));
  cranium.position.y = 0.25;
  cranium.scale.set(0.93, 1.05, 0.99);
  head.add(cranium);

  // Defined jawline chin subtle cap
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat);
  chin.scale.set(1.05, 0.85, 0.88);
  chin.position.set(0, 0.12, 0.09);
  head.add(chin);

  // Ears with subtle inner depth
  for (const ex of [-0.244, 0.244]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), skinMat);
    ear.scale.set(0.55, 1, 0.85);
    ear.position.set(ex, 0.24, -0.02);
    head.add(ear);
    detailMeshes.push(ear);
  }

  // Expressive eyes (sclera + iris ring + pupil + glint + blinking eyelid!)
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfdfdfb });
  const irisMat = new THREE.MeshBasicMaterial({ color: opts.hair === 0xd9d6d0 ? 0x5c6872 : 0x3b2618 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x110d0b });
  const eyelids: THREE.Mesh[] = [];
  for (const ex of [-0.088, 0.088]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), scleraMat);
    white.scale.set(1.05, 1.08, 0.52);
    white.position.set(ex, 0.272, 0.232);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), irisMat);
    iris.position.set(ex, 0.27, 0.251);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), pupilMat);
    pupil.position.set(ex, 0.27, 0.264);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), scleraMat);
    shine.position.set(ex + 0.01, 0.281, 0.274);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.04), skinMat);
    lid.position.set(ex, 0.274, 0.254);
    lid.scale.y = 0.04; // open by default
    head.add(white, iris, pupil, shine, lid);
    eyelids.push(lid);
    detailMeshes.push(shine, lid);
  }
  const [leftEyelid, rightEyelid] = eyelids;

  // Articulated eyebrows for live emotions
  const browMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 0.9 });
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.068, 4, 6), browMat);
  leftBrow.rotation.z = Math.PI / 2 - 0.06;
  leftBrow.position.set(-0.088, 0.342, 0.238);
  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.068, 4, 6), browMat);
  rightBrow.rotation.z = Math.PI / 2 + 0.06;
  rightBrow.position.set(0.088, 0.342, 0.238);
  head.add(leftBrow, rightBrow);

  // Sculpted nose + bridge
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  nose.scale.set(0.84, 1.05, 1.2);
  nose.position.set(0, 0.215, 0.268);
  head.add(nose);

  // Articulated mouth (scales/rotates smoothly for happy / angry / surprised / talk)
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.011, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x5c2b21 }),
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.162, 0.234);
  head.add(mouth);

  // Layered sculpted hair (crown + sideburns + forehead tuft)
  const hairTop = trackShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.278, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat),
  );
  hairTop.position.set(0, 0.276, -0.015);
  head.add(hairTop);

  const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 5, 8), hairMat);
  tuft.rotation.z = Math.PI / 2 + 0.12;
  tuft.position.set(0.02, 0.445, 0.185);
  head.add(tuft);
  detailMeshes.push(tuft);

  if (!opts.isYoungClean && (opts.hasBeard || opts.hasMustache)) {
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 6), hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.188, 0.246);
    head.add(mustache);
  }

  if (!opts.isYoungClean && opts.hasBeard) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.244, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.44),
      hairMat,
    );
    beard.scale.set(0.95, 0.88, 0.96);
    beard.position.set(0, 0.195, 0.036);
    head.add(beard);
  }

  if (opts.hasHijab) {
    // Open-front tailored Palestinian hijab wrapping crown, sides, back & neck without covering the face
    const hijabMat = new THREE.MeshPhysicalMaterial({
      color: opts.hijabColor ?? 0xe8e2d8,
      roughness: 0.86,
      sheen: 0.5,
      sheenRoughness: 0.72,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.014 : 0,
      side: THREE.DoubleSide,
    });
    // Gap centered at phi=0.5π (+Z front face) so eyes, brows, nose & smile are completely clear
    const hood = trackShadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.296, 18, 14, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.86),
        hijabMat,
      ),
    );
    hood.scale.set(1.03, 1.07, 1.05);
    hood.position.set(0, 0.275, -0.02);
    // Soft forehead wrap band across the top hairline
    const browBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.238, 0.045, 7, 16, Math.PI * 1.15),
      hijabMat,
    );
    browBand.position.set(0, 0.4, 0.055);
    browBand.rotation.set(0.32, 0, -0.075 * Math.PI);
    // Neck & shoulder drape
    const neckDrape = trackShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.275, 0.24, 14), hijabMat));
    neckDrape.position.set(0, 0.02, -0.015);
    head.add(hood, browBand, neckDrape);
  } else if (opts.hasKufiyah) {
    const kufMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4efe5,
      map: opts.textures?.kufiyahPattern ?? null,
      roughness: 0.9,
      sheen: 0.45,
      sheenRoughness: 0.8,
    });
    const wrap = trackShadow(new THREE.Mesh(new THREE.SphereGeometry(0.298, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), kufMat));
    wrap.position.y = 0.296;
    head.add(wrap);
    const aqal = new THREE.Mesh(
      new THREE.TorusGeometry(0.228, 0.033, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.68 }),
    );
    aqal.rotation.x = Math.PI / 2;
    aqal.position.y = 0.442;
    head.add(aqal);
  } else if (opts.hasFlatCap) {
    // Classic peaked flat cap matching the elder gentleman in the reference sheet
    const fCapMat = new THREE.MeshPhysicalMaterial({
      color: opts.flatCapColor ?? 0x52504c,
      roughness: 0.88,
      sheen: 0.3,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.014 : 0,
    });
    const crown = trackShadow(new THREE.Mesh(new THREE.SphereGeometry(0.278, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), fCapMat));
    crown.scale.set(1.06, 0.62, 1.15);
    crown.position.set(0, 0.37, 0.01);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.028, 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84), fCapMat);
    brim.position.set(0, 0.382, 0.16);
    brim.rotation.x = 0.08;
    head.add(crown, brim);
  } else if (opts.hasCap) {
    const capMat = new THREE.MeshPhysicalMaterial({
      color: opts.capColor ?? 0x262626,
      roughness: 0.78,
      sheen: 0.35,
      bumpMap: clothBump ?? null,
      bumpScale: clothBump ? 0.012 : 0,
    });
    const capCrown = trackShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.275, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), capMat),
    );
    capCrown.position.set(0, 0.31, -0.005);
    head.add(capCrown);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.032, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      capMat,
    );
    brim.position.set(0, 0.365, 0.16);
    brim.rotation.x = 0.12;
    head.add(brim);
  }

  if (opts.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, metalness: 0.72, roughness: 0.24 });
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), frameMat);
    ringL.position.set(-0.088, 0.272, 0.262);
    const ringR = ringL.clone();
    ringR.position.x = 0.088;
    const bridge = makeBox(0.06, 0.012, 0.012, frameMat, false);
    bridge.position.set(0, 0.277, 0.262);
    head.add(ringL, ringR, bridge);
    detailMeshes.push(ringL, ringR, bridge);
  }

  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftHand,
    rightHand,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    leftBrow,
    rightBrow,
    mouth,
    leftEyelid,
    rightEyelid,
    detailMeshes,
    shadowMeshes,
    expression: 'neutral',
    lodLow: false,
    isHoldingBox: opts.heldProp === 'box',
    hasCane: opts.heldProp === 'cane',
    isFemale: opts.isFemale,
  };
}

export function setCharacterExpression(rig: CharacterRig, expr: CharacterExpression, talkPulse = 0) {
  rig.expression = expr;
  if (expr === 'happy') {
    rig.leftBrow.position.y = 0.358;
    rig.rightBrow.position.y = 0.358;
    rig.leftBrow.rotation.z = Math.PI / 2 + 0.08;
    rig.rightBrow.rotation.z = Math.PI / 2 - 0.08;
    rig.mouth.rotation.z = Math.PI;
    rig.mouth.scale.set(1.22, 1.25, 1);
    rig.mouth.position.y = 0.165;
  } else if (expr === 'angry') {
    rig.leftBrow.position.y = 0.326;
    rig.rightBrow.position.y = 0.326;
    rig.leftBrow.rotation.z = Math.PI / 2 - 0.34;
    rig.rightBrow.rotation.z = Math.PI / 2 + 0.34;
    rig.mouth.rotation.z = 0;
    rig.mouth.scale.set(0.95, 0.85, 1);
    rig.mouth.position.y = 0.132;
  } else if (expr === 'surprised') {
    rig.leftBrow.position.y = 0.376;
    rig.rightBrow.position.y = 0.376;
    rig.leftBrow.rotation.z = Math.PI / 2;
    rig.rightBrow.rotation.z = Math.PI / 2;
    rig.mouth.rotation.z = Math.PI;
    rig.mouth.scale.set(0.75, 1.55, 1);
    rig.mouth.position.y = 0.15;
  } else if (expr === 'talk') {
    rig.leftBrow.position.y = 0.346 + Math.sin(talkPulse * 1.4) * 0.01;
    rig.rightBrow.position.y = 0.346 + Math.sin(talkPulse * 1.4) * 0.01;
    rig.leftBrow.rotation.z = Math.PI / 2 - 0.04;
    rig.rightBrow.rotation.z = Math.PI / 2 + 0.04;
    rig.mouth.rotation.z = Math.PI;
    rig.mouth.scale.set(0.95, 0.85 + Math.abs(Math.sin(talkPulse)) * 0.85, 1);
    rig.mouth.position.y = 0.158;
  } else {
    rig.leftBrow.position.y = 0.342;
    rig.rightBrow.position.y = 0.342;
    rig.leftBrow.rotation.z = Math.PI / 2 - 0.06;
    rig.rightBrow.rotation.z = Math.PI / 2 + 0.06;
    rig.mouth.rotation.z = Math.PI;
    rig.mouth.scale.set(0.95, 0.72, 1);
    rig.mouth.position.y = 0.16;
  }
}

export function applyCharacterLOD(rig: CharacterRig, dist: number, isSoftwareGl: boolean) {
  const low = dist > 23;
  if (low !== rig.lodLow) {
    rig.lodLow = low;
    for (const d of rig.detailMeshes) d.visible = !low;
    if (!isSoftwareGl) {
      for (const sm of rig.shadowMeshes) sm.castShadow = !low;
    }
  }
}

export function buildCustomerRig(type: CustomerArchetype, seed: number, textures?: MarketTextures): CharacterRig {
  let rig: CharacterRig;
  let indicatorColor = 0xf59e0b;

  if (type === 'hurried') {
    // Delivery courier matching reference sheet (red polo, red cap, black backpack, cardboard parcel box)
    indicatorColor = 0xef4444;
    rig = buildCharacter({
      skin: seed % 2 === 0 ? 0xd9a87c : 0xc69063,
      shirt: 0xc92a2a,
      pants: 0x35373c,
      hair: 0x1a1512,
      hasCap: true,
      capColor: 0xb91c1c,
      hasBackpack: true,
      heldProp: 'box',
      isYoungClean: true,
      shoeColor: 0x26201c,
      build: 'slim',
      scale: 0.98,
      textures,
    });
  } else if (type === 'haggler') {
    // Young man in green hoodie matching reference sheet
    indicatorColor = 0x22c55e;
    rig = buildCharacter({
      skin: seed % 2 === 0 ? 0xd6a47a : 0xc59066,
      shirt: 0x2f7a49,
      pants: 0x34373c,
      hair: 0x1a1512,
      hasHoodie: true,
      isYoungClean: true,
      shoeColor: 0xf1f0ec,
      build: 'slim',
      scale: 0.99,
      textures,
    });
  } else if (type === 'storyteller') {
    // Female shopper in burgundy embroidered Palestinian thobe & beige hijab + handbag & produce bag
    indicatorColor = 0x9d4edd;
    rig = buildCharacter({
      skin: seed % 2 === 0 ? 0xe0b592 : 0xd3a37e,
      shirt: 0x632234,
      dressTex: textures?.tatreezBurgundy,
      pants: 0x3a252a,
      hair: 0x231a15,
      isFemale: true,
      hasHijab: true,
      hijabColor: 0xd1bead,
      hasHandbag: true,
      heldProp: 'grocery_bag',
      shoeColor: 0x1e1918,
      isYoungClean: true,
      build: 'average',
      scale: 0.94,
      textures,
    });
  } else if (type === 'elder' && seed % 2 === 0) {
    // Grandmother shopper in black Palestinian thobe with red tatreez embroidery & white hijab
    indicatorColor = 0x2ecc71;
    rig = buildCharacter({
      skin: 0xd7a884,
      shirt: 0x1b1b1e,
      dressTex: textures?.tatreezBlackRed,
      pants: 0x1b1b1e,
      hair: 0xdad7d0,
      isFemale: true,
      hasHijab: true,
      hijabColor: 0xedeae4,
      heldProp: 'grocery_bag',
      shoeColor: 0x1c1816,
      isYoungClean: true,
      build: 'elder',
      scale: 0.9,
      textures,
    });
  } else if (type === 'elder') {
    // Older gentleman in brown jacket, flat cap, white mustache/beard & wooden walking cane
    indicatorColor = 0x2ecc71;
    rig = buildCharacter({
      skin: 0xc9966e,
      shirt: 0x686c70,
      vest: 0x6b4c33,
      pants: 0x444649,
      hair: 0xc9c6c0,
      hasFlatCap: true,
      flatCapColor: 0x504e4b,
      hasBeard: true,
      hasMustache: true,
      heldProp: 'cane',
      shoeColor: 0x3d2a1e,
      build: 'elder',
      scale: 0.96,
      textures,
    });
  } else {
    // Rival neighbor visitor
    indicatorColor = 0x3b82f6;
    rig = buildCharacter({
      skin: 0xc99368,
      shirt: 0x3b4d63,
      pants: 0x1f2428,
      vest: 0x1a222b,
      hair: 0x4d4640,
      hasBeard: true,
      hasMustache: true,
      hasGlasses: true,
      build: 'broad',
      scale: 1.05,
      textures,
    });
  }

  const indicator = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: indicatorColor,
      emissive: indicatorColor,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    }),
  );
  indicator.position.set(0, 2.34, 0);
  indicator.visible = false;
  rig.root.add(indicator);
  rig.waveIndicator = indicator;
  return rig;
}

export function buildProductProp(id: ProductId, textures: MarketTextures): THREE.Group {
  const g = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({
    map: textures.products[id],
    roughness: id === 'rolling_box' ? 0.35 : id === 'molokhia' ? 0.45 : 0.72,
    metalness: id === 'rolling_box' ? 0.7 : 0.05,
  });

  switch (id) {
    case 'plus_papers': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.14), faceMat);
      m.position.y = 0.03;
      m.castShadow = true;
      g.add(m);
      break;
    }
    case 'karelia_royal':
    case 'karelia_red':
    case 'imperial_pack': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.08), faceMat);
      m.position.y = 0.12;
      m.castShadow = true;
      g.add(m);
      break;
    }
    case 'rolling_box': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.2), faceMat);
      m.position.y = 0.05;
      m.castShadow = true;
      g.add(m);
      break;
    }
    case 'filters': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), faceMat);
      box.position.y = 0.08;
      box.castShadow = true;
      g.add(box);
      break;
    }
    case 'loose_tobacco': {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.035, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 }),
      );
      tray.position.y = 0.018;
      tray.castShadow = true;
      g.add(tray);
      const wrapMat = new THREE.MeshStandardMaterial({ color: 0xf4e4b8, roughness: 0.65 });
      const filterMat = new THREE.MeshStandardMaterial({ color: 0xc88c2b, roughness: 0.6 });
      for (let i = 0; i < 5; i++) {
        const oz = -0.064 + i * 0.032;
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), wrapMat);
        stick.rotation.z = Math.PI / 2;
        stick.position.set(0.02, 0.048, oz);
        const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.065, 6), filterMat);
        filter.rotation.z = Math.PI / 2;
        filter.position.set(-0.11, 0.048, oz);
        g.add(stick, filter);
      }
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.02), faceMat);
      badge.position.set(0, 0.095, -0.095);
      g.add(badge);
      break;
    }
    case 'green_cig': {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.035, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x165e35, roughness: 0.78 }),
      );
      tray.position.y = 0.018;
      tray.castShadow = true;
      g.add(tray);
      const wrapMat = new THREE.MeshStandardMaterial({ color: 0xe6f5ea, roughness: 0.62 });
      const filterMat = new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.55 });
      for (let i = 0; i < 5; i++) {
        const oz = -0.064 + i * 0.032;
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), wrapMat);
        stick.rotation.z = Math.PI / 2;
        stick.position.set(0.02, 0.048, oz);
        const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.065, 6), filterMat);
        filter.rotation.z = Math.PI / 2;
        filter.position.set(-0.11, 0.048, oz);
        g.add(stick, filter);
      }
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.02), faceMat);
      badge.position.set(0, 0.095, -0.095);
      g.add(badge);
      break;
    }
    case 'molokhia': {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.13), faceMat);
      bag.position.y = 0.18;
      bag.castShadow = true;
      g.add(bag);
      break;
    }
    case 'charcoal_box': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), faceMat);
      box.position.y = 0.11;
      box.castShadow = true;
      g.add(box);
      break;
    }
    case 'bug_drops': {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.22, 10), faceMat);
      bottle.position.y = 0.11;
      bottle.castShadow = true;
      g.add(bottle);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.05, 0.09, 8),
        new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4 }),
      );
      cap.position.y = 0.26;
      g.add(cap);
      break;
    }
  }
  return g;
}

function buildWoodenTable(w: number, d: number, h: number, woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const top = makeBox(w, 0.08, d, woodMat);
  top.position.y = h;
  g.add(top);

  const legGeo = new THREE.BoxGeometry(0.09, h, 0.09);
  const offsets: [number, number][] = [
    [-w / 2 + 0.1, -d / 2 + 0.1],
    [w / 2 - 0.1, -d / 2 + 0.1],
    [-w / 2 + 0.1, d / 2 - 0.1],
    [w / 2 - 0.1, d / 2 - 0.1],
  ];
  for (const [lx, lz] of offsets) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, h / 2, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);
  }
  const brace = makeBox(w - 0.2, 0.06, 0.06, woodMat);
  brace.position.set(0, 0.25, 0);
  g.add(brace);
  return g;
}

function buildCrate(color: number): THREE.Mesh {
  return makeBox(0.55, 0.36, 0.42, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
}

function buildOlivePlanter(textures: MarketTextures, scale = 1): THREE.Group {
  const tg = new THREE.Group();
  tg.scale.setScalar(scale);
  const planter = makeBox(1.1, 0.5, 1.1, new THREE.MeshStandardMaterial({ map: textures.stoneFacade, roughness: 0.88 }));
  planter.position.y = 0.25;
  tg.add(planter);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 1.85, 8),
    new THREE.MeshStandardMaterial({ color: 0x614834, roughness: 0.92 }),
  );
  trunk.position.y = 1.35;
  trunk.castShadow = true;
  tg.add(trunk);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x5c7344, roughness: 0.88 });
  for (const [cx, cy, cz, cr] of [
    [0, 2.55, 0, 0.95],
    [-0.58, 2.3, 0.15, 0.65],
    [0.58, 2.35, -0.15, 0.68],
  ]) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), crownMat);
    puff.position.set(cx, cy, cz);
    puff.castShadow = true;
    tg.add(puff);
  }
  return tg;
}

/**
 * Builds all 6 distinct visual progression stages of «دخان الليل» right inside the 3D world.
 */
export function buildPlayerShop(level: ShopLevel, textures: MarketTextures): ShopBuildResult {
  const group = new THREE.Group();
  const streetLightMeshes: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternBulbs: THREE.Mesh[] = [];
  const productMeshes = new Map<ProductId, THREE.Object3D[]>();
  const staffRigs: CharacterRig[] = [];
  let signMesh: THREE.Mesh | null = null;
  let branchGroup: THREE.Group | null = null;

  const addProp = (id: ProductId, x: number, y: number, z: number, rotY = 0) => {
    const p = buildProductProp(id, textures);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    group.add(p);
    const list = productMeshes.get(id) ?? [];
    list.push(p);
    productMeshes.set(id, list);
  };

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.88, metalness: 0 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e27, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x454a50, roughness: 0.42, metalness: 0.72 });

  const makeBackupLantern = (x: number, y: number, z: number, intensity = 1.6) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.24, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffefc2,
        emissive: 0xffaa33,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      }),
    );
    body.position.set(x, y, z);
    group.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), metalMat);
    cap.position.set(x, y + 0.13, z);
    group.add(cap);
    lanternBulbs.push(body);

    const light = new THREE.PointLight(0xffb85c, intensity, 9, 1.5);
    light.position.set(x, y + 0.15, z + 0.2);
    group.add(light);
    lanternLights.push(light);
  };

  if (level === 1) {
    // Stage 1: Two simple weathered wooden tables side-by-side + crates + stool
    const t1 = buildWoodenTable(1.6, 0.85, 0.86, woodMat);
    t1.position.set(-0.9, 0, 0);
    const t2 = buildWoodenTable(1.6, 0.85, 0.86, woodMat);
    t2.position.set(0.9, 0, 0);
    group.add(t1, t2);

    const c1 = buildCrate(0x7d5a38);
    c1.position.set(-1.1, 0.18, 0.05);
    const c2 = buildCrate(0x9a754c);
    c2.position.set(0.95, 0.18, -0.05);
    group.add(c1, c2);

    const stool = buildWoodenTable(0.45, 0.45, 0.48, darkWoodMat);
    stool.position.set(0, 0, -0.85);
    group.add(stool);

    const cashTin = makeBox(0.32, 0.12, 0.22, new THREE.MeshStandardMaterial({ color: 0x2a8c5f, metalness: 0.4, roughness: 0.45 }));
    cashTin.position.set(-0.15, 0.96, -0.1);
    group.add(cashTin);

    const miniSign = makeBox(1.35, 0.44, 0.06, new THREE.MeshStandardMaterial({ map: textures.signDukhan, roughness: 0.7 }));
    miniSign.position.set(0, 0.56, 0.45);
    group.add(miniSign);
    signMesh = miniSign;

    makeBackupLantern(1.45, 1.02, -0.15, 1.5);

    const yTop = 0.9;
    addProp('plus_papers', -1.35, yTop, 0.12, 0.15);
    addProp('plus_papers', -1.08, yTop, 0.15, -0.08);
    addProp('karelia_royal', -0.75, yTop, 0.1);
    addProp('loose_tobacco', -1.1, yTop, -0.18);
    addProp('green_cig', -0.45, yTop, -0.16);
    addProp('filters', -0.05, yTop, -0.18);
    addProp('rolling_box', 0.12, yTop, 0.12);
    addProp('molokhia', 0.48, yTop, 0.12, 0.1);
    addProp('molokhia', 0.85, yTop, 0.14, -0.12);
    addProp('bug_drops', 1.25, yTop, 0.16);
  } else if (level === 2) {
    // Stage 2: Equipped stall with striped umbrella, side shelf, plastic chair & warm bulbs
    const t1 = buildWoodenTable(1.9, 0.9, 0.88, woodMat);
    t1.position.set(-1.05, 0, 0);
    const t2 = buildWoodenTable(1.9, 0.9, 0.88, woodMat);
    t2.position.set(1.05, 0, 0);
    group.add(t1, t2);

    const rack = new THREE.Group();
    rack.position.set(-2.25, 0, -0.55);
    rack.rotation.y = 0.25;
    const back = makeBox(0.95, 1.75, 0.06, darkWoodMat);
    back.position.y = 0.88;
    rack.add(back);
    for (let sy = 0.45; sy <= 1.65; sy += 0.4) {
      const shelf = makeBox(0.95, 0.05, 0.36, woodMat);
      shelf.position.set(0, sy, 0.18);
      rack.add(shelf);
    }
    group.add(rack);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.05, 10), metalMat);
    pole.position.set(0, 1.52, -0.2);
    pole.castShadow = true;
    group.add(pole);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(2.7, 0.72, 10, 1, true),
      new THREE.MeshStandardMaterial({ map: textures.umbrellaRedWhite, side: THREE.DoubleSide, roughness: 0.78 }),
    );
    canopy.position.set(0, 2.88, -0.05);
    canopy.castShadow = true;
    group.add(canopy);

    const chairMat = new THREE.MeshStandardMaterial({ color: 0x267351, roughness: 0.48 });
    const seat = makeBox(0.48, 0.06, 0.46, chairMat);
    seat.position.set(1.55, 0.46, -0.95);
    const backrest = makeBox(0.48, 0.48, 0.06, chairMat);
    backrest.position.set(1.55, 0.7, -1.16);
    group.add(seat, backrest);

    const signBoard = makeBox(
      2.2,
      0.64,
      0.08,
      new THREE.MeshStandardMaterial({ map: textures.signDukhan, emissive: 0x4a2a0a, emissiveIntensity: 0.35, roughness: 0.5 }),
    );
    signBoard.position.set(0, 0.52, 0.48);
    group.add(signBoard);
    signMesh = signBoard;

    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffaa33, emissiveIntensity: 1.6, roughness: 0.2 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bulbMat);
      bulb.position.set(Math.cos(a) * 2.15, 2.52, -0.05 + Math.sin(a) * 2.15);
      group.add(bulb);
      streetLightMeshes.push(bulb);
    }

    makeBackupLantern(1.75, 1.05, -0.1, 1.9);
    makeBackupLantern(-1.75, 1.05, -0.1, 1.3);

    const yTop = 0.92;
    addProp('plus_papers', -1.55, yTop, 0.18);
    addProp('karelia_royal', -0.95, yTop, 0.15);
    addProp('karelia_red', -0.68, yTop, 0.15);
    addProp('loose_tobacco', -1.15, yTop, -0.18);
    addProp('green_cig', -0.78, yTop, -0.18);
    addProp('rolling_box', -0.42, yTop, -0.15);
    addProp('filters', -0.12, yTop, 0.14);
    addProp('molokhia', 0.45, yTop, 0.15);
    addProp('charcoal_box', 1.2, yTop, 0.08);
    addProp('charcoal_box', 1.2, yTop + 0.22, 0.08);
    addProp('bug_drops', 1.65, yTop, 0.16);
  } else {
    // Stages 3, 4, 5, 6: Progressive expansion of the small tiled shop into an empire!
    const w = level >= 5 ? 6.8 : level === 4 ? 5.8 : 5.0;
    const d = level >= 5 ? 4.4 : 3.8;
    const h = level >= 4 ? 3.55 : 3.25;

    const floorMat = new THREE.MeshStandardMaterial({ map: textures.shopFloorTile, roughness: 0.46, metalness: 0.06 });
    const wallTileMat = new THREE.MeshStandardMaterial({ map: textures.shopWallTile, roughness: 0.55, metalness: 0.04 });
    const extConcrete = new THREE.MeshStandardMaterial({
      map: level >= 4 ? textures.stoneFacade : textures.concreteWarm,
      roughness: 0.88,
    });
    const shutterMat = new THREE.MeshStandardMaterial({ map: textures.shutterMetal, roughness: 0.52, metalness: 0.6 });

    const floor = makeBox(w, 0.14, d, floorMat, false, true);
    floor.position.set(0, 0.07, -1.3);
    group.add(floor);

    const backWall = makeBox(w, h, 0.24, wallTileMat);
    backWall.position.set(0, h / 2, -1.3 - d / 2 + 0.12);
    const leftWall = makeBox(0.24, h, d, wallTileMat);
    leftWall.position.set(-w / 2 + 0.12, h / 2, -1.3);
    const rightWall = makeBox(0.24, h, d, wallTileMat);
    rightWall.position.set(w / 2 - 0.12, h / 2, -1.3);
    group.add(backWall, leftWall, rightWall);

    const pillarL = makeBox(0.45, h + 0.35, 0.4, extConcrete);
    pillarL.position.set(-w / 2 + 0.1, (h + 0.35) / 2, -1.3 + d / 2);
    const pillarR = pillarL.clone();
    pillarR.position.x = w / 2 - 0.1;
    group.add(pillarL, pillarR);

    const roof = makeBox(w + 0.45, 0.34, d + 0.6, extConcrete);
    roof.position.set(0, h + 0.14, -1.25);
    group.add(roof);

    // Rolled-up corrugated metal shutter (nod to WA0014!)
    const shutterRoll = makeBox(w - 0.45, 0.42, 0.32, shutterMat);
    shutterRoll.position.set(0, h - 0.22, -1.3 + d / 2 - 0.06);
    group.add(shutterRoll);

    // Glowing storefront sign (gold trim for Levels 5-6)
    const signTex = level >= 5 ? textures.signDukhanGold : textures.signDukhan;
    const sign = makeBox(
      level >= 4 ? 4.6 : 3.8,
      level >= 4 ? 1.08 : 0.95,
      0.18,
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: level >= 5 ? 0x9c6514 : 0x6b3a08,
        emissiveIntensity: level >= 4 ? 0.9 : 0.72,
        roughness: 0.28,
      }),
    );
    sign.position.set(0, h + 0.74, -1.3 + d / 2 + 0.12);
    group.add(sign);
    signMesh = sign;

    // Back wall wooden shelves (matching WA0013)
    for (const sy of [0.85, 1.4, 1.95, 2.5]) {
      const shelf = makeBox(w - 0.85, 0.06, 0.38, woodMat);
      shelf.position.set(0, sy, -1.3 - d / 2 + 0.44);
      group.add(shelf);
    }

    // Front counter
    const counterW = level >= 5 ? 4.6 : level === 4 ? 3.9 : 3.2;
    const counter = buildWoodenTable(counterW, 0.82, 0.96, woodMat);
    counter.position.set(0, 0, 0.15);
    group.add(counter);

    const skirt = makeBox(counterW - 0.1, 0.56, 0.06, darkWoodMat);
    skirt.position.set(0, 0.42, 0.52);
    group.add(skirt);

    // Level 4+: Deluxe striped fabric awning + decorative plants + glass display case
    if (level >= 4) {
      const awning = makeBox(
        w + 0.2,
        0.1,
        1.45,
        new THREE.MeshStandardMaterial({ map: textures.umbrellaRedWhite, roughness: 0.75 }),
      );
      awning.position.set(0, h - 0.05, -1.3 + d / 2 + 0.65);
      awning.rotation.x = 0.26;
      group.add(awning);

      // Decorative front glass showcase rim
      const glassTop = makeBox(
        counterW * 0.45,
        0.24,
        0.55,
        new THREE.MeshPhysicalMaterial({
          color: 0xdff2ff,
          transparent: true,
          opacity: 0.32,
          roughness: 0.1,
          metalness: 0.05,
        }),
        false,
      );
      glassTop.position.set(-counterW * 0.2, 1.12, 0.18);
      group.add(glassTop);

      const pL = buildOlivePlanter(textures, 0.68);
      pL.position.set(-w / 2 - 0.55, 0, 0.65);
      const pR = buildOlivePlanter(textures, 0.68);
      pR.position.set(w / 2 + 0.55, 0, 0.65);
      group.add(pL, pR);
    }

    // Level 5+: Back-side warehouse extension stacked with wholesale pallets!
    if (level >= 5) {
      const pallet = makeBox(1.8, 1.1, 1.2, new THREE.MeshStandardMaterial({ color: 0xb68a58, roughness: 0.88 }));
      pallet.position.set(-w / 2 - 1.15, 0.55, -1.5);
      const pallet2 = makeBox(1.2, 0.9, 1.0, new THREE.MeshStandardMaterial({ color: 0x246b47, roughness: 0.85 }));
      pallet2.position.set(-w / 2 - 1.1, 1.5, -1.5);
      group.add(pallet, pallet2);

      // Hired Employee #1 behind main counter!
      const staff1 = buildCharacter({
        skin: 0xd6a174,
        shirt: 0x2a8c5f,
        vest: 0x1e2528,
        pants: 0x26292e,
        hair: 0x1f1916,
        hasCap: true,
        capColor: 0x1d4d35,
        hasMustache: true,
        build: 'average',
        textures,
      });
      staff1.root.position.set(1.15, 0, -0.78);
      staff1.root.rotation.y = 0;
      group.add(staff1.root);
      staffRigs.push(staff1);
    }

    // Level 6: Visible second branch kiosk across the street + Employee #2!
    if (level === 6) {
      const branch = new THREE.Group();
      branch.position.set(-7.5, 0, 9.2); // across the alley to the south-west
      branch.rotation.y = Math.PI;
      const bw = 3.8;
      const bd = 2.6;
      const bh = 2.95;
      const bFloor = makeBox(bw, 0.14, bd, floorMat, false, true);
      bFloor.position.y = 0.07;
      const bBack = makeBox(bw, bh, 0.22, wallTileMat);
      bBack.position.set(0, bh / 2, -bd / 2 + 0.11);
      const bRoof = makeBox(bw + 0.3, 0.26, bd + 0.4, extConcrete);
      bRoof.position.y = bh + 0.12;
      const bSign = makeBox(
        3.4,
        0.85,
        0.16,
        new THREE.MeshStandardMaterial({
          map: textures.signBranch2,
          emissive: 0x2a6646,
          emissiveIntensity: 0.75,
        }),
      );
      bSign.position.set(0, bh + 0.62, bd / 2);
      const bCounter = buildWoodenTable(2.8, 0.75, 0.9, woodMat);
      bCounter.position.set(0, 0, 0.55);
      branch.add(bFloor, bBack, bRoof, bSign, bCounter);

      const staff2 = buildCharacter({
        skin: 0xc89265,
        shirt: 0x9e3b24,
        vest: 0x1e2024,
        pants: 0x25282e,
        hair: 0x1c1512,
        hasCap: true,
        capColor: 0x3b221a,
        hasMustache: true,
        build: 'slim',
        textures,
      });
      staff2.root.position.set(0, 0, -0.25);
      branch.add(staff2.root);
      staffRigs.push(staff2);

      group.add(branch);
      branchGroup = branch;
    }

    // AC unit box inside (nod to WA0014)
    const acBox = makeBox(0.75, 0.62, 0.34, new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.5 }));
    acBox.position.set(w / 2 - 0.65, 0.45, -1.3 - d / 2 + 0.45);
    group.add(acBox);

    // Fluorescent ceiling light tube
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeef6ff, emissiveIntensity: 1.5, roughness: 0.2 });
    const tube = makeBox(level >= 4 ? 2.6 : 1.9, 0.08, 0.12, tubeMat, false);
    tube.position.set(0, h - 0.12, -0.9);
    group.add(tube);
    streetLightMeshes.push(tube);

    // Iconic red beverage cooler & hanging snack display matching reference market photo
    const shopFridge = buildBeverageFridge(textures);
    shopFridge.position.set(-w / 2 + 0.78, 0.08, -1.3 + d / 2 - 0.52);
    group.add(shopFridge);

    const shopSnacks = buildSnackDisplay(textures);
    shopSnacks.position.set(w / 2 - 0.42, 1.38, -1.3 + d / 2 + 0.06);
    group.add(shopSnacks);

    makeBackupLantern(-counterW * 0.42, 1.15, 0.15, 2.3);
    makeBackupLantern(counterW * 0.42, 1.15, 0.15, 2.0);

    const yC = 1.0;
    addProp('plus_papers', -1.25, yC, 0.28);
    addProp('karelia_royal', -0.82, yC, 0.26);
    addProp('karelia_red', -0.55, yC, 0.26);
    addProp('imperial_pack', -0.22, yC, 0.26);
    addProp('rolling_box', 0.18, yC, 0.24);
    addProp('filters', 0.18, yC, -0.06);
    addProp('loose_tobacco', 0.52, yC, 0.24);
    addProp('green_cig', 0.78, yC, -0.06);
    addProp('molokhia', 1.02, yC, 0.22);
    addProp('bug_drops', 1.32, yC, 0.26);

    const shelfZ = -1.3 - d / 2 + 0.44;
    addProp('charcoal_box', -1.3, 1.43, shelfZ);
    addProp('charcoal_box', -0.95, 1.43, shelfZ);
    addProp('molokhia', -0.45, 1.43, shelfZ);
    addProp('karelia_royal', 0.45, 1.43, shelfZ);
    addProp('imperial_pack', 0.85, 1.43, shelfZ);
    addProp('bug_drops', 1.35, 1.43, shelfZ);
  }

  return { group, streetLightMeshes, lanternLights, lanternBulbs, productMeshes, signMesh, staffRigs, branchGroup };
}

function buildBeverageFridge(textures: MarketTextures): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.22 });
  const frontMat = new THREE.MeshStandardMaterial({
    map: textures.fridgeFront,
    emissive: 0x334155,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 2.08, 0.68),
    [bodyMat, bodyMat, bodyMat, bodyMat, frontMat, bodyMat],
  );
  body.castShadow = true;
  body.receiveShadow = true;
  body.position.y = 1.04;
  g.add(body);
  return g;
}

function buildSnackDisplay(textures: MarketTextures): THREE.Group {
  const g = new THREE.Group();
  const rackMat = new THREE.MeshStandardMaterial({ map: textures.snackRack, roughness: 0.58 });
  const panel = makeBox(0.76, 1.24, 0.14, rackMat);
  g.add(panel);
  return g;
}

/**
 * Colorful Gaza market vegetable handcart with produce crates.
 */
function buildVegetableCart(textures: MarketTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222224, roughness: 0.88 });

  const bed = makeBox(2.2, 0.14, 1.15, woodMat);
  bed.position.y = 0.68;
  g.add(bed);

  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12);
  for (const x of [-0.85, 0.85]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.3, 0.62);
    w.castShadow = true;
    g.add(w);
  }
  for (const x of [-0.8, 0.8]) {
    const leg = makeBox(0.08, 0.68, 0.08, woodMat);
    leg.position.set(x, 0.34, -0.45);
    g.add(leg);
  }

  // Colorful produce crates (tomatoes, oranges, cucumbers, lemons)
  const produceColors = [0xd93829, 0xf28c28, 0x3b8c42, 0xe8cb38];
  produceColors.forEach((col, i) => {
    const cx = -0.78 + i * 0.52;
    const crate = makeBox(0.46, 0.18, 0.82, new THREE.MeshStandardMaterial({ color: 0x8f663c, roughness: 0.9 }));
    crate.position.set(cx, 0.84, 0);
    g.add(crate);

    const mound = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.74),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 }),
    );
    mound.position.set(cx, 0.96, 0);
    mound.castShadow = true;
    g.add(mound);
  });

  // Small awning pole & striped umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0x454a50, metalness: 0.5 }));
  pole.position.set(0, 1.5, -0.2);
  g.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.45, 8, 1, true),
    new THREE.MeshStandardMaterial({ map: textures.umbrellaBlueGreen, side: THREE.DoubleSide, roughness: 0.78 }),
  );
  canopy.position.set(0, 2.55, -0.2);
  canopy.castShadow = true;
  g.add(canopy);
  return g;
}

export function buildSupplierCart(textures: MarketTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222224, roughness: 0.85 });

  const bed = makeBox(2.4, 0.16, 1.35, woodMat);
  bed.position.y = 0.65;
  g.add(bed);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.14, 14);
  for (const x of [-0.95, 0.95]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.32, 0.72);
    w.castShadow = true;
    g.add(w);
  }
  for (const x of [-0.9, 0.9]) {
    const leg = makeBox(0.1, 0.65, 0.1, woodMat);
    leg.position.set(x, 0.32, -0.5);
    g.add(leg);
  }

  const boxColors = [0xc29b6d, 0x9c7850, 0xd4b48a, 0x1e6e48];
  const stackPositions: [number, number, number][] = [
    [-0.75, 0.95, 0.1],
    [-0.1, 0.95, 0.15],
    [0.58, 0.95, 0.05],
    [-0.45, 1.35, -0.05],
    [0.25, 1.35, 0.1],
  ];
  stackPositions.forEach(([x, y, z], i) => {
    const b = makeBox(0.55, 0.42, 0.48, new THREE.MeshStandardMaterial({ color: boxColors[i % boxColors.length], roughness: 0.88 }));
    b.position.set(x, y, z);
    g.add(b);
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.75, 8), new THREE.MeshStandardMaterial({ color: 0x3f464d, metalness: 0.6 }));
  pole.position.set(0.85, 1.4, -0.35);
  g.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.85, 0.55, 8, 1, true),
    new THREE.MeshStandardMaterial({ map: textures.umbrellaBlueGreen, side: THREE.DoubleSide, roughness: 0.78 }),
  );
  canopy.position.set(0.85, 2.75, -0.35);
  canopy.castShadow = true;
  g.add(canopy);

  const sign = makeBox(1.85, 0.55, 0.06, new THREE.MeshStandardMaterial({ map: textures.signSupplier, roughness: 0.6 }));
  sign.position.set(0, 1.92, -0.52);
  g.add(sign);

  const npc = buildCharacter({
    skin: 0xc99365,
    shirt: 0x2c5e42,
    pants: 0x2d2c2b,
    hair: 0x2b211a,
    hasCap: true,
    capColor: 0x1b3a2b,
    hasBeard: true,
    hasMustache: true,
    build: 'broad',
    textures,
  });
  npc.root.position.set(-1.55, 0, 0.2);
  npc.root.rotation.y = Math.PI * 0.2;
  g.add(npc.root);
  g.userData.rig = npc;
  return g;
}

/**
 * Evolving rival neighbor stall («أبو العبد») that upgrades visually alongside the player!
 */
export function buildRivalStall(textures: MarketTextures, rivalLevel = 1): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.9 });
  const t = buildWoodenTable(rivalLevel >= 4 ? 3.2 : 2.3, 0.95, 0.88, woodMat);
  g.add(t);

  if (rivalLevel >= 4) {
    // Rival evolves into a small shaded kiosk frame!
    const back = makeBox(3.4, 2.7, 0.18, new THREE.MeshStandardMaterial({ map: textures.concreteWarm, roughness: 0.9 }));
    back.position.set(0, 1.35, -1.25);
    const roof = makeBox(3.6, 0.22, 2.3, new THREE.MeshStandardMaterial({ map: textures.shutterMetal, roughness: 0.55, metalness: 0.45 }));
    roof.position.set(0, 2.78, -0.2);
    g.add(back, roof);
  } else {
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(rivalLevel >= 2 ? 2.4 : 1.9, 0.6, 8, 1, true),
      new THREE.MeshStandardMaterial({ map: textures.umbrellaBlueGreen, side: THREE.DoubleSide, roughness: 0.8 }),
    );
    canopy.position.set(0, 2.65, 0);
    canopy.castShadow = true;
    g.add(canopy);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), new THREE.MeshStandardMaterial({ color: 0x454a50, metalness: 0.5 }));
    pole.position.set(0, 1.35, -0.2);
    g.add(pole);
  }

  const sign = makeBox(2.2, 0.62, 0.06, new THREE.MeshStandardMaterial({ map: textures.signRival, roughness: 0.65 }));
  sign.position.set(0, rivalLevel >= 4 ? 3.15 : 0.5, rivalLevel >= 4 ? 0.85 : 0.52);
  g.add(sign);

  const rivalNpc = buildCharacter({
    skin: 0xd09b70,
    shirt: 0x3b4d63,
    pants: 0x2a2623,
    vest: 0x242c36,
    hair: 0x4d4640,
    hasBeard: true,
    hasMustache: true,
    hasGlasses: true,
    build: 'broad',
    scale: 1.05,
    textures,
  });
  rivalNpc.root.position.set(0, 0, -0.95);
  rivalNpc.root.rotation.y = 0;
  g.add(rivalNpc.root);
  g.userData.rig = rivalNpc;
  return g;
}

/**
 * Expanded Gaza-inspired stylized 3D market city with a long main avenue, West & East cross-alleys,
 * North & South parallel lanes, partially damaged multi-story concrete buildings (exposed rebar,
 * leaning broken slabs, blown-out windows, draped white tarps), surviving ground-floor shops,
 * vegetable carts, olive trees, overhead lighting wires, and instanced rubble mounds.
 */
export function buildGazaMarketWorld(textures: MarketTextures): MarketWorldBuild {
  const root = new THREE.Group();
  const colliders: THREE.Box2[] = [];
  const stringBulbs: THREE.Mesh[] = [];

  // Vast dusty ground plane so the sprawling city never shows an edge
  const groundMat = new THREE.MeshStandardMaterial({ map: textures.groundStreet, roughness: 0.96, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const swMat = new THREE.MeshStandardMaterial({ map: textures.sidewalkTile, roughness: 0.9 });
  // Main avenue sidewalks broken cleanly at Outer West (-46..-39), West (-23.5..-17), East (17..23.5), Outer East (39..46)
  const sidewalkSegments: [number, number, number, number][] = [
    [-52.5, -7.8, 12.5, 4.4],
    [-52.5, 10.6, 12.5, 4.4],
    [-31.2, -7.8, 15.0, 4.4],
    [-31.2, 10.6, 15.0, 4.4],
    [0, -7.8, 34.0, 4.4],
    [0, 10.6, 34.0, 4.4],
    [31.2, -7.8, 15.0, 4.4],
    [31.2, 10.6, 15.0, 4.4],
    [52.5, -7.8, 12.5, 4.4],
    [52.5, 10.6, 12.5, 4.4],
  ];
  for (const [sx, sz, sw, sd] of sidewalkSegments) {
    const swMesh = makeBox(sw, 0.14, sd, swMat, false, true);
    swMesh.position.set(sx, 0.07, sz);
    root.add(swMesh);
  }

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stoneFacade, roughness: 0.88 });
  const warmConcrete = new THREE.MeshStandardMaterial({ map: textures.concreteWarm, roughness: 0.92 });
  const damagedConcrete = new THREE.MeshStandardMaterial({ map: textures.concreteDamaged, roughness: 0.96 });
  const rubbleSlabMat = new THREE.MeshStandardMaterial({ map: textures.concreteRubbleSlab, roughness: 0.96 });
  const tarpMat = new THREE.MeshStandardMaterial({ map: textures.tarpWhite, side: THREE.DoubleSide, roughness: 0.88 });
  const darkWindowMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.92 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, metalness: 0.65, roughness: 0.48 });
  const rustRebarMat = new THREE.MeshStandardMaterial({ color: 0x5c3a28, metalness: 0.55, roughness: 0.72 });
  const shutterMat = new THREE.MeshStandardMaterial({ map: textures.shutterMetal, roughness: 0.55, metalness: 0.55 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xe6e7ea, roughness: 0.55 });

  // Deterministic pseudo-random helper so city damage looks hand-crafted & repeatable
  let rngState = 1948;
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  type DamageLevel = 'none' | 'light' | 'medium' | 'heavy';

  const addRebarCluster = (parent: THREE.Group, x: number, y: number, z: number, count: number, height: number) => {
    for (let i = 0; i < count; i++) {
      const rod = makeBox(0.045, height * (0.65 + rand() * 0.55), 0.045, rustRebarMat, false, false);
      rod.position.set(x + (rand() - 0.5) * 0.36, y + height * 0.38, z + (rand() - 0.5) * 0.36);
      rod.rotation.set((rand() - 0.5) * 0.48, 0, (rand() - 0.5) * 0.48);
      parent.add(rod);
    }
  };

  const buildBuilding = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    style: 'stone' | 'concrete' | 'damaged',
    damage: DamageLevel = 'none',
    opts?: {
      signTex?: THREE.CanvasTexture;
      awningTex?: THREE.CanvasTexture;
      hasTarp?: boolean;
      faceSouth?: boolean;
      addCollider?: boolean;
    },
  ) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    const faceDir = opts?.faceSouth !== undefined ? (opts.faceSouth ? 1 : -1) : z < 0 ? 1 : -1;
    const faceZ = faceDir * (d / 2 + 0.04);

    const wallMat =
      damage === 'heavy' || damage === 'medium' || style === 'damaged'
        ? damagedConcrete
        : style === 'stone'
          ? stoneMat
          : warmConcrete;

    if (damage === 'heavy' || damage === 'medium') {
      // Lower standing floors
      const baseH = damage === 'heavy' ? h * 0.52 : h * 0.68;
      const lowerBody = makeBox(w, baseH, d, wallMat);
      lowerBody.position.y = baseH / 2;
      b.add(lowerBody);

      // Sheared/partially collapsed upper floor on one side (iconic silhouette from WA0011/WA0012/WA0016)
      const upperSide = rand() > 0.5 ? 1 : -1;
      const upperW = w * (damage === 'heavy' ? 0.54 : 0.66);
      const upperH = h - baseH;
      const upperBody = makeBox(upperW, upperH, d * 0.92, wallMat);
      upperBody.position.set(upperSide * (w / 2 - upperW / 2), baseH + upperH / 2, -faceDir * (d * 0.04));
      b.add(upperBody);

      // Hollow blown-out dark interior cavity on the collapsed corner
      const cavityW = w - upperW;
      const cavity = makeBox(cavityW - 0.1, upperH * 0.78, d * 0.42, darkWindowMat, false, false);
      cavity.position.set(-upperSide * (w / 2 - cavityW / 2), baseH + upperH * 0.36, faceDir * (d * 0.16));
      b.add(cavity);

      // Broken stub columns & bent steel rebar jutting from the collapsed side (echoes WA0011)
      for (let c = 0; c < 3; c++) {
        const cx = -upperSide * (w / 2 - 0.4 - c * (cavityW * 0.42));
        const colH = 0.7 + rand() * 1.3;
        const stub = makeBox(0.38, colH, 0.38, rubbleSlabMat);
        stub.position.set(cx, baseH + colH / 2, faceDir * (d * 0.38));
        b.add(stub);
        addRebarCluster(b, cx, baseH + colH * 0.7, faceDir * (d * 0.38), 4, 1.05);
      }

      // Exposed rebar on upper broken edge too
      addRebarCluster(b, upperSide * (w / 2 - upperW + 0.2), h - 0.15, faceDir * (d * 0.3), 5, 1.15);

      // Leaning broken concrete slab angled off the collapsed section
      const tiltSlab = makeBox(cavityW * 0.95, 0.28, d * 0.65, rubbleSlabMat);
      tiltSlab.position.set(-upperSide * (w / 2 - cavityW * 0.46), baseH - 0.15, faceDir * (d * 0.48));
      tiltSlab.rotation.x = faceDir * (damage === 'heavy' ? 0.52 : 0.28);
      tiltSlab.rotation.z = -upperSide * 0.16;
      b.add(tiltSlab);

      // Secondary tilted floor chunk on heavy ruins near ground level
      if (damage === 'heavy') {
        const fallenSlab = makeBox(w * 0.36, 0.26, 2.2, rubbleSlabMat);
        fallenSlab.position.set(-upperSide * (w * 0.26), 1.05, faceZ + faceDir * 0.72);
        fallenSlab.rotation.x = faceDir * 0.58;
        fallenSlab.rotation.y = upperSide * 0.22;
        b.add(fallenSlab);

        // Exposed structural ledge across upper story
        const ledge = makeBox(w * 0.98, 0.24, 0.45, rubbleSlabMat, false);
        ledge.position.set(0, baseH, faceZ);
        b.add(ledge);
      }
    } else {
      const body = makeBox(w, h, d, wallMat);
      body.position.y = h / 2;
      b.add(body);
    }

    // Balcony slab + partial/intact iron railing
    if (h >= 5.2) {
      const balW = damage === 'heavy' ? w * 0.56 : damage === 'medium' ? w * 0.78 : w + 0.35;
      const slab = makeBox(balW, 0.24, 1.05, damage === 'none' ? stoneMat : rubbleSlabMat);
      slab.position.set(damage === 'heavy' ? w * 0.18 : 0, 3.65, faceZ + faceDir * 0.42);
      if (damage === 'heavy') slab.rotation.z = -0.05;
      b.add(slab);

      const railW = damage === 'heavy' ? balW * 0.6 : balW - 0.2;
      const rail = makeBox(railW, 0.08, 0.08, railMat, false);
      rail.position.set(damage === 'heavy' ? w * 0.24 : 0, 4.35, faceZ + faceDir * 0.88);
      if (damage === 'medium') rail.rotation.z = 0.06;
      b.add(rail);
    }

    // Recessed blown-out dark window bays
    const cols = Math.max(2, Math.floor(w / 2.2));
    const maxWinY = damage === 'heavy' ? h * 0.52 - 0.6 : damage === 'medium' ? h * 0.68 - 0.5 : h - 0.9;
    for (let r = 0; r < (h > 5.4 ? 2 : 1); r++) {
      const wy = 4.6 + r * 2.4;
      if (wy > maxWinY) continue;
      for (let i = 0; i < cols; i++) {
        const wx = -w / 2 + (i + 0.5) * (w / cols);
        const winH = damage === 'heavy' && i % 2 === 0 ? 1.45 : 1.15;
        const winW = damage === 'heavy' && i % 2 === 0 ? 1.18 : 0.95;
        const win = makeBox(winW, winH, 0.16, darkWindowMat, false);
        win.position.set(wx, wy, faceZ);
        b.add(win);
        if (damage !== 'none') {
          // Concrete broken lintel frame
          const lintel = makeBox(winW + 0.24, 0.14, 0.22, rubbleSlabMat, false);
          lintel.position.set(wx, wy + winH / 2 + 0.04, faceZ + faceDir * 0.04);
          b.add(lintel);
        }
      }
    }

    // Draped off-white plastic tarp over damaged lower bay (echoes WA0015!)
    if (opts?.hasTarp) {
      const tarpW = Math.min(4.6, w * 0.48);
      const tarp = makeBox(tarpW, 3.25, 0.08, tarpMat, false, true);
      tarp.position.set(-w * 0.18, 1.68, faceZ + faceDir * 0.28);
      tarp.rotation.x = faceDir * -0.09;
      tarp.rotation.y = faceDir * 0.05;
      b.add(tarp);
    }

    // Surviving ground-floor shop shutter door + Arabic sign + fabric awning
    if (opts?.signTex || damage !== 'heavy') {
      const sh = makeBox(Math.min(3.3, w * 0.48), 2.55, 0.16, shutterMat, false);
      sh.position.set(opts?.hasTarp ? w * 0.22 : 0, 1.32, faceZ);
      b.add(sh);
    }

    if (opts?.signTex) {
      const sMesh = makeBox(3.4, 0.78, 0.12, new THREE.MeshStandardMaterial({ map: opts.signTex, roughness: 0.6 }));
      sMesh.position.set(opts?.hasTarp ? w * 0.22 : 0, 2.95, faceZ + faceDir * 0.14);
      b.add(sMesh);
    }

    if (opts?.awningTex) {
      const awn = makeBox(Math.min(4.2, w * 0.64), 0.1, 1.25, new THREE.MeshStandardMaterial({ map: opts.awningTex, roughness: 0.8 }));
      awn.position.set(opts?.hasTarp ? w * 0.22 : 0, 2.55, faceZ + faceDir * 0.55);
      awn.rotation.x = faceDir * 0.28;
      b.add(awn);
    }

    if (damage === 'light') {
      addRebarCluster(b, -w * 0.3, h, -d * 0.18, 4, 0.9);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 10), tankMat);
      tank.position.set(w * 0.24, h + 0.52, -d * 0.15);
      b.add(tank);
    } else if (damage === 'none') {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 10), tankMat);
      tank.position.set(w * 0.2, h + 0.52, -d * 0.15);
      b.add(tank);
    }

    root.add(b);
    if (opts?.addCollider !== false) {
      colliders.push(
        new THREE.Box2(
          new THREE.Vector2(x - w / 2 - 0.42, z - d / 2 - 0.42),
          new THREE.Vector2(x + w / 2 + 0.42, z + d / 2 + 0.42),
        ),
      );
    }
  };

  // --- Row N0 (z = -12.0, directly behind main market avenue) ---
  buildBuilding(-52.8, -12.2, 10.6, 6.0, 9.8, 'damaged', 'heavy', { faceSouth: true, hasTarp: true });
  buildBuilding(-31.2, -12.0, 11.4, 6.0, 9.6, 'damaged', 'heavy', { hasTarp: true, faceSouth: true });
  buildBuilding(-12.2, -12.2, 8.2, 5.8, 8.2, 'stone', 'light', {
    signTex: textures.signAbuAhmad,
    awningTex: textures.umbrellaRedWhite,
    faceSouth: true,
  });
  // Hero props right against Abu Ahmad's corner shopfront (exact nod to reference image 2!)
  const heroFridge = buildBeverageFridge(textures);
  heroFridge.position.set(-15.3, 0.14, -8.85);
  root.add(heroFridge);

  const heroSnacks = buildSnackDisplay(textures);
  heroSnacks.position.set(-8.85, 1.48, -9.12);
  root.add(heroSnacks);

  // Stacked produce crates lining Abu Ahmad's curb
  const crateBlackMat = new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.85 });
  const produceCols = [0xd93829, 0x3b8c42, 0xe8cb38, 0xf28c28];
  [
    [-14.1, -8.35, 0],
    [-13.4, -8.35, 1],
    [-10.1, -8.35, 2],
    [-9.4, -8.35, 3],
  ].forEach(([cx, cz, ci]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.14, cz);
    const cr = makeBox(0.62, 0.34, 0.48, crateBlackMat);
    cr.position.y = 0.17;
    const mound = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.18, 0.42),
      new THREE.MeshStandardMaterial({ color: produceCols[ci], roughness: 0.58 }),
    );
    mound.position.y = 0.4;
    cg.add(cr, mound);
    root.add(cg);
  });

  // Iconic blue tarp produce market awning & stacked crates along north avenue (reference image 2)
  const blueTarpGroup = new THREE.Group();
  blueTarpGroup.position.set(10.8, 0, -8.0);
  const poleWoodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.9 });
  for (const [px, pz] of [
    [-2.1, -0.8],
    [2.1, -0.8],
    [-2.1, 1.0],
    [2.1, 1.0],
  ]) {
    const p = makeBox(0.11, 2.75, 0.11, poleWoodMat);
    p.position.set(px, 1.38, pz);
    blueTarpGroup.add(p);
  }
  const tarpTop = makeBox(
    4.6,
    0.08,
    2.45,
    new THREE.MeshStandardMaterial({ map: textures.tarpBlue, roughness: 0.85, side: THREE.DoubleSide }),
  );
  tarpTop.position.set(0, 2.72, 0.1);
  tarpTop.rotation.x = 0.16;
  blueTarpGroup.add(tarpTop);
  const standTable = buildWoodenTable(3.8, 1.05, 0.78, poleWoodMat);
  standTable.position.set(0, 0, 0.05);
  blueTarpGroup.add(standTable);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.24, 0.82),
      new THREE.MeshStandardMaterial({ color: produceCols[i], roughness: 0.56 }),
    );
    m.position.set(-1.32 + i * 0.88, 0.92, 0.05);
    m.castShadow = true;
    blueTarpGroup.add(m);
  }
  root.add(blueTarpGroup);
  colliders.push(new THREE.Box2(new THREE.Vector2(8.5, -9.2), new THREE.Vector2(13.1, -6.9)));

  buildBuilding(-1.0, -13.0, 9.8, 5.4, 8.2, 'damaged', 'medium', { faceSouth: true });
  buildBuilding(11.6, -12.0, 8.8, 5.8, 9.4, 'damaged', 'heavy', {
    signTex: textures.signSpices,
    awningTex: textures.umbrellaBlueGreen,
    faceSouth: true,
  });
  buildBuilding(31.2, -12.0, 11.4, 6.0, 8.8, 'stone', 'medium', {
    signTex: textures.signBakery,
    awningTex: textures.umbrellaRedWhite,
    faceSouth: true,
  });
  buildBuilding(52.8, -12.2, 10.6, 6.0, 10.4, 'damaged', 'heavy', { faceSouth: true });

  // --- Row S0 (z = 13.4, across main market avenue) ---
  buildBuilding(-52.8, 13.4, 10.6, 6.0, 8.6, 'stone', 'medium', { faceSouth: false });
  buildBuilding(-31.2, 13.4, 11.4, 6.0, 8.4, 'damaged', 'medium', {
    signTex: textures.signGrocery,
    awningTex: textures.umbrellaBlueGreen,
    faceSouth: false,
  });
  buildBuilding(-12.4, 13.4, 8.6, 5.6, 7.6, 'stone', 'light', {
    signTex: textures.signGrocery,
    awningTex: textures.umbrellaBlueGreen,
    faceSouth: false,
  });
  buildBuilding(-1.2, 13.6, 9.2, 5.6, 9.2, 'damaged', 'heavy', {
    hasTarp: true,
    faceSouth: false,
  });
  buildBuilding(11.6, 13.4, 9.0, 5.6, 8.2, 'damaged', 'medium', {
    signTex: textures.signBakery,
    awningTex: textures.umbrellaRedWhite,
    faceSouth: false,
  });
  buildBuilding(31.2, 13.4, 11.4, 6.0, 9.8, 'damaged', 'heavy', {
    hasTarp: true,
    faceSouth: false,
  });
  buildBuilding(52.8, 13.4, 10.6, 6.0, 9.2, 'damaged', 'heavy', {
    signTex: textures.signSpices,
    awningTex: textures.umbrellaBlueGreen,
    faceSouth: false,
  });

  // --- Row N1 (z = -28.5, between North Lane z=-24..-16 and Far North Ave z=-41..-33) ---
  buildBuilding(-52.8, -28.5, 10.8, 6.2, 9.0, 'stone', 'light', { faceSouth: true });
  buildBuilding(-31.2, -28.5, 11.4, 6.2, 10.8, 'damaged', 'heavy', { faceSouth: true });
  buildBuilding(-10.5, -28.5, 11.6, 6.2, 9.8, 'damaged', 'medium', { faceSouth: true, hasTarp: true });
  buildBuilding(4.5, -28.5, 11.4, 6.2, 8.8, 'stone', 'light', {
    signTex: textures.signGrocery,
    awningTex: textures.umbrellaRedWhite,
    faceSouth: true,
  });
  buildBuilding(31.2, -28.5, 11.4, 6.2, 10.8, 'damaged', 'heavy', { faceSouth: true });
  buildBuilding(52.8, -28.5, 10.8, 6.2, 9.6, 'damaged', 'medium', { faceSouth: true, hasTarp: true });

  // --- Row S1 (z = 29.5, between South Lane z=17..25 and Far South Ave z=34..42) ---
  buildBuilding(-52.8, 29.5, 10.8, 6.2, 10.2, 'damaged', 'heavy', { faceSouth: false });
  buildBuilding(-31.2, 29.5, 11.4, 6.2, 8.8, 'stone', 'light', {
    signTex: textures.signBakery,
    awningTex: textures.umbrellaBlueGreen,
    faceSouth: false,
  });
  buildBuilding(-10.5, 29.5, 11.4, 6.2, 10.4, 'damaged', 'heavy', { faceSouth: false, hasTarp: true });
  buildBuilding(4.5, 29.5, 11.4, 6.2, 8.6, 'damaged', 'medium', { faceSouth: false });
  buildBuilding(31.2, 29.5, 11.4, 6.2, 10.4, 'damaged', 'heavy', { faceSouth: false });
  buildBuilding(52.8, 29.5, 10.8, 6.2, 9.2, 'stone', 'light', { faceSouth: false });

  // --- Row N2 (z = -46.8, north border beyond Far North Ave) ---
  buildBuilding(-52.8, -46.8, 11.0, 6.2, 11.0, 'damaged', 'heavy', { faceSouth: true });
  buildBuilding(-31.2, -46.8, 11.8, 6.2, 9.8, 'stone', 'medium', { faceSouth: true });
  buildBuilding(-10.5, -46.8, 11.8, 6.2, 11.5, 'damaged', 'heavy', { faceSouth: true, hasTarp: true });
  buildBuilding(5.0, -46.8, 11.6, 6.2, 9.4, 'damaged', 'medium', { faceSouth: true });
  buildBuilding(31.2, -46.8, 11.8, 6.2, 11.2, 'damaged', 'heavy', { faceSouth: true });
  buildBuilding(52.8, -46.8, 11.0, 6.2, 10.0, 'stone', 'light', { faceSouth: true });

  // --- Row S2 (z = 47.2, south border beyond Far South Ave) ---
  buildBuilding(-52.8, 47.2, 11.0, 6.2, 10.4, 'stone', 'medium', { faceSouth: false });
  buildBuilding(-31.2, 47.2, 11.8, 6.2, 11.2, 'damaged', 'heavy', { faceSouth: false, hasTarp: true });
  buildBuilding(-10.5, 47.2, 11.8, 6.2, 9.6, 'damaged', 'medium', { faceSouth: false });
  buildBuilding(5.0, 47.2, 11.6, 6.2, 11.0, 'damaged', 'heavy', { faceSouth: false });
  buildBuilding(31.2, 47.2, 11.8, 6.2, 9.2, 'stone', 'light', { faceSouth: false });
  buildBuilding(52.8, 47.2, 11.0, 6.2, 10.8, 'damaged', 'heavy', { faceSouth: false });

  // --- Outer Horizon Skyline Ring framing the entire 120x100m Gaza city ---
  const farBlocks: [number, number, number, number, number, boolean][] = [
    [-67, -38, 9, 13, 12, true],
    [-68, -14, 9, 11.5, 14, true],
    [-68, 8, 9, 12.5, 14, false],
    [-67, 34, 9, 13.5, 13, true],
    [67, -38, 9, 12.5, 12, true],
    [68, -14, 9, 13.8, 14, true],
    [68, 8, 9, 10.8, 14, true],
    [67, 34, 9, 12.0, 13, false],
    [-38, -60, 18, 14, 9, true],
    [-6, -60, 20, 13, 9, false],
    [26, -60, 18, 15, 9, true],
    [-38, 61, 18, 12.5, 9, true],
    [-6, 61, 20, 14, 9, true],
    [28, 61, 18, 13, 9, false],
  ];
  const farIntactMat = new THREE.MeshStandardMaterial({ color: 0xbda993, roughness: 0.95 });
  const farDamagedMat = new THREE.MeshStandardMaterial({ color: 0x998e82, roughness: 0.96 });
  for (const [fx, fz, fw, fh, fd, isDmg] of farBlocks) {
    const m = makeBox(fw, fh, fd, isDmg ? farDamagedMat : farIntactMat, false, true);
    m.position.set(fx, fh / 2, fz);
    root.add(m);
    if (isDmg) {
      addRebarCluster(root, fx, fh, fz, 5, 1.35);
    }
  }

  // Vegetable handcarts lining avenues & intersections across the expanded city
  const vegSpecs: [number, number, number][] = [
    [8.6, -4.6, -0.15],
    [-10.8, 7.0, Math.PI + 0.1],
    [20.2, 1.5, Math.PI * 0.48],
    [-26.2, -3.5, 0.2],
    [28.0, 6.2, Math.PI - 0.12],
    [-42.5, 5.5, -Math.PI * 0.45],
    [42.5, -3.8, Math.PI * 0.52],
    [-12.0, -21.2, 0.05],
    [31.0, 22.0, Math.PI - 0.08],
    [-32.5, -38.0, 0.12],
  ];
  for (const [vx, vz, vrot] of vegSpecs) {
    const veg = buildVegetableCart(textures);
    veg.position.set(vx, 0, vz);
    veg.rotation.y = vrot;
    root.add(veg);
    colliders.push(new THREE.Box2(new THREE.Vector2(vx - 1.3, vz - 0.75), new THREE.Vector2(vx + 1.3, vz + 0.75)));
  }

  // Olive trees in stone planters peeking between intact & damaged buildings
  const treeCoords: [number, number][] = [
    [-6.4, -5.8],
    [12.2, -5.6],
    [-22.2, -14.8],
    [19.8, 13.5],
    [-26.5, 5.2],
    [26.0, -5.6],
    [-49.0, -5.5],
    [49.0, 6.2],
    [-15.0, -34.5],
    [14.0, 35.0],
    [36.0, -21.5],
    [-36.5, 22.0],
  ];
  for (const [tx, tz] of treeCoords) {
    const tree = buildOlivePlanter(textures, 1.0);
    tree.position.set(tx, 0, tz);
    root.add(tree);
    colliders.push(new THREE.Box2(new THREE.Vector2(tx - 0.72, tz - 0.72), new THREE.Vector2(tx + 0.72, tz + 0.72)));
  }

  // Dense instanced rubble mounds lining damaged facades across the entire city (2 draw calls total!)
  const rubbleHotspots: [number, number, number][] = [
    [11.6, -8.4, 28],
    [-1.0, -9.4, 22],
    [-1.2, 10.2, 30],
    [-31.2, -8.3, 30],
    [31.2, 9.8, 30],
    [-52.8, -8.4, 26],
    [52.8, 9.8, 26],
    [-31.2, -24.5, 24],
    [31.2, -24.5, 24],
    [-10.5, -24.5, 24],
    [-10.5, 25.6, 26],
    [31.2, 25.6, 24],
    [-52.8, 25.6, 22],
    [-10.5, -42.6, 24],
    [31.2, -42.6, 24],
    [-31.2, 43.0, 24],
    [5.0, 43.0, 24],
    [52.8, 43.0, 22],
    [-58.5, -2.0, 20],
    [58.5, 2.0, 20],
  ];
  const totalRubble = rubbleHotspots.reduce((acc, s) => acc + s[2], 0);
  const rubbleGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const rubbleMat = new THREE.MeshStandardMaterial({ color: 0xa69b8e, roughness: 0.96 });
  const rubbleInst = new THREE.InstancedMesh(rubbleGeo, rubbleMat, totalRubble);
  rubbleInst.receiveShadow = true;

  const slabCount = 120;
  const slabInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.22, 0.72), rubbleSlabMat, slabCount);
  slabInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let rIdx = 0;
  let sIdx = 0;
  for (const [hx, hz, count] of rubbleHotspots) {
    for (let i = 0; i < count; i++) {
      const rx = hx + (rand() - 0.5) * 9.0;
      const rz = hz + (rand() - 0.5) * 2.4;
      const sc = 0.55 + rand() * 1.45;
      dummy.position.set(rx, sc * 0.16, rz);
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      dummy.scale.set(sc * (0.9 + rand() * 0.6), sc * (0.55 + rand() * 0.45), sc * (0.8 + rand() * 0.5));
      dummy.updateMatrix();
      rubbleInst.setMatrixAt(rIdx, dummy.matrix);
      cTmp.setHex(rIdx % 3 === 0 ? 0x9b9084 : rIdx % 3 === 1 ? 0xb8a996 : 0x766d63);
      rubbleInst.setColorAt(rIdx, cTmp);
      rIdx++;
    }
    for (let k = 0; k < 6 && sIdx < slabCount; k++) {
      const sx = hx + (rand() - 0.5) * 7.6;
      const sz = hz + (rand() - 0.5) * 1.9;
      dummy.position.set(sx, 0.18 + rand() * 0.28, sz);
      dummy.rotation.set((rand() - 0.5) * 0.7, rand() * Math.PI, (rand() - 0.5) * 0.7);
      dummy.scale.set(0.65 + rand() * 0.85, 0.8 + rand() * 0.5, 0.65 + rand() * 0.8);
      dummy.updateMatrix();
      slabInst.setMatrixAt(sIdx, dummy.matrix);
      sIdx++;
    }
  }
  rubbleInst.instanceMatrix.needsUpdate = true;
  if (rubbleInst.instanceColor) rubbleInst.instanceColor.needsUpdate = true;
  rubbleInst.computeBoundingSphere();
  slabInst.instanceMatrix.needsUpdate = true;
  slabInst.computeBoundingSphere();
  root.add(rubbleInst, slabInst);

  // Overhead zig-zagging market string lights & power cables extending across the huge main avenue
  const stringBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffa82e,
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x26211d });
  const spans = [-50, -36, -28, -22, -14, -8, -2, 4, 10, 16, 22, 28, 36, 50];
  for (const sx of spans) {
    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const pz = -8.2 + t * 18.8;
      const sag = Math.sin(t * Math.PI) * 1.15;
      curvePts.push(new THREE.Vector3(sx + Math.sin(t * Math.PI) * 0.55, 5.5 - sag, pz));
    }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePts), wireMat));
    for (let i = 1; i < 6; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), stringBulbMat);
      bulb.position.copy(curvePts[i]).setY(curvePts[i].y - 0.1);
      root.add(bulb);
      stringBulbs.push(bulb);
    }
  }

  // Street lamp posts at major intersections (glow at dusk/night via shared stringBulbMat)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b3e42, metalness: 0.65, roughness: 0.45 });
  const lampCoords: [number, number][] = [
    [-46.2, -6.2],
    [-46.2, 9.6],
    [-23.8, -6.2],
    [-23.8, 9.6],
    [16.8, -6.2],
    [16.8, 9.6],
    [39.0, -6.2],
    [39.0, 9.6],
    [-23.8, -24.5],
    [16.8, -24.5],
    [-23.8, 25.0],
    [16.8, 25.0],
    [-16.8, -40.8],
    [16.8, 41.2],
  ];
  for (const [lx, lz] of lampCoords) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.9, 8), poleMat);
    post.position.set(lx, 2.45, lz);
    post.castShadow = true;
    const arm = makeBox(0.9, 0.08, 0.08, poleMat, false);
    arm.position.set(lx, 4.82, lz + (lz < 0 ? 0.35 : -0.35));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), stringBulbMat);
    head.position.set(lx, 4.72, lz + (lz < 0 ? 0.72 : -0.72));
    root.add(post, arm, head);
    stringBulbs.push(head);
    colliders.push(new THREE.Box2(new THREE.Vector2(lx - 0.25, lz - 0.25), new THREE.Vector2(lx + 0.25, lz + 0.25)));
  }

  // Nostalgic sidewalk tea-stall seating clusters near surviving shops
  const teaWoodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.88 });
  const chairBlue = new THREE.MeshStandardMaterial({ color: 0x26628c, roughness: 0.5 });
  const chairGreen = new THREE.MeshStandardMaterial({ color: 0x24734d, roughness: 0.5 });
  const teaSpots: [number, number][] = [
    [-13.8, -5.8],
    [14.0, 9.2],
    [-33.5, 9.2],
    [33.5, -6.2],
    [-11.8, -24.8],
    [4.5, 25.5],
  ];
  teaSpots.forEach(([tx, tz], idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const tbl = buildWoodenTable(0.85, 0.85, 0.68, teaWoodMat);
    tg.add(tbl);
    const cMat = idx % 2 === 0 ? chairBlue : chairGreen;
    for (const cx of [-0.72, 0.72]) {
      const seat = makeBox(0.42, 0.06, 0.42, cMat);
      seat.position.set(cx, 0.44, 0);
      const back = makeBox(0.06, 0.44, 0.42, cMat);
      back.position.set(cx + (cx > 0 ? 0.18 : -0.18), 0.66, 0);
      tg.add(seat, back);
    }
    const teapot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xc9b38c, metalness: 0.7, roughness: 0.3 }),
    );
    teapot.position.set(0, 0.78, 0);
    tg.add(teapot);
    root.add(tg);
    colliders.push(new THREE.Box2(new THREE.Vector2(tx - 0.95, tz - 0.55), new THREE.Vector2(tx + 0.95, tz + 0.55)));
  });

  // Low-poly parked Gaza delivery tuk-tuks / 3-wheel street carts
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8fb5cc, roughness: 0.25, metalness: 0.35 });
  const tukSpots: [number, number, number, number][] = [
    [-25.5, 7.2, 0.08, 0x26628c],
    [25.2, -3.5, Math.PI - 0.06, 0x2a8c5f],
    [-40.5, -26.5, Math.PI * 0.5, 0xc78d24],
    [41.0, 27.5, -Math.PI * 0.5, 0x8f3328],
    [-8.5, -39.0, 0.04, 0x2a8c5f],
    [10.2, 39.5, Math.PI - 0.05, 0x26628c],
  ];
  for (const [tx, tz, trot, col] of tukSpots) {
    const tk = new THREE.Group();
    tk.position.set(tx, 0, tz);
    tk.rotation.y = trot;
    const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.25 });
    const chassis = makeBox(2.5, 0.55, 1.32, bodyMat);
    chassis.position.y = 0.52;
    const cab = makeBox(1.15, 0.95, 1.24, bodyMat);
    cab.position.set(0.55, 1.22, 0);
    const wind = makeBox(0.08, 0.52, 1.06, glassMat, false);
    wind.position.set(1.12, 1.26, 0);
    const bed = makeBox(1.25, 0.35, 1.26, new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.9 }));
    bed.position.set(-0.62, 0.92, 0);
    tk.add(chassis, cab, wind, bed);
    const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10);
    for (const [wx, wz] of [
      [0.95, 0],
      [-0.75, 0.62],
      [-0.75, -0.62],
    ]) {
      const w = new THREE.Mesh(wGeo, wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.28, wz);
      w.castShadow = true;
      tk.add(w);
    }
    root.add(tk);
    const isZ = Math.abs(Math.sin(trot)) > 0.7;
    colliders.push(
      new THREE.Box2(
        new THREE.Vector2(tx - (isZ ? 0.85 : 1.45), tz - (isZ ? 1.45 : 0.85)),
        new THREE.Vector2(tx + (isZ ? 0.85 : 1.45), tz + (isZ ? 1.45 : 0.85)),
      ),
    );
  }

  // Tall waving Palestinian flag rising above the damaged concrete buildings (reference image 2!)
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.1, 11.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3e42, metalness: 0.7, roughness: 0.35 }),
  );
  flagPole.position.set(7.6, 5.7, -10.8);
  flagPole.castShadow = true;
  root.add(flagPole);

  const flagGeo = new THREE.PlaneGeometry(3.2, 1.95, 12, 4);
  const flagMat = new THREE.MeshStandardMaterial({
    map: textures.flagPalestine,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(9.2, 10.35, -10.8);
  root.add(flagMesh);
  const flagRestPos = new Float32Array((flagGeo.attributes.position.array as Float32Array).length);
  flagRestPos.set(flagGeo.attributes.position.array as Float32Array);

  return { root, stringBulbs, stringBulbMat, colliders, flagMesh, flagRestPos };
}
