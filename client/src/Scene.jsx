import { useEffect, useRef } from "react";
import * as THREE from "three";

// Interactive 3D hero: a star field and floating wireframe shapes that follow the pointer.
export default function Scene({ dark }) {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      // No WebGL on this device: show the CSS 3D version instead of failing.
      el.classList.add("no-webgl");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 9;
    const warm = dark ? 0xffb454 : 0xc2410c;
    const cool = dark ? 0x7c9cff : 0x3b5bdb;

    const points = new Float32Array(1200 * 3);
    for (let i = 0; i < points.length; i++) points[i] = (Math.random() - 0.5) * 34;
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(points, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: cool, size: 0.06, transparent: true, opacity: dark ? 0.9 : 0.55 })
    );
    scene.add(stars);

    const wire = (geometry, color, opacity) =>
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity }));
    // The halo is placed behind the portrait; the other shapes drift around the hero.
    const halo = wire(new THREE.IcosahedronGeometry(2.5, 1), warm, 0.5);
    const shapes = [
      [wire(new THREE.TorusKnotGeometry(0.5, 0.16, 100, 12), cool, 0.6), -0.3, 0.84, -1],
      [wire(new THREE.OctahedronGeometry(0.8), warm, 0.6), -0.62, -0.72, 1],
      [wire(new THREE.TorusGeometry(0.85, 0.28, 12, 44), cool, 0.5), 0.9, -0.74, -3],
      [wire(new THREE.DodecahedronGeometry(0.6), warm, 0.5), 0.02, -0.84, -2],
    ];
    scene.add(halo, ...shapes.map((s) => s[0]));

    const pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const layout = () => {
      const { width, height } = el.getBoundingClientRect();
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const halfW = halfH * camera.aspect;
      shapes.forEach(([mesh, x, y, z]) => mesh.position.set(x * halfW, y * halfH, z));
      // Centre the halo on the portrait photo.
      const photo = document.querySelector(".portrait");
      halo.visible = Boolean(photo) && width > 760;
      if (halo.visible) {
        const box = el.getBoundingClientRect();
        const p = photo.getBoundingClientRect();
        const cx = (p.left + p.width / 2 - box.left) / width;
        const cy = (p.top + p.height / 2 - box.top) / height;
        halo.position.set((cx * 2 - 1) * halfW, -(cy * 2 - 1) * halfH, 0);
        halo.scale.setScalar((p.width / height) * halfH * 0.62);
      }
    };

    let frame;
    const clock = new THREE.Clock();
    const render = () => {
      const t = clock.getElapsedTime();
      halo.rotation.set(t * 0.12, t * 0.18, 0);
      shapes.forEach(([mesh], i) => {
        mesh.rotation.x = t * (0.2 + i * 0.07);
        mesh.rotation.y = t * (0.26 - i * 0.04);
        mesh.position.y += Math.sin(t * 0.8 + i * 2) * 0.0025;
      });
      stars.rotation.y = t * 0.02 + pointer.x * 0.12;
      stars.rotation.x = pointer.y * 0.08;
      camera.position.x += (pointer.x * 0.9 - camera.position.x) * 0.05;
      camera.position.y += (-pointer.y * 0.6 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (!still) frame = requestAnimationFrame(render);
    };

    layout();
    render();
    window.addEventListener("resize", layout);
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", layout);
      window.removeEventListener("pointermove", onMove);
      scene.traverse((obj) => {
        obj.geometry?.dispose();
        obj.material?.dispose();
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [dark]);

  return (
    <div ref={mount} className="scene" aria-hidden="true">
      <div className="css3d">
        {["c1", "c2", "c3", "c4"].map((name) => (
          <div className={`cube ${name}`} key={name}><i /><i /><i /><i /><i /><i /></div>
        ))}
      </div>
    </div>
  );
}
