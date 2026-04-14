import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PAINTINGS, buildPaintings } from "./paintings";
import { initDragRotate, tickInertia } from "./interactions";

gsap.registerPlugin(ScrollTrigger);

const SPACING_X = 8;
const CAMERA_Z = 3.5;
const VIEW_DIST = CAMERA_Z;

export function initGallery(canvas: HTMLCanvasElement) {
  const isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 0 && window.innerWidth < 1024;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
  renderer.setPixelRatio(isMobile ? Math.min(window.devicePixelRatio, 1) : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = !isMobile;
  if (!isMobile) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = isMobile ? THREE.LinearToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080808, 0.035);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.01, 200);
  camera.position.set(0, 0, CAMERA_Z);

  scene.add(new THREE.AmbientLight(0xffffff, isMobile ? 0.6 : 0.25));

  const objects = buildPaintings(scene, SPACING_X, isMobile);
  const meshes = objects.map(o => o.mesh);
  const spots = objects.map(o => o.spotlight);
  spots[0].intensity = 10;

  initDragRotate(canvas, camera, meshes);

  // Constant — computed once, not every frame
  const moveFraction = (PAINTINGS.length * 160) / (PAINTINGS.length * 160 + 100);

  // DOM refs
  const galleryUi = document.getElementById("gallery-ui")!;
  const labelEl   = document.getElementById("painting-label")!;
  const titleEl   = document.getElementById("label-title")!;
  const dateEl    = document.getElementById("label-date")!;
  const counterEl = document.getElementById("counter-current")!;
  const bgA       = document.getElementById("bg-a")!;
  const bgB       = document.getElementById("bg-b")!;
  const total     = Number(document.getElementById("painting-counter")!.dataset.total);

  let bgAActive = false;
  let lastLabel = -1;
  const scroll = { progress: 0 };

  function swapBg(image: string) {
    const next = bgAActive ? bgB : bgA;
    const curr = bgAActive ? bgA : bgB;
    next.style.backgroundImage = `url(${image})`;
    next.style.opacity = "1";
    curr.style.opacity = "0";
    bgAActive = !bgAActive;
  }

  function showLabel(i: number) {
    if (i === lastLabel) return;
    lastLabel = i;
    const d = PAINTINGS[i];
    swapBg(d.image);
    gsap.to(labelEl, {
      opacity: 0, duration: 0.25,
      onComplete: () => {
        titleEl.textContent = d.title;
        dateEl.textContent = d.date;
        gsap.to(labelEl, { opacity: 1, duration: 0.5, delay: 0.05 });
      },
    });
  }

  function hideLabel() {
    if (lastLabel === -1) return;
    lastLabel = -1;
    gsap.to(labelEl, { opacity: 0, duration: 0.35 });
  }

  // Debounced resize — avoids thrashing on every pixel of resize
  let resizeTimer: ReturnType<typeof setTimeout>;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }, 100);
  });

  // Render loop
  let rafId: number | null = null;
  let isRunning = false;
  let camX = 0;

  function animate() {
    if (!isRunning) return;
    rafId = requestAnimationFrame(animate);

    tickInertia();

    const targetX = Math.min(scroll.progress / moveFraction, 1) * (PAINTINGS.length - 1) * SPACING_X;
    camX += (targetX - camX) * 0.12;
    camera.position.x = camX;
    camera.position.y = Math.sin(Date.now() * 0.0003) * 0.015;
    camera.lookAt(camX, 0, 0);

    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < meshes.length; i++) {
      const d = Math.abs(meshes[i].position.x - camX);
      if (d < nearestDist) { nearestDist = d; nearestIdx = i; }
    }

    for (let i = 0; i < spots.length; i++) {
      const dist = Math.abs(meshes[i].position.x - camX);
      const target = dist < VIEW_DIST * 2
        ? THREE.MathUtils.mapLinear(dist, 0, VIEW_DIST * 2, 10, 1)
        : 0;
      spots[i].intensity += (target - spots[i].intensity) * 0.08;
    }

    if (nearestDist < VIEW_DIST + 1) showLabel(nearestIdx);
    else hideLabel();

    renderer.render(scene, camera);
  }

  function startLoop() {
    if (isRunning) return;
    isRunning = true;
    animate();
  }

  function stopLoop() {
    isRunning = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Gallery UI + scroll state + bg parallax — all in one ScrollTrigger
  ScrollTrigger.create({
    trigger: "#gallery-scroll",
    start: "top top",
    end: "bottom bottom",
    onEnter: () => {
      galleryUi.style.opacity = "1";
      galleryUi.style.pointerEvents = "";
    },
    onLeave: () => {
      galleryUi.style.opacity = "0";
      galleryUi.style.pointerEvents = "none";
    },
    onEnterBack: () => {
      galleryUi.style.opacity = "1";
      galleryUi.style.pointerEvents = "";
    },
    onLeaveBack: () => {
      galleryUi.style.opacity = "0";
      galleryUi.style.pointerEvents = "none";
    },
    onUpdate: (self) => {
      scroll.progress = self.progress;
      counterEl.textContent = String(Math.round(self.progress * (total - 1)) + 1).padStart(2, "0");
      const parallax = self.progress * -60;
      bgA.style.transform = `translateX(${parallax}px)`;
      bgB.style.transform = `translateX(${parallax}px)`;
    },
  });

  // Pause/resume render loop based on gallery visibility in viewport
  ScrollTrigger.create({
    trigger: "#gallery-scroll",
    start: "top bottom",
    end: "bottom top",
    onEnter: startLoop,
    onEnterBack: startLoop,
    onLeave: stopLoop,
    onLeaveBack: stopLoop,
  });

  swapBg(PAINTINGS[0].image);
}
