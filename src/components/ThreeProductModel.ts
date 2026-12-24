import * as THREE from 'three';
import type { Product } from '../data/products';

export interface BuiltProduct3D {
  group: THREE.Group;
  groundY: number;
  cameraDistance: number;
  cameraTargetY: number;
  dispose: () => void;
}

type Archetype =
  | 'headphones'
  | 'earbuds'
  | 'iem'
  | 'speaker_pair'
  | 'retro_speaker'
  | 'smart_speaker'
  | 'turntable'
  | 'task_lamp'
  | 'opal_lamp'
  | 'monitor_bar'
  | 'keyboard'
  | 'mouse'
  | 'wrist_rest'
  | 'desk_mat'
  | 'microphone'
  | 'audio_interface'
  | 'stand_headphone'
  | 'stand_phone'
  | 'stand_laptop'
  | 'dac_amp'
  | 'power_bank'
  | 'thunderbolt_hub'
  | 'valet_tray'
  | 'cable_coiled'
  | 'cable_clips'
  | 'coasters'
  | 'cleaning_kit'
  | 'pen_cup'
  | 'qi_pad';

function detectArchetype(product: Product): Archetype {
  const id = product.id.toLowerCase();
  const name = product.name.toLowerCase();
  if (id.includes('turntable') || id.includes('lp60')) return 'turntable';
  if (id.includes('stanmore') || name.includes('marshall')) return 'retro_speaker';
  if (id.includes('homepod')) return 'smart_speaker';
  if (id.includes('monitor') && product.category === 'Turntables & Speakers') return 'speaker_pair';
  if (id.includes('edifier')) return 'speaker_pair';
  if (id.includes('screenbar')) return 'monitor_bar';
  if (id.includes('opal')) return 'opal_lamp';
  if (id.includes('lamp') || id.includes('solis')) return 'task_lamp';
  if (id.includes('wf1000') || name.includes('earbud')) return 'earbuds';
  if (id.includes('iem') || name.includes('in-ear')) return 'iem';
  if (id.includes('headphone-stand') || id.includes('walnut-headphone')) return 'stand_headphone';
  if (id.includes('phone-desk-stand')) return 'stand_phone';
  if (id.includes('curve') || id.includes('laptop')) return 'stand_laptop';
  if (id.includes('dac') || id.includes('fiio')) return 'dac_amp';
  if (id.includes('keyboard') || id.includes('keychron')) return 'keyboard';
  if (id.includes('wrist-rest')) return 'wrist_rest';
  if (id.includes('mouse') || id.includes('mx-master')) return 'mouse';
  if (id.includes('desk-mat') || id.includes('glide')) return 'desk_mat';
  if (id.includes('mic') || id.includes('mv7')) return 'microphone';
  if (id.includes('scarlett') || id.includes('interface')) return 'audio_interface';
  if (id.includes('power-bank') || id.includes('anker')) return 'power_bank';
  if (id.includes('thunderbolt') || id.includes('belkin')) return 'thunderbolt_hub';
  if (id.includes('valet') || id.includes('tray')) return 'valet_tray';
  if (id.includes('cable-clips')) return 'cable_clips';
  if (id.includes('cable')) return 'cable_coiled';
  if (id.includes('coaster')) return 'coasters';
  if (id.includes('cleaning')) return 'cleaning_kit';
  if (id.includes('pen-cup')) return 'pen_cup';
  if (id.includes('qi') || id.includes('charging-pad')) return 'qi_pad';
  if (product.category === 'Audio') return 'headphones';
  if (product.category === 'Lighting') return 'opal_lamp';
  return 'valet_tray';
}

