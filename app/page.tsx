// @ts-nocheck
'use client'
import { useState, useEffect, useCallback, useMemo, useRef } from "react";

const todayStr = () => new Date().toISOString().split("T")[0];
const fmtDate = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const fmtDateLong = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const uid = () => Math.random().toString(36).slice(2, 9);
const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const weekKey = () => { const d = new Date(), jan1 = new Date(d.getFullYear(), 0, 1); return `${d.getFullYear()}-W${Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7)}`; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const LS = {
  get: (k, fb) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : fb; } catch { return fb; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

/* ─── DESIGN TOKENS ─────────────────────────────────────────────────────── */
const C = {
  green: '#3A7D54', greenHover: '#2E6343', greenFaint: '#F0FAF4', greenLight: '#D6EFE2',
  gold: '#B8840F', goldFaint: '#FFFBF0', goldLight: '#FDE9A0',
  purple: '#5E53A0', purpleFaint: '#F6F4FF', purpleLight: '#DDD9FF',
  blue: '#2461C8', blueFaint: '#EFF4FF', blueLight: '#C6D9FF',
  red: '#C81F1F', redFaint: '#FFF4F4',
  orange: '#C86010',
  teal: '#0A8A80', tealFaint: '#F0FAFA',
  ink: '#0F172A', body: '#374151', muted: '#6B7280', faint: '#A1A8B3',
  border: 'rgba(15,23,42,0.09)', borderFaint: 'rgba(15,23,42,0.05)',
  surface: '#F3F2EE', card: '#FFFFFF',
  sb: '#0C1018', sbBorder: 'rgba(255,255,255,0.06)', sbMuted: '#5C636E',
  sbText: '#BCC5D0', sbLabel: '#42484F', sbActive: 'rgba(58,125,84,0.16)', sbActiveText: '#52B872',
};
const SH = {
  card: '0 1px 2px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.045)',
  raised: '0 2px 4px rgba(0,0,0,0.05), 0 10px 28px rgba(0,0,0,0.07)',
  modal: '0 24px 80px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.10)',
};

/* ─── DATA ──────────────────────────────────────────────────────────────── */
const QUOTES = [
  "We are what we repeatedly do. Excellence is not an act, but a habit. — Aristotle",
  "Discipline is the bridge between goals and accomplishment. — Jim Rohn",
  "The secret of your future is hidden in your daily routine. — Mike Murdock",
  "You don't rise to the level of your goals. You fall to the level of your systems. — James Clear",
  "Don't count the days. Make the days count. — Muhammad Ali",
  "Success is the sum of small efforts, repeated day in and day out. — Robert Collier",
  "The pain of discipline weighs ounces. The pain of regret weighs tons.",
  "A year from now you'll wish you had started today. — Karen Lamb",
  "Motivation gets you started. Habit keeps you going. — Jim Ryun",
  "Do something today that your future self will thank you for.",
];
const PALETTE = ["#3A7D54","#5E53A0","#B8840F","#2461C8","#C81F1F","#C86010","#0A8A80","#8B3A7A"];
const DEFAULT_HABITS = [
  { id: uid(), name: "Workout", category: "Health", color: "#3A7D54", order: 0 },
  { id: uid(), name: "Prayer / Meditation", category: "Spirit", color: "#5E53A0", order: 1 },
  { id: uid(), name: "Deep Work", category: "Career", color: "#B8840F", order: 2 },
  { id: uid(), name: "Reading", category: "Mind", color: "#2461C8", order: 3 },
  { id: uid(), name: "10,000 Steps", category: "Health", color: "#0A8A80", order: 4 },
  { id: uid(), name: "Healthy Eating", category: "Health", color: "#3A7D54", order: 5 },
];
const REFLECT_PROMPTS = [
  { key: "accomplish", label: "What did I accomplish?" },
  { key: "avoided",   label: "What did I procrastinate on?" },
  { key: "proud",     label: "What am I most proud of?" },
  { key: "mistakes",  label: "What mistakes did I make?" },
  { key: "lessons",   label: "What lessons did I learn?" },
  { key: "improve",   label: "What will I do differently?" },
];
const LEGACY_PROMPTS = [
  { key: "remembered", label: "If my life ended today, what would I be remembered for?" },
  { key: "becoming",   label: "Am I becoming the person I want to be?" },
  { key: "meaningful", label: "What meaningful actions did I take this week?" },
  { key: "regrets",    label: "What regrets am I creating by avoiding important work?" },
  { key: "legacy",     label: "What legacy do I want to leave behind?" },
];

/* ─── ICONS ─────────────────────────────────────────────────────────────── */
const IP = {
  dashboard:  <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  plan:       <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></>,
  journal:    <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="10" y1="9" x2="16" y2="9"/><line x1="10" y1="13" x2="14" y2="13"/></>,
  legacy:     <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></>,
  analytics:  <><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="8" rx="1"/><rect x="12" y="6" width="3" height="12" rx="1"/><rect x="17" y="13" width="3" height="5" rx="1"/></>,
  motivation: <><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></>,
  check:      <><polyline points="20 6 9 17 4 12"/></>,
  plus:       <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  trash:      <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></>,
  edit:       <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
  arrow:      <><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></>,
  back:       <><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>,
  close:      <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
  menu:       <><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></>,
  search:     <><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>,
  download:   <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
  upload:     <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>,
  lock:       <><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  fire:       <><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></>,
  target:     <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
  warning:    <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
  info:       <><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></>,
};
const Icon = ({ n, size = 18, color = "currentColor", style: s }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, ...s }}>{IP[n]}</svg>
);

/* ─── SHARED UI ─────────────────────────────────────────────────────────── */
const Card = ({ children, style, onClick }) => (
  <div onClick={onClick} style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: SH.card, padding: '22px 24px', marginBottom: 14, ...(onClick ? { cursor: 'pointer' } : {}), ...style }}>{children}</div>
);
const Label = ({ children, color }) => (
  <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: color || C.muted, margin: '0 0 7px' }}>{children}</p>
);
const Input = ({ style: s, ...props }) => (
  <input style={{ width: '100%', border: `1.5px solid ${C.border}`, borderRadius: 9, padding: '10px 13px', fontSize: 14, background: '#fff', color: C.ink, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.15s', ...s }} {...props} />
);
const Textarea = ({ style: s, ...props }) => (
  <textarea style={{ width: '100%', border: `1.5px solid ${C.border}`, borderRadius: 9, padding: '10px 13px', fontSize: 14, background: '#fff', color: C.ink, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical', minHeight: 88, lineHeight: 1.7, transition: 'border-color 0.15s', ...s }} {...props} />
);
const Btn = ({ variant = 'primary', size = 'md', children, ...props }) => {
  const bg = { primary: C.green, gold: C.gold, purple: C.purple, danger: C.red, ghost: 'transparent', outline: '#fff' }[variant] || '#fff';
  const col = ['primary','gold','purple','danger'].includes(variant) ? '#fff' : C.body;
  const border = variant === 'outline' ? `1.5px solid ${C.border}` : 'none';
  const pad = size === 'sm' ? '7px 14px' : size === 'lg' ? '12px 28px' : '9px 18px';
  return (
    <button style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: pad, borderRadius: 9, fontSize: size === 'sm' ? 12 : 13, fontWeight: 600, cursor: 'pointer', border, background: bg, color: col, fontFamily: 'inherit', letterSpacing: '0.01em', transition: 'opacity 0.15s, box-shadow 0.15s', boxShadow: ['primary','gold','purple','danger'].includes(variant) ? `0 1px 4px rgba(0,0,0,0.18), 0 2px 8px ${bg}55` : 'none' }} {...props}>{children}</button>
  );
};
const Badge = ({ label, color, bg }) => (
  <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 20, background: bg || color + '18', color: color, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{label}</span>
);
const ProgressBar = ({ pct, color, height = 5 }) => (
  <div style={{ height, borderRadius: height, background: C.borderFaint, overflow: 'hidden' }}>
    <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: height, transition: 'width 0.6s ease' }} />
  </div>
);
const Divider = () => <div style={{ height: 1, background: C.borderFaint, margin: '4px 0 18px' }} />;
const PageHeader = ({ title, sub }) => (
  <div style={{ marginBottom: 24 }}>
    <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px', color: C.ink, margin: '0 0 4px' }}>{title}</h1>
    <p style={{ fontSize: 13.5, color: C.muted, margin: 0, lineHeight: 1.5 }}>{sub}</p>
    <div style={{ height: 2, width: 40, borderRadius: 2, background: C.green, marginTop: 14 }} />
  </div>
);

