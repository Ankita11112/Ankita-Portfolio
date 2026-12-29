import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { profile, stats, skills, experience, projects, education, growth } from "./data.js";
import { ScrollProgress, SkillSphere, Tilt } from "./fx.jsx";

// three.js is only loaded when the chart is needed.
const Chart3D = lazy(() => import("./Chart3D.jsx"));

const API = import.meta.env.VITE_API_URL || "";
const NAV = ["about", "skills", "progress", "experience", "projects", "contact"];
const ALL_SKILLS = Object.values(skills).flat();
const CHIPS = ["React", "Node.js", "MongoDB", "React Native", "Wix Velo"];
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

// Each [data-depth] block tilts up into place once, when it first comes on screen.
// Sections that are off screen get their CSS animations paused, so the page stays light.
function useReveal() {
  useEffect(() => {
    const blocks = document.querySelectorAll("[data-depth]");
    if (calm()) { blocks.forEach((el) => el.classList.add("in")); return; }
    const show = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      show.unobserve(e.target);
    }), { rootMargin: "0px 0px -8% 0px" });
    blocks.forEach((el) => show.observe(el));
    const live = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)));
    document.querySelectorAll("main > section").forEach((el) => live.observe(el));
    return () => { show.disconnect(); live.disconnect(); };
  }, []);
}

// The role line under the photo. It is its own component so typing does not redraw the whole page.
function Typed({ words }) {
  const text = useTyping(words);
  return (
    <p className="typed" aria-label={words.join(", ")}>
      {words.map((w) => <span className="typed-size" key={w} aria-hidden="true">{w}</span>)}{text}<span className="caret" />
    </p>
  );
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

// A small drawing of a screen for each kind of project, used as the picture on its card.
const KIND = { "Full Stack": "dash", "Client Project": "site", Frontend: "page", Mobile: "phone" };
const HUES = [250, 172, 14, 212, 280, 150, 32, 198, 330, 262, 186, 20, 228, 160];
function Mock({ kind }) {
  if (kind === "phone") return <div className="mock phone"><div><i /><b /><b /><b /></div><div><i /><b /><b /><b /></div></div>;
  if (kind === "dash") return <div className="mock dash"><aside><b /><b /><b /><b /></aside><div><div className="tiles"><i /><i /><i /></div><div className="bars"><u /><u /><u /><u /><u /><u /></div></div></div>;
  if (kind === "page") return <div className="mock page"><b /><em /><div className="tiles"><i /><i /><i /><i /></div></div>;
  return <div className="mock site"><div className="lines"><b /><b /><em /></div><i /><div className="tiles"><i /><i /><i /></div></div>;
}

// Projects as a 3D cover flow: the chosen card faces you and its neighbours lean away on both sides.
// Use the arrows, the arrow keys, a swipe, or click a side card. It moves on by itself while it is on screen, until you touch it.
function Flow({ items }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(!calm());
  const [seen, setSeen] = useState(false);
  const wrap = useRef(null);
  const drag = useRef({ x: null, moved: false });
  const n = items.length;
  const go = (i) => setAt(((i % n) + n) % n);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !seen || n < 2) return;
    const timer = setInterval(() => setAt((i) => (i + 1) % n), 4000);
    return () => clearInterval(timer);
  }, [auto, seen, n]);

  const keys = (e) => {
    if (e.key === "ArrowRight") go(at + 1);
    if (e.key === "ArrowLeft") go(at - 1);
  };
  const up = (e) => {
    const from = drag.current.x;
    drag.current.x = null;
    if (from === null || Math.abs(e.clientX - from) < 40) return;
    drag.current.moved = true;
    go(at + (e.clientX < from ? 1 : -1));
  };
  const pick = (i) => {
    if (drag.current.moved) { drag.current.moved = false; return; }
    if (i !== at) go(i);
  };

  return (
    <div className="flow-wrap" ref={wrap} onPointerEnter={() => setAuto(false)} onFocus={() => setAuto(false)}>
      <div className="flow" tabIndex={0} role="group" aria-label="Projects. Use the left and right arrow keys." onKeyDown={keys}
        onPointerDown={(e) => { drag.current = { x: e.clientX, moved: false }; }} onPointerUp={up}>
        {items.map((p, i) => {
          let d = i - at;
          if (n > 4 && d > n / 2) d -= n;
          if (n > 4 && d < -n / 2) d += n;
          const far = Math.abs(d);
          if (far > 3) return null; // only the cards near the middle are drawn
          const no = projects.indexOf(p);
          return (
            <article
              key={p.title}
              className={d === 0 ? "project active" : "project"}
              aria-hidden={d !== 0}
              style={{ transform: `translateX(${Math.sign(d) * (far ? 62 + (far - 1) * 34 : 0)}%) translateZ(${-far * 140}px) rotateY(${d === 0 ? 0 : d < 0 ? 42 : -42}deg)`, zIndex: 50 - far, opacity: far > 2 ? 0 : 1, pointerEvents: far > 2 ? "none" : "auto" }}
              onClick={() => pick(i)}
            >
              <div className="shot" style={{ "--h": HUES[no % HUES.length] }} aria-hidden="true">
                <div className="shot-bar"><i /><i /><i /><b>{p.title}</b></div>
                <Mock kind={KIND[p.type]} />
              </div>
              <div className="meta"><span className="tag">{p.type}</span><span className="no">{String(no + 1).padStart(2, "0")}</span></div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <div className="tech">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
              <div className="foot">
                {p.link
                  ? <a className="more" href={p.link} target="_blank" rel="noreferrer" tabIndex={d === 0 ? 0 : -1}>View code on GitHub <span aria-hidden="true">&rarr;</span></a>
                  : <span className="more muted">Client work, code is private</span>}
              </div>
            </article>
          );
        })}
      </div>
      {n > 1 && (
        <div className="flow-nav">
          <button onClick={() => go(at - 1)} aria-label="Previous project">&larr;</button>
          <span>{at + 1} / {n}</span>
          <button onClick={() => go(at + 1)} aria-label="Next project">&rarr;</button>
        </div>
      )}
    </div>
  );
}

