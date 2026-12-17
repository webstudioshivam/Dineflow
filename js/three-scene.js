/* Lightweight procedural coffee-bean ambience for the CaffCrew landing hero.
   Uses Three.js only as a decorative layer; the page remains fully usable without WebGL. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

(function () {
  'use strict';
  const stage = document.querySelector('.hero .stage');
  if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'low-power'
    });
  } catch (err) {
    return; // graceful fallback: existing CSS visuals remain.
  }

  const canvas = renderer.domElement;
  canvas.className = 'cc-3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const key = new THREE.DirectionalLight(0xffd7a6, 2.1);
  key.position.set(-3, 5, 7);
  scene.add(key);

  const beans = [];
  const geometry = new THREE.SphereGeometry(0.42, 16, 12);
  const material = new THREE.MeshStandardMaterial({
    color: 0x8a4b25,
    roughness: 0.58,
    metalness: 0.02
  });

  const count = window.matchMedia('(max-width: 760px)').matches ? 5 : 9;
  for (let i = 0; i < count; i++) {
    const bean = new THREE.Mesh(geometry, material.clone());
    bean.scale.set(0.72, 1.0, 0.43);
    bean.position.set(
      (Math.random() - 0.5) * 8.2,
      (Math.random() - 0.5) * 5.8,
      (Math.random() - 0.5) * 1.8
    );
    bean.rotation.set(Math.random() * 1.5, Math.random() * 2, Math.random() * 3);
    bean.userData = {
      baseY: bean.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.45,
      spin: (Math.random() - 0.5) * 0.22
    };
    scene.add(bean);
    beans.push(bean);
  }

  const clock = new THREE.Clock();
  let raf = 0;
  let visible = true;
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible && !raf) animate();
  }, { threshold: 0.01 });
  observer.observe(stage);

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function animate() {
    if (!visible) { raf = 0; return; }
    raf = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    beans.forEach((bean) => {
      const d = bean.userData;
      bean.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.18;
      bean.rotation.z += d.spin * 0.004;
    });
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  animate();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (visible && !raf) {
      animate();
    }
  });
})();
