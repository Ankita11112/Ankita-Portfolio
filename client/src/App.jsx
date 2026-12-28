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

// Drives the 3D motion from scrolling and the pointer.
// Every [data-depth] block gets --p (1 below the screen centre, 0 at it, -1 above) and --a (its size),
// which the stylesheet turns into tilt, slide and fade. The hero poster reads --px and --py (pointer position).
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
      root.style.setProperty("--px", pointer.x.toFixed(3));
      root.style.setProperty("--py", pointer.y.toFixed(3));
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

// Project cards in a grid. Each card has a coloured cover with the project name.
function Grid({ items }) {
  return (
    <div className="grid">
      {items.map((p) => (
        <Tilt as="article" className="card project" data-depth key={p.title}>
          <div className="cover" style={{ "--h": (projects.indexOf(p) * 53 + 250) % 360 }} aria-hidden="true">
            <i /><i /><i />
            <span>{p.title}</span>
          </div>
          <span className="tag">{p.type}</span>
          <h3>{p.title}</h3>
          <p>{p.text}</p>
          <div className="tech">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
          {p.link ? <a className="more" href={p.link} target="_blank" rel="noreferrer">View code on GitHub</a> : <span className="more muted">Client project</span>}
        </Tilt>
      ))}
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

// A passport-size photo on an ID badge that hangs from a lanyard.
// It sways, leans towards the pointer and flips over when clicked.
function Badge() {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef(null);
  const facts = [
    ["Experience", `${stats[0].value}${stats[0].suffix} years`],
    ["Works with", "MERN · React Native · Wix Velo"],
    ["Degree", education.degree],
    ["Based in", profile.location],
  ];
  const lean = (x, y) => {
    const s = ref.current.style;
    s.setProperty("--ry", `${(x * 28).toFixed(1)}deg`);
    s.setProperty("--rx", `${(-y * 20).toFixed(1)}deg`);
    s.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
    s.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const move = (e) => {
    if (calm()) return;
    const box = ref.current.getBoundingClientRect();
    lean((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5);
  };
  return (
    <div className="badge-wrap" data-depth>
      <div className="swing">
        <i className="strap" aria-hidden="true" />
        <button
          type="button"
          ref={ref}
          className={flipped ? "badge flipped" : "badge"}
          onPointerMove={move}
          onPointerLeave={() => lean(0, 0)}
          onClick={() => setFlipped(!flipped)}
          aria-pressed={flipped}
          aria-label="Flip the ID badge"
        >
          <span className="side">
            <i className="slot" />
            <span className="photo"><img src={profile.avatar} alt="Passport-size photo of Ankita" width="420" height="540" /></span>
            <b>{profile.name}</b>
            <small>{profile.title}</small>
            <span className="place">{profile.location}</span>
          </span>
          <span className="side back">
            <i className="slot" />
            <b>{profile.name}</b>
            {facts.map(([label, value]) => <span className="fact" key={label}><small>{label}</small>{value}</span>)}
            <i className="bars" />
          </span>
        </button>
      </div>
      <p className="hint">{flipped ? "Click again to see the photo" : "Move over the badge, click to flip it"}</p>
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
  const [dark, setDark] = useState(false);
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
          <div className="poster">
            <h1 className="giant" aria-label={`${profile.name}, Full Stack Developer`}><span>Full Stack</span><span>Developer</span></h1>
            <img className="cutout" src={profile.cutout} alt="Portrait of Ankita" width="520" height="688" />
            <p className="giant line" aria-hidden="true"><span>Full Stack</span><span>Developer</span></p>
            {CHIPS.map((name, i) => <span className={`float c${i}`} key={name}>{name}</span>)}
            <span className="float years"><b>{stats[0].value}{stats[0].suffix}</b> years of experience</span>
          </div>
          <div className="hero-row">
            <div>
              <p className="eyebrow">Hello, I'm {profile.name}</p>
              <p className="typed" aria-label={profile.roles.join(", ")}>{typed}<span className="caret" /></p>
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
          <div className="about-wrap">
          <Badge />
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
          <Grid items={shown} />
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
