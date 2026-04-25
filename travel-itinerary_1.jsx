import { useState, useRef, useEffect } from "react";

const API = "https://api.anthropic.com/v1/messages";

const C = {
  forest: "#1B2E22", forestLight: "#243B2C", forestHover: "#2E4A38",
  cream: "#F7F4EF", paper: "#FFFFFF", gold: "#B8864A", goldLight: "#F5E9D8",
  text: "#1C1917", muted: "#78716C", border: "#E8E3DA",
};

const CATS = {
  accommodation: { c: "#D97706", bg: "#FFFBEB" },
  food:          { c: "#059669", bg: "#ECFDF5" },
  activity:      { c: "#1D4ED8", bg: "#EFF6FF" },
  transport:     { c: "#7C3AED", bg: "#F5F3FF" },
};

async function aiCall(msgs, sys, tokens = 3500) {
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: tokens,
      ...(sys && { system: sys }),
      messages: msgs,
    }),
  });
  return r.json();
}

function parseJSON(s) {
  try { return JSON.parse(s.replace(/```(?:json)?\n?/g, "").trim()); }
  catch { return null; }
}

function daysBetween(a, b) {
  return Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000));
}

function mockItinerary(dest, numDays) {
  const themes = ["Arrival & First Impressions", "Old Town Exploration", "Art & Culture Day", "Day Trips & Nature", "Markets & Local Life", "Leisure & Farewell"];
  return {
    title: `${numDays} Days in ${dest}`,
    destination: dest,
    summary: `A thoughtfully curated journey through ${dest}, balancing iconic landmarks with local experiences.`,
    days: Array.from({ length: numDays }, (_, i) => ({
      day: i + 1, date: "", theme: themes[i % themes.length],
      items: [
        { id: `d${i}i0`, time: "09:00", endTime: "11:00", category: "activity", title: "Morning Stroll", location: "City Centre", description: "Begin the day with a leisurely walk through the historic heart of the city.", estimatedCost: 0, currency: "EUR", rationale: "The best way to get oriented and absorb the local atmosphere.", mapX: 0.42 + (i * 0.05) % 0.3, mapY: 0.45 + (i * 0.07) % 0.25 },
        { id: `d${i}i1`, time: "12:00", endTime: "13:30", category: "food", title: "Local Lunch Spot", location: "Market District", description: "Try seasonal dishes at a neighbourhood favourite.", estimatedCost: 22, currency: "EUR", rationale: "Excellent value and authentically local.", mapX: 0.35 + (i * 0.04) % 0.3, mapY: 0.52 + (i * 0.06) % 0.2 },
        { id: `d${i}i2`, time: "14:00", endTime: "17:00", category: "activity", title: "Main Attraction", location: "Historic District", description: "Visit the landmark this city is famous for — allow 2–3 hours.", estimatedCost: 18, currency: "EUR", rationale: "The defining experience of any visit here.", mapX: 0.55 + (i * 0.03) % 0.2, mapY: 0.35 + (i * 0.05) % 0.25 },
        { id: `d${i}i3`, time: "19:30", endTime: "21:30", category: "food", title: "Dinner", location: "Restaurant Quarter", description: "End the evening with a memorable meal.", estimatedCost: 45, currency: "EUR", rationale: "Perfect atmosphere as the city comes alive at night.", mapX: 0.45 + (i * 0.06) % 0.3, mapY: 0.62 + (i * 0.04) % 0.2 },
      ],
    })),
    totalEstimatedCost: numDays * 220,
    tips: [
      "Book popular restaurants and attractions a week ahead",
      "Public transport is usually faster and cheaper than taxis",
      "Visit major sights early morning to beat the crowds",
    ],
  };
}

// ─── WIZARD ───────────────────────────────────────────────────────────────────

function Wizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    destination: "", startDate: "", endDate: "",
    groupSize: 2, style: "balanced", budget: "medium",
  });
  const upd = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));
  const updE = (k) => (e) => upd(k)(e.target.value);

  const canGo = [
    () => form.destination.trim().length > 1,
    () => form.startDate && form.endDate && form.endDate >= form.startDate,
    () => true, () => true, () => true,
  ][step];

  const go = () => {
    if (!canGo()) return;
    if (step < 4) setStep((s) => s + 1);
    else onComplete(form);
  };

  const gsLabel = { 1: "Solo traveler", 2: "Couple", 3: "Trio" };

  const inp = {
    width: "100%", padding: "13px 15px", fontSize: "1.05rem",
    border: `1.5px solid ${C.border}`, borderRadius: "10px",
    background: C.cream, color: C.text, outline: "none",
    boxSizing: "border-box", fontFamily: "Georgia, serif",
  };
  const lbl = {
    display: "block", fontSize: "10.5px", letterSpacing: "0.1em",
    textTransform: "uppercase", color: C.muted, marginBottom: "5px",
    fontFamily: "-apple-system, sans-serif",
  };
  const optCard = (sel) => ({
    padding: "13px 15px", border: `1.5px solid ${sel ? C.forest : C.border}`,
    borderRadius: "10px", cursor: "pointer",
    background: sel ? C.goldLight : C.paper,
    transition: "all 0.15s", marginBottom: "9px",
  });
  const optTitle = (sel) => ({
    fontWeight: "500", color: sel ? C.forest : C.text,
    marginBottom: "2px", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem",
  });
  const optSub = {
    fontSize: "0.78rem", color: C.muted,
    fontFamily: "-apple-system, sans-serif", lineHeight: "1.4",
  };

  const stepViews = [
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Where to?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Name your destination</p>
      <input style={inp} placeholder="e.g. Florence, Italy" value={form.destination}
        onChange={updE("destination")} onKeyDown={(e) => e.key === "Enter" && go()} autoFocus />
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>When?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Pick your travel dates</p>
      <div style={{ display: "flex", gap: "12px" }}>
        <div style={{ flex: 1 }}><label style={lbl}>Departure</label><input type="date" style={inp} value={form.startDate} onChange={updE("startDate")} /></div>
        <div style={{ flex: 1 }}><label style={lbl}>Return</label><input type="date" style={inp} value={form.endDate} min={form.startDate} onChange={updE("endDate")} /></div>
      </div>
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Who's coming?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Number of travelers</p>
      <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 16px", border: `1.5px solid ${C.border}`, borderRadius: "10px", background: C.cream }}>
        <button onClick={() => upd("groupSize")(Math.max(1, form.groupSize - 1))}
          style={{ width: "36px", height: "36px", borderRadius: "50%", border: `1px solid ${C.border}`, background: C.paper, cursor: "pointer", fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
        <span style={{ flex: 1, textAlign: "center", fontSize: "1.5rem", fontFamily: "Georgia, serif" }}>{form.groupSize}</span>
        <button onClick={() => upd("groupSize")(Math.min(20, form.groupSize + 1))}
          style={{ width: "36px", height: "36px", borderRadius: "50%", border: `1px solid ${C.border}`, background: C.paper, cursor: "pointer", fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
      </div>
      <p style={{ textAlign: "center", color: C.muted, fontSize: "0.82rem", marginTop: "8px", fontFamily: "-apple-system, sans-serif" }}>
        {gsLabel[form.groupSize] || `Group of ${form.groupSize}`}
      </p>
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Your pace</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>How do you like to travel?</p>
      {[
        { v: "relaxed", t: "Relaxed", d: "Slow down and soak it in. Free time, spontaneous detours, no rush." },
        { v: "balanced", t: "Balanced", d: "A mix of highlights and breathing room. The sweet spot for most trips." },
        { v: "packed", t: "Packed", d: "Maximise every hour. See as much as possible, minimal idle time." },
      ].map(({ v, t, d }) => (
        <div key={v} style={optCard(form.style === v)} onClick={() => upd("style")(v)}>
          <div style={optTitle(form.style === v)}>{t}</div>
          <div style={optSub}>{d}</div>
        </div>
      ))}
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Budget level</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>What's your spend level per person?</p>
      <div style={{ display: "flex", gap: "10px" }}>
        {[
          { v: "budget", t: "Budget", d: "Hostels & street food" },
          { v: "medium", t: "Comfort", d: "3-star hotels & local bistros" },
          { v: "luxury", t: "Luxury", d: "5-star stays & fine dining" },
        ].map(({ v, t, d }) => (
          <div key={v} style={{ ...optCard(form.budget === v), flex: 1, textAlign: "center", marginBottom: 0 }} onClick={() => upd("budget")(v)}>
            <div style={optTitle(form.budget === v)}>{t}</div>
            <div style={{ ...optSub, fontSize: "0.73rem" }}>{d}</div>
          </div>
        ))}
      </div>
    </>,
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.cream, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div style={{ display: "flex", gap: "7px", marginBottom: "2.5rem" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ height: "5px", width: i === step ? "28px" : "8px", borderRadius: "3px", background: i < step ? C.gold : i === step ? C.forest : C.border, transition: "all 0.3s" }} />
        ))}
      </div>
      <div style={{ background: C.paper, borderRadius: "16px", padding: "2.5rem", width: "100%", maxWidth: "500px", border: `1px solid ${C.border}` }}>
        {stepViews[step]}
        <button onClick={go} disabled={!canGo()}
          style={{ marginTop: "2rem", width: "100%", padding: "15px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "10px", fontSize: "0.95rem", cursor: "pointer", opacity: canGo() ? 1 : 0.45, fontFamily: "-apple-system, sans-serif", fontWeight: "500", letterSpacing: "0.02em", transition: "opacity 0.2s" }}>
          {step < 4 ? "Continue →" : "Generate My Itinerary ✦"}
        </button>
        {step > 0 && (
          <button onClick={() => setStep((s) => s - 1)}
            style={{ marginTop: "10px", width: "100%", padding: "10px", background: "transparent", color: C.muted, border: "none", cursor: "pointer", fontFamily: "-apple-system, sans-serif", fontSize: "0.85rem" }}>
            ← Back
          </button>
        )}
      </div>
      <p style={{ marginTop: "1.5rem", fontSize: "0.78rem", color: C.muted, fontFamily: "-apple-system, sans-serif" }}>
        Powered by Claude AI · Takes about 15 seconds
      </p>
    </div>
  );
}

// ─── GENERATING VIEW ──────────────────────────────────────────────────────────

function GeneratingView({ dest }) {
  const [tick, setTick] = useState(0);
  const msgs = ["Researching the destination...", "Curating local experiences...", "Building your day-by-day plan...", "Finding hidden gems...", "Calculating costs...", "Almost ready..."];
  useEffect(() => {
    const t = setInterval(() => setTick((p) => p + 1), 1900);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ minHeight: "100vh", background: C.forest, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:0.6;transform:scale(1)}50%{opacity:1;transform:scale(1.05)}}`}</style>
      <div style={{ width: "68px", height: "68px", border: `1.5px solid ${C.gold}`, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "2rem", animation: "pulse 2s ease infinite" }}>
        <span style={{ fontSize: "1.6rem", color: C.gold }}>✦</span>
      </div>
      <h2 style={{ color: "#E8F5ED", fontSize: "1.7rem", fontWeight: "400", margin: "0 0 1rem" }}>Planning your trip to {dest}</h2>
      <p style={{ color: C.gold, fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem", opacity: 0.85 }}>{msgs[tick % msgs.length]}</p>
    </div>
  );
}

// ─── MAP VIEW ─────────────────────────────────────────────────────────────────

function MapView({ items }) {
  if (!items?.length) return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontSize: "0.82rem", fontFamily: "sans-serif" }}>No stops yet</div>
  );
  const catColors = { accommodation: "#D97706", food: "#059669", activity: "#1D4ED8", transport: "#7C3AED" };
  return (
    <svg width="100%" height="100%" viewBox="0 0 340 190" style={{ display: "block" }}>
      <rect width="340" height="190" fill="#ECE8DF" rx="6" />
      {[60, 120, 180, 240, 300].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="190" stroke="#DDD8CF" strokeWidth="0.6" />)}
      {[38, 76, 114, 152].map((y) => <line key={y} x1="0" y1={y} x2="340" y2={y} stroke="#DDD8CF" strokeWidth="0.6" />)}
      {items.map((item, i) => {
        if (i === 0) return null;
        const p = items[i - 1];
        const x1 = (p.mapX ?? 0.5) * 300 + 20, y1 = (p.mapY ?? 0.5) * 150 + 20;
        const x2 = (item.mapX ?? 0.5) * 300 + 20, y2 = (item.mapY ?? 0.5) * 150 + 20;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B8864A" strokeWidth="1.5" strokeDasharray="5 3" opacity="0.55" />;
      })}
      {items.map((item, i) => {
        const x = (item.mapX ?? 0.5) * 300 + 20, y = (item.mapY ?? 0.5) * 150 + 20;
        const col = catColors[item.category] || "#888";
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="13" fill={col} opacity="0.12" />
            <circle cx={x} cy={y} r="7.5" fill={col} />
            <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize="8" fontWeight="bold" fontFamily="sans-serif">{i + 1}</text>
            <text x={x} y={y - 13} textAnchor="middle" fill="#1C1917" fontSize="8.5" fontFamily="-apple-system,sans-serif">{(item.title || "").slice(0, 16)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── TIMELINE ITEM ────────────────────────────────────────────────────────────

function TItem({ item, idx, onEdit, drag, setDrag, reorder }) {
  const cat = CATS[item.category] || { c: "#888", bg: "#F5F5F5" };
  const isOver = drag.over === idx && drag.from !== idx;
  return (
    <div
      draggable
      onDragStart={() => setDrag({ ...drag, from: idx })}
      onDragOver={(e) => { e.preventDefault(); setDrag({ ...drag, over: idx }); }}
      onDrop={() => { reorder(drag.from, idx); setDrag({ from: null, over: null }); }}
      onDragEnd={() => setDrag({ from: null, over: null })}
      onClick={() => onEdit(item)}
      style={{
        display: "flex", gap: "10px", padding: "12px 14px",
        background: C.paper, border: `1px solid ${isOver ? cat.c : C.border}`,
        borderLeft: `3px solid ${cat.c}`, borderRadius: "8px",
        cursor: "grab", marginBottom: "8px",
        opacity: drag.from === idx ? 0.45 : 1,
        transition: "border-color 0.15s, opacity 0.15s",
        userSelect: "none",
      }}
    >
      <div style={{ minWidth: "44px", textAlign: "right", paddingTop: "2px" }}>
        <span style={{ fontSize: "0.7rem", color: C.muted, fontFamily: "sans-serif", fontWeight: "500" }}>{item.time}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
          <span style={{ fontSize: "0.87rem", fontWeight: "500", color: C.text, fontFamily: "-apple-system, sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
          <span style={{ fontSize: "0.68rem", color: cat.c, background: cat.bg, padding: "2px 7px", borderRadius: "20px", fontFamily: "sans-serif", whiteSpace: "nowrap", flexShrink: 0 }}>{item.category}</span>
        </div>
        <div style={{ fontSize: "0.76rem", color: C.muted, fontFamily: "sans-serif", marginTop: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.location}</div>
        {item.estimatedCost > 0 && <div style={{ fontSize: "0.73rem", color: C.gold, fontFamily: "sans-serif", marginTop: "2px" }}>~{item.currency || "€"}{item.estimatedCost}</div>}
      </div>
      <div style={{ color: C.border, fontSize: "1rem", display: "flex", alignItems: "center", flexShrink: 0 }}>⠿</div>
    </div>
  );
}

// ─── EDIT MODAL ───────────────────────────────────────────────────────────────

function EditModal({ item, onSave, onClose }) {
  const [f, setF] = useState({ ...item });
  const upd = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const inp = { width: "100%", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: "6px", fontSize: "0.83rem", fontFamily: "-apple-system, sans-serif", boxSizing: "border-box", background: C.cream, color: C.text, marginBottom: "11px", outline: "none" };
  const lbl = { fontSize: "0.68rem", color: C.muted, fontFamily: "sans-serif", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: "4px" };
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.38)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, borderRadius: "8px" }}>
      <div style={{ background: C.paper, borderRadius: "12px", padding: "1.5rem", width: "360px", maxWidth: "94%", border: `1px solid ${C.border}` }}>
        <h3 style={{ margin: "0 0 1.2rem", fontFamily: "Georgia, serif", fontSize: "1.05rem", fontWeight: "400", color: C.text }}>Edit Stop</h3>
        <label style={lbl}>Title</label>
        <input style={inp} value={f.title} onChange={upd("title")} />
        <label style={lbl}>Location</label>
        <input style={inp} value={f.location} onChange={upd("location")} />
        <div style={{ display: "flex", gap: "10px" }}>
          <div style={{ flex: 1 }}><label style={lbl}>Start time</label><input type="time" style={inp} value={f.time} onChange={upd("time")} /></div>
          <div style={{ flex: 1 }}><label style={lbl}>Est. cost (€)</label><input type="number" style={inp} value={f.estimatedCost} onChange={upd("estimatedCost")} /></div>
        </div>
        <label style={lbl}>Notes</label>
        <textarea style={{ ...inp, height: "70px", resize: "none", marginBottom: "14px" }} value={f.description} onChange={upd("description")} />
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", border: `1px solid ${C.border}`, background: "transparent", borderRadius: "6px", cursor: "pointer", fontFamily: "sans-serif", fontSize: "0.83rem", color: C.text }}>Cancel</button>
          <button onClick={() => onSave(f)} style={{ flex: 1, padding: "10px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "6px", cursor: "pointer", fontFamily: "sans-serif", fontSize: "0.83rem", fontWeight: "500" }}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ─── PLANNER ─────────────────────────────────────────────────────────────────

function Planner({ itin, setItin, tripData }) {
  const [selDay, setSelDay] = useState(0);
  const [msgs, setMsgs] = useState([{
    role: "assistant",
    content: `Welcome to your ${itin.destination} itinerary! I can suggest restaurants, swap activities, add hidden gems, or adjust your schedule. What would you like to explore?`,
  }]);
  const [inp, setInp] = useState("");
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState({ from: null, over: null });
  const [editing, setEditing] = useState(null);
  const chatEnd = useRef(null);

  const day = itin.days[Math.min(selDay, itin.days.length - 1)] || itin.days[0];

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const reorder = (from, to) => {
    if (from === null || from === to) return;
    const items = [...day.items];
    const [m] = items.splice(from, 1);
    items.splice(to, 0, m);
    const days = [...itin.days];
    days[selDay] = { ...day, items };
    setItin((p) => ({ ...p, days }));
  };

  const saveEdit = (updated) => {
    const days = [...itin.days];
    days[selDay] = { ...day, items: day.items.map((it) => (it.id === updated.id ? updated : it)) };
    setItin((p) => ({ ...p, days }));
    setEditing(null);
  };

  const send = async () => {
    if (!inp.trim() || loading) return;
    const userMsg = { role: "user", content: inp };
    const all = [...msgs, userMsg];
    setMsgs(all);
    setInp("");
    setLoading(true);

    const sys = `You are a knowledgeable travel assistant for a trip to ${itin.destination}.
Travel details: ${tripData.groupSize} traveler(s), ${tripData.style} pace, ${tripData.budget} budget.
Current full itinerary:
${JSON.stringify(itin.days, null, 2)}

Help with questions, restaurant tips, activity ideas, and schedule adjustments.
If modifying the itinerary, include:
[DAYS_UPDATE]
[complete updated days JSON array]
[/DAYS_UPDATE]
Be friendly, specific, and concise.`;

    try {
      const data = await aiCall(
        all.map((m) => ({ role: m.role, content: m.content })), sys, 900
      );
      const t = data.content?.[0]?.text || "Sorry, something went wrong.";
      const match = t.match(/\[DAYS_UPDATE\]\s*([\s\S]*?)\s*\[\/DAYS_UPDATE\]/);
      if (match) {
        const p = parseJSON(match[1]);
        if (p && Array.isArray(p)) setItin((prev) => ({ ...prev, days: p }));
      }
      const clean = t.replace(/\[DAYS_UPDATE\][\s\S]*?\[\/DAYS_UPDATE\]/g, "").trim();
      setMsgs([...all, { role: "assistant", content: clean }]);
    } catch {
      setMsgs([...all, { role: "assistant", content: "Error reaching AI. Please try again." }]);
    }
    setLoading(false);
  };

  const dayCost = day.items.reduce((s, it) => s + (Number(it.estimatedCost) || 0), 0);
  const catColors = { accommodation: "#D97706", food: "#059669", activity: "#1D4ED8", transport: "#7C3AED" };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.cream, fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif", overflow: "hidden" }}>
      <style>{`
        @keyframes bouncePin { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
      `}</style>

      {/* Header */}
      <div style={{ background: C.forest, color: "#E8F5ED", padding: "0 1.5rem", height: "52px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: "0.6rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: "1px" }}>Travel Itinerary</div>
          <div style={{ fontSize: "0.93rem", fontFamily: "Georgia, serif", fontWeight: "400" }}>{itin.title || `Trip to ${itin.destination}`}</div>
        </div>
        <div style={{ display: "flex", gap: "20px", fontSize: "0.75rem", color: "rgba(232,245,237,0.55)" }}>
          <span>{itin.days.length} day{itin.days.length !== 1 ? "s" : ""}</span>
          <span>{tripData.groupSize} traveler{tripData.groupSize !== 1 ? "s" : ""}</span>
          {itin.totalEstimatedCost && <span>~€{itin.totalEstimatedCost.toLocaleString()} est.</span>}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Day sidebar */}
        <div style={{ width: "196px", background: C.forestLight, overflowY: "auto", flexShrink: 0, padding: "10px 0" }}>
          <div style={{ padding: "0 14px 8px", fontSize: "0.6rem", color: "rgba(232,245,237,0.3)", textTransform: "uppercase", letterSpacing: "0.12em" }}>Schedule</div>
          {itin.days.map((d, i) => (
            <div key={i} onClick={() => setSelDay(i)} style={{ padding: "10px 14px", cursor: "pointer", background: i === selDay ? "rgba(184,134,74,0.17)" : "transparent", borderLeft: i === selDay ? `3px solid ${C.gold}` : "3px solid transparent", transition: "all 0.15s" }}>
              <div style={{ fontSize: "0.62rem", color: C.gold, opacity: i === selDay ? 1 : 0.55, marginBottom: "2px", letterSpacing: "0.07em" }}>DAY {d.day}</div>
              <div style={{ fontSize: "0.8rem", color: i === selDay ? "#E8F5ED" : "rgba(232,245,237,0.6)", lineHeight: "1.3", marginBottom: "2px" }}>{d.theme}</div>
              <div style={{ display: "flex", gap: "4px", marginTop: "4px" }}>
                {d.items.slice(0, 4).map((it, j) => (
                  <div key={j} style={{ width: "5px", height: "5px", borderRadius: "50%", background: catColors[it.category] || "#888", opacity: 0.7 }} />
                ))}
              </div>
            </div>
          ))}
          {/* Legend */}
          <div style={{ padding: "16px 14px 6px", borderTop: `1px solid rgba(255,255,255,0.06)`, marginTop: "8px" }}>
            <div style={{ fontSize: "0.6rem", color: "rgba(232,245,237,0.25)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>Category</div>
            {Object.entries(catColors).map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "5px" }}>
                <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: v, flexShrink: 0 }} />
                <span style={{ fontSize: "0.72rem", color: "rgba(232,245,237,0.45)", textTransform: "capitalize" }}>{k}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Timeline */}
        <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 1.5rem", position: "relative", minWidth: 0 }}>
          <div style={{ marginBottom: "1.2rem" }}>
            <div style={{ fontSize: "0.68rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "3px" }}>Day {day.day}{day.date ? ` · ${day.date}` : ""}</div>
            <h2 style={{ margin: "0 0 4px", fontFamily: "Georgia, serif", fontSize: "1.35rem", fontWeight: "400", color: C.text }}>{day.theme}</h2>
            <div style={{ display: "flex", gap: "12px", fontSize: "0.75rem", color: C.muted }}>
              <span>{day.items.length} stops</span>
              <span>~€{dayCost} today</span>
              <span style={{ fontSize: "0.65rem", color: C.border, borderLeft: `1px solid ${C.border}`, paddingLeft: "12px" }}>Drag to reorder · Click to edit</span>
            </div>
          </div>

          {day.items.map((item, i) => (
            <TItem key={item.id || i} item={item} idx={i} onEdit={setEditing} drag={drag} setDrag={setDrag} reorder={reorder} />
          ))}

          {itin.tips && itin.tips.length > 0 && (
            <div style={{ marginTop: "1.5rem", padding: "14px 16px", background: C.goldLight, borderRadius: "8px", border: `1px solid ${C.gold}28` }}>
              <div style={{ fontSize: "0.63rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px", fontWeight: "500" }}>Trip tips</div>
              {itin.tips.map((t, i) => (
                <div key={i} style={{ fontSize: "0.8rem", color: "#5C4320", marginBottom: "4px", lineHeight: "1.5" }}>· {t}</div>
              ))}
            </div>
          )}

          {editing && <EditModal item={editing} onSave={saveEdit} onClose={() => setEditing(null)} />}
        </div>

        {/* Right panel */}
        <div style={{ width: "320px", flexShrink: 0, display: "flex", flexDirection: "column", borderLeft: `1px solid ${C.border}`, background: C.paper }}>

          {/* Map */}
          <div style={{ padding: "12px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <div style={{ fontSize: "0.63rem", color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: "7px" }}>Today's Route</div>
            <div style={{ height: "190px", borderRadius: "6px", overflow: "hidden" }}>
              <MapView items={day.items} />
            </div>
            {/* Map legend */}
            <div style={{ display: "flex", gap: "10px", marginTop: "8px", flexWrap: "wrap" }}>
              {day.items.map((item, i) => {
                const col = catColors[item.category] || "#888";
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.68rem", color: C.muted }}>
                    <div style={{ width: "14px", height: "14px", borderRadius: "50%", background: col, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: "8px", color: "white", fontWeight: "bold" }}>{i + 1}</span>
                    </div>
                    <span style={{ maxWidth: "60px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Chat */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: "7px" }}>
              <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22C55E", flexShrink: 0 }} />
              <span style={{ fontSize: "0.68rem", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.08em", color: C.text }}>AI Assistant</span>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {msgs.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{
                    maxWidth: "87%", padding: "8px 11px",
                    borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                    background: m.role === "user" ? C.forest : C.cream,
                    color: m.role === "user" ? "#E8F5ED" : C.text,
                    fontSize: "0.78rem", lineHeight: "1.55",
                    border: m.role === "assistant" ? `1px solid ${C.border}` : "none",
                  }}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", gap: "4px", padding: "4px 4px" }}>
                  <style>{`@keyframes bDot{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}`}</style>
                  {[0, 1, 2].map((j) => (
                    <div key={j} style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.muted, animation: `bDot 0.85s ease infinite ${j * 0.16}s` }} />
                  ))}
                </div>
              )}
              <div ref={chatEnd} />
            </div>
            <div style={{ padding: "8px 10px", borderTop: `1px solid ${C.border}`, display: "flex", gap: "6px" }}>
              <input
                style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: "6px", fontSize: "0.78rem", fontFamily: "sans-serif", outline: "none", background: C.cream, color: C.text }}
                placeholder="Ask about restaurants, swaps..."
                value={inp}
                onChange={(e) => setInp(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
              <button onClick={send} disabled={loading || !inp.trim()}
                style={{ padding: "8px 11px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "0.76rem", fontFamily: "sans-serif", opacity: loading || !inp.trim() ? 0.45 : 1, transition: "opacity 0.2s", fontWeight: "500" }}>
                Send
              </button>
            </div>
            <div style={{ padding: "4px 12px 8px", fontSize: "0.63rem", color: C.border, fontFamily: "sans-serif", textAlign: "center" }}>
              Try: "best gelato near the Duomo" · "swap afternoon with less touristy option"
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────

export default function App() {
  const [phase, setPhase] = useState("wizard");
  const [tripData, setTripData] = useState(null);
  const [itin, setItin] = useState(null);

  const handleStart = async (form) => {
    setTripData(form);
    setPhase("generating");

    const numDays = daysBetween(form.startDate, form.endDate);
    const prompt = `Create a detailed ${numDays}-day travel itinerary for:
Destination: ${form.destination}
Dates: ${form.startDate} to ${form.endDate}
Travelers: ${form.groupSize} person(s)
Style: ${form.style} (relaxed=lots of free time, balanced=mix, packed=maximise sights)
Budget: ${form.budget}

Return ONLY valid JSON matching this exact structure:
{
  "title": "Trip title e.g. '5 Days in Florence'",
  "destination": "${form.destination}",
  "summary": "2-sentence overview",
  "days": [
    {
      "day": 1,
      "date": "${form.startDate}",
      "theme": "e.g. Arrival & Oltrarno",
      "items": [
        {
          "id": "d1i1",
          "time": "09:30",
          "endTime": "11:30",
          "category": "activity",
          "title": "Specific place or activity name",
          "description": "What to do / expect there",
          "location": "Specific address or landmark name",
          "estimatedCost": 15,
          "currency": "EUR",
          "rationale": "Why this fits the trip and travel style",
          "mapX": 0.48,
          "mapY": 0.42
        }
      ]
    }
  ],
  "totalEstimatedCost": 1400,
  "tips": ["practical tip 1", "practical tip 2", "practical tip 3"]
}
mapX and mapY are 0–1 relative positions on a map (0,0=top-left, 1,1=bottom-right). Cluster nearby locations realistically.
Include 3–5 items per day. Be specific to ${form.destination} — real names, real places.`;

    try {
      const data = await aiCall([{ role: "user", content: prompt }], null, 4000);
      const text = data.content?.[0]?.text || "";
      const parsed = parseJSON(text);
      setItin(parsed || mockItinerary(form.destination, numDays));
    } catch {
      setItin(mockItinerary(form.destination, numDays));
    }
    setPhase("planner");
  };

  if (phase === "wizard") return <Wizard onComplete={handleStart} />;
  if (phase === "generating") return <GeneratingView dest={tripData?.destination || "your destination"} />;
  if (phase === "planner" && itin) return <Planner itin={itin} setItin={setItin} tripData={tripData} />;
  return null;
}
import { useState, useRef, useEffect } from "react";

const API = "https://api.anthropic.com/v1/messages";

const C = {
  forest: "#1B2E22", forestLight: "#243B2C", forestHover: "#2E4A38",
  cream: "#F7F4EF", paper: "#FFFFFF", gold: "#B8864A", goldLight: "#F5E9D8",
  text: "#1C1917", muted: "#78716C", border: "#E8E3DA",
};

const CATS = {
  accommodation: { c: "#D97706", bg: "#FFFBEB" },
  food:          { c: "#059669", bg: "#ECFDF5" },
  activity:      { c: "#1D4ED8", bg: "#EFF6FF" },
  transport:     { c: "#7C3AED", bg: "#F5F3FF" },
};

async function aiCall(msgs, sys, tokens = 3500) {
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: tokens,
      ...(sys && { system: sys }),
      messages: msgs,
    }),
  });
  return r.json();
}

function parseJSON(s) {
  try { return JSON.parse(s.replace(/```(?:json)?\n?/g, "").trim()); }
  catch { return null; }
}

function daysBetween(a, b) {
  return Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000));
}

function mockItinerary(dest, numDays) {
  const themes = ["Arrival & First Impressions", "Old Town Exploration", "Art & Culture Day", "Day Trips & Nature", "Markets & Local Life", "Leisure & Farewell"];
  return {
    title: `${numDays} Days in ${dest}`,
    destination: dest,
    summary: `A thoughtfully curated journey through ${dest}, balancing iconic landmarks with local experiences.`,
    days: Array.from({ length: numDays }, (_, i) => ({
      day: i + 1, date: "", theme: themes[i % themes.length],
      items: [
        { id: `d${i}i0`, time: "09:00", endTime: "11:00", category: "activity", title: "Morning Stroll", location: "City Centre", description: "Begin the day with a leisurely walk through the historic heart of the city.", estimatedCost: 0, currency: "EUR", rationale: "The best way to get oriented and absorb the local atmosphere.", mapX: 0.42 + (i * 0.05) % 0.3, mapY: 0.45 + (i * 0.07) % 0.25 },
        { id: `d${i}i1`, time: "12:00", endTime: "13:30", category: "food", title: "Local Lunch Spot", location: "Market District", description: "Try seasonal dishes at a neighbourhood favourite.", estimatedCost: 22, currency: "EUR", rationale: "Excellent value and authentically local.", mapX: 0.35 + (i * 0.04) % 0.3, mapY: 0.52 + (i * 0.06) % 0.2 },
        { id: `d${i}i2`, time: "14:00", endTime: "17:00", category: "activity", title: "Main Attraction", location: "Historic District", description: "Visit the landmark this city is famous for — allow 2–3 hours.", estimatedCost: 18, currency: "EUR", rationale: "The defining experience of any visit here.", mapX: 0.55 + (i * 0.03) % 0.2, mapY: 0.35 + (i * 0.05) % 0.25 },
        { id: `d${i}i3`, time: "19:30", endTime: "21:30", category: "food", title: "Dinner", location: "Restaurant Quarter", description: "End the evening with a memorable meal.", estimatedCost: 45, currency: "EUR", rationale: "Perfect atmosphere as the city comes alive at night.", mapX: 0.45 + (i * 0.06) % 0.3, mapY: 0.62 + (i * 0.04) % 0.2 },
      ],
    })),
    totalEstimatedCost: numDays * 220,
    tips: [
      "Book popular restaurants and attractions a week ahead",
      "Public transport is usually faster and cheaper than taxis",
      "Visit major sights early morning to beat the crowds",
    ],
  };
}

// ─── WIZARD ───────────────────────────────────────────────────────────────────

function Wizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    destination: "", startDate: "", endDate: "",
    groupSize: 2, style: "balanced", budget: "medium",
  });
  const upd = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));
  const updE = (k) => (e) => upd(k)(e.target.value);

  const canGo = [
    () => form.destination.trim().length > 1,
    () => form.startDate && form.endDate && form.endDate >= form.startDate,
    () => true, () => true, () => true,
  ][step];

  const go = () => {
    if (!canGo()) return;
    if (step < 4) setStep((s) => s + 1);
    else onComplete(form);
  };

  const gsLabel = { 1: "Solo traveler", 2: "Couple", 3: "Trio" };

  const inp = {
    width: "100%", padding: "13px 15px", fontSize: "1.05rem",
    border: `1.5px solid ${C.border}`, borderRadius: "10px",
    background: C.cream, color: C.text, outline: "none",
    boxSizing: "border-box", fontFamily: "Georgia, serif",
  };
  const lbl = {
    display: "block", fontSize: "10.5px", letterSpacing: "0.1em",
    textTransform: "uppercase", color: C.muted, marginBottom: "5px",
    fontFamily: "-apple-system, sans-serif",
  };
  const optCard = (sel) => ({
    padding: "13px 15px", border: `1.5px solid ${sel ? C.forest : C.border}`,
    borderRadius: "10px", cursor: "pointer",
    background: sel ? C.goldLight : C.paper,
    transition: "all 0.15s", marginBottom: "9px",
  });
  const optTitle = (sel) => ({
    fontWeight: "500", color: sel ? C.forest : C.text,
    marginBottom: "2px", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem",
  });
  const optSub = {
    fontSize: "0.78rem", color: C.muted,
    fontFamily: "-apple-system, sans-serif", lineHeight: "1.4",
  };

  const stepViews = [
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Where to?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Name your destination</p>
      <input style={inp} placeholder="e.g. Florence, Italy" value={form.destination}
        onChange={updE("destination")} onKeyDown={(e) => e.key === "Enter" && go()} autoFocus />
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>When?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Pick your travel dates</p>
      <div style={{ display: "flex", gap: "12px" }}>
        <div style={{ flex: 1 }}><label style={lbl}>Departure</label><input type="date" style={inp} value={form.startDate} onChange={updE("startDate")} /></div>
        <div style={{ flex: 1 }}><label style={lbl}>Return</label><input type="date" style={inp} value={form.endDate} min={form.startDate} onChange={updE("endDate")} /></div>
      </div>
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Who's coming?</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>Number of travelers</p>
      <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 16px", border: `1.5px solid ${C.border}`, borderRadius: "10px", background: C.cream }}>
        <button onClick={() => upd("groupSize")(Math.max(1, form.groupSize - 1))}
          style={{ width: "36px", height: "36px", borderRadius: "50%", border: `1px solid ${C.border}`, background: C.paper, cursor: "pointer", fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
        <span style={{ flex: 1, textAlign: "center", fontSize: "1.5rem", fontFamily: "Georgia, serif" }}>{form.groupSize}</span>
        <button onClick={() => upd("groupSize")(Math.min(20, form.groupSize + 1))}
          style={{ width: "36px", height: "36px", borderRadius: "50%", border: `1px solid ${C.border}`, background: C.paper, cursor: "pointer", fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
      </div>
      <p style={{ textAlign: "center", color: C.muted, fontSize: "0.82rem", marginTop: "8px", fontFamily: "-apple-system, sans-serif" }}>
        {gsLabel[form.groupSize] || `Group of ${form.groupSize}`}
      </p>
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Your pace</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>How do you like to travel?</p>
      {[
        { v: "relaxed", t: "Relaxed", d: "Slow down and soak it in. Free time, spontaneous detours, no rush." },
        { v: "balanced", t: "Balanced", d: "A mix of highlights and breathing room. The sweet spot for most trips." },
        { v: "packed", t: "Packed", d: "Maximise every hour. See as much as possible, minimal idle time." },
      ].map(({ v, t, d }) => (
        <div key={v} style={optCard(form.style === v)} onClick={() => upd("style")(v)}>
          <div style={optTitle(form.style === v)}>{t}</div>
          <div style={optSub}>{d}</div>
        </div>
      ))}
    </>,
    <>
      <div style={{ fontSize: "2.1rem", fontWeight: "400", fontFamily: "Georgia, serif", color: C.text, marginBottom: "6px" }}>Budget level</div>
      <p style={{ color: C.muted, marginBottom: "1.5rem", fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem" }}>What's your spend level per person?</p>
      <div style={{ display: "flex", gap: "10px" }}>
        {[
          { v: "budget", t: "Budget", d: "Hostels & street food" },
          { v: "medium", t: "Comfort", d: "3-star hotels & local bistros" },
          { v: "luxury", t: "Luxury", d: "5-star stays & fine dining" },
        ].map(({ v, t, d }) => (
          <div key={v} style={{ ...optCard(form.budget === v), flex: 1, textAlign: "center", marginBottom: 0 }} onClick={() => upd("budget")(v)}>
            <div style={optTitle(form.budget === v)}>{t}</div>
            <div style={{ ...optSub, fontSize: "0.73rem" }}>{d}</div>
          </div>
        ))}
      </div>
    </>,
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.cream, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div style={{ display: "flex", gap: "7px", marginBottom: "2.5rem" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ height: "5px", width: i === step ? "28px" : "8px", borderRadius: "3px", background: i < step ? C.gold : i === step ? C.forest : C.border, transition: "all 0.3s" }} />
        ))}
      </div>
      <div style={{ background: C.paper, borderRadius: "16px", padding: "2.5rem", width: "100%", maxWidth: "500px", border: `1px solid ${C.border}` }}>
        {stepViews[step]}
        <button onClick={go} disabled={!canGo()}
          style={{ marginTop: "2rem", width: "100%", padding: "15px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "10px", fontSize: "0.95rem", cursor: "pointer", opacity: canGo() ? 1 : 0.45, fontFamily: "-apple-system, sans-serif", fontWeight: "500", letterSpacing: "0.02em", transition: "opacity 0.2s" }}>
          {step < 4 ? "Continue →" : "Generate My Itinerary ✦"}
        </button>
        {step > 0 && (
          <button onClick={() => setStep((s) => s - 1)}
            style={{ marginTop: "10px", width: "100%", padding: "10px", background: "transparent", color: C.muted, border: "none", cursor: "pointer", fontFamily: "-apple-system, sans-serif", fontSize: "0.85rem" }}>
            ← Back
          </button>
        )}
      </div>
      <p style={{ marginTop: "1.5rem", fontSize: "0.78rem", color: C.muted, fontFamily: "-apple-system, sans-serif" }}>
        Powered by Claude AI · Takes about 15 seconds
      </p>
    </div>
  );
}

// ─── GENERATING VIEW ──────────────────────────────────────────────────────────

function GeneratingView({ dest }) {
  const [tick, setTick] = useState(0);
  const msgs = ["Researching the destination...", "Curating local experiences...", "Building your day-by-day plan...", "Finding hidden gems...", "Calculating costs...", "Almost ready..."];
  useEffect(() => {
    const t = setInterval(() => setTick((p) => p + 1), 1900);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ minHeight: "100vh", background: C.forest, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:0.6;transform:scale(1)}50%{opacity:1;transform:scale(1.05)}}`}</style>
      <div style={{ width: "68px", height: "68px", border: `1.5px solid ${C.gold}`, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "2rem", animation: "pulse 2s ease infinite" }}>
        <span style={{ fontSize: "1.6rem", color: C.gold }}>✦</span>
      </div>
      <h2 style={{ color: "#E8F5ED", fontSize: "1.7rem", fontWeight: "400", margin: "0 0 1rem" }}>Planning your trip to {dest}</h2>
      <p style={{ color: C.gold, fontFamily: "-apple-system, sans-serif", fontSize: "0.9rem", opacity: 0.85 }}>{msgs[tick % msgs.length]}</p>
    </div>
  );
}

// ─── MAP VIEW ─────────────────────────────────────────────────────────────────

function MapView({ items }) {
  if (!items?.length) return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontSize: "0.82rem", fontFamily: "sans-serif" }}>No stops yet</div>
  );
  const catColors = { accommodation: "#D97706", food: "#059669", activity: "#1D4ED8", transport: "#7C3AED" };
  return (
    <svg width="100%" height="100%" viewBox="0 0 340 190" style={{ display: "block" }}>
      <rect width="340" height="190" fill="#ECE8DF" rx="6" />
      {[60, 120, 180, 240, 300].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="190" stroke="#DDD8CF" strokeWidth="0.6" />)}
      {[38, 76, 114, 152].map((y) => <line key={y} x1="0" y1={y} x2="340" y2={y} stroke="#DDD8CF" strokeWidth="0.6" />)}
      {items.map((item, i) => {
        if (i === 0) return null;
        const p = items[i - 1];
        const x1 = (p.mapX ?? 0.5) * 300 + 20, y1 = (p.mapY ?? 0.5) * 150 + 20;
        const x2 = (item.mapX ?? 0.5) * 300 + 20, y2 = (item.mapY ?? 0.5) * 150 + 20;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B8864A" strokeWidth="1.5" strokeDasharray="5 3" opacity="0.55" />;
      })}
      {items.map((item, i) => {
        const x = (item.mapX ?? 0.5) * 300 + 20, y = (item.mapY ?? 0.5) * 150 + 20;
        const col = catColors[item.category] || "#888";
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="13" fill={col} opacity="0.12" />
            <circle cx={x} cy={y} r="7.5" fill={col} />
            <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize="8" fontWeight="bold" fontFamily="sans-serif">{i + 1}</text>
            <text x={x} y={y - 13} textAnchor="middle" fill="#1C1917" fontSize="8.5" fontFamily="-apple-system,sans-serif">{(item.title || "").slice(0, 16)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── TIMELINE ITEM ────────────────────────────────────────────────────────────

function TItem({ item, idx, onEdit, drag, setDrag, reorder }) {
  const cat = CATS[item.category] || { c: "#888", bg: "#F5F5F5" };
  const isOver = drag.over === idx && drag.from !== idx;
  return (
    <div
      draggable
      onDragStart={() => setDrag({ ...drag, from: idx })}
      onDragOver={(e) => { e.preventDefault(); setDrag({ ...drag, over: idx }); }}
      onDrop={() => { reorder(drag.from, idx); setDrag({ from: null, over: null }); }}
      onDragEnd={() => setDrag({ from: null, over: null })}
      onClick={() => onEdit(item)}
      style={{
        display: "flex", gap: "10px", padding: "12px 14px",
        background: C.paper, border: `1px solid ${isOver ? cat.c : C.border}`,
        borderLeft: `3px solid ${cat.c}`, borderRadius: "8px",
        cursor: "grab", marginBottom: "8px",
        opacity: drag.from === idx ? 0.45 : 1,
        transition: "border-color 0.15s, opacity 0.15s",
        userSelect: "none",
      }}
    >
      <div style={{ minWidth: "44px", textAlign: "right", paddingTop: "2px" }}>
        <span style={{ fontSize: "0.7rem", color: C.muted, fontFamily: "sans-serif", fontWeight: "500" }}>{item.time}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
          <span style={{ fontSize: "0.87rem", fontWeight: "500", color: C.text, fontFamily: "-apple-system, sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
          <span style={{ fontSize: "0.68rem", color: cat.c, background: cat.bg, padding: "2px 7px", borderRadius: "20px", fontFamily: "sans-serif", whiteSpace: "nowrap", flexShrink: 0 }}>{item.category}</span>
        </div>
        <div style={{ fontSize: "0.76rem", color: C.muted, fontFamily: "sans-serif", marginTop: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.location}</div>
        {item.estimatedCost > 0 && <div style={{ fontSize: "0.73rem", color: C.gold, fontFamily: "sans-serif", marginTop: "2px" }}>~{item.currency || "€"}{item.estimatedCost}</div>}
      </div>
      <div style={{ color: C.border, fontSize: "1rem", display: "flex", alignItems: "center", flexShrink: 0 }}>⠿</div>
    </div>
  );
}

// ─── EDIT MODAL ───────────────────────────────────────────────────────────────

function EditModal({ item, onSave, onClose }) {
  const [f, setF] = useState({ ...item });
  const upd = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const inp = { width: "100%", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: "6px", fontSize: "0.83rem", fontFamily: "-apple-system, sans-serif", boxSizing: "border-box", background: C.cream, color: C.text, marginBottom: "11px", outline: "none" };
  const lbl = { fontSize: "0.68rem", color: C.muted, fontFamily: "sans-serif", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: "4px" };
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.38)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, borderRadius: "8px" }}>
      <div style={{ background: C.paper, borderRadius: "12px", padding: "1.5rem", width: "360px", maxWidth: "94%", border: `1px solid ${C.border}` }}>
        <h3 style={{ margin: "0 0 1.2rem", fontFamily: "Georgia, serif", fontSize: "1.05rem", fontWeight: "400", color: C.text }}>Edit Stop</h3>
        <label style={lbl}>Title</label>
        <input style={inp} value={f.title} onChange={upd("title")} />
        <label style={lbl}>Location</label>
        <input style={inp} value={f.location} onChange={upd("location")} />
        <div style={{ display: "flex", gap: "10px" }}>
          <div style={{ flex: 1 }}><label style={lbl}>Start time</label><input type="time" style={inp} value={f.time} onChange={upd("time")} /></div>
          <div style={{ flex: 1 }}><label style={lbl}>Est. cost (€)</label><input type="number" style={inp} value={f.estimatedCost} onChange={upd("estimatedCost")} /></div>
        </div>
        <label style={lbl}>Notes</label>
        <textarea style={{ ...inp, height: "70px", resize: "none", marginBottom: "14px" }} value={f.description} onChange={upd("description")} />
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", border: `1px solid ${C.border}`, background: "transparent", borderRadius: "6px", cursor: "pointer", fontFamily: "sans-serif", fontSize: "0.83rem", color: C.text }}>Cancel</button>
          <button onClick={() => onSave(f)} style={{ flex: 1, padding: "10px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "6px", cursor: "pointer", fontFamily: "sans-serif", fontSize: "0.83rem", fontWeight: "500" }}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ─── PLANNER ─────────────────────────────────────────────────────────────────

function Planner({ itin, setItin, tripData }) {
  const [selDay, setSelDay] = useState(0);
  const [msgs, setMsgs] = useState([{
    role: "assistant",
    content: `Welcome to your ${itin.destination} itinerary! I can suggest restaurants, swap activities, add hidden gems, or adjust your schedule. What would you like to explore?`,
  }]);
  const [inp, setInp] = useState("");
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState({ from: null, over: null });
  const [editing, setEditing] = useState(null);
  const chatEnd = useRef(null);

  const day = itin.days[Math.min(selDay, itin.days.length - 1)] || itin.days[0];

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const reorder = (from, to) => {
    if (from === null || from === to) return;
    const items = [...day.items];
    const [m] = items.splice(from, 1);
    items.splice(to, 0, m);
    const days = [...itin.days];
    days[selDay] = { ...day, items };
    setItin((p) => ({ ...p, days }));
  };

  const saveEdit = (updated) => {
    const days = [...itin.days];
    days[selDay] = { ...day, items: day.items.map((it) => (it.id === updated.id ? updated : it)) };
    setItin((p) => ({ ...p, days }));
    setEditing(null);
  };

  const send = async () => {
    if (!inp.trim() || loading) return;
    const userMsg = { role: "user", content: inp };
    const all = [...msgs, userMsg];
    setMsgs(all);
    setInp("");
    setLoading(true);

    const sys = `You are a knowledgeable travel assistant for a trip to ${itin.destination}.
Travel details: ${tripData.groupSize} traveler(s), ${tripData.style} pace, ${tripData.budget} budget.
Current full itinerary:
${JSON.stringify(itin.days, null, 2)}

Help with questions, restaurant tips, activity ideas, and schedule adjustments.
If modifying the itinerary, include:
[DAYS_UPDATE]
[complete updated days JSON array]
[/DAYS_UPDATE]
Be friendly, specific, and concise.`;

    try {
      const data = await aiCall(
        all.map((m) => ({ role: m.role, content: m.content })), sys, 900
      );
      const t = data.content?.[0]?.text || "Sorry, something went wrong.";
      const match = t.match(/\[DAYS_UPDATE\]\s*([\s\S]*?)\s*\[\/DAYS_UPDATE\]/);
      if (match) {
        const p = parseJSON(match[1]);
        if (p && Array.isArray(p)) setItin((prev) => ({ ...prev, days: p }));
      }
      const clean = t.replace(/\[DAYS_UPDATE\][\s\S]*?\[\/DAYS_UPDATE\]/g, "").trim();
      setMsgs([...all, { role: "assistant", content: clean }]);
    } catch {
      setMsgs([...all, { role: "assistant", content: "Error reaching AI. Please try again." }]);
    }
    setLoading(false);
  };

  const dayCost = day.items.reduce((s, it) => s + (Number(it.estimatedCost) || 0), 0);
  const catColors = { accommodation: "#D97706", food: "#059669", activity: "#1D4ED8", transport: "#7C3AED" };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.cream, fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif", overflow: "hidden" }}>
      <style>{`
        @keyframes bouncePin { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
      `}</style>

      {/* Header */}
      <div style={{ background: C.forest, color: "#E8F5ED", padding: "0 1.5rem", height: "52px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: "0.6rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: "1px" }}>Travel Itinerary</div>
          <div style={{ fontSize: "0.93rem", fontFamily: "Georgia, serif", fontWeight: "400" }}>{itin.title || `Trip to ${itin.destination}`}</div>
        </div>
        <div style={{ display: "flex", gap: "20px", fontSize: "0.75rem", color: "rgba(232,245,237,0.55)" }}>
          <span>{itin.days.length} day{itin.days.length !== 1 ? "s" : ""}</span>
          <span>{tripData.groupSize} traveler{tripData.groupSize !== 1 ? "s" : ""}</span>
          {itin.totalEstimatedCost && <span>~€{itin.totalEstimatedCost.toLocaleString()} est.</span>}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Day sidebar */}
        <div style={{ width: "196px", background: C.forestLight, overflowY: "auto", flexShrink: 0, padding: "10px 0" }}>
          <div style={{ padding: "0 14px 8px", fontSize: "0.6rem", color: "rgba(232,245,237,0.3)", textTransform: "uppercase", letterSpacing: "0.12em" }}>Schedule</div>
          {itin.days.map((d, i) => (
            <div key={i} onClick={() => setSelDay(i)} style={{ padding: "10px 14px", cursor: "pointer", background: i === selDay ? "rgba(184,134,74,0.17)" : "transparent", borderLeft: i === selDay ? `3px solid ${C.gold}` : "3px solid transparent", transition: "all 0.15s" }}>
              <div style={{ fontSize: "0.62rem", color: C.gold, opacity: i === selDay ? 1 : 0.55, marginBottom: "2px", letterSpacing: "0.07em" }}>DAY {d.day}</div>
              <div style={{ fontSize: "0.8rem", color: i === selDay ? "#E8F5ED" : "rgba(232,245,237,0.6)", lineHeight: "1.3", marginBottom: "2px" }}>{d.theme}</div>
              <div style={{ display: "flex", gap: "4px", marginTop: "4px" }}>
                {d.items.slice(0, 4).map((it, j) => (
                  <div key={j} style={{ width: "5px", height: "5px", borderRadius: "50%", background: catColors[it.category] || "#888", opacity: 0.7 }} />
                ))}
              </div>
            </div>
          ))}
          {/* Legend */}
          <div style={{ padding: "16px 14px 6px", borderTop: `1px solid rgba(255,255,255,0.06)`, marginTop: "8px" }}>
            <div style={{ fontSize: "0.6rem", color: "rgba(232,245,237,0.25)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>Category</div>
            {Object.entries(catColors).map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "5px" }}>
                <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: v, flexShrink: 0 }} />
                <span style={{ fontSize: "0.72rem", color: "rgba(232,245,237,0.45)", textTransform: "capitalize" }}>{k}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Timeline */}
        <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 1.5rem", position: "relative", minWidth: 0 }}>
          <div style={{ marginBottom: "1.2rem" }}>
            <div style={{ fontSize: "0.68rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "3px" }}>Day {day.day}{day.date ? ` · ${day.date}` : ""}</div>
            <h2 style={{ margin: "0 0 4px", fontFamily: "Georgia, serif", fontSize: "1.35rem", fontWeight: "400", color: C.text }}>{day.theme}</h2>
            <div style={{ display: "flex", gap: "12px", fontSize: "0.75rem", color: C.muted }}>
              <span>{day.items.length} stops</span>
              <span>~€{dayCost} today</span>
              <span style={{ fontSize: "0.65rem", color: C.border, borderLeft: `1px solid ${C.border}`, paddingLeft: "12px" }}>Drag to reorder · Click to edit</span>
            </div>
          </div>

          {day.items.map((item, i) => (
            <TItem key={item.id || i} item={item} idx={i} onEdit={setEditing} drag={drag} setDrag={setDrag} reorder={reorder} />
          ))}

          {itin.tips && itin.tips.length > 0 && (
            <div style={{ marginTop: "1.5rem", padding: "14px 16px", background: C.goldLight, borderRadius: "8px", border: `1px solid ${C.gold}28` }}>
              <div style={{ fontSize: "0.63rem", color: C.gold, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px", fontWeight: "500" }}>Trip tips</div>
              {itin.tips.map((t, i) => (
                <div key={i} style={{ fontSize: "0.8rem", color: "#5C4320", marginBottom: "4px", lineHeight: "1.5" }}>· {t}</div>
              ))}
            </div>
          )}

          {editing && <EditModal item={editing} onSave={saveEdit} onClose={() => setEditing(null)} />}
        </div>

        {/* Right panel */}
        <div style={{ width: "320px", flexShrink: 0, display: "flex", flexDirection: "column", borderLeft: `1px solid ${C.border}`, background: C.paper }}>

          {/* Map */}
          <div style={{ padding: "12px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <div style={{ fontSize: "0.63rem", color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: "7px" }}>Today's Route</div>
            <div style={{ height: "190px", borderRadius: "6px", overflow: "hidden" }}>
              <MapView items={day.items} />
            </div>
            {/* Map legend */}
            <div style={{ display: "flex", gap: "10px", marginTop: "8px", flexWrap: "wrap" }}>
              {day.items.map((item, i) => {
                const col = catColors[item.category] || "#888";
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.68rem", color: C.muted }}>
                    <div style={{ width: "14px", height: "14px", borderRadius: "50%", background: col, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: "8px", color: "white", fontWeight: "bold" }}>{i + 1}</span>
                    </div>
                    <span style={{ maxWidth: "60px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Chat */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: "7px" }}>
              <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22C55E", flexShrink: 0 }} />
              <span style={{ fontSize: "0.68rem", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.08em", color: C.text }}>AI Assistant</span>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {msgs.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{
                    maxWidth: "87%", padding: "8px 11px",
                    borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                    background: m.role === "user" ? C.forest : C.cream,
                    color: m.role === "user" ? "#E8F5ED" : C.text,
                    fontSize: "0.78rem", lineHeight: "1.55",
                    border: m.role === "assistant" ? `1px solid ${C.border}` : "none",
                  }}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", gap: "4px", padding: "4px 4px" }}>
                  <style>{`@keyframes bDot{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}`}</style>
                  {[0, 1, 2].map((j) => (
                    <div key={j} style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.muted, animation: `bDot 0.85s ease infinite ${j * 0.16}s` }} />
                  ))}
                </div>
              )}
              <div ref={chatEnd} />
            </div>
            <div style={{ padding: "8px 10px", borderTop: `1px solid ${C.border}`, display: "flex", gap: "6px" }}>
              <input
                style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: "6px", fontSize: "0.78rem", fontFamily: "sans-serif", outline: "none", background: C.cream, color: C.text }}
                placeholder="Ask about restaurants, swaps..."
                value={inp}
                onChange={(e) => setInp(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
              <button onClick={send} disabled={loading || !inp.trim()}
                style={{ padding: "8px 11px", background: C.forest, color: "#E8F5ED", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "0.76rem", fontFamily: "sans-serif", opacity: loading || !inp.trim() ? 0.45 : 1, transition: "opacity 0.2s", fontWeight: "500" }}>
                Send
              </button>
            </div>
            <div style={{ padding: "4px 12px 8px", fontSize: "0.63rem", color: C.border, fontFamily: "sans-serif", textAlign: "center" }}>
              Try: "best gelato near the Duomo" · "swap afternoon with less touristy option"
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────

export default function App() {
  const [phase, setPhase] = useState("wizard");
  const [tripData, setTripData] = useState(null);
  const [itin, setItin] = useState(null);

  const handleStart = async (form) => {
    setTripData(form);
    setPhase("generating");

    const numDays = daysBetween(form.startDate, form.endDate);
    const prompt = `Create a detailed ${numDays}-day travel itinerary for:
Destination: ${form.destination}
Dates: ${form.startDate} to ${form.endDate}
Travelers: ${form.groupSize} person(s)
Style: ${form.style} (relaxed=lots of free time, balanced=mix, packed=maximise sights)
Budget: ${form.budget}

Return ONLY valid JSON matching this exact structure:
{
  "title": "Trip title e.g. '5 Days in Florence'",
  "destination": "${form.destination}",
  "summary": "2-sentence overview",
  "days": [
    {
      "day": 1,
      "date": "${form.startDate}",
      "theme": "e.g. Arrival & Oltrarno",
      "items": [
        {
          "id": "d1i1",
          "time": "09:30",
          "endTime": "11:30",
          "category": "activity",
          "title": "Specific place or activity name",
          "description": "What to do / expect there",
          "location": "Specific address or landmark name",
          "estimatedCost": 15,
          "currency": "EUR",
          "rationale": "Why this fits the trip and travel style",
          "mapX": 0.48,
          "mapY": 0.42
        }
      ]
    }
  ],
  "totalEstimatedCost": 1400,
  "tips": ["practical tip 1", "practical tip 2", "practical tip 3"]
}
mapX and mapY are 0–1 relative positions on a map (0,0=top-left, 1,1=bottom-right). Cluster nearby locations realistically.
Include 3–5 items per day. Be specific to ${form.destination} — real names, real places.`;

    try {
      const data = await aiCall([{ role: "user", content: prompt }], null, 4000);
      const text = data.content?.[0]?.text || "";
      const parsed = parseJSON(text);
      setItin(parsed || mockItinerary(form.destination, numDays));
    } catch {
      setItin(mockItinerary(form.destination, numDays));
    }
    setPhase("planner");
  };

  if (phase === "wizard") return <Wizard onComplete={handleStart} />;
  if (phase === "generating") return <GeneratingView dest={tripData?.destination || "your destination"} />;
  if (phase === "planner" && itin) return <Planner itin={itin} setItin={setItin} tripData={tripData} />;
  return null;
}
