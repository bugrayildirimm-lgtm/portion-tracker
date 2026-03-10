import { useState, useEffect, useRef } from "react";

// ─── Persistent Storage (localStorage) ───
const STORAGE_KEY = "portion-tracker-data";
const loadData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
const saveData = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) { console.error("Save failed:", e); }
};

// ─── Data Constants ───
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const FOOD_GROUPS = [
  { id: "protein", label: "Protein", icon: "🥩", target: 5, color: "#E8453C" },
  { id: "carbs", label: "Carbs", icon: "🍞", target: 5, color: "#F5A623" },
  { id: "fat", label: "Fat", icon: "🫒", target: 3, color: "#7B61FF" },
  { id: "nuts", label: "Nuts & Seeds", icon: "🥜", target: 2, color: "#8B6914" },
  { id: "fruit", label: "Fruit", icon: "🍎", target: 2, color: "#4CAF50" },
  { id: "dairy", label: "Dairy", icon: "🥛", target: 2, color: "#42A5F5" },
  { id: "legumes", label: "Legumes", icon: "🫘", target: 1, color: "#795548" },
];

const PORTION_GUIDE = {
  protein: {
    title: "Protein Portions",
    subtitle: "Cooked weight (150g raw weight)",
    items: [
      "113g fish or salmon",
      "113g chicken or turkey breast",
      "113g lean beef (once per week)",
      "150g shrimp / prawns",
      "4 whole eggs or 8 egg whites",
      "1 scoop whey or plant protein (20g protein per scoop)",
      "160g firm tofu or 340g soft tofu",
    ],
  },
  carbs: {
    title: "Carbohydrate Portions",
    items: [
      "1 slice wholegrain bread (35g)",
      "1 slice sourdough bread (35g)",
      "60g (cooked) brown/basmati rice, whole grain pasta, chickpea/lentil pasta, buckwheat, rice noodles, couscous",
      "75g quinoa (cooked)",
      "25g oats",
      "1 Weetabix",
      "100g (cooked) polenta",
      "2 rice cakes or rye crispbread",
      "3 oat cakes",
      "85g cooked potato or 200g cooked pumpkin/squash",
      '1 small (8") tortilla or 1/2 wholewheat pita',
      "3 cups air-popped popcorn",
      "1 Tbsp honey",
    ],
  },
  fat: {
    title: "Fat Portions",
    items: [
      "1 tsp olive oil, butter, ghee, garlic infused oil or mayonnaise",
      "1/8 avocado",
      "25g dark chocolate",
      "8 olives",
    ],
  },
  nuts: {
    title: "Nuts & Seeds (Max 2/day)",
    items: [
      "6 almonds or cashews",
      "4 walnut halves or pecans",
      "2 Brazil nuts or macadamias",
      "12 pistachios",
      "1/2 Tbsp nut or seed butter or tahini",
      "2 Tbsp ground flaxseed",
      "1 Tbsp chia, pumpkin, sesame, or sunflower seeds",
    ],
  },
  fruit: {
    title: "Fruit Portions (Max 2/day)",
    items: [
      "Small apple, pear, peach, or orange",
      "2 small clementines / tangerines",
      "1/2 banana",
      "110g berries",
      "12 cherries or 10 grapes",
      "1/2 mango or 1/2 grapefruit",
      "1 Madjool date",
    ],
  },
  dairy: {
    title: "Dairy / Alternatives",
    items: [
      "227ml milk or plant milk",
      "170g natural Greek yogurt 0% fat",
      "30g cheese (feta, mozzarella, goat's)",
      "60g cottage or ricotta cheese",
    ],
  },
  legumes: {
    title: "Legumes & Bean Dips (1/day)",
    items: [
      "40g lentils or chickpeas",
      "40g baked beans (low sugar/salt)",
      "82g hummus or bean dip",
      "60g cooked edamame noodles",
    ],
  },
};

const COMBO_RULES = [
  { icon: "🍕", text: "1 slice pizza = 1 carb + 1 fat" },
  { icon: "🐟", text: "Tinned fish in oil = protein + fat" },
  { icon: "🥚", text: "Max 2 whole eggs per day" },
  { icon: "🫒", text: "One fat source per meal (avoid fat stacking)" },
  { icon: "🥦", text: "Non-starchy vegetables are unlimited" },
  { icon: "🧴", text: "Oils, sauces, dressings must be counted" },
];