/* ─── SUB-COMPONENTS ────────────────────────────────────────────────────── */
const LifeArc = ({ birthYear }) => {
  const LIFE = 80, age = new Date().getFullYear() - (birthYear || 2002);
  const pct = clamp(age / LIFE, 0, 1), r = 38, circ = 2 * Math.PI * r;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <svg width={96} height={96} viewBox="0 0 96 96">
        <circle cx={48} cy={48} r={r} fill="none" stroke={C.borderFaint} strokeWidth={8} />
        <circle cx={48} cy={48} r={r} fill="none" stroke={C.gold} strokeWidth={8}
          strokeDasharray={`${pct * circ} ${circ}`} strokeDashoffset={circ * 0.25} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1.2s ease' }} />
        <text x={48} y={44} textAnchor="middle" fontSize="17" fontWeight="800" fill={C.ink}>{age}</text>
        <text x={48} y={58} textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.muted}>yrs lived</text>
        <text x={48} y={70} textAnchor="middle" fontSize="7.5" fill={C.faint}>of ~{LIFE}</text>
      </svg>
      <p style={{ fontSize: 10.5, color: C.faint, margin: 0, fontWeight: 600 }}>~{LIFE - age}y left</p>
    </div>
  );
};

const Heatmap = ({ completions, habitId, color }) => {
  const WEEKS = 18, now = new Date();
  const start = new Date(now); start.setDate(start.getDate() - WEEKS * 7 + 1);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    const k = d.toISOString().split('T')[0];
    return { k, done: habitId ? (completions[k]||[]).includes(habitId) : (completions[k]||[]).length > 0, future: d > now, date: d };
  });
  const cols = Array.from({ length: WEEKS }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', gap: 3, marginBottom: 4 }}>
        {cols.map((col, wi) => { const f = col.find(c => c.date.getDate() === 1); return <div key={wi} style={{ width: 11, flexShrink: 0, fontSize: 8.5, color: C.faint, textAlign: 'center' }}>{f ? MN[f.date.getMonth()] : ''}</div>; })}
      </div>
      <div style={{ display: 'flex', gap: 3 }}>
        {cols.map((col, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {col.map(cell => <div key={cell.k} title={cell.k} style={{ width: 11, height: 11, borderRadius: 2, background: cell.future ? 'transparent' : cell.done ? color : C.borderFaint, border: cell.future ? `1px dashed ${C.borderFaint}` : 'none' }} />)}
          </div>
        ))}
      </div>
    </div>
  );
};

const BarChart = ({ data, color, height = 72 }) => {
  const max = Math.max(...data.map(d => d.v), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: height + 22 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, height: '100%' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', width: '100%', gap: 4 }}>
            {d.v > 0 && <span style={{ fontSize: 9, color: C.muted, fontWeight: 600 }}>{d.v}%</span>}
            <div style={{ width: '100%', background: i === data.length-1 ? color : color + '55', borderRadius: '4px 4px 0 0', height: `${(d.v/max)*100}%`, minHeight: d.v > 0 ? 3 : 0, transition: 'height 0.5s ease' }} />
          </div>
          <span style={{ fontSize: 9.5, color: C.faint, marginTop: 5, fontWeight: 500 }}>{d.l}</span>
        </div>
      ))}
    </div>
  );
};

