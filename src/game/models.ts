import * as THREE from 'three';
import { OutfitItem } from '../types/game';
import {
  BlackboardController,
  createBlackboardController,
  createContactShadowTexture,
  createGrassTexture,
  createNameBadgeTexture,
  createPrayerRugTexture,
  createReadingRugTexture,
  createSchoolSignTexture,
  createTileFloorTexture,
  createWoodTexture,
} from './textures';

export interface NoorMaterials {
  dress: THREE.MeshStandardMaterial;
  hijab: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  shoe: THREE.MeshStandardMaterial;
  packBody: THREE.MeshStandardMaterial;
  packFlap: THREE.MeshStandardMaterial;
}

export interface NoorRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backpack: THREE.Group;
  shadow: THREE.Mesh;
  materials: NoorMaterials;
}

export interface WorldRefs {
  blackboard: BlackboardController;
  waterDisc: THREE.Mesh;
  wuduStream: THREE.Mesh;
  beacons: Map<string, THREE.Group>;
  behaviorMarkers: Map<string, THREE.Group>;
  collectibleMeshes: Map<string, THREE.Group>;
  lanternGlows: THREE.Mesh[];
  birdGroup: THREE.Group;
  classroomStudents: THREE.Group[];
}

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createNoorCharacter(contactShadowTex: THREE.CanvasTexture): NoorRig {
  const root = new THREE.Group();

  // Contact shadow grounded at y = 0.015
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a5, roughness: 0.65, metalness: 0.0 });
  const dressMat = new THREE.MeshStandardMaterial({ color: 0x3b8f8c, roughness: 0.72, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.35, metalness: 0.35 });
  const hijabMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.78, metalness: 0.0 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.45, metalness: 0.05 });

  // Legs (pivot at hip y = 0.48)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.48, 0);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.38, 14), skinMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    legGroup.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
    shoe.position.set(0, -0.43, 0.04);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  bodyPivot.add(leftLeg, rightLeg);

  // Flared dress skirt (LatheGeometry)
  const skirtPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.32, 0.26),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.2, 0.66),
    new THREE.Vector2(0.0, 0.66),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPoints, 24);
  const skirt = new THREE.Mesh(skirtGeo, dressMat);
  skirt.position.y = 0.28;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyPivot.add(skirt);

  // Gold belt trim
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.025, 10, 24), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.86;
  bodyPivot.add(belt);

  // Upper torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.34, 18), dressMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Arms (pivot at shoulders y = 1.13)
  const makeArm = (xOffset: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 1.12, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.28, 12), dressMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), skinMat);
    hand.position.y = -0.3;
    hand.castShadow = true;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = makeArm(-0.24);
  const rightArm = makeArm(0.24);
  bodyPivot.add(leftArm, rightArm);

  // Cute backpack (for school / adventure look)
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.98, -0.22);
  const packBodyMat = new THREE.MeshStandardMaterial({ color: 0xd97b59, roughness: 0.65 });
  const packBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.36, 0.16),
    packBodyMat
  );
  packBody.castShadow = true;
  const packFlapMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.4 });
  const packFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.33, 0.12, 0.17),
    packFlapMat
  );
  packFlap.position.y = 0.14;
  backpack.add(packBody, packFlap);
  bodyPivot.add(backpack);

  // Head + Hijab wrap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 20), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Hijab hood & shoulder drape
  const hijabCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 22, 20, 0, Math.PI * 2, 0, Math.PI * 0.72),
    hijabMat
  );
  hijabCap.rotation.x = -0.28;
  hijabCap.position.set(0, 0.02, -0.02);
  hijabCap.castShadow = true;
  headGroup.add(hijabCap);

  const hijabNeckDrape = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.34, 18),
    hijabMat
  );
  hijabNeckDrape.position.set(0, -0.22, -0.03);
  hijabNeckDrape.castShadow = true;
  headGroup.add(hijabNeckDrape);

  // Gold headscarf pin accent
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), trimMat);
  pin.position.set(0.18, -0.08, 0.13);
  headGroup.add(pin);

  // Eyes & rosy cheeks (facing +Z local)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.2 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf29f97, roughness: 0.8 });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
  leftEye.position.set(-0.075, 0.02, 0.2);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
  rightEye.position.set(0.075, 0.02, 0.2);

  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), cheekMat);
  leftCheek.scale.set(1.2, 0.7, 0.5);
  leftCheek.position.set(-0.125, -0.04, 0.175);
  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), cheekMat);
  rightCheek.scale.set(1.2, 0.7, 0.5);
  rightCheek.position.set(0.125, -0.04, 0.175);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.01, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xb95854, roughness: 0.5 })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.06, 0.202);

  headGroup.add(leftEye, rightEye, leftCheek, rightCheek, smile);
  bodyPivot.add(headGroup);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backpack,
    shadow,
    materials: {
      dress: dressMat,
      hijab: hijabMat,
      trim: trimMat,
      shoe: shoeMat,
      packBody: packBodyMat,
      packFlap: packFlapMat,
    },
  };
}

export function applyOutfitToRig(rig: NoorRig, outfit: OutfitItem): void {
  rig.materials.dress.color.setHex(outfit.dressHex);
  rig.materials.hijab.color.setHex(outfit.hijabHex);
  rig.materials.trim.color.setHex(outfit.trimHex);
  rig.materials.shoe.color.setHex(outfit.shoeHex);
  rig.materials.packBody.color.setHex(outfit.packHex);
  rig.materials.packFlap.color.setHex(outfit.trimHex);
}

