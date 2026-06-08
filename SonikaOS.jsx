import { useState, useEffect } from "react";

/* ===========================================================
   SONIKA OS — founder cockpit prototype
   Dark "mission control" aesthetic, amber signal accent,
   sonic-waveform motif. Single-file React artifact.
   =========================================================== */

const c = {
  bg: "#0a0a0c",
  panel: "#141417",
  panel2: "#191a1e",
  line: "#29292f",
  lineSoft: "#202024",
  text: "#f4f3f1",
  sub: "#9b9aa4",
  faint: "#67666f",
  amber: "#ffb020",
  amberDim: "rgba(255,176,32,0.13)",
  green: "#5fd49a",
  greenDim: "rgba(95,212,154,0.13)",
  red: "#ff6f52",
  redDim: "rgba(255,111,82,0.13)",
  cyan: "#63b8cb",
};

const F = {
  display: "'Bricolage Grotesque', sans-serif",
  body: "'Hanken Grotesk', sans-serif",
  mono: "'JetBrains Mono', monospace",
};

const TARGET = new Date("2026-09-04T17:00:00");

/* ---------- small shared bits ---------- */

function Label({ children, accent = c.amber }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      <span style={{ width: 5, height: 5, borderRadius: 1, background: accent, boxShadow: `0 0 8px ${accent}` }} />
      <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: c.faint }}>
        {children}
      </span>
    </div>
  );
}

function Panel({ children, span = 12, delay = 0, style = {} }) {
  return (
    <div className={`panel span-${span}`} style={{ animationDelay: `${delay}ms`, ...style }}>
      {children}
    </div>
  );
}

function MiniWave({ heights, color = c.amber }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 22 }}>
      {heights.map((h, i) => (
        <div key={i} style={{ width: 3, height: `${h}%`, background: color, opacity: 0.45 + (i / heights.length) * 0.55, borderRadius: 1 }} />
      ))}
    </div>
  );
}

function Dot({ status }) {
  const m = { on: c.green, watch: c.amber, off: c.red };
  return <span style={{ width: 7, height: 7, borderRadius: "50%", background: m[status], boxShadow: `0 0 7px ${m[status]}`, flexShrink: 0 }} />;
}

function Bar({ pct, color = c.amber }) {
  return (
    <div style={{ height: 5, borderRadius: 4, background: "#000", overflow: "hidden", position: "relative" }}>
      <div className="barfill" style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 4, position: "relative" }} />
    </div>
  );
}

/* ---------- top bar ---------- */

