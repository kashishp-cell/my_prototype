import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "my-prototype-workspace-v2";
const LEGACY_STORAGE_KEY = "my-prototype-workspace-v1";
const SAMPLE_PROJECT_IDS = new Set(["solar-scout", "quiet-corner", "water-watch"]);
const engines = [
  { id: "idea", number: "01", name: "Idea intelligence", short: "Give your idea a shape", icon: "✳", color: "lavender", description: "Turn a spark of imagination into a clear, organised starting point." },
  { id: "research", number: "02", name: "Research workforce", short: "Understand what’s possible", icon: "⌕", color: "blue", description: "Explore approaches, uncover knowledge gaps and assess feasibility." },
  { id: "design", number: "03", name: "Design studio", short: "Plan how it could work", icon: "◈", color: "orange", description: "Map your concept into components, screens and a practical plan." },
  { id: "build", number: "04", name: "Build workforce", short: "Make a first version", icon: "⌘", color: "green", description: "Break the build into approachable steps and create a useful first draft." },
  { id: "evolution", number: "05", name: "Evolution engine", short: "Learn and improve", icon: "↗", color: "pink", description: "Reflect on tests, track progress and choose what to improve next." },
];
const workers = [
  ["Researcher", "Designed to help explore questions and identify knowledge gaps.", "⌕", "blue"],
  ["Analyst", "Designed to organise assumptions, evidence and open questions.", "⌁", "lavender"],
  ["Designer", "Designed to map concepts, components and user journeys.", "◈", "orange"],
  ["Developer", "Designed to assist with code and prototype planning.", "⌘", "green"],
  ["Fact checker", "Designed to flag claims that need independent verification.", "✓", "pink"],
  ["Documentation assistant", "Designed to organise notes, decisions and plans.", "▤", "sand"],
];
function readWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!saved) return { projects: [], ideas: [], activity: [] };
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.ideas)) throw new Error("Saved workspace has an invalid format.");
    const workspace = {
      ...parsed,
      projects: parsed.projects.filter((project) => !SAMPLE_PROJECT_IDS.has(project.id)),
      ideas: parsed.ideas.filter((idea) => idea !== "A shared tool library for school clubs"),
      activity: (parsed.activity || []).filter((entry) => !/welcome to your workspace|solar scout|quiet corner|water watch/i.test(entry)),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return workspace;
  } catch (error) {
    console.error("Could not load saved workspace:", error);
    return { projects: [], ideas: [], activity: ["Saved data could not be loaded. Create a new project to continue."] };
  }
}

function Icon({ children, className = "" }) {
  return <span aria-hidden="true" className={`icon ${className}`}>{children}</span>;
}