const FAT_STACKING_EXAMPLES = [
  "Salmon cooked in oil + avocado on the side",
  "Salad with olive oil dressing + nuts/seeds + cheese",
  "Nut butter on toast + chocolate or cheese at the same meal",
];

// ─── Helper: get current week's Monday ───
const getWeekStart = (date = new Date()) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
};

const getWeekLabel = (weekStart) => {
  const d = new Date(weekStart + "T00:00:00");
  const end = new Date(d);
  end.setDate(end.getDate() + 6);
  const fmt = (dt) => dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${fmt(d)} - ${fmt(end)}`;
};

// ─── Default week data ───
const createEmptyWeek = () => {
  const days = {};
  DAYS.forEach((day) => {
    const portions = {};
    FOOD_GROUPS.forEach((g) => { portions[g.id] = 0; });
    days[day] = { portions, hunger: 5, energy: 5, notes: "" };
  });
  return days;
};

// ─── Ring Component ───
const ProgressRing = ({ progress, color, size = 52, stroke = 4 }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - Math.min(progress, 1) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={progress >= 1 ? "#4ADE80" : color}
        strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.4s ease, stroke 0.3s ease" }} />
    </svg>
  );
};

// ─── Portion Dots (uncapped - can exceed target) ───
const PortionDots = ({ count, target, color, onTap, onAdd, onRemove }) => {
  const totalDots = Math.max(target, count);
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {Array.from({ length: totalDots }).map((_, i) => {
        const filled = i < count;
        const overflow = filled && i >= target;
        return (
          <button key={i} onClick={() => onTap(i)}
            style={{
              width: 32, height: 32, borderRadius: "50%", border: overflow ? `2px dashed ${color}` : "none",
              cursor: "pointer",
              background: filled ? (overflow ? `${color}44` : color) : "rgba(255,255,255,0.06)",
              boxShadow: filled && !overflow ? `0 0 12px ${color}44` : "none",
              transition: "all 0.25s cubic-bezier(.4,0,.2,1)",
              transform: filled ? "scale(1)" : "scale(0.88)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: overflow ? 11 : 14, color: filled ? "#fff" : "rgba(255,255,255,0.2)",
              padding: 0,
            }}>
            {filled ? (overflow ? `+${i - target + 1}` : "✓") : ""}
          </button>
        );
      })}
      <button onClick={onAdd}
        style={{
          width: 28, height: 28, borderRadius: "50%", border: "1px dashed rgba(255,255,255,0.15)",
          background: "transparent", cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 16, color: "rgba(255,255,255,0.3)",
          transition: "all 0.2s ease", padding: 0,
        }}>
        +
      </button>
      {count > 0 && (
        <button onClick={onRemove}
          style={{
            width: 28, height: 28, borderRadius: "50%", border: "1px dashed rgba(255,255,255,0.1)",
            background: "transparent", cursor: "pointer", display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 16, color: "rgba(255,255,255,0.2)",
            transition: "all 0.2s ease", padding: 0,
          }}>
          −
        </button>
      )}
    </div>
  );
};

// ─── Slider ───
const RangeSlider = ({ value, onChange, label, lowLabel, highLabel }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
      <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: "#F5A623", fontFamily: "'DM Sans', sans-serif" }}>{value}/10</span>
    </div>
    <input type="range" min={1} max={10} value={value} onChange={(e) => onChange(Number(e.target.value))}
      style={{ width: "100%" }} />
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
      <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}>{lowLabel}</span>
      <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}>{highLabel}</span>
    </div>
  </div>
);

// ─── Main App ───
export default function PortionTracker() {
  const [tab, setTab] = useState("today");
  const [weekData, setWeekData] = useState(null);
  const [weekStart, setWeekStart] = useState(getWeekStart());
  const [selectedDay, setSelectedDay] = useState(DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]);
  const [guideOpen, setGuideOpen] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [exportMode, setExportMode] = useState(null); // null | "text" | "copied"
  const saveTimeout = useRef(null);

  // Load on mount / week change
  useEffect(() => {
    const stored = loadData();
    if (stored && stored.weeks && stored.weeks[weekStart]) {
      setWeekData(stored.weeks[weekStart]);
    } else {
      setWeekData(createEmptyWeek());
    }
    setLoaded(true);
  }, [weekStart]);

  // Auto-save debounced
  useEffect(() => {
    if (!loaded || !weekData) return;
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
      const stored = loadData() || { weeks: {} };
      stored.weeks[weekStart] = weekData;
      saveData(stored);
    }, 400);
  }, [weekData, loaded, weekStart]);

  if (!weekData) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0D0D0F", color: "#fff" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🍎</div>
        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>Loading...</div>
      </div>
    </div>
  );

  const dayData = weekData[selectedDay];
  const updateDayField = (field, value) => {
    setWeekData((prev) => ({
      ...prev,
      [selectedDay]: { ...prev[selectedDay], [field]: value },
    }));
  };
  const togglePortion = (groupId, index) => {
    const current = dayData.portions[groupId];
    const next = index < current ? index : index + 1;
    updateDayField("portions", { ...dayData.portions, [groupId]: next });
  };

  // Weekly stats
  const weeklyStats = FOOD_GROUPS.map((g) => {
    const totalHit = DAYS.reduce((sum, d) => sum + (weekData[d].portions[g.id] >= g.target ? 1 : 0), 0);
    const totalPortions = DAYS.reduce((sum, d) => sum + weekData[d].portions[g.id], 0);
    return { ...g, daysHit: totalHit, totalPortions, totalTarget: g.target * 7 };
  });

  const totalDayPortions = FOOD_GROUPS.reduce((s, g) => s + dayData.portions[g.id], 0);
  const totalDayTarget = FOOD_GROUPS.reduce((s, g) => s + g.target, 0);
  const dayProgress = totalDayTarget > 0 ? totalDayPortions / totalDayTarget : 0;

  // Week navigation
  const shiftWeek = (dir) => {
    const d = new Date(weekStart + "T00:00:00");
    d.setDate(d.getDate() + dir * 7);
    setWeekStart(d.toISOString().split("T")[0]);
    setSelectedDay(DAYS[0]);
  };

  // Export week summary
  const generateWeekSummary = () => {
    const wl = getWeekLabel(weekStart);
    let txt = `WEEKLY PORTION SUMMARY\n${wl}\n${"=".repeat(32)}\n\n`;

    // Portion table
    txt += `DAILY PORTIONS (actual/target)\n${"-".repeat(32)}\n`;
    const pad = (s, n) => s.padEnd(n);
    txt += pad("", 14) + DAY_SHORT.map((d) => pad(d, 6)).join("") + "Total\n";
    FOOD_GROUPS.forEach((g) => {
      let row = pad(g.label, 14);
      let total = 0;
      DAYS.forEach((d) => {
        const v = weekData[d].portions[g.id];
        total += v;
        const s = `${v}/${g.target}`;
        const flag = v > g.target ? "*" : v >= g.target ? "+" : v === 0 ? " " : " ";
        row += pad(s + flag, 6);
      });
      row += `${total}/${g.target * 7}`;
      txt += row + "\n";
    });
    txt += `\n+ = on target  * = over target\n`;

    // Hunger & Energy
    txt += `\nHUNGER & ENERGY (1-10)\n${"-".repeat(32)}\n`;
    txt += pad("", 14) + "Hunger  Energy\n";
    DAYS.forEach((d, i) => {
      txt += pad(DAY_SHORT[i], 14) + pad(String(weekData[d].hunger), 8) + weekData[d].energy + "\n";
    });

    // Notes (only days with notes)
    const noteDays = DAYS.filter((d) => weekData[d].notes.trim());
    if (noteDays.length > 0) {
      txt += `\nNOTES\n${"-".repeat(32)}\n`;
      noteDays.forEach((d) => {
        txt += `${d}: ${weekData[d].notes.trim()}\n`;
      });
    }

    return txt;
  };

  const handleExport = async () => {
    const summary = generateWeekSummary();

    // Try native share first (mobile), fall back to clipboard
    if (navigator.share) {
      try {
        await navigator.share({ title: `Portion Summary - ${getWeekLabel(weekStart)}`, text: summary });
        setExportMode("shared");
        setTimeout(() => setExportMode(null), 2000);
        return;
      } catch (e) {
        // User cancelled or share failed, fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(summary);
      setExportMode("copied");
      setTimeout(() => setExportMode(null), 2000);
    } catch {
      // Final fallback: show in a prompt
      setExportMode("text");
    }
  };

  // Styles
  const card = {
    background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "16px 16px",
    border: "1px solid rgba(255,255,255,0.06)", marginBottom: 12,
  };
  const font = "'DM Sans', sans-serif";

  return (
    <div style={{
      background: "#0D0D0F", minHeight: "100vh", color: "#fff", fontFamily: font,
      maxWidth: 480, margin: "0 auto", paddingBottom: 90, overflowX: "hidden",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet" />

      {/* ─── Header ─── */}
      <div style={{ padding: "20px 20px 0", textAlign: "center" }}>
        <div style={{ fontSize: 28, marginBottom: 2 }}>🍊</div>
        <h1 style={{
          fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700,
          background: "linear-gradient(135deg, #F5A623, #E8453C)", WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent", margin: 0, letterSpacing: -0.5,
        }}>Portion Tracker</h1>
        <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: "4px 0 0", letterSpacing: 1.5, textTransform: "uppercase" }}>
          Flexible portions, consistent weeks
        </p>
      </div>

      {/* ─── Week Nav ─── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, padding: "14px 20px 8px" }}>
        <button onClick={() => shiftWeek(-1)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", fontSize: 18, cursor: "pointer", padding: 4 }}>◂</button>
        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", fontWeight: 500 }}>{getWeekLabel(weekStart)}</span>
        <button onClick={() => shiftWeek(1)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", fontSize: 18, cursor: "pointer", padding: 4 }}>▸</button>
      </div>

      {/* ─── Day Pills ─── */}
      <div style={{ display: "flex", gap: 4, padding: "4px 12px 16px", overflowX: "auto", justifyContent: "center" }}>
        {DAYS.map((d, i) => {
          const active = d === selectedDay;
          const dayTotal = FOOD_GROUPS.reduce((s, g) => s + weekData[d].portions[g.id], 0);
          const dayTarget = FOOD_GROUPS.reduce((s, g) => s + g.target, 0);
          const pct = dayTarget > 0 ? dayTotal / dayTarget : 0;
          return (
            <button key={d} onClick={() => setSelectedDay(d)}
              style={{
                padding: "8px 10px", borderRadius: 12, border: "none", cursor: "pointer",
                background: active ? "rgba(245,166,35,0.15)" : "transparent",
                color: active ? "#F5A623" : "rgba(255,255,255,0.35)",
                fontFamily: font, fontSize: 11, fontWeight: active ? 700 : 500,
                transition: "all 0.2s ease", minWidth: 44, textAlign: "center",
                borderBottom: active ? "2px solid #F5A623" : "2px solid transparent",
              }}>
              <div>{DAY_SHORT[i]}</div>
              {pct > 0 && (
                <div style={{
                  width: 6, height: 6, borderRadius: "50%", margin: "4px auto 0",
                  background: pct >= 1 ? "#4ADE80" : pct >= 0.5 ? "#F5A623" : "rgba(255,255,255,0.15)",
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Tab Bar ─── */}
      <div style={{ display: "flex", gap: 2, padding: "0 16px 16px" }}>
        {[
          { id: "today", label: "Track" },
          { id: "diary", label: "Diary" },
          { id: "guide", label: "Guide" },
          { id: "week", label: "Week" },
          { id: "rules", label: "Rules" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{
              flex: 1, padding: "10px 0", borderRadius: 10, border: "none", cursor: "pointer",
              background: tab === t.id ? "rgba(245,166,35,0.12)" : "rgba(255,255,255,0.02)",
              color: tab === t.id ? "#F5A623" : "rgba(255,255,255,0.3)",
              fontFamily: font, fontSize: 12, fontWeight: tab === t.id ? 600 : 400,
              transition: "all 0.2s ease",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ padding: "0 16px" }}>

        {/* ═══ TRACK TAB ═══ */}
        {tab === "today" && (
          <div>
            {/* Day progress summary */}
            <div style={{ ...card, display: "flex", alignItems: "center", gap: 16, padding: "14px 18px" }}>
              <ProgressRing progress={dayProgress} color="#F5A623" size={56} stroke={5} />
              <div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{totalDayPortions}<span style={{ fontSize: 14, fontWeight: 400, color: "rgba(255,255,255,0.3)" }}>/{totalDayTarget}</span></div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>portions today</div>
              </div>
              <div style={{ marginLeft: "auto", textAlign: "right" }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: dayProgress >= 1 ? "#4ADE80" : "#F5A623" }}>
                  {Math.round(dayProgress * 100)}%
                </div>
              </div>
            </div>

            {/* Food group rows */}
            {FOOD_GROUPS.map((g) => (
              <div key={g.id} style={{ ...card, padding: "14px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 20 }}>{g.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{g.label}</div>
                    <div style={{ fontSize: 11, color: dayData.portions[g.id] > g.target ? "#F59E0B" : "rgba(255,255,255,0.3)" }}>
                      {dayData.portions[g.id]}/{g.target} portions{dayData.portions[g.id] > g.target ? ` (+${dayData.portions[g.id] - g.target} over)` : ""}
                    </div>
                  </div>
                  <ProgressRing progress={g.target > 0 ? dayData.portions[g.id] / g.target : 0} color={g.color} size={36} stroke={3} />
                </div>
                <PortionDots count={dayData.portions[g.id]} target={g.target} color={g.color}
                  onTap={(i) => togglePortion(g.id, i)}
                  onAdd={() => updateDayField("portions", { ...dayData.portions, [g.id]: dayData.portions[g.id] + 1 })}
                  onRemove={() => updateDayField("portions", { ...dayData.portions, [g.id]: Math.max(0, dayData.portions[g.id] - 1) })}
                />
              </div>
            ))}
          </div>
        )}

        {/* ═══ DIARY TAB ═══ */}
        {tab === "diary" && (
          <div>
            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>
                {selectedDay} - How are you feeling?
              </h3>
              <RangeSlider value={dayData.hunger} onChange={(v) => updateDayField("hunger", v)}
                label="Hunger Level" lowLabel="Not hungry" highLabel="Very hungry" />
              <RangeSlider value={dayData.energy} onChange={(v) => updateDayField("energy", v)}
                label="Energy Level" lowLabel="Very low" highLabel="Very high" />
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", display: "block", marginBottom: 6 }}>
                  Notes (hunger, digestion, mood, training, cravings)
                </label>
                <textarea value={dayData.notes} onChange={(e) => updateDayField("notes", e.target.value)}
                  placeholder="How was your day..."
                  rows={4}
                  style={{
                    width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10, padding: 12, color: "#fff", fontFamily: font, fontSize: 14,
                    resize: "vertical", outline: "none", boxSizing: "border-box",
                  }} />
              </div>
            </div>
          </div>
        )}

        {/* ═══ GUIDE TAB ═══ */}
        {tab === "guide" && (
          <div>
            {FOOD_GROUPS.map((g) => {
              const guide = PORTION_GUIDE[g.id];
              const isOpen = guideOpen === g.id;
              return (
                <div key={g.id} style={{ ...card, cursor: "pointer", padding: 0, overflow: "hidden" }}
                  onClick={() => setGuideOpen(isOpen ? null : g.id)}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px" }}>
                    <span style={{ fontSize: 20 }}>{g.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{guide.title}</div>
                      {guide.subtitle && <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>{guide.subtitle}</div>}
                    </div>
                    <span style={{
                      fontSize: 12, color: "rgba(255,255,255,0.3)", transition: "transform 0.2s",
                      transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
                    }}>▸</span>
                  </div>
                  {isOpen && (
                    <div style={{ padding: "0 16px 14px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                      {guide.items.map((item, i) => (
                        <div key={i} style={{
                          padding: "8px 0", fontSize: 13, color: "rgba(255,255,255,0.65)",
                          borderBottom: i < guide.items.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none",
                          display: "flex", gap: 8, alignItems: "baseline",
                        }}>
                          <span style={{ color: g.color, fontSize: 8 }}>●</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Unlimited Vegetables */}
            <div style={{ ...card, cursor: "pointer", padding: 0, overflow: "hidden" }}
              onClick={() => setGuideOpen(guideOpen === "veg" ? null : "veg")}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px" }}>
                <span style={{ fontSize: 20 }}>🥦</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Unlimited Vegetables</div>
                  <div style={{ fontSize: 11, color: "#4ADE80" }}>Free foods - don't count</div>
                </div>
                <span style={{
                  fontSize: 12, color: "rgba(255,255,255,0.3)", transition: "transform 0.2s",
                  transform: guideOpen === "veg" ? "rotate(90deg)" : "rotate(0deg)",
                }}>▸</span>
              </div>
              {guideOpen === "veg" && (
                <div style={{ padding: "0 16px 14px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.5)", marginBottom: 6, marginTop: 8 }}>Leafy Greens</div>
                  {["Spinach", "Rocket / Arugula", "Lettuce (all types)", "Kale", "Swiss chard", "Watercress"].map((v, i) => (
                    <div key={i} style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", padding: "3px 0 3px 12px" }}>{v}</div>
                  ))}
                  <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.5)", marginBottom: 6, marginTop: 10 }}>Cruciferous</div>
                  {["Broccoli", "Cauliflower", "Cabbage", "Brussels sprouts", "Bok choy"].map((v, i) => (
                    <div key={i} style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", padding: "3px 0 3px 12px" }}>{v}</div>
                  ))}
                  <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.5)", marginBottom: 6, marginTop: 10 }}>Salad & Others</div>
                  {["Cucumber", "Celery", "Courgette / Zucchini", "Fennel", "Tomatoes", "Bell peppers", "Mushrooms", "Asparagus", "Aubergine / Eggplant", "Green beans", "Sugar snap peas", "Artichoke"].map((v, i) => (
                    <div key={i} style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", padding: "3px 0 3px 12px" }}>{v}</div>
                  ))}
                  <div style={{ marginTop: 10, padding: "10px 12px", background: "rgba(232,69,60,0.08)", borderRadius: 8, fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
                    <strong style={{ color: "#E8453C" }}>Not free:</strong> Potatoes, sweet potatoes, corn, peas, squash (count as carbs). Cooking fats must be counted.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══ WEEK TAB ═══ */}
        {tab === "week" && (
          <div>
            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 600 }}>Weekly Overview</h3>
              {weeklyStats.map((g) => (
                <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <span style={{ fontSize: 16 }}>{g.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{g.label}</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                      {g.totalPortions}/{g.totalTarget} portions | {g.daysHit}/7 days on target
                    </div>
                  </div>
                  <div style={{
                    background: "rgba(255,255,255,0.04)", borderRadius: 6, overflow: "hidden",
                    width: 60, height: 8,
                  }}>
                    <div style={{
                      height: "100%", borderRadius: 6, transition: "width 0.4s ease",
                      width: `${Math.min(100, (g.totalPortions / g.totalTarget) * 100)}%`,
                      background: g.totalPortions >= g.totalTarget ? "#4ADE80" : g.color,
                    }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 600 }}>Day-by-Day</h3>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "4px 6px", color: "rgba(255,255,255,0.4)", fontWeight: 500 }}></th>
                      {DAY_SHORT.map((d) => (
                        <th key={d} style={{ padding: "4px 4px", color: "rgba(255,255,255,0.4)", fontWeight: 500, textAlign: "center" }}>{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {FOOD_GROUPS.map((g) => (
                      <tr key={g.id}>
                        <td style={{ padding: "6px 6px", whiteSpace: "nowrap" }}>{g.icon}</td>
                        {DAYS.map((d) => {
                          const val = weekData[d].portions[g.id];
                          const hit = val >= g.target;
                          const over = val > g.target;
                          return (
                            <td key={d} style={{
                              textAlign: "center", padding: "6px 4px",
                              color: over ? "#F59E0B" : hit ? "#4ADE80" : val > 0 ? "#F5A623" : "rgba(255,255,255,0.15)",
                              fontWeight: hit ? 700 : 400,
                            }}>
                              {val}/{g.target}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 600 }}>Hunger & Energy</h3>
              {DAYS.map((d, i) => (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", fontSize: 12 }}>
                  <span style={{ width: 30, color: "rgba(255,255,255,0.4)" }}>{DAY_SHORT[i]}</span>
                  <span style={{ width: 14, textAlign: "center" }}>🍽</span>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 4, height: 8 }}>
                    <div style={{ width: `${weekData[d].hunger * 10}%`, height: "100%", borderRadius: 4, background: "#F5A623", transition: "width 0.3s" }} />
                  </div>
                  <span style={{ width: 14, textAlign: "center" }}>⚡</span>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 4, height: 8 }}>
                    <div style={{ width: `${weekData[d].energy * 10}%`, height: "100%", borderRadius: 4, background: "#42A5F5", transition: "width 0.3s" }} />
                  </div>
                </div>
              ))}
              <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 10, color: "rgba(255,255,255,0.3)" }}>
                <span>🍽 Hunger</span><span>⚡ Energy</span>
              </div>
            </div>

            {/* Export button */}
            <button onClick={handleExport}
              style={{
                width: "100%", padding: "14px 0", borderRadius: 12, border: "none", cursor: "pointer",
                background: exportMode === "copied" || exportMode === "shared"
                  ? "rgba(74,222,128,0.15)" : "rgba(245,166,35,0.12)",
                color: exportMode === "copied" || exportMode === "shared"
                  ? "#4ADE80" : "#F5A623",
                fontFamily: font, fontSize: 14, fontWeight: 600, marginBottom: 12,
                transition: "all 0.3s ease",
              }}>
              {exportMode === "copied" ? "Copied to clipboard!" :
               exportMode === "shared" ? "Shared!" :
               "Export Week Summary"}
            </button>

            {/* Text fallback if clipboard fails */}
            {exportMode === "text" && (
              <div style={{ ...card }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>Select all and copy:</span>
                  <button onClick={() => setExportMode(null)}
                    style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", fontSize: 16 }}>✕</button>
                </div>
                <textarea readOnly value={generateWeekSummary()}
                  onFocus={(e) => e.target.select()}
                  rows={16}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, padding: 10, color: "#fff", fontFamily: "monospace", fontSize: 11,
                    resize: "none", outline: "none", boxSizing: "border-box",
                  }} />
              </div>
            )}
          </div>
        )}

        {/* ═══ RULES TAB ═══ */}
        {tab === "rules" && (
          <div>
            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 600 }}>Quick Rules</h3>
              {COMBO_RULES.map((r, i) => (
                <div key={i} style={{
                  display: "flex", gap: 10, alignItems: "center", padding: "10px 0",
                  borderBottom: i < COMBO_RULES.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                }}>
                  <span style={{ fontSize: 20 }}>{r.icon}</span>
                  <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>{r.text}</span>
                </div>
              ))}
            </div>

            <div style={{ ...card, background: "rgba(123,97,255,0.06)", border: "1px solid rgba(123,97,255,0.15)" }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 600, color: "#7B61FF" }}>Fat Stacking</h3>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", margin: "0 0 12px" }}>
                Having more than one fat source per meal without realising it. This is the most common reason progress stalls.
              </p>
              <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.6)", marginBottom: 8 }}>Common traps:</div>
              {FAT_STACKING_EXAMPLES.map((ex, i) => (
                <div key={i} style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", padding: "4px 0 4px 12px", display: "flex", gap: 6 }}>
                  <span style={{ color: "#E8453C" }}>✗</span> {ex}
                </div>
              ))}
              <div style={{
                marginTop: 12, padding: "10px 14px", background: "rgba(74,222,128,0.08)",
                borderRadius: 10, fontSize: 13, fontWeight: 600, color: "#4ADE80", textAlign: "center",
              }}>
                Choose ONE fat source per meal
              </div>
            </div>

            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 600 }}>Ideal Meal Template</h3>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {[
                  { label: "1 Protein", color: "#E8453C" },
                  { label: "1 Carb (or Fruit)", color: "#F5A623" },
                  { label: "Vegetables", color: "#4CAF50" },
                  { label: "1 Fat OR Nuts/Seeds", color: "#7B61FF" },
                ].map((m, i) => (
                  <div key={i} style={{
                    padding: "8px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                    background: `${m.color}18`, color: m.color, border: `1px solid ${m.color}30`,
                  }}>
                    {m.label}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ ...card }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 600 }}>If Progress Slows</h3>
              {[
                "Check fat stacking first",
                "Make sure protein portions are being met",
                "Keep going 7-14 days before changing anything",
              ].map((tip, i) => (
                <div key={i} style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", padding: "6px 0", display: "flex", gap: 8 }}>
                  <span style={{ color: "#F5A623" }}>{i + 1}.</span> {tip}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ height: 40 }} />
    </div>
  );
}