function makeWalnutTexture(darkness = 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const baseR = Math.round(92 * darkness);
  const baseG = Math.round(58 * darkness);
  const baseB = Math.round(36 * darkness);
  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    const wave = Math.sin(i * 0.25) * 6 + Math.cos(i * 0.09) * 10;
    const shade = (Math.sin(i * 0.43) * 0.5 + 0.5) * 26 - 13;
    ctx.strokeStyle = `rgba(${Math.max(0, baseR + shade)},${Math.max(0, baseG + shade * 0.7)},${Math.max(0, baseB + shade * 0.5)},0.45)`;
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y + wave * 0.5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeFabricTexture(baseHex: string, lineHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = lineHex;
  for (let y = 0; y < 256; y += 6) {
    for (let x = (y % 12 === 0 ? 0 : 3); x < 256; x += 6) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeCorkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B98E62';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 680; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.5 + rand() * 4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130,86,52,0.45)' : 'rgba(220,185,140,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOledTexture(main: string, sub: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0D0E12';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#4EE1C0';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(main, 128, 66);
  ctx.fillStyle = '#E5DAC8';
  ctx.font = '20px sans-serif';
  ctx.fillText(sub, 128, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildProduct3DModel(product: Product): BuiltProduct3D {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0]
  ) => {
    const mesh = new THREE.Mesh(trackGeo(geo), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const finishLower = product.finish.toLowerCase();
  const idLower = product.id.toLowerCase();
  const archetype = detectArchetype(product);

  const walnutTex = trackTex(makeWalnutTexture(idLower.includes('walnut') ? 0.92 : 1.0));
  const corkTex = trackTex(makeCorkTexture());
  const meshFabricTex = trackTex(makeFabricTexture('#232428', '#3B3D44'));

  // Shared PBR material palette matching Forma's finishes
  const matWalnut = trackMat(
    new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  const matObsidian = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E1F23',
      roughness: 0.42,
      metalness: 0.18,
    })
  );
  const matCharcoalMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2A2C31',
      roughness: 0.34,
      metalness: 0.72,
    })
  );
  const matSilver = trackMat(
    new THREE.MeshStandardMaterial({
      color: finishLower.includes('champagne') || finishLower.includes('starlight') ? '#DBD1C2' : '#C9C6C0',
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C7A05A',
      roughness: 0.28,
      metalness: 0.9,
    })
  );
  const matCopper = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B8724A',
      roughness: 0.26,
      metalness: 0.9,
    })
  );
  const matBronze = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9F744B',
      roughness: 0.3,
      metalness: 0.88,
    })
  );
  const matLeather = trackMat(
    new THREE.MeshStandardMaterial({
      color: finishLower.includes('forest')
        ? '#204538'
        : finishLower.includes('espresso')
          ? '#3B251B'
          : '#262322',
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const matCreamCeramic = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EAE2D4',
      roughness: 0.74,
      metalness: 0.02,
    })
  );
  const matCrimson = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8E1727',
      roughness: 0.28,
      metalness: 0.78,
    })
  );
  const matForestMatte = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E3C31',
      roughness: 0.56,
      metalness: 0.16,
    })
  );
  const matStoneGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2D433A',
      roughness: 0.45,
      metalness: 0.08,
    })
  );
  const matFabric = trackMat(
    new THREE.MeshStandardMaterial({
      map: meshFabricTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const matCork = trackMat(
    new THREE.MeshStandardMaterial({
      map: corkTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const matOpalGlow = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#FFF4DF',
      emissive: '#FFBE6B',
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.0,
    })
  );
  const matAmberLed = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFD08A',
      emissive: '#FF9E3D',
      emissiveIntensity: 1.15,
      roughness: 0.25,
    })
  );
  const matWhiteCone = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EEECE5',
      roughness: 0.55,
      metalness: 0.05,
    })
  );
  const matBurgundyBraid = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6B1726',
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const matTerracotta = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B85A3A',
      roughness: 0.58,
      metalness: 0.05,
    })
  );

  // Build composite geometry for each archetype
  if (archetype === 'headphones') {
    const isWoodCup = idLower.includes('s1');
    const isAluminum = idLower.includes('airpods');
    const cupMat = isWoodCup ? matWalnut : isAluminum ? matSilver : matObsidian;
    const accentMat = isWoodCup ? matCopper : isAluminum ? matSilver : idLower.includes('m50x') ? matSilver : matBrass;
    const bandMat = isWoodCup ? matLeather : isAluminum ? matSilver : matObsidian;

    // Arch headband
    addMesh(root, new THREE.TorusGeometry(0.95, 0.075, 18, 48, Math.PI), bandMat, [0, 0.35, 0]);
    addMesh(root, new THREE.TorusGeometry(0.89, 0.045, 14, 48, Math.PI * 0.72), matLeather, [0, 0.34, 0], [0, 0, Math.PI * 0.14]);

    for (const side of [-1, 1]) {
      // Slider rod
      addMesh(root, new THREE.CylinderGeometry(0.032, 0.032, 0.52, 16), accentMat, [side * 0.94, 0.12, 0], [0, 0, side * -0.05]);
      // Yoke collar
      addMesh(root, new THREE.TorusGeometry(0.24, 0.028, 12, 24, Math.PI), accentMat, [side * 0.86, -0.22, 0], [0, Math.PI / 2, 0]);
      // Outer cup shell
      addMesh(root, new THREE.CylinderGeometry(0.42, 0.46, 0.24, 36), cupMat, [side * 0.78, -0.35, 0], [0, 0, side * Math.PI / 2]);
      // Accent trim ring
      addMesh(root, new THREE.TorusGeometry(0.36, 0.02, 12, 36), accentMat, [side * 0.91, -0.35, 0], [0, Math.PI / 2, 0]);
      // Mesh grille
      if (idLower.includes('hd600') || isWoodCup) {
        addMesh(root, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 32), matFabric, [side * 0.915, -0.35, 0], [0, 0, side * Math.PI / 2]);
      }
      // Ear cushion pad
      addMesh(root, new THREE.TorusGeometry(0.33, 0.13, 20, 36), matLeather, [side * 0.62, -0.35, 0], [0, Math.PI / 2, 0]);
      // Inner driver baffle
      addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 0.06, 28), matCharcoalMetal, [side * 0.64, -0.35, 0], [0, 0, side * Math.PI / 2]);
    }
  } else if (archetype === 'earbuds') {
    // Open charging case
    addMesh(root, new THREE.BoxGeometry(1.4, 0.75, 0.62), matObsidian, [0, -0.25, 0]);
    addMesh(root, new THREE.BoxGeometry(1.26, 0.12, 0.48), matCharcoalMetal, [0, 0.1, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.03, 0.03, 0.7, 16), matBrass, [0, 0.12, -0.3], [0, 0, Math.PI / 2]);
    // Hinged lid flipped open
    addMesh(root, new THREE.BoxGeometry(1.4, 0.52, 0.12), matObsidian, [0, 0.38, -0.34], [-0.4, 0, 0]);
    // LED status strip
    addMesh(root, new THREE.BoxGeometry(0.22, 0.035, 0.02), matAmberLed, [0, -0.02, 0.315]);
    // Pair of earbuds floating slightly above/forward
    for (const side of [-1, 1]) {
      const bud = new THREE.Group();
      addMesh(bud, new THREE.SphereGeometry(0.26, 28, 22), matObsidian, [0, 0, 0]);
      addMesh(bud, new THREE.CylinderGeometry(0.11, 0.09, 0.18, 20), matCharcoalMetal, [-side * 0.12, -0.18, 0.1], [0.6, 0, side * 0.5]);
      addMesh(bud, new THREE.TorusGeometry(0.15, 0.025, 10, 24), matBrass, [side * 0.18, 0.04, 0.12], [0, side * 0.9, 0]);
      bud.position.set(side * 0.42, 0.58, 0.38);
      bud.rotation.y = side * -0.4;
      root.add(bud);
    }
  } else if (archetype === 'iem') {
    for (const side of [-1, 1]) {
      const shell = new THREE.Group();
      addMesh(shell, new THREE.CylinderGeometry(0.28, 0.34, 0.24, 24), matBronze, [0, 0, 0], [Math.PI / 2, 0, 0]);
      addMesh(shell, new THREE.SphereGeometry(0.28, 24, 18), matBronze, [0.1, 0.08, 0]);
      addMesh(shell, new THREE.CylinderGeometry(0.12, 0.1, 0.24, 18), matObsidian, [-0.12, -0.16, 0.18], [0.9, 0, side * 0.3]);
      shell.position.set(side * 0.52, 0.22, 0.32);
      shell.rotation.set(0.2, side * -0.45, side * 0.25);
      root.add(shell);
    }
    // Coiled braided lead behind
    for (let i = 0; i < 3; i++) {
      addMesh(root, new THREE.TorusGeometry(0.55 - i * 0.035, 0.032, 12, 42), matObsidian, [0, -0.05 + i * 0.065, -0.18], [Math.PI / 2, 0, 0]);
    }
    // Knurled brass 3.5 mm jack
    addMesh(root, new THREE.CylinderGeometry(0.065, 0.065, 0.36, 18), matBrass, [0.72, -0.04, 0.38], [0, 0, Math.PI / 2]);
    addMesh(root, new THREE.CylinderGeometry(0.025, 0.02, 0.22, 14), matBrass, [0.98, -0.04, 0.38], [0, 0, Math.PI / 2]);
  } else if (archetype === 'speaker_pair') {
    const isYamaha = idLower.includes('yamaha');
    const cabMat = isYamaha ? matObsidian : matWalnut;
    const coneMat = isYamaha ? matWhiteCone : matCharcoalMetal;
    const ringMat = isYamaha ? matSilver : matCopper;
    for (const side of [-1, 1]) {
      const spk = new THREE.Group();
      addMesh(spk, new THREE.BoxGeometry(0.88, 1.48, 0.94), cabMat, [0, 0, 0]);
      addMesh(spk, new THREE.BoxGeometry(0.8, 1.38, 0.05), matObsidian, [0, 0, 0.46]);
      // Woofer ring & cone
      addMesh(spk, new THREE.TorusGeometry(0.28, 0.025, 14, 32), ringMat, [0, -0.22, 0.49]);
      addMesh(spk, new THREE.CylinderGeometry(0.14, 0.27, 0.1, 32), coneMat, [0, -0.22, 0.47], [Math.PI / 2, 0, 0]);
      addMesh(spk, new THREE.SphereGeometry(0.08, 18, 14), matObsidian, [0, -0.22, 0.49]);
      // Tweeter dome
      addMesh(spk, new THREE.TorusGeometry(0.12, 0.018, 12, 24), ringMat, [0, 0.34, 0.49]);
      addMesh(spk, new THREE.SphereGeometry(0.07, 18, 14), matCharcoalMetal, [0, 0.34, 0.49]);
      // Rear bass port
      addMesh(spk, new THREE.CylinderGeometry(0.14, 0.14, 0.08, 22), matCharcoalMetal, [0, 0.22, -0.46], [Math.PI / 2, 0, 0]);
      // Isolation feet
      addMesh(spk, new THREE.BoxGeometry(0.72, 0.06, 0.78), matCharcoalMetal, [0, -0.77, 0]);
      spk.position.set(side * 0.66, 0.08, side * 0.06);
      spk.rotation.y = side * -0.18;
      root.add(spk);
    }
  } else if (archetype === 'retro_speaker') {
    addMesh(root, new THREE.BoxGeometry(2.1, 1.2, 1.05), matObsidian, [0, 0.08, 0]);
    // Front woven grille framed by brass lip
    addMesh(root, new THREE.BoxGeometry(1.94, 0.98, 0.06), matFabric, [0, 0.06, 0.51]);
    addMesh(root, new THREE.BoxGeometry(1.96, 0.04, 0.08), matBrass, [0, -0.44, 0.52]);
    addMesh(root, new THREE.BoxGeometry(1.96, 0.04, 0.08), matBrass, [0, 0.56, 0.52]);
    // Brass script emblem bar
    addMesh(root, new THREE.BoxGeometry(0.62, 0.09, 0.04), matBrass, [0, 0.12, 0.55]);
    // Top brass control panel + 3 rotary knobs + switch
    addMesh(root, new THREE.BoxGeometry(1.82, 0.04, 0.42), matBrass, [0, 0.69, 0.16]);
    for (let i = 0; i < 3; i++) {
      addMesh(root, new THREE.CylinderGeometry(0.11, 0.12, 0.12, 24), matBrass, [-0.52 + i * 0.34, 0.76, 0.16]);
      addMesh(root, new THREE.CylinderGeometry(0.08, 0.08, 0.13, 20), matObsidian, [-0.52 + i * 0.34, 0.77, 0.16]);
    }
    addMesh(root, new THREE.BoxGeometry(0.06, 0.16, 0.06), matBrass, [0.64, 0.78, 0.16], [0.25, 0, 0]);
  } else if (archetype === 'smart_speaker') {
    addMesh(root, new THREE.CylinderGeometry(0.68, 0.68, 1.38, 40), matFabric, [0, 0.05, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.64, 0.66, 0.08, 40), matObsidian, [0, 0.74, 0]);
    addMesh(root, new THREE.TorusGeometry(0.32, 0.025, 14, 36), matAmberLed, [0, 0.785, 0], [Math.PI / 2, 0, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.56, 0.56, 0.06, 36), matCharcoalMetal, [0, -0.66, 0]);
  } else if (archetype === 'turntable') {
    const plinthMat = idLower.includes('mono') ? matWalnut : matCharcoalMetal;
    addMesh(root, new THREE.BoxGeometry(2.35, 0.26, 1.85), plinthMat, [0, -0.05, 0]);
    // 4 damped brass feet
    for (const [fx, fz] of [[-0.95, -0.7], [0.95, -0.7], [-0.95, 0.7], [0.95, 0.7]]) {
      addMesh(root, new THREE.CylinderGeometry(0.11, 0.13, 0.12, 18), matBrass, [fx, -0.23, fz]);
    }
    // Platter & vinyl LP
    addMesh(root, new THREE.CylinderGeometry(0.76, 0.76, 0.09, 48), matSilver, [-0.22, 0.12, 0.02]);
    addMesh(root, new THREE.CylinderGeometry(0.72, 0.72, 0.03, 48), matObsidian, [-0.22, 0.18, 0.02]);
    addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 0.035, 32), matTerracotta, [-0.22, 0.182, 0.02]);
    addMesh(root, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), matSilver, [-0.22, 0.21, 0.02]);
    // Tonearm assembly
    addMesh(root, new THREE.CylinderGeometry(0.15, 0.18, 0.18, 22), matCharcoalMetal, [0.82, 0.16, -0.52]);
    addMesh(root, new THREE.CylinderGeometry(0.025, 0.025, 1.32, 16), matSilver, [0.76, 0.28, 0.06], [Math.PI / 2, 0, 0.1]);
    addMesh(root, new THREE.CylinderGeometry(0.09, 0.09, 0.16, 20), matCopper, [0.85, 0.28, -0.7], [Math.PI / 2, 0, 0.1]);
    addMesh(root, new THREE.BoxGeometry(0.1, 0.08, 0.18), matObsidian, [0.68, 0.24, 0.68]);
    // Speed dial
    addMesh(root, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 24), matCopper, [0.84, 0.12, 0.62]);
  } else if (archetype === 'task_lamp') {
    // Honed serpentine stone cylinder base
    addMesh(root, new THREE.CylinderGeometry(0.46, 0.5, 0.22, 32), matStoneGreen, [0, -0.78, 0]);
    // Articulated copper stem & elbow
    addMesh(root, new THREE.CylinderGeometry(0.038, 0.045, 1.15, 16), matCopper, [-0.15, -0.15, -0.1], [0, 0, -0.25]);
    addMesh(root, new THREE.SphereGeometry(0.07, 18, 14), matCopper, [-0.3, 0.4, -0.1]);
    addMesh(root, new THREE.CylinderGeometry(0.034, 0.038, 0.92, 16), matCopper, [0.06, 0.68, 0.06], [0.18, 0, -0.82]);
    // Matte forest shade + glowing bulb inside
    const shade = new THREE.Group();
    addMesh(shade, new THREE.CylinderGeometry(0.16, 0.44, 0.46, 32), matForestMatte, [0, 0, 0]);
    addMesh(shade, new THREE.SphereGeometry(0.14, 20, 16), matOpalGlow, [0, -0.2, 0]);
    shade.position.set(0.45, 0.68, 0.18);
    shade.rotation.z = -0.35;
    root.add(shade);
  } else if (archetype === 'opal_lamp') {
    addMesh(root, new THREE.CylinderGeometry(0.44, 0.48, 0.14, 36), matBrass, [0, -0.72, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.085, 0.1, 0.92, 24), matBrass, [0, -0.2, 0]);
    // Mouth-blown frosted opal mushroom dome
    addMesh(root, new THREE.SphereGeometry(0.66, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.58), matOpalGlow, [0, 0.18, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.64, 0.64, 0.04, 36), matOpalGlow, [0, 0.06, 0]);
    // Brass touch cap button
    addMesh(root, new THREE.CylinderGeometry(0.08, 0.1, 0.05, 24), matBrass, [0, 0.85, 0]);
  } else if (archetype === 'monitor_bar') {
    // Sleek light bar tube
    addMesh(root, new THREE.CylinderGeometry(0.075, 0.075, 2.35, 24), matCharcoalMetal, [0, 0.35, 0], [0, 0, Math.PI / 2]);
    addMesh(root, new THREE.BoxGeometry(2.22, 0.03, 0.06), matOpalGlow, [0, 0.28, 0.03]);
    // Rear clamp mount
    addMesh(root, new THREE.BoxGeometry(0.32, 0.14, 0.44), matObsidian, [0, 0.32, -0.22]);
    addMesh(root, new THREE.CylinderGeometry(0.14, 0.14, 0.28, 22), matCharcoalMetal, [0, 0.12, -0.4], [0, 0, Math.PI / 2]);
    // Wireless rotary brass-ring dimmer puck
    addMesh(root, new THREE.CylinderGeometry(0.34, 0.38, 0.16, 32), matObsidian, [0.45, -0.32, 0.58]);
    addMesh(root, new THREE.TorusGeometry(0.35, 0.022, 12, 32), matBrass, [0.45, -0.26, 0.58], [Math.PI / 2, 0, 0]);
  } else if (archetype === 'keyboard') {
    addMesh(root, new THREE.BoxGeometry(2.45, 0.2, 1.05), matCharcoalMetal, [0, 0, 0], [0.1, 0, 0]);
    const creamKey = trackMat(new THREE.MeshStandardMaterial({ color: '#EAE1D1', roughness: 0.65 }));
    const slateKey = trackMat(new THREE.MeshStandardMaterial({ color: '#50565E', roughness: 0.62 }));
    const cols = 12;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isEdge = c === 0 || c === cols - 1;
        const isEnter = r === 2 && c === cols - 1;
        const kMat = isEnter ? matTerracotta : isEdge ? slateKey : creamKey;
        const z = -0.36 + r * 0.18;
        const x = -1.04 + c * 0.19;
        addMesh(root, new THREE.BoxGeometry(0.155, 0.09, 0.145), kMat, [x, 0.14 - r * 0.017, z], [0.1, 0, 0]);
      }
    }
  } else if (archetype === 'wrist_rest') {
    const geo = new THREE.BoxGeometry(2.5, 0.18, 0.68);
    addMesh(root, geo, matWalnut, [0, 0, 0], [0.09, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(2.42, 0.04, 0.58), matObsidian, [0, -0.1, 0]);
  } else if (archetype === 'mouse') {
    // Sculpted ergonomic body
    addMesh(root, new THREE.SphereGeometry(0.55, 32, 24), matCharcoalMetal, [0, 0.05, 0]).scale.set(0.88, 0.58, 1.48);
    addMesh(root, new THREE.BoxGeometry(0.32, 0.16, 1.1), matObsidian, [-0.42, -0.08, 0.04]);
    // MagSpeed steel scroll wheel
    addMesh(root, new THREE.CylinderGeometry(0.11, 0.11, 0.09, 24), matSilver, [0, 0.34, 0.34], [0, 0, Math.PI / 2]);
    // Side thumb wheel
    addMesh(root, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20), matSilver, [-0.44, 0.04, 0.2], [Math.PI / 2, 0, 0]);
  } else if (archetype === 'desk_mat') {
    addMesh(root, new THREE.BoxGeometry(2.6, 0.05, 1.35), matFabric, [0, -0.05, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.14, 0.14, 1.35, 24), matFabric, [-1.2, 0.08, 0], [Math.PI / 2, 0, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.09, 0.09, 1.37, 20), matObsidian, [-1.2, 0.08, 0], [Math.PI / 2, 0, 0]);
  } else if (archetype === 'microphone') {
    addMesh(root, new THREE.CylinderGeometry(0.46, 0.5, 0.1, 32), matObsidian, [0, -0.78, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.08, 0.08, 0.5, 20), matCharcoalMetal, [0, -0.48, 0]);
    addMesh(root, new THREE.TorusGeometry(0.42, 0.038, 12, 28, Math.PI), matCharcoalMetal, [0, 0.14, 0], [0, 0, Math.PI]);
    // Broadcast dynamic mic body
    const mic = new THREE.Group();
    addMesh(mic, new THREE.CylinderGeometry(0.24, 0.24, 0.85, 28), matObsidian, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addMesh(mic, new THREE.CylinderGeometry(0.25, 0.25, 0.42, 28), matFabric, [0, 0, 0.5], [Math.PI / 2, 0, 0]);
    addMesh(mic, new THREE.BoxGeometry(0.08, 0.03, 0.36), matAmberLed, [0, 0.245, 0.05]);
    mic.position.set(0, 0.16, 0);
    mic.rotation.x = -0.18;
    root.add(mic);
  } else if (archetype === 'audio_interface') {
    addMesh(root, new THREE.BoxGeometry(2.15, 0.62, 1.2), matCrimson, [0, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(2.04, 0.52, 0.06), matObsidian, [0, 0, 0.59]);
    // Dual XLR inputs
    for (let i = 0; i < 2; i++) {
      addMesh(root, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), matCharcoalMetal, [-0.66 + i * 0.44, -0.02, 0.62], [Math.PI / 2, 0, 0]);
      addMesh(root, new THREE.TorusGeometry(0.09, 0.015, 10, 20), matAmberLed, [-0.66 + i * 0.44, 0.18, 0.63]);
    }
    // Big monitor gain dial
    addMesh(root, new THREE.CylinderGeometry(0.16, 0.18, 0.14, 28), matCharcoalMetal, [0.68, 0, 0.68], [Math.PI / 2, 0, 0]);
    addMesh(root, new THREE.TorusGeometry(0.19, 0.015, 10, 28), matAmberLed, [0.68, 0, 0.62]);
  } else if (archetype === 'stand_headphone') {
    addMesh(root, new THREE.BoxGeometry(1.1, 0.16, 1.1), matWalnut, [0, -0.78, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.06, 0.06, 1.48, 20), matObsidian, [0, 0.02, 0]);
    addMesh(root, new THREE.BoxGeometry(0.32, 0.2, 0.85), matWalnut, [0, 0.78, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 0.34, 24), matWalnut, [0, 0.76, 0], [0, 0, Math.PI / 2]);
  } else if (archetype === 'stand_phone') {
    addMesh(root, new THREE.BoxGeometry(0.92, 0.08, 1.05), matSilver, [0, -0.62, 0]);
    addMesh(root, new THREE.BoxGeometry(0.92, 1.32, 0.08), matSilver, [0, -0.02, -0.14], [-0.46, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(0.92, 0.16, 0.26), matWalnut, [0, -0.45, 0.34]);
  } else if (archetype === 'stand_laptop') {
    addMesh(root, new THREE.BoxGeometry(1.75, 0.07, 1.3), matObsidian, [0, -0.58, 0]);
    addMesh(root, new THREE.BoxGeometry(0.16, 0.92, 0.08), matObsidian, [-0.68, -0.16, -0.35], [0.5, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(0.16, 0.92, 0.08), matObsidian, [0.68, -0.16, -0.35], [0.5, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(1.75, 0.07, 1.25), matObsidian, [0, 0.18, 0.04], [0.22, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(1.62, 0.025, 0.12), matBrass, [0, 0.04, 0.62], [0.22, 0, 0]);
  } else if (archetype === 'dac_amp') {
    addMesh(root, new THREE.BoxGeometry(1.55, 0.65, 1.65), matObsidian, [0, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(1.48, 0.56, 0.05), matCharcoalMetal, [0, 0, 0.82]);
    addMesh(root, new THREE.CylinderGeometry(0.22, 0.22, 0.16, 28), matSilver, [0.34, 0, 0.9], [Math.PI / 2, 0, 0]);
    addMesh(root, new THREE.TorusGeometry(0.25, 0.018, 12, 28), matAmberLed, [0.34, 0, 0.84]);
    addMesh(root, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 18), matBrass, [-0.36, 0, 0.85], [Math.PI / 2, 0, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.06, 0.06, 0.08, 18), matSilver, [-0.1, 0, 0.85], [Math.PI / 2, 0, 0]);
  } else if (archetype === 'power_bank') {
    addMesh(root, new THREE.BoxGeometry(0.95, 1.95, 0.52), matCharcoalMetal, [0, 0.05, 0]);
    const oledTex = trackTex(makeOledTexture('100%', '140W PD'));
    const oledMat = trackMat(new THREE.MeshBasicMaterial({ map: oledTex }));
    addMesh(root, new THREE.PlaneGeometry(0.68, 0.34), oledMat, [0, 0.48, 0.265]);
    addMesh(root, new THREE.BoxGeometry(0.16, 0.05, 0.06), matBrass, [-0.2, 1.02, 0]);
    addMesh(root, new THREE.BoxGeometry(0.16, 0.05, 0.06), matBrass, [0.2, 1.02, 0]);
  } else if (archetype === 'thunderbolt_hub') {
    addMesh(root, new THREE.BoxGeometry(2.1, 0.38, 1.05), matSilver, [0, 0, 0]);
    addMesh(root, new THREE.BoxGeometry(1.96, 0.26, 0.05), matObsidian, [0, 0, 0.52]);
    for (let i = 0; i < 4; i++) {
      addMesh(root, new THREE.BoxGeometry(0.14, 0.05, 0.04), matBrass, [-0.66 + i * 0.28, 0, 0.55]);
    }
    addMesh(root, new THREE.BoxGeometry(0.32, 0.05, 0.04), matCharcoalMetal, [0.58, 0, 0.55]);
  } else if (archetype === 'valet_tray') {
    // Spline-joined walnut tray + forest leather inlay + copper pen + hexagonal brass weight
    addMesh(root, new THREE.BoxGeometry(2.2, 0.16, 1.35), matWalnut, [0, -0.06, 0]);
    addMesh(root, new THREE.BoxGeometry(2.2, 0.14, 0.14), matWalnut, [0, 0.08, -0.6]);
    addMesh(root, new THREE.BoxGeometry(2.2, 0.14, 0.14), matWalnut, [0, 0.08, 0.6]);
    addMesh(root, new THREE.BoxGeometry(0.14, 0.14, 1.35), matWalnut, [-1.03, 0.08, 0]);
    addMesh(root, new THREE.BoxGeometry(0.14, 0.14, 1.35), matWalnut, [1.03, 0.08, 0]);
    addMesh(root, new THREE.BoxGeometry(1.9, 0.04, 1.06), matForestMatte, [0, 0.04, 0]);
    // Copper rollerball pen
    addMesh(root, new THREE.CylinderGeometry(0.05, 0.045, 1.35, 16), matCopper, [-0.18, 0.11, 0.12], [0, 0.18, Math.PI / 2]);
    // Hexagonal brass weight
    addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 6), matBrass, [0.55, 0.15, -0.14]);
  } else if (archetype === 'cable_coiled') {
    const cableMat = idLower.includes('aux') ? matBurgundyBraid : matLeather;
    for (let i = 0; i < 4; i++) {
      addMesh(root, new THREE.TorusGeometry(0.76 - i * 0.032, 0.046, 14, 48), cableMat, [0, -0.08 + i * 0.095, 0], [Math.PI / 2, 0, 0]);
    }
    // Two knurled brass connector plugs
    addMesh(root, new THREE.CylinderGeometry(0.085, 0.085, 0.44, 22), matBrass, [0.82, -0.06, 0.56], [0, 0.35, Math.PI / 2]);
    addMesh(root, new THREE.CylinderGeometry(0.085, 0.085, 0.44, 22), matBrass, [-0.82, 0.2, 0.52], [0, -0.35, Math.PI / 2]);
    addMesh(root, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 14), matSilver, [1.14, -0.06, 0.44], [0, 0.35, Math.PI / 2]);
    addMesh(root, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 14), matSilver, [-1.14, 0.2, 0.4], [0, -0.35, Math.PI / 2]);
  } else if (archetype === 'cable_clips') {
    for (let i = -1; i <= 1; i++) {
      const clip = new THREE.Group();
      addMesh(clip, new THREE.BoxGeometry(0.56, 0.28, 1.38), matWalnut, [0, 0, 0]);
      addMesh(clip, new THREE.BoxGeometry(0.2, 0.07, 1.26), matBrass, [-0.15, 0.16, 0]);
      addMesh(clip, new THREE.BoxGeometry(0.2, 0.07, 1.26), matBrass, [0.15, 0.16, 0]);
      clip.position.set(i * 0.78, 0, 0);
      root.add(clip);
    }
  } else if (archetype === 'coasters') {
    for (let i = 0; i < 4; i++) {
      const y = -0.3 + i * 0.21;
      addMesh(root, new THREE.CylinderGeometry(0.84, 0.84, 0.14, 42), matBrass, [i * 0.015, y, -i * 0.01]);
      addMesh(root, new THREE.CylinderGeometry(0.79, 0.79, 0.16, 42), matCork, [i * 0.015, y + 0.01, -i * 0.01]);
    }
  } else if (archetype === 'cleaning_kit') {
    addMesh(root, new THREE.CylinderGeometry(0.42, 0.42, 1.28, 32), matCharcoalMetal, [0, -0.1, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.26, 0.42, 0.28, 32), matCharcoalMetal, [0, 0.68, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.18, 0.18, 0.22, 24), matObsidian, [0, 0.92, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.11, 0.11, 0.24, 24), matCharcoalMetal, [0, 1.12, 0]);
    // Microfiber cloth wrap around lower half
    const clothMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C8B8A2', roughness: 0.95 }));
    addMesh(root, new THREE.CylinderGeometry(0.455, 0.465, 0.78, 32), clothMat, [0, -0.36, 0]);
  } else if (archetype === 'pen_cup') {
    // Brass base ring
    addMesh(root, new THREE.CylinderGeometry(0.58, 0.6, 0.18, 36), matBrass, [0, -0.62, 0]);
    // Fluted ceramic vessel
    addMesh(root, new THREE.CylinderGeometry(0.54, 0.54, 1.25, 36), matCreamCeramic, [0, 0.05, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.44, 0.44, 0.22, 28), matObsidian, [0, 0.58, 0]);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      addMesh(root, new THREE.CylinderGeometry(0.036, 0.036, 1.18, 10), matCreamCeramic, [Math.cos(a) * 0.54, 0.06, Math.sin(a) * 0.54]);
    }
    // Two angled solid brass pens
    addMesh(root, new THREE.CylinderGeometry(0.045, 0.045, 1.15, 16), matBrass, [0.14, 0.85, 0.06], [0.12, 0, -0.22]);
    addMesh(root, new THREE.CylinderGeometry(0.04, 0.04, 1.05, 16), matCopper, [-0.14, 0.8, -0.05], [-0.1, 0, 0.18]);
  } else {
    // qi_pad
    addMesh(root, new THREE.CylinderGeometry(0.95, 0.98, 0.16, 48), matBrass, [0, -0.02, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.89, 0.89, 0.19, 48), matLeather, [0, 0.01, 0]);
    addMesh(root, new THREE.BoxGeometry(0.24, 0.08, 0.34), matBrass, [0.98, -0.02, 0]);
    addMesh(root, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 16), matCreamCeramic, [1.52, -0.02, 0], [0, 0, Math.PI / 2]);
  }

  // Normalize bounding box cleanly so every product frames consistently at center
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.1);
  const targetSize = 2.05;
  const scale = targetSize / maxDim;
  root.scale.setScalar(scale);

  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
  root.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(root);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);
  const cameraTargetY = finalSize.y * 0.46;
  const cameraDistance = Math.max(finalSize.x, finalSize.y, finalSize.z) * 2.15;

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group: root,
    groundY: 0,
    cameraDistance: THREE.MathUtils.clamp(cameraDistance, 3.2, 5.2),
    cameraTargetY,
    dispose,
  };
}
