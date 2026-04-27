import { useState, useEffect } from "react";

const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

const SESSION_TYPES = {
  upper: { label: "Üst Vücut 💪", color: "#e84545", bg: "#2d1515" },
  lower: { label: "Alt Vücut 🦵", color: "#f5a623", bg: "#2d2010" },
  interval: { label: "İnterval 🏃", color: "#4caf50", bg: "#102010" },
};

const defaultSchedule = {
  Pazartesi: "upper",
  Salı: "interval",
  Çarşamba: null,
  Perşembe: "lower",
  Cuma: "interval",
  Cumartesi: null,
  Pazar: null,
};

function getWeekKey(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

export default function WorkoutTracker() {
  const [data, setData] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wt_data") || "{}"); } catch { return {}; }
  });
  const [schedule, setSchedule] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wt_schedule") || JSON.stringify(defaultSchedule)); } catch { return defaultSchedule; }
  });
  const [view, setView] = useState("today"); // today | history | settings
  const [activeDay, setActiveDay] = useState(null);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [editingSchedule, setEditingSchedule] = useState(false);

  const todayName = DAYS[(new Date().getDay() + 6) % 7];
  const weekKey = getWeekKey();

  useEffect(() => {
    localStorage.setItem("wt_data", JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem("wt_schedule", JSON.stringify(schedule));
  }, [schedule]);

  const getSessionKey = (week, day) => `${week}_${day}`;

  const getSession = (week, day) => data[getSessionKey(week, day)] || { exercises: [], notes: "" };

  const saveSession = (week, day, session) => {
    setData(prev => ({ ...prev, [getSessionKey(week, day)]: session }));
  };

  // Active session
  const currentType = schedule[todayName];
  const currentSession = getSession(weekKey, todayName);

  // History: collect all logged sessions
  const allSessions = Object.entries(data)
    .filter(([, s]) => s.exercises && s.exercises.length > 0)
    .map(([key, s]) => {
      const [week, ...dayParts] = key.split("_");
      const day = dayParts.join("_");
      return { key, week, day, type: schedule[day] || "upper", session: s };
    })
    .sort((a, b) => (b.week + b.day) > (a.week + a.day) ? 1 : -1);

  // Find last session for current type for reference
  const lastSameType = allSessions.find(
    s => s.type === currentType && !(s.week === weekKey && s.day === todayName)
  );

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      color: "#e8e8f0",
      fontFamily: "'Courier New', Courier, monospace",
      maxWidth: 480,
      margin: "0 auto",
      paddingBottom: 80,
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #111120 0%, #1a1a2e 100%)",
        borderBottom: "1px solid #222238",
        padding: "20px 20px 14px",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ fontSize: 11, color: "#5555aa", letterSpacing: 3, textTransform: "uppercase", marginBottom: 4 }}>
          ANTRENMAN TAKİP
        </div>
        <div style={{ fontSize: 22, fontWeight: "bold", color: "#fff", letterSpacing: 1 }}>
          {currentType ? SESSION_TYPES[currentType]?.label : "Dinlenme Günü 😴"}
        </div>
        <div style={{ fontSize: 12, color: "#666688", marginTop: 2 }}>
          {todayName} · {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}
        </div>
      </div>

      {/* Nav */}
      <div style={{
        display: "flex", borderBottom: "1px solid #1a1a2e",
        background: "#0d0d18",
      }}>
        {[["today", "BUGÜN"], ["history", "GEÇMİŞ"], ["settings", "PROGRAM"]].map(([v, l]) => (
          <button key={v} onClick={() => setView(v)} style={{
            flex: 1, padding: "12px 0", border: "none", background: "none",
            color: view === v ? "#e84545" : "#444466",
            borderBottom: view === v ? "2px solid #e84545" : "2px solid transparent",
            fontSize: 11, letterSpacing: 2, cursor: "pointer", fontFamily: "inherit",
            transition: "color 0.2s",
          }}>{l}</button>
        ))}
      </div>

      <div style={{ padding: "16px 16px" }}>
        {view === "today" && (
          <TodayView
            type={currentType}
            session={currentSession}
            lastSession={lastSameType?.session}
            lastDate={lastSameType ? `${lastSameType.week}_${lastSameType.day}` : null}
            onSave={(s) => saveSession(weekKey, todayName, s)}
          />
        )}
        {view === "history" && (
          <HistoryView
            sessions={allSessions}
            filter={historyFilter}
            setFilter={setHistoryFilter}
            schedule={schedule}
          />
        )}
        {view === "settings" && (
          <ScheduleView
            schedule={schedule}
            setSchedule={setSchedule}
            editing={editingSchedule}
            setEditing={setEditingSchedule}
          />
        )}
      </div>
    </div>
  );
}