function TopBar({ now }) {
  const diff = Math.max(0, TARGET - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const clock = new Date(now).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 2px 22px", flexWrap: "wrap", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 2.5, height: 28 }}>
          {[0,1,2,3,4,5,6,7].map((i) => (
            <div key={i} className="wbar" style={{ width: 3, background: c.amber, borderRadius: 2, animationDelay: `${i * 0.09}s` }} />
          ))}
        </div>
        <div>
          <div style={{ fontFamily: F.display, fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1 }}>
            SONIKA<span style={{ color: c.amber }}> OS</span>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: "0.22em", color: c.faint, marginTop: 4 }}>
            FOUNDER COCKPIT · BUILD IN PUBLIC
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: F.mono, fontSize: 11, color: c.sub }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.green, boxShadow: `0 0 8px ${c.green}` }} className="pulse" />
          LIVE · {clock}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 14px", borderRadius: 10, background: c.amberDim, border: `1px solid rgba(255,176,32,0.25)` }}>
          <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: "0.14em", color: c.amber, textTransform: "uppercase" }}>T-minus</span>
          {[["D", d],["H", h],["M", m],["S", s]].map(([lbl, v], i) => (
            <span key={i} style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
              <span style={{ fontFamily: F.display, fontWeight: 700, fontSize: 17, color: c.text }}>{String(v).padStart(2, "0")}</span>
              <span style={{ fontFamily: F.mono, fontSize: 9, color: c.faint }}>{lbl}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- launchpad ---------- */

const ACTIONS = [
  "Draft today's X post",
  "Pull competitor digest",
  "Brief me on last advisor call",
  "Generate demo follow-up",
  "Spin up trial config",
  "Weekly review pack",
];

function Launchpad() {
  return (
    <Panel span={12} delay={40} style={{ padding: "14px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <span style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: "0.16em", color: c.faint, textTransform: "uppercase" }}>Launchpad</span>
        <div style={{ width: 1, height: 16, background: c.line }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {ACTIONS.map((a, i) => (
            <button key={i} className="skillbtn">
              <span style={{ color: c.amber, marginRight: 7 }}>▸</span>{a}
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/* ---------- mission / north star ---------- */

function Mission({ now }) {
  const diff = Math.max(0, TARGET - now);
  const days = Math.floor(diff / 86400000);
  const total = 90;
  const elapsed = total - days;
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  return (
    <Panel span={4} delay={80} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 230, background: `linear-gradient(160deg, ${c.panel} 0%, #17140d 140%)` }}>
      <div>
        <Label>North Star · 90-Day Sprint</Label>
        <div style={{ fontFamily: F.body, fontSize: 15, color: c.sub, lineHeight: 1.45 }}>
          Land Sonika's <span style={{ color: c.text, fontWeight: 600 }}>first paying agency</span>
        </div>
      </div>
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontFamily: F.display, fontWeight: 800, fontSize: 72, lineHeight: 0.9, color: c.amber, letterSpacing: "-0.03em" }}>{days}</span>
          <span style={{ fontFamily: F.mono, fontSize: 12, color: c.faint, letterSpacing: "0.1em" }}>DAYS<br/>LEFT</span>
        </div>
        <div style={{ marginTop: 16, marginBottom: 6, display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 9.5, color: c.faint }}>
          <span>DAY {elapsed} / {total}</span><span>{pct}% ELAPSED</span>
        </div>
        <Bar pct={pct} />
      </div>
    </Panel>
  );
}

/* ---------- scoreboard ---------- */

const METRICS = [
  { k: "Paying Agencies", v: 0, t: 1, unit: "", status: "watch", hero: true, wave: [20,30,25,40,35,55,45,60] },
  { k: "Demos Booked", v: 3, t: 12, unit: "", status: "watch", wave: [10,25,20,40,30,55,50,70] },
  { k: "Trials Live", v: 1, t: 5, unit: "", status: "off", wave: [15,20,18,30,28,35,30,42] },
  { k: "MRR", v: 0, t: 497, unit: "$", status: "off", wave: [5,8,6,12,10,18,15,22] },
  { k: "Build-in-Public Posts", v: 18, t: 30, unit: "", status: "on", wave: [30,45,40,60,55,75,70,90] },
  { k: "Qualified Leads", v: 47, t: 50, unit: "", status: "on", wave: [25,40,35,55,60,70,80,95] },
];

function Tile({ m, delay }) {
  const pct = Math.min(100, Math.round((m.v / m.t) * 100));
  const sColor = m.status === "on" ? c.green : m.status === "watch" ? c.amber : c.red;
  return (
    <div className="tile" style={{ border: m.hero ? `1px solid rgba(255,176,32,0.3)` : `1px solid ${c.lineSoft}`, background: m.hero ? c.amberDim : c.panel2, animationDelay: `${delay}ms` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: "0.08em", color: c.sub, textTransform: "uppercase", maxWidth: "70%", lineHeight: 1.3 }}>{m.k}</span>
        <Dot status={m.status} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: 10 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
          <span style={{ fontFamily: F.display, fontWeight: 800, fontSize: 38, lineHeight: 0.85, color: m.hero ? c.amber : c.text, letterSpacing: "-0.03em" }}>
            {m.unit}{m.v}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 12, color: c.faint }}>/ {m.unit}{m.t}</span>
        </div>
        <MiniWave heights={m.wave} color={sColor} />
      </div>
      <div style={{ marginTop: 12 }}><Bar pct={pct} color={sColor} /></div>
    </div>
  );
}

function Scoreboard() {
  return (
    <Panel span={8} delay={120}>
      <Label>Scoreboard · Leading Indicators</Label>
      <div className="tilegrid">
        {METRICS.map((m, i) => <Tile key={i} m={m} delay={160 + i * 40} />)}
      </div>
    </Panel>
  );
}

/* ---------- command center cascade ---------- */

const CASCADE = {
  Week: [
    { t: "Ship onboarding flow v1", done: true },
    { t: "Record 5 build-in-public posts", done: true },
    { t: "8 agency outreach DMs", done: false },
    { t: "Finalize white-label config wizard", done: false },
  ],
  Month: [
    { t: "12 agency demos booked", done: false },
    { t: "Onboarding flow live end-to-end", done: false },
    { t: "Trial → paid conversion playbook", done: false },
    { t: "Demo-day landing page", done: true },
  ],
  Quarter: [
    { t: "First paying agency signed", done: false },
    { t: "Repeatable demo motion", done: false },
    { t: "3 case-study-ready clients", done: false },
  ],
};

function Cascade() {
  const [tab, setTab] = useState("Week");
  const [data, setData] = useState(CASCADE);
  const items = data[tab];
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  const toggle = (idx) => setData((p) => ({ ...p, [tab]: p[tab].map((it, i) => (i === idx ? { ...it, done: !it.done } : it)) }));

  return (
    <Panel span={5} delay={200} style={{ minHeight: 250 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Label>Command Center</Label>
        <div style={{ display: "flex", gap: 4 }}>
          {["Week", "Month", "Quarter"].map((tb) => (
            <button key={tb} onClick={() => setTab(tb)} className="tab" style={{ color: tab === tb ? c.bg : c.sub, background: tab === tb ? c.amber : "transparent", borderColor: tab === tb ? c.amber : c.line }}>
              {tb}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "4px 0 12px" }}>
        <span style={{ fontFamily: F.display, fontWeight: 700, fontSize: 28, color: c.text }}>{pct}%</span>
        <span style={{ fontFamily: F.mono, fontSize: 10, color: c.faint }}>{done}/{items.length} DONE THIS {tab.toUpperCase()}</span>
      </div>
      <Bar pct={pct} />
      <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map((it, i) => (
          <button key={i} onClick={() => toggle(i)} className="goal">
            <span className="check" style={{ borderColor: it.done ? c.green : c.line, background: it.done ? c.greenDim : "transparent" }}>
              {it.done && <span style={{ color: c.green, fontSize: 11 }}>✓</span>}
            </span>
            <span style={{ fontFamily: F.body, fontSize: 13.5, color: it.done ? c.faint : c.text, textDecoration: it.done ? "line-through" : "none" }}>{it.t}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- AI team / company brain ---------- */

const TEAM = [
  { name: "Bryce", role: "Strategy", color: c.amber, item: "At $497/mo per agency, model CAC payback before you scale outreach — keep paid acquisition off until demo→close is proven." },
  { name: "Michelle", role: "Marketing", color: c.cyan, item: "Built a hook bank: 10 'agency-owner pain' angles for this week's X posts. Lead with the margin story." },
  { name: "Stacy", role: "Chief of Staff", color: c.green, item: "Sequenced your week — outreach blocked 9–11a daily, demos batched Thursday. Protected Tue/Wed for build." },
];

function AITeam() {
  const [items, setItems] = useState(TEAM.map((t) => ({ ...t, status: "new" })));
  const set = (i, status) => setItems((p) => p.map((it, idx) => (idx === i ? { ...it, status } : it)));
  return (
    <Panel span={4} delay={240} style={{ minHeight: 250 }}>
      <Label accent={c.cyan}>Company Brain · AI Team Pushed</Label>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((t, i) => (
          <div key={i} style={{ padding: 12, borderRadius: 10, background: c.panel2, border: `1px solid ${c.lineSoft}`, opacity: t.status === "dismissed" ? 0.4 : 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
              <span style={{ width: 22, height: 22, borderRadius: 6, background: t.color, color: c.bg, fontFamily: F.display, fontWeight: 800, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>{t.name[0]}</span>
              <span style={{ fontFamily: F.body, fontWeight: 600, fontSize: 13, color: c.text }}>{t.name}</span>
              <span style={{ fontFamily: F.mono, fontSize: 9, color: c.faint, letterSpacing: "0.08em", textTransform: "uppercase" }}>{t.role}</span>
              {t.status === "accepted" && <span style={{ marginLeft: "auto", fontFamily: F.mono, fontSize: 9, color: c.green }}>✓ TRACKED</span>}
            </div>
            <div style={{ fontFamily: F.body, fontSize: 12.5, color: c.sub, lineHeight: 1.45 }}>{t.item}</div>
            {t.status === "new" && (
              <div style={{ display: "flex", gap: 6, marginTop: 9 }}>
                <button onClick={() => set(i, "accepted")} className="mini" style={{ color: c.green, borderColor: "rgba(95,212,154,0.3)" }}>Track it</button>
                <button onClick={() => set(i, "dismissed")} className="mini" style={{ color: c.faint, borderColor: c.line }}>Dismiss</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- decisions / IDS ---------- */

const DECISIONS = [
  { t: "Pricing: flat $497 vs per-seat", note: "Decide before first demo", p: "off" },
  { t: "Email: pick primary for Sonika", note: "5 accounts to consolidate", p: "watch" },
  { t: "Demo: lead with live call or dashboard?", note: "Affects script + landing", p: "watch" },
];

function Decisions() {
  const [list, setList] = useState(DECISIONS);
  const move = (i, dir) => setList((p) => {
    const a = [...p]; const j = i + dir;
    if (j < 0 || j >= a.length) return p;
    [a[i], a[j]] = [a[j], a[i]]; return a;
  });
  const resolve = (i) => setList((p) => p.filter((_, idx) => idx !== i));
  return (
    <Panel span={3} delay={280} style={{ minHeight: 250 }}>
      <Label accent={c.red}>Decisions · Identify · Solve</Label>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {list.map((d, i) => (
          <div key={d.t} className="qitem">
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
              <Dot status={d.p} />
              <span style={{ fontFamily: F.body, fontSize: 12.5, color: c.text, fontWeight: 500, lineHeight: 1.25 }}>{d.t}</span>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 9.5, color: c.faint, marginLeft: 14, marginBottom: 7 }}>{d.note}</div>
            <div style={{ display: "flex", gap: 5, marginLeft: 14 }}>
              <button onClick={() => move(i, -1)} className="arrow">↑</button>
              <button onClick={() => move(i, 1)} className="arrow">↓</button>
              <button onClick={() => resolve(i)} className="mini" style={{ color: c.green, borderColor: "rgba(95,212,154,0.3)", marginLeft: "auto" }}>Solved</button>
            </div>
          </div>
        ))}
        {list.length === 0 && <div style={{ fontFamily: F.mono, fontSize: 11, color: c.faint, padding: "20px 0", textAlign: "center" }}>All clear ✓</div>}
      </div>
    </Panel>
  );
}

/* ---------- content intelligence ---------- */

const INTEL = {
  Competitors: [
    { a: "Voice-AI platform X", b: "Shipped multi-language agent cloning", tag: "product" },
    { a: "Agency-automation tool Y", b: "New white-label tier for resellers", tag: "pricing" },
    { a: "Receptionist-AI startup Z", b: "Raised seed, pushing outbound calling", tag: "funding" },
  ],
  "X Signals": [
    { a: "Agency owners", b: "Complaining about per-minute voice pricing eating margin", tag: "pain" },
    { a: "Build-in-public crowd", b: "'White-label or die' takes trending this week", tag: "trend" },
    { a: "AI-voice niche", b: "Demand for HIPAA/compliance-ready agents rising", tag: "demand" },
  ],
  "Top Comments": [
    { a: "On a competitor demo", b: "\"But can I rebrand it fully for my clients?\"", tag: "objection" },
    { a: "On a voice-AI thread", b: "\"How fast can I spin one up per client?\"", tag: "objection" },
    { a: "On an agency post", b: "\"What's the markup I can actually keep?\"", tag: "objection" },
  ],
};

function ContentIntel() {
  const [tab, setTab] = useState("Competitors");
  return (
    <Panel span={8} delay={320}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <Label accent={c.cyan}>Content Intelligence · Fuel</Label>
        <div style={{ display: "flex", gap: 4 }}>
          {Object.keys(INTEL).map((tb) => (
            <button key={tb} onClick={() => setTab(tb)} className="tab" style={{ color: tab === tb ? c.bg : c.sub, background: tab === tb ? c.cyan : "transparent", borderColor: tab === tb ? c.cyan : c.line }}>
              {tb}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 4 }}>
        {INTEL[tab].map((it, i) => (
          <div key={i} className="intel" style={{ animationDelay: `${i * 60}ms` }}>
            <span style={{ fontFamily: F.mono, fontSize: 8.5, letterSpacing: "0.1em", textTransform: "uppercase", color: c.cyan, background: "rgba(99,184,203,0.12)", padding: "2px 7px", borderRadius: 20, alignSelf: "flex-start" }}>{it.tag}</span>
            <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 12.5, color: c.text, marginTop: 9 }}>{it.a}</div>
            <div style={{ fontFamily: F.body, fontSize: 12, color: c.sub, lineHeight: 1.4, marginTop: 3 }}>{it.b}</div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 9, color: c.faint, marginTop: 12, letterSpacing: "0.06em" }}>
        ↻ AUTO-PULLED VIA n8n · LAST SYNC 06:14 ET · PLACEHOLDER DATA
      </div>
    </Panel>
  );
}

/* ---------- flywheel / vision ---------- */

const FLY = ["Build a great white-label product", "Agencies win with their clients", "Agencies show the results", "More agencies join"];

function Flywheel() {
  return (
    <Panel span={4} delay={360} style={{ display: "flex", flexDirection: "column", background: `linear-gradient(160deg, ${c.panel} 0%, #0d1411 150%)` }}>
      <Label accent={c.green}>Flywheel · One-Page Strategy</Label>
      <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
        {FLY.map((f, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, color: c.green, width: 18, height: 18, borderRadius: "50%", border: `1px solid rgba(95,212,154,0.35)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</span>
            <span style={{ fontFamily: F.body, fontSize: 12.5, color: c.sub }}>{f}</span>
            {i < FLY.length - 1 && <span style={{ marginLeft: "auto", color: c.faint }}>↓</span>}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${c.lineSoft}` }}>
        <div style={{ fontFamily: F.mono, fontSize: 9, letterSpacing: "0.12em", color: c.faint, textTransform: "uppercase", marginBottom: 6 }}>Vision</div>
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 15, color: c.text, lineHeight: 1.35, letterSpacing: "-0.01em" }}>
          The operating layer for <span style={{ color: c.amber }}>every agency's AI voice offering.</span>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- root ---------- */

export default function SonikaOS() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ background: c.bg, minHeight: "100vh", color: c.text, fontFamily: F.body, position: "relative", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; margin: 0; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: ${c.line}; border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        .bento { display: grid; grid-template-columns: repeat(12, 1fr); gap: 14px; }
        .span-3 { grid-column: span 3; } .span-4 { grid-column: span 4; }
        .span-5 { grid-column: span 5; } .span-8 { grid-column: span 8; }
        .span-12 { grid-column: span 12; }
        .panel {
          background: ${c.panel}; border: 1px solid ${c.line}; border-radius: 16px;
          padding: 20px; position: relative;
          opacity: 0; transform: translateY(10px);
          animation: rise 0.55s cubic-bezier(.2,.7,.3,1) forwards;
          transition: border-color .25s, transform .25s;
        }
        .panel:hover { border-color: ${c.faint}; }
        .tilegrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .tile { border-radius: 12px; padding: 14px; opacity: 0; transform: translateY(8px); animation: rise .5s ease forwards; transition: transform .2s; }
        .tile:hover { transform: translateY(-3px); }
        .intel { display: flex; flex-direction: column; background: ${c.panel2}; border: 1px solid ${c.lineSoft}; border-radius: 12px; padding: 13px; opacity: 0; animation: rise .45s ease forwards; transition: border-color .2s; }
        .intel:hover { border-color: rgba(99,184,203,0.4); }
        .skillbtn { font-family: ${F.body}; font-size: 12.5px; color: ${c.text}; background: ${c.panel2}; border: 1px solid ${c.lineSoft}; border-radius: 8px; padding: 7px 12px; cursor: pointer; transition: all .2s; }
        .skillbtn:hover { border-color: ${c.amber}; background: ${c.amberDim}; }
        .tab { font-family: ${F.mono}; font-size: 10px; letter-spacing: .04em; text-transform: uppercase; padding: 5px 11px; border-radius: 7px; border: 1px solid; cursor: pointer; transition: all .2s; }
        .goal { display: flex; align-items: center; gap: 11px; padding: 9px 8px; border-radius: 8px; background: transparent; border: none; cursor: pointer; text-align: left; width: 100%; transition: background .15s; }
        .goal:hover { background: ${c.panel2}; }
        .check { width: 18px; height: 18px; border-radius: 6px; border: 1px solid; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all .2s; }
        .mini { font-family: ${F.mono}; font-size: 9.5px; letter-spacing: .04em; text-transform: uppercase; background: transparent; border: 1px solid; border-radius: 6px; padding: 4px 9px; cursor: pointer; transition: all .2s; }
        .mini:hover { filter: brightness(1.3); }
        .qitem { background: ${c.panel2}; border: 1px solid ${c.lineSoft}; border-radius: 10px; padding: 11px; transition: border-color .2s; }
        .qitem:hover { border-color: ${c.faint}; }
        .arrow { font-family: ${F.mono}; font-size: 12px; color: ${c.sub}; background: transparent; border: 1px solid ${c.line}; border-radius: 6px; width: 24px; height: 22px; cursor: pointer; transition: all .2s; }
        .arrow:hover { color: ${c.amber}; border-color: ${c.amber}; }
        .barfill::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.5), transparent); animation: shimmer 2.4s infinite; }
        .wbar { animation: wave 1.1s ease-in-out infinite; height: 40%; }
        .pulse { animation: pulse 2s ease-in-out infinite; }
        @keyframes rise { to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(250%); } }
        @keyframes wave { 0%,100% { height: 25%; } 50% { height: 100%; } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
        @media (max-width: 920px) {
          .bento > .panel { grid-column: span 12 !important; }
          .tilegrid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>

      {/* atmosphere */}
      <div style={{ position: "absolute", top: -200, right: -150, width: 600, height: 600, background: "radial-gradient(circle, rgba(255,176,32,0.08) 0%, transparent 65%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${c.lineSoft} 1px, transparent 1px), linear-gradient(90deg, ${c.lineSoft} 1px, transparent 1px)`, backgroundSize: "60px 60px", opacity: 0.25, pointerEvents: "none" }} />

      <div style={{ position: "relative", maxWidth: 1340, margin: "0 auto", padding: "28px 26px 40px" }}>
        <TopBar now={now} />
        <div className="bento">
          <Launchpad />
          <Mission now={now} />
          <Scoreboard />
          <Cascade />
          <AITeam />
          <Decisions />
          <ContentIntel />
          <Flywheel />
        </div>
      </div>
    </div>
  );
}
