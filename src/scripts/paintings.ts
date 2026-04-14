import * as THREE from "three";
import { makeFabricTexture, makeBackTexture, makePlaceholderTexture } from "./textures";
import { PAINTINGS } from "../data/paintings";

export { PAINTINGS } from "../data/paintings";
export type { PaintingData } from "../data/paintings";

const CANVAS_DEPTH = 0.04;

export interface PaintingObject {
  mesh: THREE.Mesh;
  spotlight: THREE.SpotLight;
}

export function buildPaintings(scene: THREE.Scene, spacingX: number, isMobile = false): PaintingObject[] {
  const loader = new THREE.TextureLoader();

  // Shared materials — one instance reused across all paintings
  const edgeMat = new THREE.MeshStandardMaterial({ map: makeFabricTexture(), roughness: 0.9 });
  const backMat = new THREE.MeshStandardMaterial({ map: makeBackTexture(), roughness: 0.9 });

  return PAINTINGS.map((data, i) => {
    const x = i * spacingX;

    const paintMat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
    loader.load(
      data.image,
      (tex) => { paintMat.map = tex; paintMat.needsUpdate = true; },
      undefined,
      () => { paintMat.map = makePlaceholderTexture(i); paintMat.needsUpdate = true; }
    );

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(data.width, data.height, CANVAS_DEPTH),
      [edgeMat, edgeMat, edgeMat, edgeMat, paintMat, backMat]
    );
    mesh.position.set(x, 0, 0);
    mesh.castShadow = !isMobile;
    mesh.userData = { index: i, data };
    scene.add(mesh);

    const spotlight = new THREE.SpotLight(0xffe8c0, 1, 14, Math.PI / 6, 0.4, 1.2);
    spotlight.position.set(x, 4, 1.2);
    spotlight.target = mesh;
    spotlight.castShadow = false;
    if (!isMobile) {
      spotlight.castShadow = true;
      spotlight.shadow.mapSize.set(512, 512);
    }
    scene.add(spotlight);
    scene.add(spotlight.target);

    if (!isMobile) {
      const fill = new THREE.PointLight(0xfff0e0, 2.5, 5, 2);
      fill.position.set(x, 0, 2);
      scene.add(fill);
    }

    return { mesh, spotlight };
  });
}