// ─── TODAY VIEW ───────────────────────────────────────────────────────────────

function TodayView({ type, session, lastSession, lastDate, onSave }) {
  const [exercises, setExercises] = useState(session.exercises || []);
  const [notes, setNotes] = useState(session.notes || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setExercises(session.exercises || []);
    setNotes(session.notes || "");
  }, [session]);

  const save = () => {
    onSave({ exercises, notes });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addExercise = () => {
    if (type === "interval") {
      setExercises(prev => [...prev, { name: "", rounds: [{ duration: "", intensity: "", rest: "" }] }]);
    } else {
      setExercises(prev => [...prev, { name: "", sets: [{ reps: "", weight: "" }] }]);
    }
  };

  const updateExercise = (i, field, val) => {
    setExercises(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: val } : e));
  };

  const updateSet = (ei, si, field, val) => {
    setExercises(prev => prev.map((e, i) => i !== ei ? e : {
      ...e,
      sets: e.sets?.map((s, j) => j === si ? { ...s, [field]: val } : s),
      rounds: e.rounds?.map((r, j) => j === si ? { ...r, [field]: val } : r),
    }));
  };

  const addSet = (ei) => {
    setExercises(prev => prev.map((e, i) => {
      if (i !== ei) return e;
      if (type === "interval") {
        return { ...e, rounds: [...(e.rounds || []), { duration: "", intensity: "", rest: "" }] };
      }
      return { ...e, sets: [...(e.sets || []), { reps: "", weight: "" }] };
    }));
  };

  const removeExercise = (i) => setExercises(prev => prev.filter((_, idx) => idx !== i));
  const removeSet = (ei, si) => {
    setExercises(prev => prev.map((e, i) => i !== ei ? e : {
      ...e,
      sets: e.sets?.filter((_, j) => j !== si),
      rounds: e.rounds?.filter((_, j) => j !== si),
    }));
  };

  if (!type) return (
    <div style={{ textAlign: "center", padding: "60px 20px", color: "#444466" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🛋️</div>
      <div style={{ fontSize: 16 }}>Bugün dinlenme günü.</div>
      <div style={{ fontSize: 12, marginTop: 8 }}>Programını Ayarlar'dan düzenleyebilirsin.</div>
    </div>
  );

  const accent = SESSION_TYPES[type]?.color || "#e84545";

  return (
    <div>
      {/* Last session reference */}
      {lastSession && lastSession.exercises?.length > 0 && (
        <div style={{
          background: "#111120", border: `1px solid #222238`,
          borderLeft: `3px solid ${accent}`,
          borderRadius: 8, padding: "10px 12px", marginBottom: 16, fontSize: 11,
        }}>
          <div style={{ color: "#666688", marginBottom: 6, letterSpacing: 1 }}>
            📋 SON ANTRENMAN ({lastDate?.split("_")[0]})
          </div>
          {lastSession.exercises.slice(0, 3).map((ex, i) => (
            <div key={i} style={{ color: "#aaaacc", marginBottom: 2 }}>
              <span style={{ color: "#ccccee" }}>{ex.name || "?"}</span>
              {" · "}
              {type === "interval"
                ? `${ex.rounds?.length || 0} tur`
                : ex.sets?.map(s => `${s.reps}×${s.weight}kg`).join(", ")
              }
            </div>
          ))}
          {lastSession.exercises.length > 3 && (
            <div style={{ color: "#555577" }}>+{lastSession.exercises.length - 3} hareket daha</div>
          )}
        </div>
      )}

      {/* Exercises */}
      {exercises.map((ex, ei) => (
        <ExerciseCard
          key={ei}
          exercise={ex}
          index={ei}
          type={type}
          accent={accent}
          onNameChange={(v) => updateExercise(ei, "name", v)}
          onUpdateSet={(si, f, v) => updateSet(ei, si, f, v)}
          onAddSet={() => addSet(ei)}
          onRemoveSet={(si) => removeSet(ei, si)}
          onRemove={() => removeExercise(ei)}
          lastExercise={lastSession?.exercises?.[ei]}
        />
      ))}

      <button onClick={addExercise} style={{
        width: "100%", padding: "12px", border: `1px dashed ${accent}44`,
        background: "none", color: accent, borderRadius: 8,
        fontSize: 13, cursor: "pointer", fontFamily: "inherit",
        letterSpacing: 1, marginBottom: 16,
        transition: "background 0.2s",
      }}>
        + {type === "interval" ? "İNTERVAL EKLE" : "HAREKEt EKLE"}
      </button>

      {/* Notes */}
      <textarea
        placeholder="Notlar... (nasıl hissettim, yorumlar)"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        style={{
          width: "100%", minHeight: 70, background: "#111120",
          border: "1px solid #222238", borderRadius: 8, color: "#aaaacc",
          padding: "10px 12px", fontSize: 13, fontFamily: "inherit",
          resize: "vertical", marginBottom: 16, boxSizing: "border-box",
        }}
      />

      <button onClick={save} style={{
        width: "100%", padding: "14px",
        background: saved ? "#4caf50" : accent,
        border: "none", borderRadius: 8, color: "#fff",
        fontSize: 14, fontWeight: "bold", cursor: "pointer",
        fontFamily: "inherit", letterSpacing: 2,
        transition: "background 0.3s",
      }}>
        {saved ? "✓ KAYDEDİLDİ" : "KAYDET"}
      </button>
    </div>
  );
}

function ExerciseCard({ exercise, index, type, accent, onNameChange, onUpdateSet, onAddSet, onRemoveSet, onRemove, lastExercise }) {
  const rows = type === "interval" ? exercise.rounds : exercise.sets;

  return (
    <div style={{
      background: "#111120", border: "1px solid #1e1e35",
      borderRadius: 10, padding: "12px", marginBottom: 12,
    }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center" }}>
        <span style={{ color: accent, fontSize: 12, minWidth: 20 }}>{index + 1}.</span>
        <input
          value={exercise.name}
          onChange={e => onNameChange(e.target.value)}
          placeholder={type === "interval" ? "Koşu / Bisiklet / Kürek..." : "Hareket adı..."}
          style={{
            flex: 1, background: "#0a0a18", border: "1px solid #2a2a45",
            borderRadius: 6, color: "#e8e8f0", padding: "7px 10px",
            fontSize: 13, fontFamily: "inherit",
          }}
        />
        <button onClick={onRemove} style={{
          background: "none", border: "none", color: "#444466",
          cursor: "pointer", fontSize: 16, padding: "0 4px",
        }}>✕</button>
      </div>

      {/* Last exercise ref */}
      {lastExercise && (
        <div style={{ fontSize: 10, color: "#555577", marginBottom: 8, paddingLeft: 28 }}>
          Önceki: {type === "interval"
            ? lastExercise.rounds?.map(r => `${r.duration} / ${r.intensity}`).join(", ")
            : lastExercise.sets?.map(s => `${s.reps}×${s.weight}kg`).join(", ")
          }
        </div>
      )}

      {/* Set/Round headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: type === "interval" ? "28px 1fr 1fr 1fr 30px" : "28px 1fr 1fr 30px",
        gap: 4, paddingLeft: 28, marginBottom: 4,
      }}>
        <div style={{ fontSize: 9, color: "#444466" }}>#</div>
        {type === "interval" ? (
          <>
            <div style={{ fontSize: 9, color: "#444466" }}>SÜRE</div>
            <div style={{ fontSize: 9, color: "#444466" }}>YOĞ.</div>
            <div style={{ fontSize: 9, color: "#444466" }}>DİNLENME</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 9, color: "#444466" }}>TEKRAR</div>
            <div style={{ fontSize: 9, color: "#444466" }}>KİLO (kg)</div>
          </>
        )}
        <div />
      </div>

      {rows?.map((row, si) => (
        <div key={si} style={{
          display: "grid",
          gridTemplateColumns: type === "interval" ? "28px 1fr 1fr 1fr 30px" : "28px 1fr 1fr 30px",
          gap: 4, paddingLeft: 28, marginBottom: 4, alignItems: "center",
        }}>
          <div style={{ fontSize: 11, color: "#555577" }}>{si + 1}</div>
          {type === "interval" ? (
            <>
              <input value={row.duration} onChange={e => onUpdateSet(si, "duration", e.target.value)}
                placeholder="30sn" style={inputStyle} />
              <input value={row.intensity} onChange={e => onUpdateSet(si, "intensity", e.target.value)}
                placeholder="hız/sev." style={inputStyle} />
              <input value={row.rest} onChange={e => onUpdateSet(si, "rest", e.target.value)}
                placeholder="60sn" style={inputStyle} />
            </>
          ) : (
            <>
              <input value={row.reps} onChange={e => onUpdateSet(si, "reps", e.target.value)}
                placeholder="12" style={inputStyle} type="number" />
              <input value={row.weight} onChange={e => onUpdateSet(si, "weight", e.target.value)}
                placeholder="20" style={inputStyle} type="number" step="0.5" />
            </>
          )}
          <button onClick={() => onRemoveSet(si)} style={{
            background: "none", border: "none", color: "#333355",
            cursor: "pointer", fontSize: 13, padding: 0,
          }}>✕</button>
        </div>
      ))}

      <button onClick={onAddSet} style={{
        marginLeft: 28, marginTop: 4, background: "none",
        border: "none", color: accent + "99", cursor: "pointer",
        fontSize: 11, fontFamily: "inherit", letterSpacing: 1, padding: "4px 0",
      }}>
        + {type === "interval" ? "TUR EKLE" : "SET EKLE"}
      </button>
    </div>
  );
}

const inputStyle = {
  background: "#0a0a18", border: "1px solid #1e1e35",
  borderRadius: 6, color: "#e8e8f0", padding: "6px 8px",
  fontSize: 13, fontFamily: "inherit", width: "100%", boxSizing: "border-box",
};

// ─── HISTORY VIEW ─────────────────────────────────────────────────────────────

function HistoryView({ sessions, filter, setFilter, schedule }) {
  const filtered = filter === "all" ? sessions : sessions.filter(s => s.type === filter);

  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {[["all", "Tümü"], ...Object.entries(SESSION_TYPES).map(([k, v]) => [k, v.label])].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} style={{
            padding: "6px 12px", borderRadius: 20,
            border: `1px solid ${filter === k ? SESSION_TYPES[k]?.color || "#e84545" : "#222238"}`,
            background: filter === k ? (SESSION_TYPES[k]?.bg || "#1a1015") : "none",
            color: filter === k ? (SESSION_TYPES[k]?.color || "#e84545") : "#555577",
            fontSize: 11, cursor: "pointer", fontFamily: "inherit",
          }}>{l}</button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "#444466" }}>
          Henüz antrenman kaydedilmemiş.
        </div>
      )}

      {filtered.map((s, i) => {
        const t = SESSION_TYPES[s.type] || SESSION_TYPES.upper;
        return (
          <div key={i} style={{
            background: "#111120", border: "1px solid #1e1e35",
            borderLeft: `3px solid ${t.color}`,
            borderRadius: 10, padding: "12px 14px", marginBottom: 10,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <div>
                <span style={{ color: t.color, fontSize: 12, fontWeight: "bold" }}>{t.label}</span>
                <span style={{ color: "#444466", fontSize: 11, marginLeft: 8 }}>{s.day}</span>
              </div>
              <div style={{ color: "#444466", fontSize: 11 }}>{formatDate(s.week)}</div>
            </div>
            {s.session.exercises?.map((ex, ei) => (
              <div key={ei} style={{ marginBottom: 6 }}>
                <div style={{ color: "#ccccee", fontSize: 13, marginBottom: 2 }}>{ex.name || "İsimsiz"}</div>
                {s.type === "interval" ? (
                  <div style={{ color: "#666688", fontSize: 11 }}>
                    {ex.rounds?.map((r, ri) => (
                      <span key={ri}>Tur {ri + 1}: {r.duration}{r.intensity ? ` · ${r.intensity}` : ""}{r.rest ? ` (dinlenme: ${r.rest})` : ""}{"  "}</span>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {ex.sets?.map((set, si) => (
                      <span key={si} style={{
                        background: "#1a1a2e", borderRadius: 4, padding: "2px 8px",
                        fontSize: 11, color: "#8888bb",
                      }}>
                        {set.reps} × {set.weight}kg
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {s.session.notes && (
              <div style={{ color: "#555577", fontSize: 11, marginTop: 6, borderTop: "1px solid #1a1a2e", paddingTop: 6 }}>
                📝 {s.session.notes}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── SCHEDULE VIEW ────────────────────────────────────────────────────────────

function ScheduleView({ schedule, setSchedule, editing, setEditing }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: "#666688", letterSpacing: 1 }}>HAFTALIK PROGRAM</div>
        <button onClick={() => setEditing(!editing)} style={{
          background: "none", border: "1px solid #333355", borderRadius: 6,
          color: editing ? "#e84545" : "#8888cc", fontSize: 11,
          padding: "5px 12px", cursor: "pointer", fontFamily: "inherit",
        }}>
          {editing ? "TAMAM" : "DÜZENLE"}
        </button>
      </div>

      {DAYS.map(day => {
        const type = schedule[day];
        const t = type ? SESSION_TYPES[type] : null;
        return (
          <div key={day} style={{
            background: "#111120", border: "1px solid #1e1e35",
            borderLeft: t ? `3px solid ${t.color}` : "3px solid #1e1e35",
            borderRadius: 8, padding: "10px 14px", marginBottom: 8,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <div style={{ color: "#aaaacc", fontSize: 13 }}>{day}</div>
            {editing ? (
              <select
                value={type || ""}
                onChange={e => setSchedule(prev => ({ ...prev, [day]: e.target.value || null }))}
                style={{
                  background: "#0a0a18", border: "1px solid #2a2a45",
                  color: "#e8e8f0", borderRadius: 6, padding: "4px 8px",
                  fontSize: 12, fontFamily: "inherit",
                }}
              >
                <option value="">Dinlenme</option>
                {Object.entries(SESSION_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            ) : (
              <span style={{ color: t ? t.color : "#333355", fontSize: 12 }}>
                {t ? t.label : "Dinlenme"}
              </span>
            )}
          </div>
        );
      })}

      <div style={{
        marginTop: 20, background: "#0d0d18", border: "1px solid #1a1a2e",
        borderRadius: 8, padding: "12px 14px",
      }}>
        <div style={{ fontSize: 11, color: "#555577", marginBottom: 8, letterSpacing: 1 }}>BİLGİ</div>
        <div style={{ fontSize: 12, color: "#666688", lineHeight: 1.7 }}>
          • Veriler sadece bu cihazda saklanır (localStorage)<br />
          • Önceki antrenman referansı bugünkü türde son seansa göre gösterilir<br />
          • Geçmiş sekmesinden tüm antrenmanlarını görebilirsin
        </div>
      </div>
    </div>
  );
}