function App() {
  const [workspace, setWorkspace] = useState(readWorkspace);
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || "home");
  const [theme, setTheme] = useState(() => localStorage.getItem("my-prototype-theme") || "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All projects");
  const [modal, setModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [prefillIdea, setPrefillIdea] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace)); }
    catch (error) { console.error("Could not save workspace:", error); setNotice("Your browser could not save this update. Check available storage."); }
  }, [workspace]);
  useEffect(() => {
    const onHash = () => { setRoute(window.location.hash.slice(1) || "home"); setMenuOpen(false); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const onPrefill = (event) => setPrefillIdea(event.detail);
    window.addEventListener("prototype-prefill", onPrefill);
    return () => window.removeEventListener("prototype-prefill", onPrefill);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("my-prototype-theme", theme); } catch (error) { console.error("Could not save theme:", error); }
  }, [theme]);
  useEffect(() => {
    if (notice) { const timer = window.setTimeout(() => setNotice(""), 4200); return () => window.clearTimeout(timer); }
  }, [notice]);

  const go = (to) => { window.location.hash = to; setMenuOpen(false); };
  const record = (text) => setWorkspace((prev) => ({ ...prev, activity: [text, ...(prev.activity || [])].slice(0, 12) }));
  const createProject = (project) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
      ideas: project.saveIdea ? [project.idea, ...prev.ideas] : prev.ideas,
    }));
    record(`Created ${project.name}`);
    setModal(false);
    setPrefillIdea("");
    setSelectedProject(project.id);
    go(`project/${project.id}`);
  };
  const openProject = (id) => { setSelectedProject(id); go(`project/${id}`); };
  const active = route.startsWith("project/") ? workspace.projects.find((item) => item.id === route.slice(8)) : workspace.projects.find((item) => item.id === selectedProject);
  const projects = useMemo(() => workspace.projects.filter((project) => {
    const matchesSearch = `${project.name} ${project.description} ${project.stage}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All projects" || project.stage === filter;
    return matchesSearch && matchesFilter;
  }), [workspace.projects, search, filter]);
  const updateProject = (id, patch, activity) => {
    setWorkspace((prev) => ({ ...prev, projects: prev.projects.map((p) => p.id === id ? { ...p, ...patch, updated: "Just now" } : p), activity: activity ? [activity, ...(prev.activity || [])].slice(0, 12) : prev.activity }));
  };

  return <div className="app-shell">
    {route !== "home" && <Sidebar route={route} go={go} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />}
    <main className={route === "home" ? "main-content marketing-main" : "main-content"}>
      {route !== "home" && <Topbar route={route} go={go} onCreate={() => setModal(true)} theme={theme} toggleTheme={() => setTheme(theme === "light" ? "dark" : "light")} />}
      {route === "home" && <Home go={go} onCreate={() => setModal(true)} theme={theme} toggleTheme={() => setTheme(theme === "light" ? "dark" : "light")} />}
      {route === "dashboard" && <Dashboard projects={projects} workspace={workspace} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} openProject={openProject} onCreate={() => setModal(true)} go={go} />}
      {route === "workforce" && <Workforce go={go} />}
      {route === "pricing" && <Pricing onCreate={() => setModal(true)} />}
      {route === "safety" && <Safety />}
      {route.startsWith("engine/") && <EnginePage engineId={route.slice(7)} workspace={workspace} setWorkspace={setWorkspace} go={go} />}
      {route.startsWith("project/") && active && <ProjectPage project={active} updateProject={updateProject} go={go} />}
      {route.startsWith("project/") && !active && <NotFound go={go} />}
      {notice && <div className="toast" role="status">{notice}</div>}
    </main>
    {modal && <CreateProjectModal initialIdea={prefillIdea} onClose={() => { setModal(false); setPrefillIdea(""); }} onCreate={createProject} />}
  </div>;
}

function Sidebar({ route, go, menuOpen, setMenuOpen }) {
  const currentEngine = route.startsWith("engine/") ? route.slice(7) : "";
  const items = [["dashboard", "◫", "Overview"], ["workforce", "✳", "My AI workforce"], ["pricing", "◇", "Plans"]];
  return <>
    <button className="mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? "×" : "☰"}</button>
    <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
      <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); go("dashboard"); }}><span className="brand-mark">m<span>.</span></span><span className="brand-name">my_prototype<small>INVENTION WORKSPACE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {items.map(([id, icon, label]) => <button key={id} className={`nav-item ${route === id ? "selected" : ""}`} onClick={() => go(id)}><Icon>{icon}</Icon>{label}</button>)}
      </nav>
      <div className="side-label engine-label">YOUR ENGINES</div>
      <nav className="side-nav" aria-label="Creation engines">{engines.map((engine) => <button key={engine.id} className={`nav-item ${currentEngine === engine.id ? "selected" : ""}`} onClick={() => go(`engine/${engine.id}`)}><span className={`engine-mini ${engine.color}`}>{engine.icon}</span>{engine.name}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="human-card"><span className="human-spark">✳</span><strong>Human in the loop</strong><p>Your idea. Your decisions. Always.</p></div>
        <button className={`nav-item ${route === "safety" ? "selected" : ""}`} onClick={() => go("safety")}><Icon>◇</Icon>Safety & privacy</button>
        <div className="profile-row"><div className="avatar">Y</div><div><strong>Your workspace</strong><small>Saved in this browser</small></div><span className="profile-dots">···</span></div>
      </div>
    </aside>
  </>;
}

function Topbar({ route, go, onCreate, theme, toggleTheme }) {
  let title = route === "dashboard" ? "Overview" : route === "workforce" ? "My AI workforce" : route === "pricing" ? "Plans" : route === "safety" ? "Safety & privacy" : route.startsWith("engine/") ? engines.find((engine) => engine.id === route.slice(7))?.name || "Workspace" : "Project workspace";
  return <header className="topbar"><div className="breadcrumbs"><button onClick={() => go("dashboard")}>Workspace</button><span>/</span><strong>{title}</strong></div><div className="top-actions"><span className="connection-status"><span /> AI NOT CONNECTED</span><button className="icon-button theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? "☾" : "☀"}</button><button className="button button-primary top-create" onClick={onCreate}><span>＋</span> New project</button></div></header>;
}

function Home({ go, onCreate, theme, toggleTheme }) {
  return <div className="landing">
    <header className="landing-nav"><a className="brand" href="#home"><span className="brand-mark">m<span>.</span></span><span className="brand-name">my_prototype</span></a><nav><a href="#how">How it works</a><a href="#engines">Our engines</a><button className="text-button" onClick={() => go("pricing")}>Plans</button><button className="text-button" onClick={() => go("dashboard")}>Workspace <span>↗</span></button><button className="icon-button theme-toggle" aria-label="Toggle color theme" onClick={toggleTheme}>{theme === "light" ? "☾" : "☀"}</button><button className="button button-dark landing-signin" onClick={() => go("dashboard")}>Open workspace <span>↗</span></button></nav></header>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> A NEW WAY TO MAKE THINGS</div><h1>Every great invention<br />begins with <em>an idea.</em></h1><p className="hero-subtitle">Don’t just imagine it. <strong>Build it.</strong></p><p className="hero-description">Organise ideas, plan projects and track your progress in one workspace. AI assistance will be available when a secure AI service is connected.</p><div className="hero-actions"><button className="button button-primary" onClick={onCreate}>Start creating <span>↗</span></button><a className="button button-outline" href="#how">Explore how it works <span>↓</span></a></div><div className="hero-footnote"><span>Made for curious minds &amp; future makers</span></div></div>
      <div className="hero-art" aria-label="Illustration of an idea becoming a prototype"><div className="art-glow" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-dot dot-one" /><div className="orbit-dot dot-two" /><div className="art-tag tag-idea"><span>✳</span> THE IDEA</div><div className="idea-core"><span className="core-rays">✳</span><span className="core-label">HUMAN<br />IMAGINATION</span></div><div className="art-dotted-line" /><div className="art-tag tag-build"><span>↗</span> THE BUILD</div><div className="build-card"><div className="build-card-head"><span className="build-dot" /><span>your_project</span><span className="build-menu">···</span></div><div className="build-sun">☼</div><div className="build-panel"><span /><span /><span /></div><div className="build-base" /><div className="build-card-caption">YOUR IDEA · YOUR BUILD</div></div><div className="art-float float-human"><span className="float-icon">◉</span><div><strong>Human-led</strong><small>Your idea stays yours</small></div></div><div className="art-float float-ai"><span className="float-icon">✳</span><div><strong>AI-ready</strong><small>Connect a secure AI service</small></div></div><span className="art-coordinate">HUMAN IMAGINATION<br />BUILT STEP BY STEP</span></div>
    </section>
    <div className="principle-strip"><span>THE PRINCIPLE</span><strong>Brain human ka ho, par labour work AI ka.</strong><span>HUMAN THINKING <b>+</b> AI WORKFORCE <b>=</b> REAL-WORLD POSSIBILITIES</span></div>
    <section id="how" className="section how-section"><SectionIntro label="HOW IT WORKS" title={<>From “what if?” to <em>what’s next.</em></>} description="A project-based workspace that gives your ideas somewhere to grow—without ever taking the steering wheel from you." /><div className="how-grid">{[["01", "Bring the spark", "Start with a problem you care about, a curious question or a rough idea. It doesn’t need to be perfect.", "✳"], ["02", "Organise your work", "Use project notes and planning tools to break an idea into research, design and build steps.", "⌘"], ["03", "Make it yours", "Track your decisions and progress. AI assistance will be available when a secure service is connected.", "↗"]].map((step) => <article className="how-card" key={step[0]}><div className="how-card-top"><span>{step[0]} / 03</span><span className="how-card-icon">{step[3]}</span></div><h3>{step[1]}</h3><p>{step[2]}</p><div className="step-line"><i /></div></article>)}</div></section>
    <section className="section human-section"><div className="human-quote"><span className="quote-mark">“</span><p>AI may assist.<br />But <em>you bring the why.</em></p><span className="quote-caption">THE MOST IMPORTANT PART OF EVERY INVENTION IS STILL HUMAN.</span></div><div className="human-copy"><div className="eyebrow">A HUMAN-FIRST WAY TO CREATE</div><h2>Tools should amplify imagination, <em>not replace it.</em></h2><p>Your instincts, questions and lived experience are the starting point. Project tools help you organise the work while keeping your choices and decisions at the centre.</p><div className="human-points"><span>✓ Your original idea stays yours</span><span>✓ You review before anything changes</span><span>✓ No AI action happens behind your back</span></div></div></section>
    <section id="engines" className="section engines-section"><SectionIntro label="YOUR CREATION TOOLKIT" title={<>Five engines. <em>One big idea.</em></>} description="Bring the right kind of help to each stage of the journey. Move at your own pace; the engines work better together." /><div className="engine-grid">{engines.map((engine) => <button className="engine-card" key={engine.id} onClick={() => go(`engine/${engine.id}`)}><div className={`engine-icon ${engine.color}`}>{engine.icon}</div><span className="engine-number">ENGINE {engine.number}</span><h3>{engine.name}</h3><p>{engine.short}</p><span className="card-arrow">↗</span></button>)}</div></section>
    <section className="section featured-section"><div className="feature-heading"><SectionIntro label="YOUR NEXT PROJECT" title={<>Start with an idea. <em>Build from there.</em></>} description="Create a workspace for your own project and keep its notes, decisions and progress together." /><button className="button button-outline" onClick={() => go("dashboard")}>Open workspace <span>↗</span></button></div><div className="empty-featured"><span>✳</span><strong>Your projects belong here.</strong><p>Start a project to see your work in this space.</p><button className="text-link" onClick={onCreate}>Create your first project ↗</button></div></section>
    <section className="vision-banner"><div><span className="eyebrow">OUR NORTH STAR</span><h2>More people making<br /><em>more meaningful things.</em></h2></div><p>We believe the next generation of inventors is already full of ideas. They just need the right kind of help to bring them to life.</p></section>
    <section className="section faq-section"><SectionIntro label="GOOD QUESTIONS" title={<>A few things you <em>might be wondering.</em></>} /><div className="faq-list">{[["Is this a chatbot?", "No. my_prototype is a project-based workspace. Your ideas, decisions, files and progress stay together in a structured project—not a never-ending chat."], ["Is AI connected?", "No AI service is connected yet. The creation engines currently save your own notes; they do not generate answers, search the web or verify information."], ["Where is my project data stored?", "Projects are stored in this browser’s local storage. There is no account or cloud sync. Avoid entering sensitive or personally identifying information, especially on a shared device."], ["Is it safe for students?", "Physical projects that could involve risk should be planned with a responsible adult. Do not rely on this site for safety-critical advice."], ["Are paid plans available?", "No. The plan information describes future options; no payments or subscriptions are available."]].map(([q, a]) => <details key={q}><summary>{q}<span>＋</span></summary><p>{a}</p></details>)}</div></section>
    <footer className="landing-footer"><a className="brand" href="#home"><span className="brand-mark">m<span>.</span></span><span className="brand-name">my_prototype</span></a><span>Your imagination. Your intelligence. Your AI workforce.</span><button onClick={() => go("safety")}>Safety &amp; privacy ↗</button><span>© {new Date().getFullYear()} my_prototype</span></footer>
  </div>;
}

function SectionIntro({ label, title, description }) {
  return <div className="section-intro"><div className="eyebrow">{label}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>;
}

function Dashboard({ projects, workspace, search, setSearch, filter, setFilter, openProject, onCreate, go }) {
  const completeCount = workspace.projects.filter((p) => p.progress >= 100 || p.stage === "Complete").length;
  const savedIdeas = workspace.ideas.length;
  return   <div className="page dashboard-page">
  <div className="welcome-row"><div><div className="eyebrow">{new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase()} <span className="welcome-dot" /> YOUR WORKSPACE</div><h1>Welcome, creator <span>✳</span></h1><p>Ready to make something meaningful today?</p></div><button className="button button-primary" onClick={onCreate}>＋ Create new project</button></div>
    <div className="stats-row"><StatCard label="Active projects" value={workspace.projects.length} sub="Ideas in progress" icon="◫" tone="blue" /><StatCard label="Saved ideas" value={savedIdeas} sub="Waiting to take shape" icon="✳" tone="orange" /><StatCard label="Completed" value={completeCount} sub="Made real by you" icon="✓" tone="green" /></div>
    <div className="dashboard-columns"><section className="panel projects-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR WORK, IN PROGRESS</span><h2>My projects <span className="count-badge">{workspace.projects.length}</span></h2></div><button className="subtle-link" onClick={() => { setFilter("All projects"); setSearch(""); }}>View all <span>↗</span></button></div><div className="project-controls"><label className="search-field"><span>⌕</span><input aria-label="Search projects" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a project..." /></label><select aria-label="Filter projects by stage" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All projects</option>{["Idea", "Research", "Design", "Build", "Complete"].map((stage) => <option key={stage}>{stage}</option>)}</select></div>
      <div className="project-list">{projects.length ? projects.map((project) => <ProjectRow key={project.id} project={project} onClick={() => openProject(project.id)} />) : <div className="empty-state"><span>⌕</span><strong>No projects found</strong><p>Try another search or stage filter.</p></div>}</div><button className="new-project-dashed" onClick={onCreate}>＋ Start another idea</button></section>
      <aside className="dashboard-side"><section className="panel saved-ideas-panel"><div className="panel-heading"><div><span className="eyebrow">THE IDEA SHELF</span><h2>Saved ideas <span className="count-badge">{savedIdeas}</span></h2></div><span className="light-icon">✳</span></div>{workspace.ideas.length ? workspace.ideas.slice(0, 3).map((idea, i) => <div className="saved-idea" key={`${idea}-${i}`}><span className="idea-bullet">✳</span><span>{idea}</span><button aria-label={`Create a project from ${idea}`} onClick={() => onCreateWithIdea(idea, onCreate)}>↗</button></div>) : <p className="idea-shelf-empty">Save an idea when you create a project.</p>}<button className="text-link" onClick={() => go("engine/idea")}>Open idea workspace <span>↗</span></button></section>
      <section className="workforce-callout"><div className="callout-top"><span className="callout-spark">✳</span><span className="status-live"><i /> NOT CONNECTED</span></div><h3>Meet your AI<br /><em>workforce.</em></h3><p>Six planned roles. AI service connection pending.</p><button className="button button-light" onClick={() => go("workforce")}>Explore AI roles <span>↗</span></button><div className="callout-orb">✳</div></section></aside>
    </div>
    <section className="recent-activity"><div className="panel-heading"><div><span className="eyebrow">A LITTLE HISTORY</span><h2>Recent activity</h2></div><span className="activity-note">Saved on this device</span></div>{workspace.activity?.length ? <div className="activity-items">{workspace.activity.slice(0, 4).map((activity, i) => <div key={`${activity}-${i}`} className="activity-item"><span className={`activity-marker activity-${i}`} /><span>{activity}</span><small>{i === 0 ? "Just now" : i === 1 ? "Earlier" : "Recently"}</small></div>)}</div> : <p className="idea-shelf-empty">Project activity will appear here as you work.</p>}</section>
    <div className="control-note"><span>◈</span><p><strong>You’re always in control.</strong> AI is not connected. Notes and project updates are saved only when you choose.</p><button onClick={() => go("safety")}>How we keep it safe ↗</button></div>
  </div>;
}

function onCreateWithIdea(idea, onCreate) {
  const event = new CustomEvent("prototype-prefill", { detail: idea });
  window.dispatchEvent(event);
  onCreate();
}

function StatCard({ label, value, sub, icon, tone }) {
  return <div className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div><span className="stat-trend">↗</span></div>;
}

function ProjectRow({ project, onClick }) {
  return <button className="project-row" onClick={onClick}><span className={`project-mark ${project.color || "blue"}`}>{project.name.slice(0, 1)}</span><span className="project-info"><strong>{project.name}</strong><small>{project.description}</small><span className="project-progress"><i><b style={{ width: `${project.progress}%` }} /></i><small>{project.progress}%</small></span></span><span className={`stage-tag stage-${project.stage.toLowerCase()}`}>{project.stage}</span><span className="project-updated">{project.updated || "Recently"}</span><span className="row-arrow">↗</span></button>;
}

function CreateProjectModal({ initialIdea, onClose, onCreate }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [idea, setIdea] = useState("");
  const [error, setError] = useState("");
  const [savedIdea, setSavedIdea] = useState("");
  useEffect(() => { if (initialIdea) setIdea(initialIdea); }, [initialIdea]);
  useEffect(() => { const listener = (event) => setIdea(event.detail); window.addEventListener("prototype-prefill", listener); return () => window.removeEventListener("prototype-prefill", listener); }, []);
  const submit = (event) => {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Give your project a name with at least 2 characters."); return; }
    if (idea.trim().length < 8) { setError("Add a little more about the idea (at least 8 characters)."); return; }
    onCreate({ id: `${Date.now()}`, name: name.trim(), description: description.trim() || idea.trim(), idea: idea.trim(), saveIdea: savedIdea === "yes", stage: "Idea", progress: 8, color: ["orange", "blue", "lavender", "green"][Math.floor(Math.random() * 4)], updated: "Just now", tasks: [], decisions: [], history: ["Project created"], research: [], design: "", plan: "" });
  };
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={onClose} aria-label="Close dialog">×</button><span className="eyebrow">A NEW BEGINNING</span><h2 id="modal-title">Give your idea <em>a home.</em></h2><p className="modal-intro">Start with what you know. You can figure out the rest as you go.</p><form onSubmit={submit}><label>Project name<input autoFocus value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="e.g. Solar-powered garden light" maxLength={70} required /></label><label>What do you want to make?<textarea value={idea} onChange={(e) => { setIdea(e.target.value); setError(""); }} placeholder="Describe the problem, your idea, or what you'd love to explore..." rows={4} maxLength={700} required /></label><label>Short description <span className="optional">(optional)</span><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A one-line summary of your project" maxLength={120} /></label>{error && <p className="form-error" role="alert">{error}</p>}<label className="save-idea-option"><input type="checkbox" checked={savedIdea === "yes"} onChange={(e) => setSavedIdea(e.target.checked ? "yes" : "")} /> Also save my original idea to the idea shelf</label><div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">Create project <span>↗</span></button></div></form></section></div>;
}

function EnginePage({ engineId, workspace, setWorkspace, go }) {
  const engine = engines.find((item) => item.id === engineId) || engines[0];
  const [input, setInput] = useState("");
  const [projectId, setProjectId] = useState(workspace.projects[0]?.id || "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const project = workspace.projects.find((item) => item.id === projectId);
  const saveNotes = (event) => {
    event.preventDefault();
    if (!project) { setError("Create a project before saving notes."); return; }
    if (input.trim().length < 5) { setError("Write at least 5 characters before saving."); return; }
    const note = { id: `${Date.now()}`, text: input.trim(), createdAt: new Date().toLocaleString() };
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => item.id === projectId
        ? { ...item, engineNotes: [...(item.engineNotes || []), { ...note, engine: engine.name }], history: [`Added ${engine.name.toLowerCase()} notes`, ...(item.history || [])], updated: "Just now" }
        : item),
      activity: [`Saved notes in ${project.name}`, ...(prev.activity || [])].slice(0, 12),
    }));
    setError("");
    setInput("");
    setSaved(true);
  };
  return <div className="page engine-page"><div className={`engine-hero ${engine.color}`}><div><div className="eyebrow">ENGINE {engine.number} · PROJECT TOOLS</div><h1>{engine.name}<span className="heading-engine-icon">{engine.icon}</span></h1><p>{engine.description}</p></div><button className="button button-outline" onClick={() => go("dashboard")}>Back to workspace</button></div>
    <div className="engine-workbench"><section className="panel engine-input-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR THINKING, FIRST</span><h2>{engine.id === "idea" ? "Write down your idea." : engine.id === "research" ? "Record a research question." : engine.id === "design" ? "Describe your design." : engine.id === "build" ? "Plan your next build step." : "Record what you learned."}</h2></div><span className="connection-chip">AI NOT CONNECTED</span></div><p className="input-hint">AI assistance is not active. You can write your own notes and save them to a project; nothing is generated, searched or sent to an AI service.</p><form onSubmit={saveNotes}><label className="visually-hidden" htmlFor="engine-prompt">Write your project notes</label><textarea id="engine-prompt" value={input} onChange={(e) => { setInput(e.target.value); setError(""); setSaved(false); }} placeholder="Write your own notes for this project..." rows={5} maxLength={1000} /><div className="textarea-footer"><span>{input.length}/1000 characters</span><button className="button button-primary" type="submit" disabled={!project}>Save notes <span>↗</span></button></div>{error && <p className="form-error" role="alert">{error}</p>}{saved && <p className="saved-note" role="status">Your notes were saved to this project.</p>}</form><div className="privacy-inline"><span>◇</span> Notes are saved in this browser and are not sent externally.</div></section>
    <aside className="engine-side-panel"><div className="panel worker-role"><span className={`worker-icon ${engine.color}`}>{engine.icon}</span><span className="eyebrow">PLANNED AI ROLE</span><h3>{engine.id === "idea" ? "Idea organiser" : engine.id === "research" ? "Researcher + fact checker" : engine.id === "design" ? "Designer" : engine.id === "build" ? "Developer + planner" : "Analyst"}</h3><p>{engine.description}</p><div className="role-status"><span>●</span> AVAILABLE WHEN CONNECTED</div></div><div className="panel engine-project"><span className="eyebrow">SAVE NOTES TO A PROJECT</span><p>Select a project to keep your notes organised.</p><select aria-label="Choose a project" value={projectId} onChange={(e) => { setProjectId(e.target.value); setSaved(false); }}><option value="">Choose a project</option>{workspace.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>{project && <button className="project-chip" onClick={() => go(`project/${project.id}`)}><span className={`project-mark ${project.color}`}>{project.name[0]}</span>{project.name}<span>↗</span></button>}</div></aside></div>
    <section className="engine-principle"><span>◈</span><p><strong>Your ideas stay yours.</strong> AI features are unavailable until a secure AI service is connected.</p></section>
  </div>;
}

function ProjectPage({ project, updateProject, go }) {
  const [tab, setTab] = useState("Overview");
  const [task, setTask] = useState("");
  const [decision, setDecision] = useState("");
  const [error, setError] = useState("");
  const tabs = ["Overview", "Research", "Design", "Build plan", "Files", "History"];
  const addTask = (event) => { event.preventDefault(); if (task.trim().length < 3) { setError("Write a task with at least 3 characters."); return; } updateProject(project.id, { tasks: [...(project.tasks || []), task.trim()], history: [`Added task: ${task.trim()}`, ...(project.history || [])] }, `Added a task to ${project.name}`); setTask(""); setError(""); };
  const addDecision = (event) => { event.preventDefault(); if (decision.trim().length < 5) { setError("Add a little more detail (at least 5 characters)."); return; } updateProject(project.id, { decisions: [...(project.decisions || []), decision.trim()], history: ["Recorded a decision", ...(project.history || [])] }, `Recorded a decision in ${project.name}`); setDecision(""); setError(""); };
  const toggleTask = (index) => { const tasks = [...(project.tasks || [])]; const item = tasks[index]; tasks[index] = typeof item === "string" ? { text: item, done: true } : { ...item, done: !item.done }; const completed = tasks.filter((entry) => typeof entry === "object" && entry.done).length; updateProject(project.id, { tasks, progress: Math.max(project.progress, Math.min(98, Math.round(20 + completed * 15))) }); };
  return <div className="page project-page"><button className="back-link" onClick={() => go("dashboard")}>← All projects</button><div className="project-title-row"><div className={`project-mark large ${project.color}`}>{project.name[0]}</div><div><div className="eyebrow">YOUR INVENTION · UPDATED {project.updated || "RECENTLY"}</div><h1>{project.name}</h1><p>{project.description}</p></div><button className="button button-outline" onClick={() => go("engine/idea")}>✳ Open project tools</button></div><div className="project-summary-strip"><span className={`stage-tag stage-${project.stage.toLowerCase()}`}>{project.stage}</span><span className="summary-progress"><i><b style={{ width: `${project.progress}%` }} /></i><strong>{project.progress}%</strong> complete</span><span className="human-approval-chip">◈ Human approval required</span></div><div className="tab-bar" role="tablist">{tabs.map((name) => <button role="tab" aria-selected={tab === name} className={tab === name ? "active" : ""} onClick={() => setTab(name)} key={name}>{name}</button>)}</div>
    {tab === "Overview" && <div className="project-content-grid">    <section className="panel project-main-panel"><div className="panel-heading"><div><span className="eyebrow">THE ORIGINAL SPARK</span><h2>Your idea</h2></div><span className="saved-label">Saved on this device</span></div><blockquote>{project.idea || "Add a note about your original idea."}</blockquote><div className="project-divider" /><div className="panel-heading"><div><span className="eyebrow">ONE STEP AT A TIME</span><h2>Development plan</h2></div><button className="subtle-link" onClick={() => setTab("Build plan")}>Edit plan ↗</button></div><div className="task-list">{(project.tasks || []).length ? project.tasks.map((item, index) => { const text = typeof item === "string" ? item : item.text; const done = typeof item === "object" && item.done; return <label className={`task-row ${done ? "done" : ""}`} key={`${text}-${index}`}><input type="checkbox" checked={!!done} onChange={() => toggleTask(index)} /><span>{text}</span><small>{done ? "Done" : "To do"}</small></label>; }) : <p className="empty-inline">No steps yet. Add the first one below.</p>}</div><form className="add-inline-form" onSubmit={addTask}><input aria-label="New project step" value={task} onChange={(e) => { setTask(e.target.value); setError(""); }} placeholder="Add a next step..." /><button className="button button-quiet" type="submit">＋ Add step</button></form>{error && <p className="form-error" role="alert">{error}</p>}{project.engineNotes?.length > 0 && <><div className="project-divider" /><div className="panel-heading"><div><span className="eyebrow">YOUR PROJECT NOTES</span><h2>Notes by workflow</h2></div></div><div className="engine-notes-list">{project.engineNotes.slice().reverse().map((note) => <article key={note.id}><strong>{note.engine}</strong><p>{note.text}</p><small>{note.createdAt}</small></article>)}</div></>}</section>
      <aside><div className="panel project-side-card"><span className="eyebrow">YOUR DECISIONS</span><h3>Human-led, always.</h3><p>AI may suggest. Only you choose what belongs in your project.</p><form onSubmit={addDecision}><textarea value={decision} onChange={(e) => { setDecision(e.target.value); setError(""); }} rows={3} placeholder="Record a choice you made..." aria-label="Record a project decision" /><button className="button button-primary full-button" type="submit">Save my decision</button></form>{(project.decisions || []).length > 0 && <div className="decision-list">{project.decisions.slice(-3).reverse().map((entry, i) => <p key={`${entry}-${i}`}><span>✓</span> {entry}</p>)}</div>}</div><div className="panel project-progress-card"><span className="eyebrow">PROJECT PROGRESS</span><div className="progress-ring" style={{ "--progress": `${project.progress}%` }}><span>{project.progress}<small>%</small></span></div><p>Every small step counts. Progress is an estimate you can adjust by updating your plan.</p><button className="text-link" onClick={() => updateProject(project.id, { progress: Math.min(100, project.progress + 10) }, `Updated ${project.name} progress`)}>Mark progress +10% ↗</button></div></aside></div>}
    {tab === "Research" && <WorkspaceTab title="Research notes" kicker="YOUR PROJECT KNOWLEDGE" text="Keep your questions and source notes together. Verify claims independently; this workspace does not search the web." value={(project.research || []).join("\n\n")} placeholder="Add a source, question, observation or knowledge gap..." onSave={(value) => updateProject(project.id, { research: value.split("\n").filter(Boolean), history: ["Updated research notes", ...(project.history || [])] }, `Updated research notes for ${project.name}`)} />}
    {tab === "Design" && <WorkspaceTab title="Design notes" kicker="CONCEPTS & COMPONENTS" text="Sketch the concept, note materials, or outline how the parts fit together." value={project.design || ""} placeholder="Describe your concept, components, a sketch, or the experience you want to create..." onSave={(value) => updateProject(project.id, { design: value, history: ["Updated design notes", ...(project.history || [])] }, `Updated design notes for ${project.name}`)} />}
    {tab === "Build plan" && <WorkspaceTab title="Build plan" kicker="A PRACTICAL ROADMAP" text="Write down reviewable steps. Get adult supervision for risky physical work." value={project.plan || ""} placeholder="1. Define what version one should do\n2. List components and skills needed\n3. Make and test a safe first prototype..." onSave={(value) => updateProject(project.id, { plan: value, history: ["Updated build plan", ...(project.history || [])] }, `Updated build plan for ${project.name}`)} />}
    {tab === "Files" && <FilesPanel project={project} updateProject={updateProject} />}
    {tab === "History" && <div className="panel history-panel"><span className="eyebrow">PROJECT EVOLUTION</span><h2>Version history</h2><p>Changes you make are kept here on this device.</p>{(project.history || []).map((entry, i) => <div className="history-item" key={`${entry}-${i}`}><span className="history-dot" /><div><strong>{entry}</strong><small>{i === 0 ? "Latest version · Just now" : `Version ${project.history.length - i} · Earlier`}</small></div>{i === 0 && <span className="current-version">CURRENT</span>}</div>)}</div>}
  </div>;
}

function FilesPanel({ project, updateProject }) {
  const [error, setError] = useState("");
  const addFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 100 * 1024) { setError("Files must be 100 KB or smaller for this browser workspace."); return; }
    if (!/\.(txt|md|csv|json)$/i.test(file.name)) { setError("Choose a .txt, .md, .csv or .json document."); return; }
    try {
      const content = await file.text();
      const attachment = { id: `${Date.now()}`, name: file.name, size: file.size, content, added: new Date().toLocaleString() };
      updateProject(project.id, { files: [...(project.files || []), attachment], history: [`Added file: ${file.name}`, ...(project.history || [])] }, `Added ${file.name} to ${project.name}`);
      setError("");
    } catch (readError) {
      console.error("Could not read the selected project document:", readError);
      setError("This document could not be read. Try a UTF-8 text document.");
    }
  };
  const downloadFile = (file) => {
    const url = URL.createObjectURL(new Blob([file.content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
  };
  const removeFile = (file) => updateProject(project.id, { files: project.files.filter((item) => item.id !== file.id), history: [`Removed file: ${file.name}`, ...(project.history || [])] }, `Removed ${file.name} from ${project.name}`);
  return <section className="panel files-panel"><div className="panel-heading"><div><span className="eyebrow">PROJECT DOCUMENTS</span><h2>Files &amp; notes</h2></div><label className="button button-primary file-upload-button">＋ Add a text file<input type="file" accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json" onChange={addFile} /></label></div><p>Attach small text documents to keep project notes together. Files are stored locally in this browser; nothing is uploaded.</p>{error && <p className="form-error" role="alert">{error}</p>}{!(project.files || []).length ? <div className="empty-files"><span>▤</span><strong>No documents attached yet</strong><small>Supported: TXT, Markdown, CSV and JSON · up to 100 KB each</small></div> : <div className="file-list">{project.files.map((file) => <article className="file-item" key={file.id}><span className="file-type">▤</span><div><strong>{file.name}</strong><small>{(file.size / 1024).toFixed(1)} KB · Added {file.added}</small></div><button className="subtle-link" onClick={() => downloadFile(file)}>Download ↗</button><button className="remove-file" aria-label={`Remove ${file.name}`} onClick={() => removeFile(file)}>×</button><details><summary>Preview text</summary><pre>{file.content}</pre></details></article>)}</div>}<div className="file-privacy">◇ Documents remain in this browser’s local storage and are not sent to an AI service.</div></section>;
}

function WorkspaceTab({ title, kicker, text, value, placeholder, onSave }) {
  const [content, setContent] = useState(value);
  const [saved, setSaved] = useState(false);
  return <section className="panel workspace-notes-panel"><span className="eyebrow">{kicker}</span><h2>{title}</h2><p>{text}</p><textarea value={content} onChange={(e) => { setContent(e.target.value); setSaved(false); }} rows={12} placeholder={placeholder} /><div className="notes-footer"><span>Private to this browser · {content.length} characters</span><button className="button button-primary" onClick={() => { onSave(content); setSaved(true); }}>Save notes <span>↗</span></button>{saved && <span className="approved-label">✓ Saved</span>}</div></section>;
}

function Workforce({ go }) {
  return <div className="page workforce-page"><div className="page-heading"><div><div className="eyebrow">A HAND FOR EVERY KIND OF WORK</div><h1>My AI workforce<span>✳</span></h1><p>These specialist roles are planned for your projects. No AI service is connected, so they cannot process tasks yet.</p></div><span className="connection-chip large-stamp">AI NOT CONNECTED</span></div><div className="workforce-banner"><span className="banner-spark">✳</span><div><strong>Human decides. AI assists. Human approves.</strong><p>AI features remain inactive until a secure backend integration is configured. No prompts are sent or processed.</p></div></div><div className="worker-grid">{workers.map(([name, description, icon, color], i) => <article className="worker-card" key={name}><div className="worker-card-top"><span className={`worker-icon ${color}`}>{icon}</span><span className="worker-availability"><i /> NOT CONNECTED</span></div><div className="worker-index">PLANNED ROLE 0{i + 1}</div><h2>{name}</h2><p>{description}</p><div className="worker-divider" /><span className="worker-boundary">Your decisions remain yours</span><button className="text-link" onClick={() => go(`engine/${i === 0 || i === 4 ? "research" : i === 2 ? "design" : i === 3 ? "build" : "idea"}`)}>Open project tools <span>↗</span></button></article>)}</div><div className="workforce-note"><span>◇</span><div><strong>Designed for future integration.</strong><p>AI provider keys should be kept server-side. This public site stores no provider keys and makes no external AI calls.</p></div><button onClick={() => go("safety")}>Read about safety ↗</button></div></div>;
}

function Pricing({ onCreate }) {
  return <div className="page pricing-page"><div className="page-heading centered-heading"><div className="eyebrow">A PLAN FOR EVERY KIND OF MAKER</div><h1>Room to grow, <em>your way.</em></h1><p>Future plans are a product direction, not a live subscription. No payments are available.</p></div><div className="plans-grid"><PlanCard name="Free" price="$0" description="For the curious minds just getting started." features={["A few personal projects", "Basic idea organisation", "Simple project planning", "Save work in this browser"]} action="Start creating" onClick={onCreate} /><PlanCard name="Maker" price="Coming soon" description="For creators ready to go further." features={["More projects", "Advanced research assistance", "More AI usage", "Expanded design & build tools"]} featured /><PlanCard name="Schools" price="Let’s talk" description="For classrooms that make things together." features={["Collaborative project spaces", "Classroom-ready controls", "Guided learning workflows", "Designed with student privacy in mind"]} action="Start creating" onClick={onCreate} /></div><div className="pricing-footnote"><span>◇</span> No payments, subscriptions or account creation are available.</div></div>;
}

function PlanCard({ name, price, description, features, action, onClick, featured }) {
  return <article className={`plan-card ${featured ? "featured-plan" : ""}`}>{featured && <span className="plan-badge">FUTURE PLAN</span>}<span className="eyebrow">{name.toUpperCase()} PLAN</span><h2>{price}</h2><p>{description}</p><div className="plan-divider" />{features.map((feature) => <span className="plan-feature" key={feature}><i>✓</i>{feature}</span>)}{action && <button className={`button ${featured ? "button-light" : "button-outline"}`} onClick={onClick}>{action} <span>↗</span></button>}{!action && <span className="coming-note">An idea for what’s next</span>}</article>;
}

function Safety() {
  return <div className="page safety-page"><div className="page-heading"><div><div className="eyebrow">DESIGNED FOR RESPONSIBLE CREATIVITY</div><h1>Your ideas. <em>Your control.</em></h1><p>Clear boundaries, honest information and safer ways to make things.</p></div><span className="safety-shield">◇</span></div><div className="safety-principle"><span>THE HUMAN CONTROL SYSTEM</span><strong>Human decides.<br />AI assists.<br /><em>Human approves.</em></strong><p>AI features are not connected. Project updates are saved only when you choose to make them.</p></div><div className="safety-grid">{[["Data stays in this browser", "Project data is stored in this browser’s local storage. There is no account or cloud sync. Anyone with access to this browser profile may be able to access that data; avoid sensitive information and shared devices.", "▤"], ["AI is not connected", "The creation engines save only the notes you write. They do not generate answers, search the internet, verify facts or process files.", "✳"], ["No automatic actions", "This site does not publish projects, spend money or control physical devices. Important and risky actions require your own judgement.", "◈"], ["Build safely, together", "Some projects involve tools, electricity, chemicals, heat or other hazards. Plan physical work with a responsible adult or qualified supervisor.", "⚑"]].map(([title, copy, icon]) => <article className="safety-card" key={title}><span className="safety-icon">{icon}</span><h2>{title}</h2><p>{copy}</p></article>)}</div><div className="clear-data"><div><strong>Clear projects saved in this browser</strong><p>This removes your locally saved projects and ideas. This cannot be undone.</p></div><button className="button button-outline" onClick={() => { if (window.confirm("Clear all projects and ideas saved in this browser? This cannot be undone.")) { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LEGACY_STORAGE_KEY); window.location.reload(); } }}>Clear local data</button></div></div>;
}

function NotFound({ go }) {
  return <div className="page not-found"><span className="eyebrow">THIS PROJECT ISN’T HERE</span><h1>Let’s find your way back.</h1><p>This project may have been removed from this browser.</p><button className="button button-primary" onClick={() => go("dashboard")}>Back to workspace ↗</button></div>;
}

export default App;
