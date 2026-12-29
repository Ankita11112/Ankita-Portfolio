import { useEffect, useRef } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Tilts its content in 3D towards the pointer and moves a highlight across it.
export function Tilt({ as: Tag = "div", className = "", children, ...rest }) {
  const ref = useRef(null);
  const move = (e) => {
    if (calm()) return;
    const el = ref.current;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 18}deg) rotateX(${-y * 18}deg) scale(1.03)`;
    el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
  };
  const leave = () => {
    ref.current.style.transform = "";
  };
  return (
    <Tag ref={ref} className={`tilt ${className}`} onPointerMove={move} onPointerLeave={leave} {...rest}>
      {children}
    </Tag>
  );
}

// A rotating 3D globe of skill names. Move the pointer over it to spin it.
export function SkillSphere({ items }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const tags = [...el.children];
    const radius = el.offsetWidth / 2 - 44;
    const dots = tags.map((_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / tags.length);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return [Math.sin(phi) * Math.cos(theta), Math.sin(phi) * Math.sin(theta), Math.cos(phi)];
    });
    let ax = 0.004;
    let ay = 0.006;
    let frame;
    let on = false;
    const move = (e) => {
      const box = el.getBoundingClientRect();
      ay = ((e.clientX - box.left) / box.width - 0.5) * 0.05;
      ax = -((e.clientY - box.top) / box.height - 0.5) * 0.05;
    };
    const draw = () => {
      dots.forEach((dot, i) => {
        const [x, y, z] = dot;
        const y1 = y * Math.cos(ax) - z * Math.sin(ax);
        const z1 = y * Math.sin(ax) + z * Math.cos(ax);
        const x2 = x * Math.cos(ay) + z1 * Math.sin(ay);
        const z2 = -x * Math.sin(ay) + z1 * Math.cos(ay);
        dot[0] = x2;
        dot[1] = y1;
        dot[2] = z2;
        const tag = tags[i];
        tag.style.transform = `translate(-50%, -50%) translate(${x2 * radius}px, ${y1 * radius}px) scale(${0.6 + (z2 + 1) * 0.3})`;
        tag.style.opacity = 0.25 + ((z2 + 1) / 2) * 0.75;
        tag.style.zIndex = Math.round((z2 + 1) * 50);
      });
      if (on) frame = requestAnimationFrame(draw);
    };
    draw();
    // The globe only turns while it is on screen.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      on = e.isIntersecting && !calm();
      if (on) frame = requestAnimationFrame(draw);
    });
    io.observe(el);
    el.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      el.removeEventListener("pointermove", move);
    };
  }, [items]);

  return (
    <div ref={ref} className="sphere" aria-hidden="true">
      {items.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}

// Thin bar at the top of the page that fills as you scroll.
export function ScrollProgress() {
  const ref = useRef(null);
  useEffect(() => {
    const update = () => {
      const page = document.documentElement;
      const done = page.scrollTop / (page.scrollHeight - page.clientHeight || 1);
      ref.current.style.transform = `scaleX(${done})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <div ref={ref} className="progress" aria-hidden="true" />;
}
