import * as THREE from 'three';

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(18, 28, 34, 0.48)');
  grad.addColorStop(0.55, 'rgba(18, 28, 34, 0.18)');
  grad.addColorStop(1, 'rgba(18, 28, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8cc474';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 6;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(116, 178, 92, 0.45)' : 'rgba(164, 214, 134, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTileFloorTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  ctx.strokeStyle = 'rgba(120, 100, 80, 0.18)';
  ctx.lineWidth = 3;

  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.strokeRect(x, y, step, step);
      ctx.fillStyle = accentHex;
      ctx.save();
      ctx.translate(x + step / 2, y + step / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-10, -10, 20, 20);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodTexture(baseHex: string, grainHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  ctx.lineWidth = 2;
  for (let y = 8; y < 256; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 6, 170, y + (Math.random() - 0.5) * 6, 256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPrayerRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Rich teal rug field
  ctx.fillStyle = '#186a6b';
  ctx.fillRect(0, 0, 512, 768);

  // Outer gold border
  ctx.strokeStyle = '#e4b85b';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, 464, 720);

  ctx.strokeStyle = '#f5e4b8';
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 46, 420, 676);

  // Mihrab arch inside
  ctx.fillStyle = '#114d4e';
  ctx.beginPath();
  ctx.moveTo(96, 650);
  ctx.lineTo(96, 290);
  ctx.quadraticCurveTo(256, 90, 416, 290);
  ctx.lineTo(416, 650);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e4b85b';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Central 8-point Islamic geometric star
  ctx.save();
  ctx.translate(256, 410);
  ctx.fillStyle = '#e4b85b';
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillRect(-52, -52, 104, 104);
    ctx.restore();
  }
  ctx.fillStyle = '#186a6b';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createReadingRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f4ead5';
  ctx.fillRect(0, 0, 512, 512);

  const rings = [
    { r: 240, color: '#2b7a78' },
    { r: 200, color: '#e8b04b' },
    { r: 160, color: '#f7f1e3' },
    { r: 105, color: '#d97b59' },
    { r: 58, color: '#2b7a78' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(256, 256, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface BlackboardController {
  texture: THREE.CanvasTexture;
  drawLesson: (title: string, word: string, userDrawingDataUrl?: string) => void;
}

export function createBlackboardController(maxAnisotropy: number): BlackboardController {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const drawBase = (title: string, word: string) => {
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle chalk smudge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fillRect(36, 32, 952, 448);

    // Border lines
    ctx.strokeStyle = 'rgba(244, 224, 165, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 976, 464);

    // Header
    ctx.fillStyle = '#f9dc84';
    ctx.font = 'bold 46px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 92);

    // Main word
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 132px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(word, 512, 265);

    // Subtitle
    ctx.fillStyle = '#bfe3d0';
    ctx.font = '34px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('بِسْمِ اللَّهِ — اِقْرَأْ وَاكْتُبْ وَتَعَلَّمْ', 512, 412);
  };

  drawBase('مَدْرَسَةُ تَالْيَا', 'أ  ·  لِين  ·  حُبّ');
  texture.needsUpdate = true;

  const drawLesson = (title: string, word: string, userDrawingDataUrl?: string) => {
    drawBase(title, word);
    if (userDrawingDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#1b4332';
        ctx.fillRect(190, 140, 644, 250);
        ctx.drawImage(img, 240, 140, 544, 250);
        texture.needsUpdate = true;
      };
      img.src = userDrawingDataUrl;
    }
    texture.needsUpdate = true;
  };

  return { texture, drawLesson };
}

export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#154e4d';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#e6b655';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.strokeStyle = 'rgba(252, 245, 227, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 968, 200);

  ctx.fillStyle = '#fbe18d';
  ctx.font = 'bold 92px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('مَدْرَسَةُ تَالْيَا', 512, 106);

  ctx.fillStyle = '#e7f4f2';
  ctx.font = 'bold 36px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('لِلْقِيَمِ وَالْعِلْمِ وَالْأَخْلَاقِ', 512, 190);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNameBadgeTexture(name: string, accentHex = '#6d4c8f'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = 'rgba(252, 249, 242, 0.96)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 72, 22);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 42px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
