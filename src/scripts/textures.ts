import * as THREE from "three";

export function makeFabricTexture(): THREE.Texture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c8b89a";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#b8a88a";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function makeBackTexture(): THREE.Texture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#8b7355";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#6b5535";
  ctx.lineWidth = 3;
  const m = 40;
  ctx.strokeRect(m, m, size - m * 2, size - m * 2);
  ctx.beginPath(); ctx.moveTo(size / 2, m); ctx.lineTo(size / 2, size - m); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(m, size / 2); ctx.lineTo(size - m, size / 2); ctx.stroke();
  return new THREE.CanvasTexture(c);
}

export function makePlaceholderTexture(index: number): THREE.Texture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const hue = (index * 47 + 200) % 360;
  ctx.fillStyle = `hsl(${hue}, 30%, 20%)`;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = `hsl(${hue}, 50%, 60%)`;
  ctx.font = "bold 80px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${index + 1}`, size / 2, size / 2);
  return new THREE.CanvasTexture(c);
}