export function createAblutionStation(): { group: THREE.Group; waterStream: THREE.Mesh } {
  const group = new THREE.Group();

  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.65 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdfb152, roughness: 0.25, metalness: 0.8 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0x2a8885, roughness: 0.85 });

  // Vanity base
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.68), cabinetMat);
  cabinet.position.y = 0.36;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  // Ceramic basin (LatheGeometry bowl)
  const basinPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.0, 0.06),
  ];
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPoints, 20), ceramicMat);
  basin.position.set(0, 0.72, 0.02);
  basin.castShadow = true;
  group.add(basin);

  // Curved Brass Faucet (TubeGeometry)
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.75, -0.24),
    new THREE.Vector3(0, 1.05, -0.22),
    new THREE.Vector3(0, 1.12, -0.05),
    new THREE.Vector3(0, 0.99, 0.04),
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 14, 0.028, 10, false), brassMat);
  faucet.castShadow = true;
  group.add(faucet);

  // Animated water stream
  const waterStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.026, 0.24, 10),
    new THREE.MeshStandardMaterial({
      color: 0x70d4f7,
      emissive: 0x2c8fb8,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.78,
      roughness: 0.1,
    })
  );
  waterStream.position.set(0, 0.87, 0.04);
  group.add(waterStream);

  // Soap bottle & soft towel bar
  const soap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.15, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2977e, roughness: 0.4 })
  );
  soap.position.set(0.38, 0.8, -0.15);
  const towelRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), brassMat);
  towelRail.rotation.z = Math.PI / 2;
  towelRail.position.set(0, 0.56, 0.38);
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.05), towelMat);
  towel.position.set(0, 0.42, 0.39);
  group.add(soap, towelRail, towel);

  return { group, waterStream };
}

function createFriendCharacter(
  dressHex: number,
  hijabHex: number,
  contactShadowTex: THREE.CanvasTexture
): THREE.Group {
  const friend = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  friend.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29e, roughness: 0.65 });
  const dressMat = new THREE.MeshStandardMaterial({ color: dressHex, roughness: 0.72 });
  const hijabMat = new THREE.MeshStandardMaterial({ color: hijabHex, roughness: 0.76 });

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 18), dressMat);
  skirt.position.y = 0.52;
  skirt.castShadow = true;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 14), dressMat);
  torso.position.y = 0.96;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16), skinMat);
  head.position.y = 1.32;
  head.castShadow = true;
  const hijab = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.74),
    hijabMat
  );
  hijab.rotation.x = -0.25;
  hijab.position.set(0, 1.34, -0.02);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  eyeL.position.set(-0.07, 1.34, 0.185);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  eyeR.position.set(0.07, 1.34, 0.185);

  const badgeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.74, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe68369,
      emissive: 0xe68369,
      emissiveIntensity: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  badgeRing.rotation.x = -Math.PI / 2;
  badgeRing.position.y = 0.04;

  friend.add(skirt, torso, head, hijab, eyeL, eyeR, badgeRing);
  friend.userData.ring = badgeRing;
  return friend;
}

function createClassroomChair(woodMat: THREE.Material, accentMat: THREE.Material): THREE.Group {
  const chair = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3b4d54, roughness: 0.35, metalness: 0.65 });

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), woodMat);
  seat.position.y = 0.42;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  // 4 Legs
  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 8), legMat);
      leg.position.set(lx, 0.21, lz);
      chair.add(leg);
    }
  }

  // Backrest posts + panel (at -Z local so character faces +Z local)
  for (const bx of [-0.19, 0.19]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 8), legMat);
    post.position.set(bx, 0.64, -0.19);
    chair.add(post);
  }
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.05), accentMat);
  backPanel.position.set(0, 0.76, -0.19);
  backPanel.castShadow = true;
  chair.add(backPanel);

  return chair;
}

function createSeatedStudent(options: {
  outfitHex: number;
  headwearHex: number;
  isBoy?: boolean;
  holdingBook?: boolean;
}): THREE.Group {
  const student = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c5a2, roughness: 0.65 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: options.outfitHex, roughness: 0.72 });
  const headwearMat = new THREE.MeshStandardMaterial({ color: options.headwearHex, roughness: 0.76 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x35474f, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x4b3326, roughness: 0.5 });

  // Seated hips & thighs extending forward (+Z local)
  const hips = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.26),
    options.isBoy ? pantsMat : outfitMat
  );
  hips.position.set(0, 0.5, -0.02);
  hips.castShadow = true;
  student.add(hips);

  for (const lx of [-0.1, 0.1]) {
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.05, 0.24, 10),
      options.isBoy ? pantsMat : outfitMat
    );
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(lx, 0.48, 0.14);
    student.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.34, 10), skinMat);
    shin.position.set(lx, 0.28, 0.24);
    student.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.18), shoeMat);
    shoe.position.set(lx, 0.08, 0.28);
    student.add(shoe);
  }

  // Upper body pivot for gentle breathing/nodding animation
  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, 0.56, -0.04);
  student.add(upperPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.36, 14), outfitMat);
  torso.position.y = 0.18;
  torso.castShadow = true;
  upperPivot.add(torso);

  // Arms angled slightly forward toward desk / book
  for (const ax of [-0.2, 0.2]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.26, 10), outfitMat);
    arm.position.set(ax, 0.2, 0.1);
    arm.rotation.x = -0.85;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
    hand.position.set(ax, 0.12, 0.22);
    upperPivot.add(arm, hand);
  }

  if (options.holdingBook) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.55 })
    );
    book.position.set(0, 0.14, 0.28);
    book.rotation.x = 0.28;
    upperPivot.add(book);
  }

  // Head + Hijab (girl) or Kufi/Hair (boy)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), skinMat);
  head.position.set(0, 0.52, 0.02);
  head.castShadow = true;
  upperPivot.add(head);

  if (options.isBoy) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({ color: 0x2f241d, roughness: 0.85 })
    );
    hair.position.set(0, 0.53, 0.0);
    hair.rotation.x = -0.2;
    const kufi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.09, 14),
      headwearMat
    );
    kufi.position.set(0, 0.69, 0.01);
    upperPivot.add(hair, kufi);
  } else {
    const hijab = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.74),
      headwearMat
    );
    hijab.rotation.x = -0.26;
    hijab.position.set(0, 0.54, 0);
    hijab.castShadow = true;
    const drape = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 16), headwearMat);
    drape.position.set(0, 0.34, 0);
    upperPivot.add(hijab, drape);
  }

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeL.position.set(-0.065, 0.53, 0.19);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeR.position.set(0.065, 0.53, 0.19);
  upperPivot.add(eyeL, eyeR);

  student.userData.upperPivot = upperPivot;
  return student;
}

export function createBeaconMarker(colorHex = 0xf2b738): THREE.Group {
  const group = new THREE.Group();

  const starShape = createStarShape(0.38, 0.17, 5);
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.75,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.y = 2.45;
  star.castShadow = true;
  group.add(star);

  // Ground ring pad
  const ringMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.2,
    roughness: 0.3,
    metalness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.85, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  group.userData.star = star;
  group.userData.ring = ring;
  return group;
}

function createTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5234, roughness: 0.88 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x4ea055, roughness: 0.72 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x64b868, roughness: 0.68 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.9, 10), trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), leafMat1);
  crown1.position.set(0, 2.35, 0);
  crown1.castShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), leafMat2);
  crown2.position.set(0.55, 2.7, 0.3);
  crown2.castShadow = true;
  tree.add(crown2);

  const crown3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), leafMat2);
  crown3.position.set(-0.5, 2.55, -0.25);
  crown3.castShadow = true;
  tree.add(crown3);

  tree.scale.setScalar(scale);
  return tree;
}

export function buildWorldScene(scene: THREE.Scene, maxAnisotropy: number): WorldRefs {
  const contactShadowTex = createContactShadowTexture();
  const grassTex = createGrassTexture(maxAnisotropy);
  const homeTileTex = createTileFloorTexture('#f7efe2', '#d7a86e', maxAnisotropy);
  const schoolTileTex = createTileFloorTexture('#eef4f5', '#4c9996', maxAnisotropy);
  const woodTex = createWoodTexture('#b67b4b', '#8d5830', maxAnisotropy);
  const prayerRugTex = createPrayerRugTexture(maxAnisotropy);
  const readingRugTex = createReadingRugTexture(maxAnisotropy);
  const blackboard = createBlackboardController(maxAnisotropy);

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 });
  const wallCreamMat = new THREE.MeshStandardMaterial({ color: 0xf7efe3, roughness: 0.86, metalness: 0.0 });
  const wallWarmMat = new THREE.MeshStandardMaterial({ color: 0xeddcc4, roughness: 0.84, metalness: 0.0 });
  const schoolWallMat = new THREE.MeshStandardMaterial({ color: 0xf0f5f7, roughness: 0.82, metalness: 0.02 });
  const tealTrimMat = new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.42, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.26, metalness: 0.75 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xd07152, roughness: 0.75, metalness: 0.05 });

  // 1. Extended Ground Meadow (160x160 so no void edge ever shows)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Winding stone path connecting Home (-10) through Garden (0) to School (+10)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c1, roughness: 0.82 });
  for (let i = -11; i <= 11; i += 1.35) {
    const zOffset = Math.sin(i * 0.35) * 0.9 + 2.2;
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.05, 10), stoneMat);
    stone.position.set(i, 0.025, zOffset);
    stone.receiveShadow = true;
    scene.add(stone);
  }

  // ==================== 4-ROOM CUTAWAY HOME (x: -27.6 to -10.6, z: -8.5 to 4.3) ====================
  const homeGroup = new THREE.Group();
  scene.add(homeGroup);

  const homeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(17.2, 0.08, 12.8),
    new THREE.MeshStandardMaterial({ map: homeTileTex, roughness: 0.58, metalness: 0.05 })
  );
  homeFloor.position.set(-19.1, 0.04, -2.1);
  homeFloor.receiveShadow = true;
  homeGroup.add(homeFloor);

  // Outer Back wall & Left wall (open front & right arch for unobstructed camera)
  const homeBackWall = new THREE.Mesh(new THREE.BoxGeometry(17.2, 3.8, 0.3), wallCreamMat);
  homeBackWall.position.set(-19.1, 1.9, -8.5);
  homeBackWall.castShadow = true;
  homeBackWall.receiveShadow = true;
  homeGroup.add(homeBackWall);

  const homeLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 12.8), wallWarmMat);
  homeLeftWall.position.set(-27.6, 1.9, -2.1);
  homeLeftWall.castShadow = true;
  homeLeftWall.receiveShadow = true;
  homeGroup.add(homeLeftWall);

  // Decorative arched windows on back wall (Bedroom & Kitchen)
  for (const wx of [-23.4, -14.6]) {
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.12), woodMat);
    windowFrame.position.set(wx, 2.25, -8.32);
    const windowGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xaedcf0, emissive: 0x62b4d9, emissiveIntensity: 0.35, roughness: 0.1 })
    );
    windowGlass.position.set(wx, 2.25, -8.24);
    homeGroup.add(windowFrame, windowGlass);
  }

  // Right arch pillars & roof trim facing garden
  const homePillar1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.45), wallWarmMat);
  homePillar1.position.set(-10.7, 1.9, -8.3);
  const homePillar2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.45), wallWarmMat);
  homePillar2.position.set(-10.7, 1.9, 4.1);
  const homeTopBeam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 12.8), terracottaMat);
  homeTopBeam.position.set(-10.7, 3.85, -2.1);
  const homeBackRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.45, 0.55), terracottaMat);
  homeBackRoofTrim.position.set(-19.1, 3.9, -8.5);
  homeGroup.add(homePillar1, homePillar2, homeTopBeam, homeBackRoofTrim);

  // Low Interior Cutaway Partition Walls (height 1.35m so camera never occludes, with wide walkthrough doorways)
  const dividerMat = new THREE.MeshStandardMaterial({ color: 0xead8be, roughness: 0.85 });
  const dividerCapMat = new THREE.MeshStandardMaterial({ color: 0xc97b58, roughness: 0.65 });
  const addLowWall = (cx: number, cz: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d), dividerMat);
    wall.position.set(cx, 0.68, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04), dividerCapMat);
    cap.position.set(cx, 1.38, cz);
    homeGroup.add(wall, cap);
  };
  // Center vertical divider (open front archway z: 0.2..4.2 and back doorway z: -8.3..-4.4)
  addLowWall(-19.0, -2.2, 0.26, 4.0);
  // Horizontal divider at z = -2.0 (wide doorways around x = -22.9 and x = -15.0)
  addLowWall(-26.0, -2.0, 2.8, 0.26);
  addLowWall(-19.0, -2.0, 4.4, 0.26);
  addLowWall(-12.0, -2.0, 2.4, 0.26);

  // ---------- ROOM 1: BEDROOM & STUDY (Back-Left: x -27.4..-19.0, z -8.3..-2.0) ----------
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-25.8, 0, -6.7);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.32, 2.5), woodMat);
  bedFrame.position.y = 0.24;
  bedFrame.castShadow = true;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.22, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.85 })
  );
  mattress.position.y = 0.48;
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.14, 1.45),
    new THREE.MeshStandardMaterial({ color: 0xe08d79, roughness: 0.82 })
  );
  blanket.position.set(0, 0.55, 0.42);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.16, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xf7e7c4, roughness: 0.8 })
  );
  pillow.position.set(0, 0.62, -0.82);
  bedGroup.add(bedFrame, mattress, blanket, pillow);
  homeGroup.add(bedGroup);

  // Study Desk + Lamp + Mini Globe
  const studyGroup = new THREE.Group();
  studyGroup.position.set(-21.2, 0, -6.9);
  const studyTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.9), woodMat);
  studyTop.position.y = 0.78;
  studyTop.castShadow = true;
  studyGroup.add(studyTop);
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.35, 0.35]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), woodMat);
      leg.position.set(sx, 0.38, sz);
      studyGroup.add(leg);
    }
  }
  const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.12, 12), goldMat);
  globeStand.position.set(-0.5, 0.89, -0.1);
  const globeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b8f8c, roughness: 0.45 })
  );
  globeSphere.position.set(-0.5, 1.12, -0.1);
  const deskBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.6 })
  );
  deskBook.position.set(0.25, 0.87, 0.1);
  studyGroup.add(globeStand, globeSphere, deskBook);
  homeGroup.add(studyGroup);

  // ---------- ROOM 2: DINING & KITCHEN (Back-Right: x -19.0..-10.7, z -8.3..-2.0) ----------
  const kitchenCounter = new THREE.Group();
  kitchenCounter.position.set(-14.6, 0, -7.6);
  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.92, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.7 })
  );
  counterBody.position.y = 0.46;
  counterBody.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 1.12), tealTrimMat);
  counterTop.position.y = 0.94;
  // Fruit Bowl & Brass Teapot on Kitchen Counter
  const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.16, 16), woodMat);
  fruitBowl.position.set(-1.1, 1.06, 0.05);
  const apple1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.45 })
  );
  apple1.position.set(-1.16, 1.16, 0.05);
  const orange1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf39c12, roughness: 0.5 })
  );
  orange1.position.set(-1.0, 1.16, 0.08);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), goldMat);
  teapot.scale.set(1.1, 0.85, 1.1);
  teapot.position.set(0.95, 1.14, 0);
  kitchenCounter.add(counterBody, counterTop, fruitBowl, apple1, orange1, teapot);
  homeGroup.add(kitchenCounter);

  // Dining Table + Plates + Charity Box
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-14.6, 0, -4.8);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 24), woodMat);
  tableTop.position.y = 0.78;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.75, 14), woodMat);
  tablePedestal.position.y = 0.38;
  tablePedestal.castShadow = true;
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 18), woodMat);
  tableBase.position.y = 0.08;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 0.14, 16), goldMat);
  bowl.position.set(-0.25, 0.9, 0.1);
  const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.36, 14), tealTrimMat);
  pitcher.position.set(0.32, 1.01, -0.15);
  const charityBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.3, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.45, metalness: 0.2 })
  );
  charityBox.position.set(0.15, 0.98, 0.42);
  const charitySlot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), goldMat);
  charitySlot.position.set(0.15, 1.14, 0.42);
  tableGroup.add(tableTop, tablePedestal, tableBase, bowl, pitcher, charityBox, charitySlot);
  homeGroup.add(tableGroup);

  // ---------- ROOM 3: ABLUTION & PRAYER ROOM (Front-Left: x -27.4..-19.0, z -2.0..4.2) ----------
  const prayerRug = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 2.6),
    new THREE.MeshStandardMaterial({
      map: prayerRugTex,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  prayerRug.rotation.x = -Math.PI / 2;
  prayerRug.position.set(-24.2, 0.09, 0.8);
  prayerRug.receiveShadow = true;
  homeGroup.add(prayerRug);

  // Brass Fanous Lantern on stand
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-26.3, 0, 2.8);
  const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 1.25, 10), goldMat);
  lanternPole.position.y = 0.65;
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 6), goldMat);
  lanternBody.position.y = 1.45;
  const lanternGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffc64d, emissiveIntensity: 1.4 })
  );
  lanternGlow.position.y = 1.45;
  lanternGroup.add(lanternPole, lanternBody, lanternGlow);
  homeGroup.add(lanternGroup);

  // Ablution Station (مغسلة الوضوء)
  const { group: ablutionGroup, waterStream: wuduStream } = createAblutionStation();
  ablutionGroup.position.set(-26.4, 0, -0.5);
  ablutionGroup.rotation.y = Math.PI / 2;
  homeGroup.add(ablutionGroup);

  // Hadith Story Corner (ركن الأحاديث النبوية: circular rug, cushion & Rehal bookstand)
  const hadithCornerGroup = new THREE.Group();
  hadithCornerGroup.position.set(-21.5, 0, 2.75);
  const hadithMat = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 24),
    new THREE.MeshStandardMaterial({
      color: 0x267977,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  hadithMat.rotation.x = -Math.PI / 2;
  hadithMat.position.y = 0.095;
  hadithMat.receiveShadow = true;

  const hadithCushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0xe68369, roughness: 0.8 })
  );
  hadithCushion.position.set(0.45, 0.16, -0.15);
  hadithCushion.castShadow = true;

  // Wooden X-frame Rehal bookstand
  const rehalGroup = new THREE.Group();
  rehalGroup.position.set(-0.08, 0.08, 0.05);
  const rehalLegA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.05), woodMat);
  rehalLegA.position.y = 0.24;
  rehalLegA.rotation.z = 0.52;
  rehalLegA.castShadow = true;
  const rehalLegB = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.05), woodMat);
  rehalLegB.position.y = 0.24;
  rehalLegB.rotation.z = -0.52;
  rehalLegB.castShadow = true;

  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfcf5e6, roughness: 0.72 });
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.38), pageMat);
  pageL.position.set(-0.13, 0.43, 0);
  pageL.rotation.z = -0.34;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.38), pageMat);
  pageR.position.set(0.13, 0.43, 0);
  pageR.rotation.z = 0.34;
  const bookGoldAccent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.39), goldMat);
  bookGoldAccent.position.set(0, 0.39, 0);

  rehalGroup.add(rehalLegA, rehalLegB, pageL, pageR, bookGoldAccent);
  hadithCornerGroup.add(hadithMat, hadithCushion, rehalGroup);
  homeGroup.add(hadithCornerGroup);

  // ---------- ROOM 4: PLAYROOM & FUN (Front-Right: x -19.0..-10.7, z -2.0..4.2) ----------
  const playRug = new THREE.Mesh(
    new THREE.CircleGeometry(1.85, 32),
    new THREE.MeshStandardMaterial({
      map: readingRugTex,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  playRug.rotation.x = -Math.PI / 2;
  playRug.position.set(-14.8, 0.09, 0.9);
  playRug.receiveShadow = true;
  homeGroup.add(playRug);

  // Colorful Play Tent / Teepee (خيمة الألعاب)
  const tentGroup = new THREE.Group();
  tentGroup.position.set(-17.3, 0, 2.5);
  const tentBody = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 1.85, 6),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.82 })
  );
  tentBody.position.y = 0.96;
  tentBody.castShadow = true;
  const tentDoor = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.15, 3),
    new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.8 })
  );
  tentDoor.position.set(0.32, 0.62, 0.35);
  tentDoor.rotation.y = 0.6;
  const tentFlag = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
  tentFlag.position.y = 1.98;
  tentGroup.add(tentBody, tentDoor, tentFlag);
  homeGroup.add(tentGroup);

  // Wooden Toy Train (قطار الألعاب الخشبي)
  const trainGroup = new THREE.Group();
  trainGroup.position.set(-13.0, 0, 3.3);
  trainGroup.rotation.y = -0.25;
  const locoBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.36, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.45 })
  );
  locoBody.position.set(-0.35, 0.28, 0);
  locoBody.castShadow = true;
  const locoCab = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xf2b738, roughness: 0.45 })
  );
  locoCab.position.set(-0.52, 0.54, 0);
  const locoFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.4 })
  );
  locoFunnel.position.set(-0.15, 0.54, 0);
  const wagon1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.28, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x3b8f8c, roughness: 0.45 })
  );
  wagon1.position.set(0.35, 0.24, 0);
  const wagon2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.28, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x5c7fa3, roughness: 0.45 })
  );
  wagon2.position.set(0.98, 0.24, 0);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6 });
  for (const wx of [-0.55, -0.18, 0.2, 0.5, 0.84, 1.12]) {
    for (const wz of [-0.2, 0.2]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), wheelMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.1, wz);
      trainGroup.add(wh);
    }
  }
  trainGroup.add(locoBody, locoCab, locoFunnel, wagon1, wagon2);
  homeGroup.add(trainGroup);

  // Toy Block Castle (قلعة المكعبات الملونة)
  const blockCastle = new THREE.Group();
  blockCastle.position.set(-17.4, 0, -0.5);
  const blockSpecs: Array<[number, number, number, number, number]> = [
    [-0.22, 0.18, 0, 0.34, 0xe68369],
    [0.22, 0.18, 0, 0.34, 0x3b8f8c],
    [0, 0.5, 0, 0.32, 0xf2b738],
    [0, 0.82, 0, 0.24, 0x5c7fa3],
  ];
  for (const [bx, by, bz, bs, bc] of blockSpecs) {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(bs, bs, bs),
      new THREE.MeshStandardMaterial({ color: bc, roughness: 0.45 })
    );
    blk.position.set(bx, by, bz);
    blk.castShadow = true;
    blockCastle.add(blk);
  }
  homeGroup.add(blockCastle);

  // Cozy Playroom Sofa with Cushions
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-11.6, 0, -0.5);
  const sofaBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.38, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x3b8f8c, roughness: 0.78 })
  );
  sofaBase.position.y = 0.22;
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.5, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.78 })
  );
  sofaBack.position.set(0.3, 0.58, 0);
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xf2b738, roughness: 0.8 })
  );
  cushion.position.set(0.05, 0.52, -0.42);
  cushion.rotation.z = 0.2;
  sofaGroup.add(sofaBase, sofaBack, cushion);
  homeGroup.add(sofaGroup);

  // ==================== GARDEN COURTYARD (x: -10 to +10) ====================
  const gardenGroup = new THREE.Group();
  scene.add(gardenGroup);

  // Central Fountain / Birdbath (Stage 5: 0, 0, -2.5)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -2.5);
  const fountainPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.1, 0),
    new THREE.Vector2(1.1, 0.38),
    new THREE.Vector2(0.92, 0.38),
    new THREE.Vector2(0.92, 0.12),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.24, 0.85),
    new THREE.Vector2(0.56, 0.98),
    new THREE.Vector2(0.5, 1.06),
    new THREE.Vector2(0, 1.06),
  ];
  const fountainMat = new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.55, metalness: 0.05 });
  const fountainBasin = new THREE.Mesh(new THREE.LatheGeometry(fountainPoints, 24), fountainMat);
  fountainBasin.castShadow = true;
  fountainBasin.receiveShadow = true;
  fountainGroup.add(fountainBasin);

  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 24),
    new THREE.MeshStandardMaterial({
      color: 0x5cc4e8,
      emissive: 0x227799,
      emissiveIntensity: 0.2,
      roughness: 0.12,
      metalness: 0.2,
    })
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.32;
  fountainGroup.add(waterDisc);

  // Little bird perched on fountain rim
  const birdGroup = new THREE.Group();
  birdGroup.position.set(0.42, 1.12, 0.15);
  const birdBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.6 })
  );
  birdBody.scale.set(1, 0.9, 1.35);
  const birdHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf6ca65, roughness: 0.6 })
  );
  birdHead.position.set(0, 0.08, 0.1);
  const birdBeak = new THREE.Mesh(
    new THREE.ConeGeometry(0.025, 0.07, 6),
    new THREE.MeshStandardMaterial({ color: 0xd96b38, roughness: 0.5 })
  );
  birdBeak.rotation.x = Math.PI / 2;
  birdBeak.position.set(0, 0.07, 0.17);
  birdGroup.add(birdBody, birdHead, birdBeak);
  fountainGroup.add(birdGroup);
  gardenGroup.add(fountainGroup);

  // Wooden Garden Bench
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-2.4, 0, -2.6);
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.58), woodMat);
  benchSeat.position.y = 0.45;
  benchSeat.castShadow = true;
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 0.1), woodMat);
  benchBack.position.set(0, 0.72, -0.24);
  benchBack.castShadow = true;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.52), tealTrimMat);
  legL.position.set(-0.75, 0.225, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.52), tealTrimMat);
  legR.position.set(0.75, 0.225, 0);
  benchGroup.add(benchSeat, benchBack, legL, legR);
  gardenGroup.add(benchGroup);

  // Trees around garden & natural perimeter (clear of expanded Home western wall at -27.6)
  const treeCoords: Array<[number, number, number]> = [
    [-7.5, -5.2, 1.05],
    [7.5, -5.2, 1.1],
    [-4.8, 6.4, 0.95],
    [5.2, 6.2, 1.05],
    [-30.5, -9.5, 1.3],
    [-30.5, 6.5, 1.25],
    [27, -7, 1.3],
    [26, 6.5, 1.2],
    [-12, -12, 1.35],
    [0, -11.5, 1.4],
    [13, -11, 1.3],
  ];
  for (const [tx, tz, ts] of treeCoords) {
    gardenGroup.add(createTree(tx, tz, ts));
  }

  // Instanced wildflowers (with ±15% scale variation and setColorAt tinting)
  const flowerCount = 96;
  const flowerGeo = new THREE.DodecahedronGeometry(0.13, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const flowerInstanced = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const dummy = new THREE.Object3D();
  const flowerColors = [0xf7d154, 0xf28b82, 0xffffff, 0xb8e0d2, 0xf4a261];
  const tempColor = new THREE.Color();

  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2 + (i % 5) * 0.4;
    const radius = 3.2 + (i % 9) * 1.4;
    const fx = Math.cos(angle) * radius * 1.9;
    const fz = Math.sin(angle) * radius * 0.9;
    dummy.position.set(fx, 0.14, fz);
    dummy.rotation.set(0, angle, 0);
    const s = 0.85 + Math.random() * 0.3;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flowerInstanced.setMatrixAt(i, dummy.matrix);
    tempColor.setHex(flowerColors[i % flowerColors.length]);
    flowerInstanced.setColorAt(i, tempColor);
  }
  flowerInstanced.instanceMatrix.needsUpdate = true;
  if (flowerInstanced.instanceColor) flowerInstanced.instanceColor.needsUpdate = true;
  flowerInstanced.computeBoundingSphere();
  gardenGroup.add(flowerInstanced);

  // ==================== SCHOOL BUILDING (x: 10.8 to 24, z: -5.8 to 3.8) ====================
  const schoolGroup = new THREE.Group();
  scene.add(schoolGroup);

  const schoolFloor = new THREE.Mesh(
    new THREE.BoxGeometry(13.4, 0.08, 9.6),
    new THREE.MeshStandardMaterial({ map: schoolTileTex, roughness: 0.52, metalness: 0.05 })
  );
  schoolFloor.position.set(17.5, 0.04, -1);
  schoolFloor.receiveShadow = true;
  schoolGroup.add(schoolFloor);

  const schoolBackWall = new THREE.Mesh(new THREE.BoxGeometry(13.4, 4.1, 0.3), schoolWallMat);
  schoolBackWall.position.set(17.5, 2.05, -5.7);
  schoolBackWall.castShadow = true;
  schoolBackWall.receiveShadow = true;
  schoolGroup.add(schoolBackWall);

  const schoolRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.1, 9.6), schoolWallMat);
  schoolRightWall.position.set(24.1, 2.05, -1);
  schoolRightWall.castShadow = true;
  schoolRightWall.receiveShadow = true;
  schoolGroup.add(schoolRightWall);

  // School Arch Pillars & Teal Roof Trim facing Garden
  const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.1, 0.45), schoolWallMat);
  sp1.position.set(10.9, 2.05, -5.5);
  const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.1, 0.45), schoolWallMat);
  sp2.position.set(10.9, 2.05, 3.5);
  const schoolBeam = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 9.8), tealTrimMat);
  schoolBeam.position.set(10.9, 4.15, -1);
  const schoolBackTrim = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.45, 0.55), tealTrimMat);
  schoolBackTrim.position.set(17.5, 4.15, -5.7);
  schoolGroup.add(sp1, sp2, schoolBeam, schoolBackTrim);

  // Small School Dome Accent over entrance arch
  const schoolDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    goldMat
  );
  schoolDome.position.set(10.9, 4.45, -1);
  schoolGroup.add(schoolDome);

  // Talia School Signboards (لوحتا مدرسة تاليا: على مدخل المدرسة وفوق السبورة)
  const schoolSignTex = createSchoolSignTexture(maxAnisotropy);
  const schoolSignMat = new THREE.MeshStandardMaterial({
    map: schoolSignTex,
    roughness: 0.45,
    metalness: 0.05,
  });

  const entranceSignGroup = new THREE.Group();
  entranceSignGroup.position.set(10.56, 4.15, -1);
  entranceSignGroup.rotation.y = -Math.PI / 2;
  const entranceSignBacking = new THREE.Mesh(new THREE.BoxGeometry(3.75, 1.02, 0.1), goldMat);
  const entranceSignFace = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), schoolSignMat);
  entranceSignFace.position.z = 0.055;
  entranceSignGroup.add(entranceSignBacking, entranceSignFace);
  schoolGroup.add(entranceSignGroup);

  const hallSignGroup = new THREE.Group();
  hallSignGroup.position.set(17.8, 3.55, -5.44);
  const hallSignBacking = new THREE.Mesh(new THREE.BoxGeometry(3.95, 1.0, 0.1), goldMat);
  const hallSignFace = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.88), schoolSignMat);
  hallSignFace.position.z = 0.055;
  hallSignGroup.add(hallSignBacking, hallSignFace);
  schoolGroup.add(hallSignGroup);

  // Reading Corner (Stage 6: around 13.5, -2.8)
  const readingRug = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 32),
    new THREE.MeshStandardMaterial({
      map: readingRugTex,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  readingRug.rotation.x = -Math.PI / 2;
  readingRug.position.set(13.5, 0.09, -2.8);
  readingRug.receiveShadow = true;
  schoolGroup.add(readingRug);

  // Bookshelf behind reading corner
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(13.5, 0, -5.1);
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 0.45), woodMat);
  shelfFrame.position.y = 1.05;
  shelfFrame.castShadow = true;
  shelfGroup.add(shelfFrame);
  const bookColors = [0xd97b59, 0x267977, 0xe2b14a, 0x5c7fa3, 0x7b9e6b];
  for (let row = 0; row < 2; row++) {
    for (let b = 0; b < 7; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.42, 0.34),
        new THREE.MeshStandardMaterial({ color: bookColors[(row * 7 + b) % bookColors.length], roughness: 0.6 })
      );
      book.position.set(-0.85 + b * 0.28, 0.65 + row * 0.72, 0.08);
      shelfGroup.add(book);
    }
  }
  schoolGroup.add(shelfGroup);

  // Interactive 3D Blackboard (Stage 7: around 17.8, -3.1)
  const boardGroup = new THREE.Group();
  boardGroup.position.set(17.8, 1.95, -5.42);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.14), woodMat);
  boardFrame.castShadow = true;
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.88, 1.8),
    new THREE.MeshStandardMaterial({ map: blackboard.texture, roughness: 0.75, metalness: 0.02 })
  );
  boardFace.position.z = 0.08;
  boardGroup.add(boardFrame, boardFace);
  schoolGroup.add(boardGroup);

  // Student Desks + Classroom Chairs + Seated Students in Classroom
  const classroomStudents: THREE.Group[] = [];

  const makeDesk = (dx: number, dz: number, bookColorHex: number) => {
    const desk = new THREE.Group();
    desk.position.set(dx, 0, dz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.72), woodMat);
    top.position.y = 0.7;
    top.castShadow = true;
    const legMat = new THREE.MeshStandardMaterial({ color: 0x3b4d54, roughness: 0.35, metalness: 0.65 });
    for (const lx of [-0.48, 0.48]) {
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), legMat);
        leg.position.set(lx, 0.35, lz);
        desk.add(leg);
      }
    }
    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.03, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })
    );
    notebook.position.set(-0.12, 0.76, 0.05);
    const textbook = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: bookColorHex, roughness: 0.6 })
    );
    textbook.position.set(0.28, 0.77, -0.04);
    desk.add(top, notebook, textbook);
    return desk;
  };

  const deskSpecs: Array<{
    dx: number;
    dz: number;
    bookColor: number;
    student?: { outfitHex: number; headwearHex: number; isBoy?: boolean };
  }> = [
    { dx: 17.2, dz: -2.2, bookColor: 0x267977, student: { outfitHex: 0xd97b59, headwearHex: 0xfaf5eb } },
    { dx: 19.0, dz: -2.2, bookColor: 0xe2b14a, student: { outfitHex: 0x4ea055, headwearHex: 0xf5ebd6 } },
    { dx: 17.2, dz: -0.2, bookColor: 0x5c7fa3, student: { outfitHex: 0x4e7aa8, headwearHex: 0xffffff, isBoy: true } },
    { dx: 19.0, dz: -0.2, bookColor: 0xd97b59, student: { outfitHex: 0xd89b38, headwearHex: 0xfaf5eb } },
  ];

  for (const spec of deskSpecs) {
    schoolGroup.add(makeDesk(spec.dx, spec.dz, spec.bookColor));

    // Chair facing -Z (towards the blackboard)
    const chair = createClassroomChair(woodMat, tealTrimMat);
    chair.position.set(spec.dx, 0, spec.dz + 0.56);
    chair.rotation.y = Math.PI;
    schoolGroup.add(chair);

    if (spec.student) {
      const stu = createSeatedStudent(spec.student);
      stu.position.set(spec.dx, 0, spec.dz + 0.54);
      stu.rotation.y = Math.PI;
      schoolGroup.add(stu);
      classroomStudents.push(stu);
    }
  }

  // Two Reading Corner Chairs & a Reading Student on the left side of the Reading Rug
  const readChair1 = createClassroomChair(woodMat, terracottaMat);
  readChair1.position.set(12.0, 0, -3.75);
  readChair1.rotation.y = 0.95;
  schoolGroup.add(readChair1);

  const readStudent = createSeatedStudent({
    outfitHex: 0x8b6ba8,
    headwearHex: 0xfaf5eb,
    holdingBook: true,
  });
  readStudent.position.set(12.0, 0, -3.75);
  readStudent.rotation.y = 0.95;
  const maryamBadgeMat = new THREE.SpriteMaterial({
    map: createNameBadgeTexture('مريم', '#764f96'),
    transparent: true,
    depthTest: true,
  });
  const maryamBadge = new THREE.Sprite(maryamBadgeMat);
  maryamBadge.position.set(0, 1.62, 0);
  maryamBadge.scale.set(0.92, 0.35, 1);
  readStudent.add(maryamBadge);
  schoolGroup.add(readStudent);
  classroomStudents.push(readStudent);

  const readChair2 = createClassroomChair(woodMat, tealTrimMat);
  readChair2.position.set(12.0, 0, -2.0);
  readChair2.rotation.y = 2.05;
  schoolGroup.add(readChair2);

  // Excellence & Morals Podium (Stage 9: around 21.5, -1.8)
  const podiumGroup = new THREE.Group();
  podiumGroup.position.set(21.5, 0, -2.8);
  const podiumBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.28, 8), tealTrimMat);
  podiumBase.position.y = 0.14;
  podiumBase.receiveShadow = true;
  const podiumStand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 0.55), woodMat);
  podiumStand.position.y = 0.75;
  podiumStand.castShadow = true;
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
  crest.position.set(0, 1.48, 0);
  podiumGroup.add(podiumBase, podiumStand, crest);
  schoolGroup.add(podiumGroup);

  // Word Puzzle & Calligraphy Craft Table (Stage 8: around 22.5, 1.8) + Chairs & Student
  const puzzleTableGroup = new THREE.Group();
  puzzleTableGroup.position.set(22.5, 0, 1.8);
  const pTableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.95), woodMat);
  pTableTop.position.y = 0.72;
  pTableTop.castShadow = true;
  pTableTop.receiveShadow = true;
  puzzleTableGroup.add(pTableTop);
  for (const px of [-0.54, 0.54]) {
    for (const pz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 8), tealTrimMat);
      leg.position.set(px, 0.35, pz);
      puzzleTableGroup.add(leg);
    }
  }
  const scrollMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.03, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf9efd8, roughness: 0.75 })
  );
  scrollMesh.position.set(-0.2, 0.78, 0);
  scrollMesh.rotation.y = 0.15;
  const cubeColors = [0xe68369, 0x267977, 0xf2b738, 0x5c7fa3];
  cubeColors.forEach((col, i) => {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    cube.position.set(0.28 + (i % 2) * 0.22, 0.85 + (i >= 2 ? 0.18 : 0), -0.14 + (i % 2) * 0.24);
    cube.rotation.y = i * 0.35;
    cube.castShadow = true;
    puzzleTableGroup.add(cube);
  });
  const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 10), goldMat);
  inkwell.position.set(-0.48, 0.82, 0.24);
  puzzleTableGroup.add(scrollMesh, inkwell);
  schoolGroup.add(puzzleTableGroup);

  // Two Chairs at Word Puzzle Table + Student Yusuf solving letter cubes
  const puzzleChairEast = createClassroomChair(woodMat, tealTrimMat);
  puzzleChairEast.position.set(23.35, 0, 1.8);
  puzzleChairEast.rotation.y = -Math.PI / 2;
  schoolGroup.add(puzzleChairEast);

  const puzzleStudent = createSeatedStudent({
    outfitHex: 0x267977,
    headwearHex: 0xfaf5eb,
    isBoy: true,
  });
  puzzleStudent.position.set(23.33, 0, 1.8);
  puzzleStudent.rotation.y = -Math.PI / 2;
  schoolGroup.add(puzzleStudent);
  classroomStudents.push(puzzleStudent);

  const puzzleChairSouth = createClassroomChair(woodMat, terracottaMat);
  puzzleChairSouth.position.set(22.5, 0, 2.55);
  puzzleChairSouth.rotation.y = Math.PI;
  schoolGroup.add(puzzleChairSouth);

  // ==================== STAGE BEACONS & GOOD DEED COLLECTIBLES ====================
  const beacons = new Map<string, THREE.Group>();
  const stageCoords: Array<[string, [number, number, number]]> = [
    ['home-morning', [-23.2, 0, -4.6]],
    ['home-wudu-salah', [-24.2, 0, 0.8]],
    ['home-dining-charity', [-14.6, 0, -4.8]],
    ['home-playroom-games', [-14.8, 0, 0.9]],
    ['home-hadith', [-21.5, 0, 1.8]],
    ['garden-trust', [0, 0, -2.5]],
    ['school-reading', [13.5, 0, -2.8]],
    ['school-writing', [17.8, 0, -3.1]],
    ['school-word-puzzles', [21.8, 0, 1.2]],
    ['school-pillars', [21.5, 0, -1.8]],
  ];
  for (const [id, pos] of stageCoords) {
    const beacon = createBeaconMarker(0xf2b738);
    beacon.position.set(pos[0], 0, pos[2]);
    scene.add(beacon);
    beacons.set(id, beacon);
  }

  // Friend NPCs for Good Behavior Encounters (Helping Sara & Honesty with Laila)
  const behaviorMarkers = new Map<string, THREE.Group>();
  const saraGroup = createFriendCharacter(0xd97b59, 0xfaf5eb, contactShadowTex);
  saraGroup.position.set(5.2, 0, -1.6);
  saraGroup.rotation.y = -0.5;
  const fallenBook1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.6 })
  );
  fallenBook1.position.set(0.45, 0.04, 0.35);
  fallenBook1.rotation.y = 0.4;
  const fallenBook2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.07, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.5 })
  );
  fallenBook2.position.set(0.25, 0.04, 0.58);
  fallenBook2.rotation.y = -0.3;
  saraGroup.add(fallenBook1, fallenBook2);
  scene.add(saraGroup);
  behaviorMarkers.set('behavior-sara-help', saraGroup);

  const lailaGroup = createFriendCharacter(0x5c7fa3, 0xf4ead5, contactShadowTex);
  lailaGroup.position.set(15.6, 0, -3.4);
  lailaGroup.rotation.y = 0.25;
  scene.add(lailaGroup);
  behaviorMarkers.set('behavior-laila-honesty', lailaGroup);

  const collectibleMeshes = new Map<string, THREE.Group>();
  const deedSpecs: Array<{ id: string; pos: [number, number, number]; kind: 'toy' | 'flower' | 'book' }> = [
    { id: 'deed-home-toys', pos: [-12.4, 0, 0.4], kind: 'toy' },
    { id: 'deed-playroom-train', pos: [-13.4, 0, 2.6], kind: 'toy' },
    { id: 'deed-home-book', pos: [-20.4, 0, -4.5], kind: 'book' },
    { id: 'deed-kitchen-fruit', pos: [-12.2, 0, -6.0], kind: 'flower' },
    { id: 'deed-garden-water', pos: [-4.2, 0, -1.8], kind: 'flower' },
    { id: 'deed-garden-bird', pos: [4.3, 0, 1.8], kind: 'flower' },
    { id: 'deed-school-books', pos: [15.5, 0, 1.5], kind: 'book' },
    { id: 'deed-school-clean', pos: [19.0, 0, 2.6], kind: 'toy' },
  ];

  for (const spec of deedSpecs) {
    const g = new THREE.Group();
    g.position.set(spec.pos[0], 0, spec.pos[2]);

    const itemGroup = new THREE.Group();
    itemGroup.position.y = 0.35;
    if (spec.kind === 'toy') {
      const b1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xe68369, roughness: 0.5 })
      );
      const b2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xf2b738, roughness: 0.45 })
      );
      b2.position.set(0.12, 0.24, 0.05);
      itemGroup.add(b1, b2);
    } else if (spec.kind === 'book') {
      const bk1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.1, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x267977, roughness: 0.6 })
      );
      const bk2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.09, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.45 })
      );
      bk2.position.y = 0.1;
      itemGroup.add(bk1, bk2);
    } else {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.24, 12), terracottaMat);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: 0x4ea055, roughness: 0.7 })
      );
      stem.position.y = 0.2;
      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.5 })
      );
      bloom.position.y = 0.36;
      itemGroup.add(pot, stem, bloom);
    }

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.03, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xf6c959, emissive: 0xf6c959, emissiveIntensity: 0.45 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.06;
    g.add(itemGroup, halo);
    g.userData.itemGroup = itemGroup;
    scene.add(g);
    collectibleMeshes.set(spec.id, g);
  }

  return {
    blackboard,
    waterDisc,
    wuduStream,
    beacons,
    behaviorMarkers,
    collectibleMeshes,
    lanternGlows: [lanternGlow],
    birdGroup,
    classroomStudents,
  };
}