const Ring = ({ pct, size = 52, stroke = 5, color, label }) => {
  const r = (size-stroke)/2, circ = 2*Math.PI*r, cx = size/2;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={C.borderFaint} strokeWidth={stroke} />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${(pct/100)*circ} ${circ}`} strokeDashoffset={circ*0.25} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }} />
        <text x={cx} y={cx+4} textAnchor="middle" fontSize={size*0.2} fontWeight="800" fill={C.ink}>{pct}%</text>
      </svg>
      {label && <span style={{ fontSize: 10.5, color: C.muted, fontWeight: 600 }}>{label}</span>}
    </div>
  );
};

const NudgeBanner = ({ habits, completions }) => {
  const missed = useMemo(() => {
    return habits.filter(h => {
      let streak = 0;
      for (let i = 1; i <= 5; i++) { const d = new Date(); d.setDate(d.getDate()-i); const k = d.toISOString().split('T')[0]; if (!(completions[k]||[]).includes(h.id)) streak++; else break; }
      return streak >= 3 ? (h._miss = streak) || true : false;
    });
  }, [habits, completions]);
  if (!missed.length) return null;
  return (
    <div style={{ background: '#FFF8EC', border: `1px solid #F5C842`, borderRadius: 12, padding: '13px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#FEE89A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon n="warning" size={17} color={C.gold} />
      </div>
      <div>
        <p style={{ fontWeight: 700, fontSize: 13.5, color: '#7A5A00', margin: '0 0 3px' }}>Streak at risk</p>
        <p style={{ fontSize: 12.5, color: '#9A7010', margin: 0, lineHeight: 1.55 }}>
          {missed.map(h => h.name).join(', ')} — {missed.length === 1 ? 'this habit hasn\'t' : 'these habits haven\'t'} been completed in 3+ days. Don't break the chain.
        </p>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, sub, color, bg, icon }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 13, padding: '16px 18px', boxShadow: SH.card }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
      <Label color={C.muted}>{label}</Label>
      {icon && <div style={{ width: 30, height: 30, borderRadius: 8, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n={icon} size={14} color={color} /></div>}
    </div>
    <div style={{ fontSize: 24, fontWeight: 800, color: C.ink, letterSpacing: '-0.5px', lineHeight: 1 }}>{value}</div>
    {sub && <p style={{ fontSize: 11, color: C.faint, margin: '5px 0 0', fontWeight: 500 }}>{sub}</p>}
  </div>
);

/* ─── MAIN APP ──────────────────────────────────────────────────────────── */
export default function App() {
  const [page, setPage]               = useState("dashboard");
  const [habits, setHabits]           = useState(() => LS.get("hbt_v2", DEFAULT_HABITS));
  const [completions, setCompletions] = useState(() => LS.get("cmp_v2", {}));
  const [plans, setPlans]             = useState(() => LS.get("pln_v2", {}));
  const [reflections, setReflections] = useState(() => LS.get("rfl_v2", {}));
  const [legacy, setLegacy]           = useState(() => LS.get("lgc_v2", {}));
  const [settings, setSettings]       = useState(() => LS.get("stg_v2", { birthYear: 2002, startDate: todayStr(), mission: "", goals: [], weekRating: {} }));
  const [modalHabit, setModalHabit]   = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast]             = useState(null);
  const fileInputRef = useRef();

  const TODAY = todayStr();

  useEffect(() => { LS.set("hbt_v2", habits); }, [habits]);
  useEffect(() => { LS.set("cmp_v2", completions); }, [completions]);
  useEffect(() => { LS.set("pln_v2", plans); }, [plans]);
  useEffect(() => { LS.set("rfl_v2", reflections); }, [reflections]);
  useEffect(() => { LS.set("lgc_v2", legacy); }, [legacy]);
  useEffect(() => { LS.set("stg_v2", settings); }, [settings]);

  const showToast = (msg, type = "ok") => { setToast({ msg, type }); setTimeout(() => setToast(null), 2600); };

  const todayDone  = completions[TODAY] || [];
  const todayScore = habits.length > 0 ? Math.round((todayDone.length / habits.length) * 100) : 0;
  const scoreColor = todayScore >= 80 ? C.green : todayScore >= 50 ? C.gold : C.red;

  const toggle = (hid) => setCompletions(prev => {
    const cur = prev[TODAY] || [];
    return { ...prev, [TODAY]: cur.includes(hid) ? cur.filter(x => x !== hid) : [...cur, hid] };
  });

  const getStreak = useCallback((hid) => {
    let s = 0; const d = new Date();
    if (!(completions[TODAY] || []).includes(hid)) d.setDate(d.getDate() - 1);
    while (s < 365) { const k = d.toISOString().split('T')[0]; if ((completions[k]||[]).includes(hid)) { s++; d.setDate(d.getDate()-1); } else break; }
    return s;
  }, [completions, TODAY]);

  const getMonthPct = useCallback((hid) => {
    const n = new Date(), y = n.getFullYear(), m = n.getMonth(), dd = n.getDate();
    let done = 0;
    for (let day = 1; day <= dd; day++) { const k = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`; if ((completions[k]||[]).includes(hid)) done++; }
    return Math.round((done/dd)*100);
  }, [completions]);

  const get7DayPct = useCallback((hid) => {
    let done = 0;
    for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate()-i); if ((completions[d.toISOString().split('T')[0]]||[]).includes(hid)) done++; }
    return Math.round((done/7)*100);
  }, [completions]);

  const weeklyBar = useMemo(() => {
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    return Array.from({length:7}, (_,i) => { const d = new Date(); d.setDate(d.getDate()-(6-i)); const k = d.toISOString().split('T')[0]; const n=(completions[k]||[]).length; return { l: days[d.getDay()], v: habits.length>0 ? Math.round((n/habits.length)*100) : 0 }; });
  }, [completions, habits]);

  const monthlyBar = useMemo(() => {
    const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], now = new Date();
    return Array.from({length:6}, (_,i) => { const d = new Date(now.getFullYear(), now.getMonth()-(5-i), 1); const y=d.getFullYear(), mo=d.getMonth(); const isCur = y===now.getFullYear()&&mo===now.getMonth(); const cd = isCur ? now.getDate() : getDaysInMonth(y,mo); let tot=0; for(let day=1;day<=cd;day++){const k=`${y}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;tot+=habits.length>0?((completions[k]||[]).length/habits.length)*100:0;} return {l:MN[mo],v:Math.round(tot/cd)}; });
  }, [completions, habits]);

  const saveHabit = (data) => {
    if (data.id) { setHabits(prev => prev.map(h => h.id === data.id ? { ...h, ...data } : h)); showToast("Habit updated"); }
    else { setHabits(prev => [...prev, { ...data, id: uid(), order: prev.length }]); showToast("Habit added"); }
    setModalHabit(null);
  };
  const deleteHabit = (hid) => { setHabits(prev => prev.filter(h => h.id !== hid)); showToast("Habit removed", "info"); };
  const moveHabit = (hid, dir) => setHabits(prev => {
    const s = [...prev].sort((a,b)=>a.order-b.order), idx=s.findIndex(h=>h.id===hid), to=clamp(idx+dir,0,s.length-1);
    if(to===idx) return prev; [s[idx].order,s[to].order]=[s[to].order,s[idx].order]; return [...s];
  });

  const exportData = () => {
    const blob = new Blob([JSON.stringify({habits,completions,plans,reflections,legacy,settings,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
    const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`discipline-${TODAY}.json`; a.click(); showToast("Exported");
  };
  const importData = (e) => {
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader(); r.onload=(ev)=>{ try { const d=JSON.parse(ev.target.result); if(d.habits) setHabits(d.habits); if(d.completions) setCompletions(d.completions); if(d.plans) setPlans(d.plans); if(d.reflections) setReflections(d.reflections); if(d.legacy) setLegacy(d.legacy); if(d.settings) setSettings(d.settings); showToast("Imported"); } catch { showToast("Invalid file","err"); } };
    r.readAsText(f);
  };

  const navigate = (p) => { setPage(p); setSidebarOpen(false); window.scrollTo(0,0); };

  const NAV = [
    { section: 'TRACK',   items: [{ id:'dashboard',label:'Dashboard',icon:'dashboard'},{ id:'plan',label:'Tomorrow',icon:'plan'}] },
    { section: 'REFLECT', items: [{ id:'journal',label:'Journal',icon:'journal'},{ id:'legacy',label:'Legacy',icon:'legacy'}] },
    { section: 'INSIGHT', items: [{ id:'analytics',label:'Analytics',icon:'analytics'},{ id:'motivation',label:'Goals',icon:'motivation'}] },
  ];

  /* ── PAGE: DASHBOARD ── */
  const PageDashboard = () => {
    const hr = new Date().getHours();
    const greeting = hr<12 ? 'Good Morning' : hr<17 ? 'Good Afternoon' : 'Good Evening';
    const sorted = [...habits].sort((a,b)=>a.order-b.order);
    const bestStreak = habits.reduce((m,h)=>Math.max(m,getStreak(h.id)),0);
    const weekAvg = Math.round(weeklyBar.reduce((a,d)=>a+d.v,0)/7);

    return (
      <div>
        {/* Header */}
        <div style={{ marginBottom: 26 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: C.green, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 6px' }}>{greeting}</p>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', color: C.ink, margin: '0 0 3px' }}>Your Dashboard</h1>
          <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{fmtDateLong(TODAY)}</p>
        </div>

        <NudgeBanner habits={habits} completions={completions} />

        {/* Score hero */}
        <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 12 }}>
          <div style={{ height: 4, background: `linear-gradient(90deg, ${scoreColor}, ${scoreColor}88)` }} />
          <div style={{ padding: '22px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', marginBottom: 18 }}>
              <div>
                <Label>Today's Completion</Label>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontSize: 56, fontWeight: 900, letterSpacing: '-2px', color: scoreColor, lineHeight: 1 }}>{todayScore}</span>
                  <span style={{ fontSize: 22, fontWeight: 400, color: C.faint }}>%</span>
                </div>
                <p style={{ fontSize: 12.5, color: C.muted, margin: '5px 0 0' }}>{todayDone.length} of {habits.length} habits completed</p>
              </div>
              <LifeArc birthYear={settings.birthYear||2002} />
            </div>
            <ProgressBar pct={todayScore} color={scoreColor} height={7} />
          </div>
        </Card>

        {/* Stat row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
          <StatCard label="Best Streak" value={`🔥 ${bestStreak}d`} color={C.orange} bg={C.goldFaint} icon="fire" />
          <StatCard label="Week Avg"    value={`${weekAvg}%`}        color={C.blue}   bg={C.blueFaint}  icon="analytics" />
          <StatCard label="Month Avg"   value={`${habits.length>0?Math.round(habits.reduce((a,h)=>a+getMonthPct(h.id),0)/habits.length):0}%`} color={C.purple} bg={C.purpleFaint} icon="target" />
        </div>

        {/* 7-day chart */}
        <Card>
          <Label>Weekly Performance</Label>
          <BarChart data={weeklyBar} color={C.green} height={64} />
        </Card>

        {/* Habits */}
        <Card style={{ padding: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px 14px' }}>
            <div>
              <p style={{ fontSize: 16, fontWeight: 700, color: C.ink, margin: '0 0 2px', letterSpacing: '-0.2px' }}>Today's Habits</p>
              <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{todayDone.length} done · {habits.length - todayDone.length} remaining</p>
            </div>
            <Btn onClick={() => setModalHabit({})} size="sm"><Icon n="plus" size={13} color="#fff" /> Add Habit</Btn>
          </div>
          <div style={{ borderTop: `1px solid ${C.borderFaint}` }}>
            {sorted.length === 0 && (
              <div style={{ textAlign: 'center', padding: '36px 24px', color: C.faint }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: C.greenFaint, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                  <Icon n="target" size={24} color={C.green} />
                </div>
                <p style={{ fontWeight: 600, fontSize: 14, color: C.body, margin: '0 0 4px' }}>No habits yet</p>
                <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>Add your first habit to begin tracking your progress.</p>
              </div>
            )}
            {sorted.map((h, i) => {
              const done = todayDone.includes(h.id);
              const streak = getStreak(h.id);
              const mp = getMonthPct(h.id);
              return (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 22px', borderBottom: i < sorted.length-1 ? `1px solid ${C.borderFaint}` : 'none', background: done ? '#FAFFFD' : 'transparent', transition: 'background 0.2s' }}>
                  {/* Reorder */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 1, flexShrink: 0 }}>
                    <button onClick={() => moveHabit(h.id,-1)} style={{ background:'none',border:'none',cursor:'pointer',padding:1,color:C.faint,fontSize:9,lineHeight:1,fontFamily:'inherit' }}>▲</button>
                    <button onClick={() => moveHabit(h.id,1)}  style={{ background:'none',border:'none',cursor:'pointer',padding:1,color:C.faint,fontSize:9,lineHeight:1,fontFamily:'inherit' }}>▼</button>
                  </div>
                  {/* Color dot */}
                  <div style={{ width: 3, height: 36, borderRadius: 2, background: h.color, flexShrink: 0 }} />
                  {/* Checkbox */}
                  <button onClick={() => toggle(h.id)} style={{ width: 28, height: 28, borderRadius: '50%', border: `2px solid ${done ? h.color : C.border}`, background: done ? h.color : 'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', outline:'none', transition:'all 0.2s', flexShrink:0 }}>
                    {done && <Icon n="check" size={13} color="#fff" />}
                  </button>
                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:7, flexWrap:'wrap' }}>
                      <span style={{ fontWeight:600, fontSize:14, color:done?C.faint:C.ink, textDecoration:done?'line-through':'none', transition:'all 0.2s' }}>{h.name}</span>
                      {h.category && <Badge label={h.category} color={h.color} />}
                      {streak > 0 && <span style={{ fontSize:11, color:C.orange, fontWeight:700, display:'flex', alignItems:'center', gap:2 }}><Icon n="fire" size={11} color={C.orange} />{streak}d</span>}
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div style={{ flex:1 }}><ProgressBar pct={mp} color={h.color} height={4} /></div>
                      <span style={{ fontSize:11, color:C.faint, fontWeight:600, flexShrink:0 }}>{mp}%</span>
                    </div>
                  </div>
                  {/* Actions */}
                  <div style={{ display:'flex', gap:2, flexShrink:0 }}>
                    <button onClick={() => setModalHabit(h)} style={{ width:30,height:30,borderRadius:8,border:'none',background:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:C.muted }}>
                      <Icon n="edit" size={14} color={C.faint} />
                    </button>
                    <button onClick={() => deleteHabit(h.id)} style={{ width:30,height:30,borderRadius:8,border:'none',background:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}>
                      <Icon n="trash" size={14} color={C.red} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Quote */}
        <Card style={{ background: 'linear-gradient(135deg,#0C1018,#1A2538)', border: 'none', boxShadow: SH.raised }}>
          <p style={{ fontSize: 10, fontWeight: 700, color: C.green, letterSpacing: '0.1em', textTransform: 'uppercase', margin: '0 0 10px' }}>Daily Wisdom</p>
          <p style={{ fontSize: 14.5, fontStyle: 'italic', color: '#B0BFCC', lineHeight: 1.75, margin: 0 }}>"{QUOTES[new Date().getDate() % QUOTES.length]}"</p>
        </Card>
      </div>
    );
  };

  /* ── PAGE: PLAN ── */
  const PagePlan = () => {
    const [local, setLocal] = useState(() => plans[TODAY] || { priorities: ['','',''], goals: '', tasks: '', reminders: '' });
    const [saved, setSaved] = useState(false);
    const upd = (k,v) => setLocal(l => ({...l,[k]:v}));
    const updP = (i,v) => setLocal(l => { const p=[...(l.priorities||['','',''])]; p[i]=v; return {...l,priorities:p}; });
    const save = () => { setPlans(prev=>({...prev,[TODAY]:local})); setSaved(true); setTimeout(()=>setSaved(false),2200); showToast("Plan saved"); };
    return (
      <div>
        <PageHeader title="Tomorrow's Plan" sub="Decide tonight. Execute with intention tomorrow." />
        <Card style={{ background: C.goldFaint, border: `1px solid ${C.goldLight}` }}>
          <Label color={C.gold}>Top 3 Priorities</Label>
          <p style={{ fontSize: 12.5, color: C.gold, margin: '-3px 0 16px', fontWeight: 500 }}>What must get done no matter what?</p>
          {[0,1,2].map(i => (
            <div key={i} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
              <div style={{ width:28,height:28,borderRadius:8,background:C.gold,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,color:'#fff',flexShrink:0 }}>{i+1}</div>
              <Input style={{ borderColor: C.goldLight }} placeholder={`Priority ${i+1}`} value={(local.priorities||['','',''])[i]||''} onChange={e=>updP(i,e.target.value)} />
            </div>
          ))}
        </Card>
        <Card>
          <Label>Goals for Tomorrow</Label>
          <Textarea placeholder="What do I want to achieve?" value={local.goals||''} onChange={e=>upd('goals',e.target.value)} />
        </Card>
        <Card>
          <Label>Time-Blocked Schedule</Label>
          <Textarea style={{ fontFamily:'monospace', fontSize:13, minHeight:130 }}
            placeholder={"5:30 AM — Wake up & cold shower\n6:00 AM — Workout\n8:00 AM — Deep work block 1\n12:00 PM — Lunch & walk\n2:00 PM — Deep work block 2"}
            value={local.tasks||''} onChange={e=>upd('tasks',e.target.value)} />
        </Card>
        <Card>
          <Label>Notes & Reminders</Label>
          <Textarea placeholder="Don't forget…" value={local.reminders||''} onChange={e=>upd('reminders',e.target.value)} />
        </Card>
        <Btn size="lg" onClick={save}>{saved ? '✓ Saved' : 'Save Plan'}</Btn>
      </div>
    );
  };

  /* ── PAGE: JOURNAL ── */
  const PageJournal = () => {
    const [local, setLocal]     = useState(() => reflections[TODAY] || {});
    const [viewDate, setViewDate] = useState(null);
    const [search, setSearch]   = useState('');
    const [saved, setSaved]     = useState(false);
    const entries = Object.entries(reflections).sort((a,b)=>b[0].localeCompare(a[0]));
    const filtered = search ? entries.filter(([k,v])=>k.includes(search)||Object.values(v).some(s=>String(s).toLowerCase().includes(search.toLowerCase()))) : entries;
    const save = () => { setReflections(prev=>({...prev,[TODAY]:{...local,date:TODAY}})); setSaved(true); setTimeout(()=>setSaved(false),2200); showToast("Reflection saved"); };
    const filled = REFLECT_PROMPTS.filter(p=>local[p.key]?.trim()).length;

    if (viewDate) {
      const entry = reflections[viewDate] || {};
      return (
        <div>
          <button onClick={()=>setViewDate(null)} style={{ display:'flex',alignItems:'center',gap:6,background:'none',border:'none',color:C.muted,cursor:'pointer',fontSize:13,fontWeight:600,marginBottom:20,padding:0,fontFamily:'inherit' }}>
            <Icon n="back" size={15} /> Back to Journal
          </button>
          <h1 style={{ fontSize:22,fontWeight:800,color:C.ink,margin:'0 0 4px',letterSpacing:'-0.3px' }}>{fmtDateLong(viewDate)}</h1>
          <p style={{ fontSize:12.5,color:C.muted,margin:'0 0 24px' }}>Reflection entry</p>
          {REFLECT_PROMPTS.map(p => entry[p.key] ? (
            <Card key={p.key} style={{ borderLeft: `3px solid ${C.purple}`, paddingLeft: 20 }}>
              <Label color={C.purple}>{p.label}</Label>
              <p style={{ fontSize:14,lineHeight:1.8,color:C.body,margin:0,whiteSpace:'pre-wrap' }}>{entry[p.key]}</p>
            </Card>
          ) : null)}
        </div>
      );
    }

    return (
      <div>
        <PageHeader title="Daily Reflection" sub="Honest self-examination is the root of all growth." />
        <Card style={{ background: C.purpleFaint, border: `1px solid ${C.purpleLight}`, padding: 0 }}>
          <div style={{ padding:'20px 22px 16px', borderBottom:`1px solid ${C.purpleLight}` }}>
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <div>
                <Label color={C.purple}>Today · {fmtDate(TODAY)}</Label>
                <p style={{ fontSize:16,fontWeight:700,color:C.ink,margin:0 }}>How was your day?</p>
              </div>
              <div style={{ display:'flex',gap:4 }}>
                {REFLECT_PROMPTS.map(p=><div key={p.key} style={{ width:8,height:8,borderRadius:'50%',background:local[p.key]?.trim()?C.purple:C.purpleLight }} />)}
              </div>
            </div>
          </div>
          <div style={{ padding: '18px 22px' }}>
            {REFLECT_PROMPTS.map(p => (
              <div key={p.key} style={{ marginBottom:16 }}>
                <Label color={C.purple}>{p.label}</Label>
                <Textarea style={{ minHeight:68, borderColor:C.purpleLight, background:'rgba(255,255,255,0.7)' }}
                  placeholder="Write honestly…" value={local[p.key]||''} onChange={e=>setLocal(l=>({...l,[p.key]:e.target.value}))} />
              </div>
            ))}
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <span style={{ fontSize:12,color:C.faint }}>{filled} of {REFLECT_PROMPTS.length} answered</span>
              <Btn variant="purple" onClick={save}>{saved?'✓ Saved':'Save Reflection'}</Btn>
            </div>
          </div>
        </Card>

        {entries.length > 0 && (
          <>
            <div style={{ display:'flex',alignItems:'center',gap:12,margin:'22px 0 14px' }}>
              <p style={{ fontSize:15,fontWeight:700,color:C.ink,margin:0,flex:1 }}>Past Entries</p>
              <div style={{ position:'relative',width:200 }}>
                <Input style={{ paddingLeft:34,fontSize:13 }} placeholder="Search entries…" value={search} onChange={e=>setSearch(e.target.value)} />
                <Icon n="search" size={13} color={C.faint} style={{ position:'absolute',left:11,top:'50%',transform:'translateY(-50%)' }} />
              </div>
            </div>
            {filtered.map(([date,entry]) => {
              const f = REFLECT_PROMPTS.filter(p=>entry[p.key]).length;
              const preview = REFLECT_PROMPTS.map(p=>entry[p.key]).find(v=>v)?.slice(0,80)||'';
              return (
                <Card key={date} onClick={()=>setViewDate(date)} style={{ display:'flex',alignItems:'center',gap:14,padding:'14px 18px' }}>
                  <div style={{ width:40,height:40,borderRadius:11,background:C.purpleFaint,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                    <Icon n="journal" size={18} color={C.purple} />
                  </div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:3 }}>
                      <span style={{ fontWeight:700,fontSize:14,color:C.ink }}>{fmtDate(date)}</span>
                      <Badge label={`${f}/${REFLECT_PROMPTS.length}`} color={C.purple} />
                    </div>
                    {preview && <p style={{ fontSize:12,color:C.faint,margin:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{preview}…</p>}
                  </div>
                  <Icon n="arrow" size={14} color={C.faint} />
                </Card>
              );
            })}
          </>
        )}
      </div>
    );
  };

  /* ── PAGE: LEGACY ── */
  const PageLegacy = () => {
    const [local, setLocal] = useState(()=>legacy.current||{});
    const [saved, setSaved] = useState(false);
    const save = ()=>{ setLegacy(prev=>({...prev,current:local})); setSaved(true); setTimeout(()=>setSaved(false),2200); showToast("Saved"); };
    const filled = LEGACY_PROMPTS.filter(p=>local[p.key]?.trim()).length;
    const daysSince = Math.floor((new Date()-new Date(settings.startDate||TODAY))/86400000);
    return (
      <div>
        <PageHeader title="Your Legacy" sub="Time is finite. Are you spending yours deliberately?" />
        <Card style={{ background:'linear-gradient(135deg,#0C1018,#1A2538)',border:'none',padding:'28px 26px',marginBottom:14 }}>
          <p style={{ fontSize:10,fontWeight:700,color:C.green,letterSpacing:'0.1em',textTransform:'uppercase',margin:'0 0 12px' }}>Journey Counter</p>
          <div style={{ display:'flex',alignItems:'baseline',gap:8,marginBottom:6 }}>
            <span style={{ fontSize:52,fontWeight:900,color:C.gold,letterSpacing:'-2px',lineHeight:1 }}>{daysSince}</span>
            <span style={{ fontSize:16,color:'#6B7A8D',fontWeight:500 }}>days of deliberate living</span>
          </div>
          <p style={{ fontSize:13,fontStyle:'italic',color:'#4A5668',lineHeight:1.7,margin:'14px 0 0',borderTop:'1px solid rgba(255,255,255,0.06)',paddingTop:14 }}>
            "Most people overestimate what they can do in a day, and underestimate what they can do in a year."
          </p>
        </Card>
        <Card style={{ background:C.goldFaint,border:`1px solid ${C.goldLight}` }}>
          <div style={{ display:'flex',gap:12,alignItems:'flex-start' }}>
            <Icon n="info" size={16} color={C.gold} style={{ marginTop:1 }} />
            <p style={{ fontSize:13,color:C.gold,margin:0,lineHeight:1.65,fontWeight:500 }}>
              This section is about clarity, not guilt. Writing these answers honestly creates the accountability that drives real change.
              <strong style={{ display:'block',marginTop:4,color:C.gold }}>{filled} of {LEGACY_PROMPTS.length} prompts answered.</strong>
            </p>
          </div>
        </Card>
        {LEGACY_PROMPTS.map(p => (
          <Card key={p.key} style={{ borderLeft:`3px solid ${C.gold}` }}>
            <Label color={C.gold}>{p.label}</Label>
            <Textarea placeholder="Be radically honest…" value={local[p.key]||''} onChange={e=>setLocal(l=>({...l,[p.key]:e.target.value}))} />
          </Card>
        ))}
        <Btn variant="gold" size="lg" onClick={save}>{saved?'✓ Saved':'Save Reflections'}</Btn>
      </div>
    );
  };

  /* ── PAGE: ANALYTICS ── */
  const PageAnalytics = () => {
    const sorted = useMemo(()=>[...habits].map(h=>({...h,mp:getMonthPct(h.id),streak:getStreak(h.id),wp:get7DayPct(h.id)})).sort((a,b)=>b.mp-a.mp),[habits]);
    const totalDays = Object.keys(completions).length;
    const totalCI   = Object.values(completions).reduce((a,v)=>a+v.length,0);
    const avgPD     = totalDays>0?(totalCI/totalDays).toFixed(1):0;
    const bestS     = habits.reduce((m,h)=>Math.max(m,getStreak(h.id)),0);
    return (
      <div>
        <PageHeader title="Analytics" sub="What gets measured gets improved." />
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14 }}>
          <StatCard label="Days Tracked"    value={totalDays} color={C.blue}   bg={C.blueFaint}   icon="plan" />
          <StatCard label="Total Check-ins" value={totalCI}   color={C.green}  bg={C.greenFaint}  icon="check" />
          <StatCard label="Avg/Day"         value={avgPD}     color={C.gold}   bg={C.goldFaint}   icon="analytics" />
          <StatCard label="Best Streak"     value={`🔥 ${bestS}d`} color={C.orange} bg="#FFF4ED" icon="fire" />
        </div>
        <Card>
          <Label>Last 7 Days</Label>
          <BarChart data={weeklyBar} color={C.green} height={68} />
        </Card>
        <Card>
          <Label>6-Month Trend</Label>
          <BarChart data={monthlyBar} color={C.purple} height={68} />
        </Card>
        <Card>
          <Label>Habit Performance — This Month</Label>
          {sorted.length===0 && <p style={{ color:C.faint,fontSize:13 }}>No habits yet.</p>}
          <div style={{ display:'flex',flexDirection:'column',gap:16 }}>
            {sorted.map((h,i) => (
              <div key={h.id}>
                <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7 }}>
                  <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                    <span style={{ fontSize:11,fontWeight:800,color:i===0?C.gold:C.faint,width:20 }}>#{i+1}</span>
                    <div style={{ width:10,height:10,borderRadius:'50%',background:h.color }} />
                    <span style={{ fontSize:14,fontWeight:600,color:C.ink }}>{h.name}</span>
                    {h.streak>0 && <span style={{ fontSize:11,color:C.orange,fontWeight:700 }}>🔥{h.streak}</span>}
                  </div>
                  <div style={{ display:'flex',gap:12,alignItems:'center' }}>
                    <span style={{ fontSize:11,color:C.faint }}>7d: {h.wp}%</span>
                    <span style={{ fontSize:14,fontWeight:800,color:h.mp>=80?C.green:h.mp>=50?C.gold:C.red }}>{h.mp}%</span>
                  </div>
                </div>
                <ProgressBar pct={h.mp} color={h.color} height={5} />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <Label>Activity Heatmap — 18 Weeks</Label>
          {habits.slice(0,6).map(h => (
            <div key={h.id} style={{ marginBottom:18 }}>
              <div style={{ display:'flex',alignItems:'center',gap:7,marginBottom:8 }}>
                <div style={{ width:8,height:8,borderRadius:'50%',background:h.color }} />
                <span style={{ fontSize:12.5,fontWeight:600,color:C.body }}>{h.name}</span>
              </div>
              <Heatmap completions={completions} habitId={h.id} color={h.color} />
            </div>
          ))}
        </Card>
        <Card>
          <Label>Reflection Frequency — Last 30 Days</Label>
          <div style={{ display:'flex',gap:3,flexWrap:'wrap',marginBottom:8 }}>
            {Array.from({length:30},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-(29-i)); const k=d.toISOString().split('T')[0]; const has=!!reflections[k]; return <div key={k} title={k} style={{ width:22,height:22,borderRadius:5,background:has?C.purple:C.borderFaint,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,color:has?'#fff':C.faint,fontWeight:700 }}>{d.getDate()}</div>; })}
          </div>
          <p style={{ fontSize:12,color:C.faint,margin:0 }}>{Object.keys(reflections).length} total entries</p>
        </Card>
      </div>
    );
  };

  /* ── PAGE: GOALS ── */
  const PageMotivation = () => {
    const [local, setLocal]     = useState(settings);
    const [newGoal, setNewGoal] = useState('');
    const [saved, setSaved]     = useState(false);
    const thisWeek = weekKey();
    const rating   = local.weekRating?.[thisWeek] || 0;
    const daysSince = Math.floor((new Date()-new Date(local.startDate||TODAY))/86400000);
    const save = ()=>{ setSettings(local); setSaved(true); setTimeout(()=>setSaved(false),2200); showToast("Saved"); };
    const addGoal = ()=>{ if(!newGoal.trim()) return; setLocal(l=>({...l,goals:[...(l.goals||[]),{id:uid(),text:newGoal,done:false,addedAt:TODAY}]})); setNewGoal(''); };
    const toggleGoal = id=>setLocal(l=>({...l,goals:l.goals.map(g=>g.id===id?{...g,done:!g.done}:g)}));
    const removeGoal = id=>setLocal(l=>({...l,goals:l.goals.filter(g=>g.id!==id)}));
    const setRating  = r=>setLocal(l=>({...l,weekRating:{...(l.weekRating||{}),[thisWeek]:r}}));
    const goalsDone  = (local.goals||[]).filter(g=>g.done).length;
    const goalsPct   = local.goals?.length>0 ? Math.round((goalsDone/local.goals.length)*100) : 0;

    return (
      <div>
        <PageHeader title="Goals & Mission" sub="Your north star. Return here often." />
        {/* Journey */}
        <Card style={{ background:'linear-gradient(135deg,#0C1018,#1A2538)',border:'none',boxShadow:SH.raised }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:16 }}>
            <div>
              <p style={{ fontSize:10,fontWeight:700,color:C.green,letterSpacing:'0.1em',textTransform:'uppercase',margin:'0 0 8px' }}>Your Journey</p>
              <div style={{ display:'flex',alignItems:'baseline',gap:6 }}>
                <span style={{ fontSize:52,fontWeight:900,color:'#fff',letterSpacing:'-2px',lineHeight:1 }}>{daysSince}</span>
                <span style={{ fontSize:14,color:'#5A6475',fontWeight:500 }}>days in</span>
              </div>
            </div>
            <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
              <div>
                <p style={{ fontSize:10,color:'#42484F',fontWeight:700,margin:'0 0 4px',textTransform:'uppercase',letterSpacing:'0.06em' }}>Start Date</p>
                <input type="date" value={local.startDate||TODAY} style={{ background:'rgba(255,255,255,0.07)',border:`1px solid rgba(255,255,255,0.1)`,borderRadius:8,padding:'7px 12px',color:'#CDD9E5',fontSize:13,fontFamily:'inherit' }} onChange={e=>setLocal(l=>({...l,startDate:e.target.value}))} />
              </div>
              <div>
                <p style={{ fontSize:10,color:'#42484F',fontWeight:700,margin:'0 0 4px',textTransform:'uppercase',letterSpacing:'0.06em' }}>Birth Year</p>
                <input type="number" value={local.birthYear||2002} min={1950} max={2010} style={{ background:'rgba(255,255,255,0.07)',border:`1px solid rgba(255,255,255,0.1)`,borderRadius:8,padding:'7px 12px',color:'#CDD9E5',fontSize:13,fontFamily:'inherit',width:90 }} onChange={e=>setLocal(l=>({...l,birthYear:+e.target.value}))} />
              </div>
            </div>
          </div>
        </Card>

        {/* Mission */}
        <Card>
          <Label>Personal Mission Statement</Label>
          <p style={{ fontSize:12.5,color:C.muted,margin:'-3px 0 12px',fontWeight:500 }}>Complete this sentence: "I exist to…"</p>
          <Textarea style={{ fontSize:15,fontStyle:local.mission?'italic':'normal',fontWeight:local.mission?600:400,borderColor:C.goldLight,minHeight:80 }}
            placeholder="I exist to build discipline and create a life worth remembering…"
            value={local.mission||''} onChange={e=>setLocal(l=>({...l,mission:e.target.value}))} />
        </Card>

        {/* Goals */}
        <Card>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14 }}>
            <div>
              <Label>Life Goals</Label>
              <p style={{ fontSize:13,color:C.muted,margin:0 }}>{goalsDone} of {local.goals?.length||0} achieved</p>
            </div>
            {(local.goals||[]).length > 0 && <Ring pct={goalsPct} size={52} stroke={5} color={C.green} />}
          </div>
          <div style={{ display:'flex',gap:8,marginBottom:14 }}>
            <Input style={{ flex:1 }} placeholder="Add a life goal…" value={newGoal} onChange={e=>setNewGoal(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addGoal()} />
            <Btn onClick={addGoal} size="sm"><Icon n="plus" size={13} color="#fff" /></Btn>
          </div>
          {(local.goals||[]).length===0 && <p style={{ color:C.faint,fontSize:13,textAlign:'center',padding:'14px 0' }}>What do you want your life to look like in 5 years?</p>}
          <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
            {(local.goals||[]).map(g => (
              <div key={g.id} style={{ display:'flex',alignItems:'center',gap:10,padding:'11px 13px',borderRadius:10,background:g.done?C.greenFaint:'#FAFAF8',border:`1px solid ${g.done?C.greenLight:C.border}`,transition:'all 0.2s' }}>
                <button onClick={()=>toggleGoal(g.id)} style={{ width:24,height:24,borderRadius:'50%',border:`2px solid ${g.done?C.green:C.border}`,background:g.done?C.green:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',outline:'none',flexShrink:0,transition:'all 0.2s' }}>
                  {g.done && <Icon n="check" size={11} color="#fff" />}
                </button>
                <span style={{ flex:1,fontSize:14,color:g.done?C.muted:C.ink,textDecoration:g.done?'line-through':'none',transition:'all 0.2s' }}>{g.text}</span>
                <button onClick={()=>removeGoal(g.id)} style={{ background:'none',border:'none',cursor:'pointer',padding:4,display:'flex',alignItems:'center' }}><Icon n="trash" size={13} color={C.red} /></button>
              </div>
            ))}
          </div>
        </Card>

        {/* Weekly rating */}
        <Card>
          <Label>Weekly Self-Assessment</Label>
          <p style={{ fontSize:12.5,color:C.muted,margin:'-3px 0 14px',fontWeight:500 }}>How disciplined were you this week? Be honest with yourself.</p>
          <div style={{ display:'flex',gap:6,flexWrap:'wrap',marginBottom:12 }}>
            {Array.from({length:10},(_,i)=>i+1).map(n => (
              <button key={n} onClick={()=>setRating(n)} style={{ width:40,height:40,borderRadius:9,border:`1.5px solid ${rating===n?C.green:rating>n?C.greenLight:C.border}`,background:rating===n?C.green:rating>n?C.greenFaint:'#FAFAF8',color:rating===n?'#fff':rating>n?C.green:C.faint,fontWeight:800,fontSize:13.5,cursor:'pointer',transition:'all 0.15s',fontFamily:'inherit' }}>{n}</button>
            ))}
          </div>
          {rating>0 && (
            <div style={{ padding:'12px 16px',borderRadius:10,background:rating>=8?C.greenFaint:rating>=6?C.goldFaint:C.redFaint,border:`1px solid ${rating>=8?C.greenLight:rating>=6?C.goldLight:'#FFCDD2'}` }}>
              <p style={{ fontSize:13,color:rating>=8?C.green:rating>=6?C.gold:C.red,margin:0,fontWeight:600,lineHeight:1.55 }}>
                {rating>=9?'🚀 Exceptional week. You\'re building real momentum.' :
                 rating>=7?'💪 Solid effort. Identify the gaps and close them.' :
                 rating>=5?'📈 Decent start. Where did you lose discipline?' :
                          '🎯 Tough week — that\'s okay. Reflect, reset, attack.'}
              </p>
            </div>
          )}
        </Card>

        {/* Data */}
        <Card>
          <Label>Data Management</Label>
          <p style={{ fontSize:12.5,color:C.muted,margin:'-3px 0 14px',fontWeight:500 }}><Icon n="lock" size={12} color={C.faint} /> All data is stored locally. Nothing is sent anywhere.</p>
          <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
            <Btn variant="outline" onClick={exportData}><Icon n="download" size={13} color={C.body} /> Export Backup</Btn>
            <Btn variant="outline" onClick={()=>fileInputRef.current?.click()}><Icon n="upload" size={13} color={C.body} /> Import Backup</Btn>
            <input ref={fileInputRef} type="file" accept=".json" style={{ display:'none' }} onChange={importData} />
          </div>
        </Card>
        <Btn size="lg" onClick={save}>{saved?'✓ Saved':'Save Settings'}</Btn>
      </div>
    );
  };

  /* ── HABIT MODAL ── */
  const HabitModal = () => {
    const isEdit = !!modalHabit?.id;
    const [form, setForm] = useState({ name:modalHabit?.name||'', category:modalHabit?.category||'', color:modalHabit?.color||C.green });
    const submit = ()=>{ if(!form.name.trim()) return; saveHabit(isEdit?{...modalHabit,...form}:form); };
    return (
      <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center',padding:16,backdropFilter:'blur(4px)' }}
        onClick={e=>e.target===e.currentTarget&&setModalHabit(null)}>
        <div style={{ background:C.card,borderRadius:18,padding:'28px 26px',width:'100%',maxWidth:420,boxShadow:SH.modal }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:22 }}>
            <div>
              <p style={{ fontSize:11,fontWeight:700,color:C.green,letterSpacing:'0.07em',textTransform:'uppercase',margin:'0 0 3px' }}>{isEdit?'Editing':'New Habit'}</p>
              <h2 style={{ fontSize:18,fontWeight:800,color:C.ink,margin:0,letterSpacing:'-0.3px' }}>{isEdit?form.name||'Habit':'Create a Habit'}</h2>
            </div>
            <button style={{ width:32,height:32,borderRadius:9,border:`1px solid ${C.border}`,background:C.surface,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:C.muted }} onClick={()=>setModalHabit(null)}>
              <Icon n="close" size={15} />
            </button>
          </div>
          <Divider />
          <div style={{ marginBottom:14 }}>
            <Label>Habit Name</Label>
            <Input placeholder="e.g. Morning Workout" value={form.name} autoFocus onChange={e=>setForm(f=>({...f,name:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&submit()} />
          </div>
          <div style={{ marginBottom:14 }}>
            <Label>Category <span style={{ textTransform:'none',fontWeight:400,color:C.faint }}>(optional)</span></Label>
            <Input placeholder="Health, Mind, Spirit, Career…" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} />
          </div>
          <div style={{ marginBottom:24 }}>
            <Label>Color</Label>
            <div style={{ display:'flex',gap:10,flexWrap:'wrap' }}>
              {PALETTE.map(c => (
                <button key={c} onClick={()=>setForm(f=>({...f,color:c}))} style={{ width:32,height:32,borderRadius:9,background:c,border:`2.5px solid ${form.color===c?C.ink:'transparent'}`,cursor:'pointer',outline:'none',transition:'border 0.15s',boxShadow:form.color===c?`0 0 0 3px ${c}44`:'none' }} />
              ))}
            </div>
          </div>
          <div style={{ display:'flex',gap:10 }}>
            <Btn variant="outline" style={{ flex:1 }} onClick={()=>setModalHabit(null)}>Cancel</Btn>
            <Btn style={{ flex:2 }} onClick={submit}>{isEdit?'Save Changes':'Add Habit'}</Btn>
          </div>
        </div>
      </div>
    );
  };

  /* ── SIDEBAR ── */
  const Sidebar = () => {
    const allNav = NAV.flatMap(g => g.items);
    return (
      <div className="sidebar" style={{ width:232,background:C.sb,display:'flex',flexDirection:'column',position:'fixed',top:0,left:0,height:'100vh',zIndex:110,borderRight:`1px solid ${C.sbBorder}`,transition:'transform 0.28s cubic-bezier(.4,0,.2,1)' }}>
        {/* Logo */}
        <div style={{ padding:'22px 20px 18px',borderBottom:`1px solid ${C.sbBorder}` }}>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            <div style={{ width:32,height:32,borderRadius:9,background:`linear-gradient(135deg,${C.green},#2a5a3c)`,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:`0 2px 8px ${C.green}66` }}>
              <Icon n="target" size={16} color="#fff" />
            </div>
            <div>
              <p style={{ fontWeight:800,fontSize:14.5,margin:0,color:'#DDE5ED',letterSpacing:'-0.2px' }}>Discipline</p>
              <p style={{ fontSize:9.5,color:C.sbMuted,margin:0,letterSpacing:'0.06em',textTransform:'uppercase',fontWeight:600 }}>Personal OS</p>
            </div>
          </div>
        </div>

        {/* Score strip */}
        <div style={{ padding:'12px 20px',borderBottom:`1px solid ${C.sbBorder}`,background:'rgba(255,255,255,0.025)' }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6 }}>
            <span style={{ fontSize:11,color:C.sbMuted,fontWeight:600 }}>Today's Progress</span>
            <span style={{ fontSize:12,fontWeight:800,color:scoreColor }}>{todayScore}%</span>
          </div>
          <div style={{ height:3,borderRadius:2,background:'rgba(255,255,255,0.07)' }}>
            <div style={{ height:'100%',width:`${todayScore}%`,background:scoreColor,borderRadius:2,transition:'width 0.6s ease' }} />
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1,padding:'12px 10px',overflowY:'auto' }}>
          {NAV.map(group => (
            <div key={group.section} style={{ marginBottom:18 }}>
              <p style={{ fontSize:9.5,fontWeight:700,color:C.sbLabel,letterSpacing:'0.1em',textTransform:'uppercase',margin:'0 10px 6px',padding:'0 2px' }}>{group.section}</p>
              {group.items.map(item => {
                const active = page === item.id;
                return (
                  <button key={item.id} onClick={()=>navigate(item.id)} style={{ display:'flex',alignItems:'center',gap:9,padding:'9px 12px',cursor:'pointer',borderRadius:9,width:'100%',textAlign:'left',border:'none',marginBottom:2,background:active?C.sbActive:'transparent',color:active?C.sbActiveText:C.sbMuted,fontSize:13,fontWeight:active?700:500,transition:'all 0.15s',fontFamily:'inherit',borderLeft:`2px solid ${active?C.green:'transparent'}` }}>
                    <Icon n={item.icon} size={16} color={active?C.sbActiveText:C.sbMuted} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div style={{ padding:'14px 18px',borderTop:`1px solid ${C.sbBorder}` }}>
          <div style={{ display:'flex',gap:7,alignItems:'center' }}>
            <div style={{ width:6,height:6,borderRadius:'50%',background:C.green,boxShadow:`0 0 6px ${C.green}` }} />
            <span style={{ fontSize:11,color:C.sbMuted,fontWeight:500 }}>Data stored locally</span>
          </div>
        </div>
      </div>
    );
  };

  /* ── RENDER ── */
  const PAGES = { dashboard:PageDashboard, plan:PagePlan, journal:PageJournal, legacy:PageLegacy, analytics:PageAnalytics, motivation:PageMotivation };
  const PageComponent = PAGES[page];
  const allNavFlat = NAV.flatMap(g=>g.items);

  return (
    <div style={{ fontFamily:"'Inter',system-ui,sans-serif",background:C.surface,minHeight:'100vh',color:C.ink }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        *{box-sizing:border-box;}body{margin:0;}
        button{cursor:pointer;font-family:inherit;}
        input,textarea{font-family:inherit;}
        input:focus,textarea:focus{border-color:${C.green}!important;box-shadow:0 0 0 3px ${C.green}22!important;outline:none!important;}
        input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.5);cursor:pointer;}
        ::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:#C8C4BA;border-radius:3px;}
        .sidebar{transform:translateX(0);}
        button:hover{opacity:0.88;}
        @media(max-width:767px){
          .sidebar{transform:translateX(-100%)!important;}
          .sidebar.open{transform:translateX(0)!important;}
          .main{margin-left:0!important;padding-top:60px!important;padding-bottom:86px!important;}
          .mhdr{display:flex!important;}
          .bnav{display:flex!important;}
        }
      `}</style>

      {sidebarOpen && <div onClick={()=>setSidebarOpen(false)} style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:109,backdropFilter:'blur(2px)' }} />}
      <Sidebar />

      {/* Mobile header */}
      <div className="mhdr" style={{ display:'none',position:'fixed',top:0,left:0,right:0,background:C.sb,zIndex:108,padding:'12px 16px',alignItems:'center',gap:12,borderBottom:`1px solid ${C.sbBorder}` }}>
        <button onClick={()=>setSidebarOpen(true)} style={{ background:'none',border:'none',padding:4,lineHeight:0,color:'#fff' }}>
          <Icon n="menu" size={22} color="#BCC5D0" />
        </button>
        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
          <div style={{ width:26,height:26,borderRadius:7,background:`linear-gradient(135deg,${C.green},#2a5a3c)`,display:'flex',alignItems:'center',justifyContent:'center' }}>
            <Icon n="target" size={13} color="#fff" />
          </div>
          <span style={{ fontWeight:800,color:'#DDE5ED',fontSize:15 }}>Discipline</span>
        </div>
        <div style={{ marginLeft:'auto',fontSize:12,fontWeight:800,background:scoreColor,color:'#fff',padding:'4px 10px',borderRadius:20,letterSpacing:'0.02em' }}>{todayScore}%</div>
      </div>

      {/* Main content */}
      <div className="main" style={{ marginLeft:232,padding:'36px 32px 48px',minHeight:'100vh' }}>
        <div style={{ maxWidth:720,margin:'0 auto' }}>
          <PageComponent />
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="bnav" style={{ display:'none',position:'fixed',bottom:0,left:0,right:0,background:C.card,borderTop:`1px solid ${C.border}`,padding:'8px 4px 10px',zIndex:100,justifyContent:'space-around',boxShadow:'0 -4px 20px rgba(0,0,0,0.06)' }}>
        {allNavFlat.map(item => (
          <button key={item.id} onClick={()=>navigate(item.id)} style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:3.5,background:'none',border:'none',padding:'4px 10px',outline:'none',fontFamily:'inherit' }}>
            <Icon n={item.icon} size={20} color={page===item.id?C.green:C.faint} />
            <span style={{ fontSize:9.5,fontWeight:700,color:page===item.id?C.green:C.faint,letterSpacing:'0.02em' }}>{item.label}</span>
          </button>
        ))}
      </div>

      {modalHabit !== null && <HabitModal />}

      {/* Toast */}
      {toast && (
        <div style={{ position:'fixed',bottom:28,left:'50%',transform:'translateX(-50%)',background:toast.type==='err'?C.red:toast.type==='info'?C.blue:C.ink,color:'#fff',padding:'11px 20px',borderRadius:11,fontSize:13,fontWeight:600,boxShadow:SH.raised,zIndex:500,whiteSpace:'nowrap',animation:'toastIn 0.22s ease',display:'flex',alignItems:'center',gap:8 }}>
          {toast.type === 'err' ? <Icon n="warning" size={14} color="#fff" /> : <Icon n="check" size={14} color="#fff" />}
          {toast.msg}
        </div>
      )}
      <style>{`@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}`}</style>
    </div>
  );
}