// Progress in numbers. Each set of numbers is shown as a 3D bar chart (three.js).
function Progress() {
  const sets = useMemo(() => {
    const count = (list) => Object.entries(list.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    return [
      { key: "Experience", hint: "Total years worked, at the end of each year", unit: " yrs", data: growth.map((g) => ({ label: g.year, value: g.months, text: (g.months / 12).toFixed(1) })) },
      { key: "Tech I use most", hint: "How many projects on this page use each one", unit: "", data: count(projects.flatMap((p) => p.tech)).slice(0, 6).map(([label, value]) => ({ label, value })) },
      { key: "Project types", hint: "Projects on this page, by type", unit: "", data: count(projects.map((p) => p.type)).map(([label, value]) => ({ label, value })) },
    ];
  }, []);
  const [tab, setTab] = useState(0);
  const set = sets[tab];
  return (
    <div className="progress-wrap">
      <div className="card chart-card" data-depth>
        <Suspense fallback={<div className="chart3d" />}>
          <Chart3D data={set.data} unit={set.unit} key={set.key} />
        </Suspense>
      </div>
      <div className="chart-side" data-depth>
        <div className="tabs" role="tablist" aria-label="Choose a chart">
          {sets.map((s, i) => (
            <button key={s.key} role="tab" aria-selected={i === tab} className={i === tab ? "tab on" : "tab"} onClick={() => setTab(i)}>
              <b>{s.key}</b><small>{s.hint}</small>
            </button>
          ))}
        </div>
        <p className="chart-note">Drag the chart to turn it.</p>
      </div>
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
  const poster = useRef(null);
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("");
  const [filter, setFilter] = useState("All");
  const types = ["All", ...new Set(projects.map((p) => p.type))];
  const shown = projects.filter((p) => filter === "All" || p.type === filter);
  useReveal();

  // The hero leans a little towards the pointer. Only the poster is touched, not the whole page.
  const lean = (e) => {
    if (calm()) return;
    poster.current.style.setProperty("--px", (e.clientX / window.innerWidth - 0.5).toFixed(3));
    poster.current.style.setProperty("--py", (e.clientY / window.innerHeight - 0.5).toFixed(3));
  };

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
      <div className="backdrop" aria-hidden="true" />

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
          <div className="poster" ref={poster} onPointerMove={lean}>
            <h1 className="giant" aria-label={`${profile.name}, Full Stack Developer`}><span>Full Stack</span><span>Developer</span></h1>
            <div className="portrait"><img className="cutout" src={profile.cutout} alt="Portrait of Ankita" width="440" height="644" /></div>
            {CHIPS.map((name, i) => <span className={`float c${i}`} key={name}>{name}</span>)}
            <span className="float years"><b>{stats[0].value}{stats[0].suffix}</b> years of experience</span>
          </div>
          <div className="hero-row">
            <div>
              <p className="eyebrow">Hello, I'm {profile.name}</p>
              <Typed words={profile.roles} />
            </div>
            <p className="lead">{profile.intro}</p>
            <div className="hero-cta">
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

        <section id="progress">
          <Head no="03">Progress</Head>
          <Progress />
        </section>

        <section id="experience">
          <Head no="04">Experience</Head>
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
          <Head no="05">Projects</Head>
          <div className="chips" data-depth>
            {types.map((t) => <button key={t} className={filter === t ? "chip on" : "chip"} aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}
          </div>
          <Flow items={shown} key={filter} />
        </section>

        <section id="contact">
          <Head no="06">Contact</Head>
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
