import { useEffect, useRef } from "react";
import { Group, PerspectiveCamera, Scene } from "three";
import { CSS3DObject, CSS3DRenderer, CSS3DSprite } from "three/addons/renderers/CSS3DRenderer.js";

const W = 70; // bar width and depth
const GAP = 46;
const MAX = 230; // height of the tallest bar
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const el = (cls, w, h, text) => {
  const d = document.createElement("div");
  d.className = cls;
  if (w) d.style.width = `${w}px`;
  if (h) d.style.height = `${h}px`;
  if (text) d.textContent = text;
  return d;
};

// One bar: four walls and a lid, each a DOM element placed in 3D by three.js.
function bar(height, hue) {
  const g = new Group();
  const wall = (rotY, x, z, shade) => {
    const o = new CSS3DObject(el(`bar-face ${shade}`, W, height));
    o.position.set(x, height / 2, z);
    o.rotation.y = rotY;
    g.add(o);
  };
  wall(0, 0, W / 2, "s1");
  wall(Math.PI, 0, -W / 2, "s3");
  wall(Math.PI / 2, W / 2, 0, "s2");
  wall(-Math.PI / 2, -W / 2, 0, "s2");
  const lid = new CSS3DObject(el("bar-face s0", W, W));
  lid.position.set(0, height, 0);
  lid.rotation.x = -Math.PI / 2;
  g.add(lid);
  g.children.forEach((o) => o.element.style.setProperty("--h", hue));
  return g;
}

// A 3D bar chart drawn with three.js (CSS3DRenderer, so it also works where WebGL is unavailable).
// Drag to turn it; it sways slowly on its own.
export default function Chart3D({ data, unit }) {
  const box = useRef(null);

  useEffect(() => {
    const host = box.current;
    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 1, 1, 5000);
    const renderer = new CSS3DRenderer();
    host.appendChild(renderer.domElement);

    const span = data.length * W + (data.length - 1) * GAP;
    const top = Math.max(...data.map((d) => d.value));
    const floor = new CSS3DObject(el("chart-floor", span + 220, 300));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const bars = data.map((d, i) => {
      const h = Math.max(14, (d.value / top) * MAX);
      const x = -span / 2 + W / 2 + i * (W + GAP);
      const g = bar(h, 255 + i * (150 / Math.max(1, data.length - 1)));
      g.position.x = x;
      g.scale.y = 0.001;
      scene.add(g);
      const value = new CSS3DSprite(el("bar-value", 0, 0, `${d.text ?? d.value}${unit}`));
      const name = new CSS3DSprite(el("bar-name", 0, 0, d.label));
      name.position.set(x, 16, W / 2 + 54);
      scene.add(value, name);
      return { g, h, x, value };
    });

    const size = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    size();
    window.addEventListener("resize", size);

    // Pointer drag turns the chart.
    let theta = -0.5, phi = 0.36, drag = null, idle = 0;
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, theta, phi }; host.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (!drag) return;
      theta = drag.theta - (e.clientX - drag.x) * 0.008;
      phi = Math.max(0.08, Math.min(1.1, drag.phi + (e.clientY - drag.y) * 0.006));
      idle = performance.now() + 2500;
    };
    const up = () => { drag = null; };
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);

    let start = null;
    let odd = false;
    const still = calm();
    let frame;
    const draw = (now) => {
      if (start === null) start = now;
      const t = now - start;
      // Once the bars have grown, the slow sway is drawn on every second frame.
      odd = !odd;
      if (odd && !drag && t > 2200) { frame = requestAnimationFrame(draw); return; }
      bars.forEach((b, i) => {
        const p = still ? 1 : Math.min(1, Math.max(0, (t - i * 140) / 900));
        const grow = 1 - Math.pow(1 - p, 3);
        b.g.scale.y = Math.max(0.001, grow);
        b.value.position.set(b.x, b.h * grow + 26, 0);
        b.value.element.style.opacity = p;
      });
      if (!drag && !still && now > idle) theta = -0.5 + Math.sin(t / 2600) * 0.45;
      const radius = Math.max(520, span + 250) * (host.clientWidth < 560 ? 1.5 : 1);
      camera.position.set(radius * Math.sin(theta) * Math.cos(phi), 110 + radius * Math.sin(phi), radius * Math.cos(theta) * Math.cos(phi));
      camera.lookAt(0, 105, 0);
      renderer.render(scene, camera);
      if (on) frame = requestAnimationFrame(draw);
    };
    // The chart only draws while it is on screen.
    let on = false;
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      on = e.isIntersecting;
      if (on) frame = requestAnimationFrame(draw);
    });
    io.observe(host);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("resize", size);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      host.removeChild(renderer.domElement);
    };
  }, [data, unit]);

  return <div className="chart3d" ref={box} role="img" aria-label={data.map((d) => `${d.label}: ${d.text ?? d.value}${unit}`).join(", ")} />;
}
