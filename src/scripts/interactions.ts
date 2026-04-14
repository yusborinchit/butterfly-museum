import * as THREE from "three";

const DRAG_SENSITIVITY = 0.006;
const INERTIA_DAMPING = 0.88;

let _velocity = { x: 0, y: 0 };
let _inertiaTarget: THREE.Mesh | null = null;

/** Called once per render frame to apply drag inertia — no separate rAF needed. */
export function tickInertia(): void {
  if (!_inertiaTarget) return;
  if (Math.abs(_velocity.x) < 0.0001 && Math.abs(_velocity.y) < 0.0001) {
    _inertiaTarget = null;
    return;
  }
  _inertiaTarget.rotation.y += _velocity.x;
  _inertiaTarget.rotation.x += _velocity.y;
  clampRotationX(_inertiaTarget);
  _velocity.x *= INERTIA_DAMPING;
  _velocity.y *= INERTIA_DAMPING;
}

function clampRotationX(mesh: THREE.Mesh) {
  mesh.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, mesh.rotation.x));
}

export function initDragRotate(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  meshes: THREE.Mesh[]
) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragTarget: THREE.Mesh | null = null;
  let dragStart = { x: 0, y: 0 };
  let touchOrigin = { x: 0, y: 0 };
  let isDragging = false;

  // Throttle cursor hit-test to one per animation frame
  let cursorRafPending = false;
  let pendingCursor = { x: 0, y: 0 };

  function hitTest(clientX: number, clientY: number): THREE.Mesh | null {
    pointer.set(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(meshes);
    return hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
  }

  canvas.addEventListener("mousedown", (e) => {
    const hit = hitTest(e.clientX, e.clientY);
    if (!hit) return;
    dragTarget = hit;
    _inertiaTarget = null;
    dragStart = { x: e.clientX, y: e.clientY };
    _velocity = { x: 0, y: 0 };
    isDragging = true;
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("mousemove", (e) => {
    if (isDragging && dragTarget) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      _velocity = { x: dx * DRAG_SENSITIVITY, y: dy * DRAG_SENSITIVITY };
      dragTarget.rotation.y += _velocity.x;
      dragTarget.rotation.x += _velocity.y;
      clampRotationX(dragTarget);
      dragStart = { x: e.clientX, y: e.clientY };
      return;
    }
    pendingCursor = { x: e.clientX, y: e.clientY };
    if (cursorRafPending) return;
    cursorRafPending = true;
    requestAnimationFrame(() => {
      cursorRafPending = false;
      canvas.style.cursor = hitTest(pendingCursor.x, pendingCursor.y) ? "grab" : "default";
    });
  });

  canvas.addEventListener("mouseup", () => {
    if (dragTarget) _inertiaTarget = dragTarget;
    dragTarget = null;
    isDragging = false;
    canvas.style.cursor = "default";
  });

  canvas.addEventListener("mouseleave", () => {
    dragTarget = null;
    isDragging = false;
  });

  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    const hit = hitTest(t.clientX, t.clientY);
    if (!hit) return;
    dragTarget = hit;
    _inertiaTarget = null;
    dragStart = { x: t.clientX, y: t.clientY };
    touchOrigin = { x: t.clientX, y: t.clientY };
    isDragging = true;
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (!isDragging || !dragTarget) return;
    const t = e.touches[0];
    if (Math.abs(t.clientY - touchOrigin.y) > Math.abs(t.clientX - touchOrigin.x)) {
      dragTarget = null;
      isDragging = false;
      return;
    }
    dragTarget.rotation.y += (t.clientX - dragStart.x) * DRAG_SENSITIVITY;
    dragTarget.rotation.x += (t.clientY - dragStart.y) * DRAG_SENSITIVITY;
    clampRotationX(dragTarget);
    dragStart = { x: t.clientX, y: t.clientY };
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    dragTarget = null;
    isDragging = false;
  });
}
