import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ScrollProgress, SkillSphere, Tilt } from "./fx.jsx";
import { profile, stats, skills, experience, projects, education } from "./data.js";

const API = import.meta.env.VITE_API_URL || "";
// The 3D scene is loaded separately so the page text appears straight away.
const Scene = lazy(() => import("./Scene.jsx"));
const ALL_SKILLS = Object.values(skills).flat();
const NAV = ["about", "skills", "experience", "projects", "contact"];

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

// Fades a section in the first time it scrolls into view.
function Reveal({ as: Tag = "div", className = "", children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${shown ? "in" : ""} ${className}`} {...rest}>{children}</Tag>;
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
    <form className="card form" onSubmit={submit}>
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
  const [tab, setTab] = useState(Object.keys(skills)[0]);
  const [filter, setFilter] = useState("All");
  const types = ["All", ...new Set(projects.map((p) => p.type))];
  const shown = projects.filter((p) => filter === "All" || p.type === filter);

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
          <Suspense fallback={null}><Scene dark={dark} /></Suspense>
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
          <Tilt className="portrait-wrap"><div className="portrait"><img src={profile.avatar} alt="Portrait of Ankita" width="320" height="320" /></div></Tilt>
        </section>

        <Reveal as="section" id="about">
          <h2>About</h2>
          <p className="lead">
            Full stack web and mobile developer based in {profile.location}. I have worked across the MERN stack, React Native and
            Wix Velo, building job portals, e-learning platforms, e-commerce stores and client websites end to end.
          </p>
          <div className="stats">
            {stats.map((s) => <Tilt className="card stat" key={s.label}><strong><Counter value={s.value} suffix={s.suffix} /></strong><span>{s.label}</span></Tilt>)}
          </div>
          <p className="edu"><b>{education.degree}</b> · {education.school} · {education.period} · {education.score}</p>
        </Reveal>

        <Reveal as="section" id="skills">
          <h2>Skills</h2>
          <div className="skills-wrap">
          <div>
          <div className="chips" role="tablist">
            {Object.keys(skills).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "chip on" : "chip"} onClick={() => setTab(k)}>{k}</button>)}
          </div>
          <div className="skill-grid" key={tab}>
            {skills[tab].map((s, i) => <span className="skill" style={{ animationDelay: `${i * 50}ms` }} key={s}>{s}</span>)}
          </div>
          </div>
          <SkillSphere items={ALL_SKILLS} />
          </div>
        </Reveal>

        <Reveal as="section" id="experience">
          <h2>Experience</h2>
          <ol className="timeline">
            {experience.map((job) => (
              <li key={job.company}>
                <span className="period">{job.period}</span>
                <h3>{job.role}</h3>
                <p className="company">{job.company}</p>
                <ul>{job.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal as="section" id="projects">
          <h2>Projects</h2>
          <div className="chips">
            {types.map((t) => <button key={t} className={filter === t ? "chip on" : "chip"} aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}
          </div>
          <div className="grid" key={filter}>
            {shown.map((p, i) => (
              <Tilt as="article" className="card project" style={{ animationDelay: `${i * 60}ms` }} key={p.title}>
                <span className="tag">{p.type}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <div className="tech">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
                {p.link ? <a className="more" href={p.link} target="_blank" rel="noreferrer">View code on GitHub</a> : <span className="more muted">Client project</span>}
              </Tilt>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" id="contact">
          <h2>Contact</h2>
          <div className="contact">
            <div>
              <p className="lead">Have a role or a project in mind? Send me a message and I'll get back to you.</p>
              <p><a href={`mailto:${profile.email}`}>{profile.email}</a></p>
              <p>{profile.location}</p>
            </div>
            <Contact />
          </div>
        </Reveal>
      </main>

      <footer>Built with React, Node.js, Express and MongoDB · © {new Date().getFullYear()} Ankita</footer>
    </>
  );
}
