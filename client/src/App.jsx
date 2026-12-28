import { useEffect, useRef, useState } from "react";
import { profile, stats, skills, experience, projects, education } from "./data.js";
import { ScrollProgress, SkillSphere, Tilt } from "./fx.jsx";

const API = import.meta.env.VITE_API_URL || "";
const NAV = ["about", "skills", "experience", "projects", "contact"];
const ALL_SKILLS = Object.values(skills).flat();
const FACES = ["React", "Node.js", "MongoDB", "React Native", "Wix Velo"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Types and deletes each role in turn.
function useTyping(words) {
  const [text, setText] = useState("");
  useEffect(() => {
    let w = 0, i = 0, del = false, timer;
    const tick = () => {
      const word = words[w];
      i += del ? -1 : 1;
      setText(word.slice(0, i));
      let wait = del ? 40 : 85;
      if (!del && i === word.length) { del = true; wait = 1400; }
      else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 300; }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [words]);
  return text;
}

// Drives the 3D motion from scrolling and the pointer.
// Every [data-depth] block gets --p (1 below the screen centre, 0 at it, -1 above) and --a (its size),
// which the stylesheet turns into tilt, slide and fade. The hero cube reads --spin and --lean.
function useDepth() {
  useEffect(() => {
    if (calm()) return;
    const root = document.documentElement;
    const pointer = { x: 0, y: 0 };
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const mid = vh / 2;
      root.style.setProperty("--scroll", window.scrollY.toFixed(0));
      root.style.setProperty("--spin", `${(window.scrollY * 0.3 + pointer.x * 50).toFixed(1)}deg`);
      root.style.setProperty("--lean", `${(-14 - pointer.y * 26).toFixed(1)}deg`);
      document.querySelectorAll("[data-depth]").forEach((el) => {
        const box = el.getBoundingClientRect();
        const gap = mid < box.top ? box.top - mid : mid > box.bottom ? box.bottom - mid : 0;
        const p = Math.max(-1, Math.min(1, gap / (vh * 0.55)));
        el.style.setProperty("--p", p.toFixed(3));
        el.style.setProperty("--a", Math.abs(p).toFixed(3));
      });
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onPointer = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
      request();
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    window.addEventListener("pointermove", onPointer);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);
}

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t) => {
        const p = Math.min((t - start) / 900, 1);
        setN(Math.round(value * p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [value]);
  return <span ref={ref}>{n}{suffix}</span>;
}

const Head = ({ no, children }) => (
  <header className="head" data-depth><span>{no}</span><h2>{children}</h2></header>
);

// Projects arranged on a 3D ring that turns to bring one card to the front.
function Ring({ items }) {
  const [turn, setTurn] = useState(0);
  const n = items.length;
  const step = 360 / n;
  const radius = n > 2 ? Math.round(165 / Math.tan(Math.PI / n)) + 30 : n === 2 ? 190 : 0;
  const front = ((turn % n) + n) % n;
  const go = (i) => {
    let d = (((i - turn) % n) + n) % n;
    if (d > n / 2) d -= n;
    setTurn(turn + d);
  };
  return (
    <div className="ring-wrap" data-depth>
      <div className="ring" style={{ transform: `translateZ(${-radius}px) rotateY(${-turn * step}deg)` }}>
        {items.map((p, i) => (
          <article
            className={i === front ? "card project active" : "card project"}
            style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
            onClick={() => go(i)}
            key={p.title}
          >
            <span className="tag">{p.type}</span>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            <div className="tech">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
            {p.link ? <a className="more" href={p.link} target="_blank" rel="noreferrer">View code on GitHub</a> : <span className="more muted">Client project</span>}
          </article>
        ))}
      </div>
      {n > 1 && (
        <div className="ring-nav">
          <button onClick={() => setTurn(turn - 1)} aria-label="Previous project">&larr;</button>
          <span>{front + 1} / {n}</span>
          <button onClick={() => setTurn(turn + 1)} aria-label="Next project">&rarr;</button>
        </div>
      )}
    </div>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState({ type: "", text: "" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!API) {
      // No backend configured: open the visitor's email app with the message filled in.
      const body = encodeURIComponent(`${form.message}\n\nFrom: ${form.name} (${form.email})`);
      window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent("Portfolio enquiry from " + form.name)}&body=${body}`;
      setStatus({ type: "ok", text: "Your email app should open with the message ready to send." });
      return;
    }
    setStatus({ type: "", text: "Sending..." });
    try {
      const res = await fetch(`${API}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setForm({ name: "", email: "", message: "" });
      setStatus({ type: "ok", text: "Thanks! Your message has been sent." });
    } catch (err) {
      setStatus({ type: "err", text: err.message });
    }
  };

  return (
    <form className="card form" onSubmit={submit} data-depth>
      <label>Name<input name="name" value={form.name} onChange={change} required maxLength={100} /></label>
      <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
      <label>Message<textarea name="message" rows="5" value={form.message} onChange={change} required maxLength={2000} /></label>
      <button className="btn primary" type="submit">Send message</button>
      {status.text && <p className={`status ${status.type}`} role="status">{status.text}</p>}
    </form>
  );
}

export default function App() {
  const typed = useTyping(profile.roles);
  const [dark, setDark] = useState(true);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("");
  const [filter, setFilter] = useState("All");
  const types = ["All", ...new Set(projects.map((p) => p.type))];
  const shown = projects.filter((p) => filter === "All" || p.type === filter);
  useDepth();

  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);

  // Highlights the nav link of the section currently on screen.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach((id) => io.observe(document.getElementById(id)));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <ScrollProgress />
      <div className="backdrop" aria-hidden="true">
        <i className="blob b1" /><i className="blob b2" /><i className="blob b3" />
        {["k1", "k2", "k3", "k4", "k5"].map((k) => <div className={`bit ${k}`} key={k}><i /><i /><i /><i /><i /><i /></div>)}
        <i className="spot" />
      </div>

      <header className="nav">
        <a className="logo" href="#top">Ankita<span>.</span></a>
        <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
          {NAV.map((id) => <a key={id} href={`#${id}`} className={active === id ? "active" : ""}>{id}</a>)}
        </nav>
        <div className="nav-actions">
          <button className="icon" onClick={() => setDark(!dark)} aria-label="Toggle light and dark theme">{dark ? "Light" : "Dark"}</button>
          <button className="icon burger" onClick={() => setMenu(!menu)} aria-label="Toggle menu" aria-expanded={menu}>Menu</button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-text">
            <p className="eyebrow">Hello, I'm</p>
            <h1 className="glow">{profile.name}</h1>
            <p className="typed" aria-label={profile.roles.join(", ")}>{typed}<span className="caret" /></p>
            <p className="lead">{profile.intro}</p>
            <div className="actions">
              <a className="btn primary" href="#projects">View my work</a>
              <a className="btn" href={profile.resume}>Download resume</a>
            </div>
            <div className="links">
              <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a href={`mailto:${profile.email}`}>Email</a>
            </div>
          </div>
          <div className="stage">
            <i className="orbit o1" /><i className="orbit o2" /><i className="orbit o3" />
            <div className="lean">
              <div className="cube">
                <div className="face front"><img src={profile.avatar} alt="Portrait of Ankita" /></div>
                {FACES.map((name, i) => <div className={`face f${i}`} key={name} aria-hidden="true"><span>{name}</span></div>)}
              </div>
            </div>
          </div>
          <a className="scroll-hint" href="#about">Scroll to explore</a>
        </section>

        <section id="about">
          <Head no="01">About</Head>
          <div className="bento">
            <Tilt className="card wide" data-depth>
              <p className="lead">
                Full stack web and mobile developer based in {profile.location}. I have worked across the MERN stack, React Native and
                Wix Velo, building job portals, e-learning platforms, e-commerce stores and client websites end to end.
              </p>
              <p className="edu"><b>{education.degree}</b><br />{education.school} · {education.period} · {education.score}</p>
            </Tilt>
            {stats.map((s) => (
              <Tilt className="card stat" data-depth key={s.label}><strong><Counter value={s.value} suffix={s.suffix} /></strong><span>{s.label}</span></Tilt>
            ))}
          </div>
        </section>

        <section id="skills">
          <Head no="02">Skills</Head>
          <div className="skills-wrap">
            <div data-depth><SkillSphere items={ALL_SKILLS} /></div>
            <div className="groups">
              {Object.entries(skills).map(([group, list]) => (
                <Tilt className="card group" data-depth key={group}><h3>{group}</h3><p>{list.join(" · ")}</p></Tilt>
              ))}
            </div>
          </div>
          <div className="marquee" aria-hidden="true"><div>{[...ALL_SKILLS, ...ALL_SKILLS].map((s, i) => <span key={i}>{s}</span>)}</div></div>
        </section>

        <section id="experience">
          <Head no="03">Experience</Head>
          <ol className="zig">
            {experience.map((job) => (
              <li className="card" data-depth key={job.company}>
                <span className="period">{job.period}</span>
                <h3>{job.role}</h3>
                <p className="company">{job.company}</p>
                <ul>{job.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects">
          <Head no="04">Projects</Head>
          <div className="chips" data-depth>
            {types.map((t) => <button key={t} className={filter === t ? "chip on" : "chip"} aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}
          </div>
          <Ring items={shown} key={filter} />
        </section>

        <section id="contact">
          <Head no="05">Contact</Head>
          <div className="contact">
            <div data-depth>
              <p className="lead">Have a role or a project in mind? Send me a message and I'll get back to you.</p>
              <p><a href={`mailto:${profile.email}`}>{profile.email}</a></p>
              <p>{profile.location}</p>
            </div>
            <Contact />
          </div>
        </section>
      </main>

      <footer>Built with React, Node.js, Express and MongoDB · © {new Date().getFullYear()} Ankita</footer>
    </>
  );
}
