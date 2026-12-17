import React, { useEffect, useRef, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

const MEMORY_DOC = doc(db, "totes", "aiMemory");
const SLIDE_NAMES = [
  "Shift EOS",
  "Staff Allocation",
  "Totes Used",
  "Bagged Totes",
  "Pick Calculator",
  "Frameload/Freezer",
  "Barcode Generator",
];

async function buildShiftSnapshot(grandTotals, routesInfo) {
  const docNames = [
    "shiftEOS",
    "staffAllocation",
    "baggedTotes",
    "pickCalculator",
    "freezerCalc",
    "dolliesUsed",
  ];
  const snapshot = {
    totesUsedSummary: {
      grandTotals,
      routesCount: Object.keys(routesInfo || {}).length,
      routes: Object.fromEntries(
        Object.entries(routesInfo || {}).map(([k, v]) => [k, v.totals])
      ),
    },
  };

  await Promise.all(
    docNames.map(async (name) => {
      try {
        const snap = await getDoc(doc(db, "totes", name));
        if (snap.exists()) snapshot[name] = snap.data();
      } catch {
        // Ignore missing docs
      }
    })
  );

  return snapshot;
}

export default function AICopilot({
  grandTotals,
  routesInfo,
  setSlideIndex,
  onEffectChange,
}) {
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [size, setSize] = useState({ width: 400, height: 520 });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [newRule, setNewRule] = useState("");
  const [provider, setProvider] = useState("gemini"); // "gemini" | "groq"
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [memory, setMemory] = useState({ rules: [], feedback: [] });
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I can analyze your live shift numbers across all 7 slides, recommend staffing moves, and control the app. Ask me anything or tap a quick button below.",
    },
  ]);

  const resizeRef = useRef(null);

  // Load learned rules & feedback from Firestore
  useEffect(() => {
    getDoc(MEMORY_DOC)
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setMemory({ rules: d.rules || [], feedback: d.feedback || [] });
        }
      })
      .catch(() => {});
  }, []);

  // Drag-to-resize from top-left corner
  const startResize = (e) => {
    if (maximized) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = size.width;
    const startH = size.height;

    const onMove = (moveEvt) => {
      const nextW = Math.min(
        window.innerWidth - 32,
        Math.max(320, startW + (startX - moveEvt.clientX))
      );
      const nextH = Math.min(
        window.innerHeight - 100,
        Math.max(340, startH + (startY - moveEvt.clientY))
      );
      setSize({ width: nextW, height: nextH });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const saveMemory = async (next) => {
    setMemory(next);
    try {
      await setDoc(MEMORY_DOC, next, { merge: true });
    } catch (e) {
      console.error("Failed to save AI memory:", e);
    }
  };

  const handleAddRule = async (e) => {
    e.preventDefault();
    const trimmed = newRule.trim();
    if (!trimmed) return;
    const next = {
      ...memory,
      rules: [...memory.rules.slice(-19), trimmed],
    };
    setNewRule("");
    await saveMemory(next);
  };

  const handleDeleteRule = async (idxToRemove) => {
    const next = {
      ...memory,
      rules: memory.rules.filter((_, i) => i !== idxToRemove),
    };
    await saveMemory(next);
  };

  const rateReply = async (index, vote) => {
    const msg = messages[index];
    const prevUser = messages[index - 1]?.content || "";
    const entry = {
      vote,
      q: prevUser.slice(0, 120),
      a: msg.content.slice(0, 180),
      at: new Date().toISOString().slice(0, 10),
    };
    const next = {
      ...memory,
      feedback: [...memory.feedback.slice(-14), entry],
    };
    await saveMemory(next);
    setMessages((prev) =>
      prev.map((m, i) => (i === index ? { ...m, rated: vote } : m))
    );
  };

  const runActions = (text) => {
    const match = text.match(/\[\[ACTION:(\{.*?\})\]\]/);
    if (!match) return text;
    try {
      const action = JSON.parse(match[1]);
      if (action.type === "goToSlide" && Number.isInteger(action.index)) {
        setSlideIndex(action.index);
      } else if (action.type === "setEffect" && action.effect) {
        onEffectChange(action.effect);
      }
    } catch {
      // Ignore malformed action
    }
    return text.replace(match[0], "").trim();
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const snapshot = await buildShiftSnapshot(grandTotals, routesInfo);
      const systemPrompt = `You are the Shift Planner AI Copilot for a fulfillment warehouse.
Slides: ${SLIDE_NAMES.map((n, i) => `${i}=${n}`).join(", ")}.
Live Firestore Shift Data: ${JSON.stringify(snapshot).slice(0, 4000)}
Learned Warehouse Rules: ${JSON.stringify(memory.rules)}
Past Feedback (repeat 'up' style, avoid 'down' style): ${JSON.stringify(memory.feedback.slice(-6))}

Be concise, practical, and data-driven. Use bullet points for decisions.
If the user asks to open a slide or change a visual effect, append ONE action tag at the very end:
- Open slide: [[ACTION:{"type":"goToSlide","index":4}]]
- Change effect: [[ACTION:{"type":"setEffect","effect":"voila"}]]`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          systemPrompt,
          messages: nextMessages.slice(-8),
        }),
      });

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(`API returned HTTP ${res.status}: ${rawText.slice(0, 120) || "empty response"}`);
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const cleanReply = runActions(data.reply || "No response.");
      setMessages((prev) => [...prev, { role: "assistant", content: cleanReply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${err.message}. Tip: Switch between Gemini and Groq in the dropdown above.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

    const resetAndCloseChat = () => {
    setMessages([
      {
        role: "assistant",
        content:
          "Hi! I can analyze your live shift numbers across all 7 slides, recommend staffing moves, and control the app. Ask me anything or tap a quick button below.",
      },
    ]);
    setInput("");
    setMaximized(false);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          position: "fixed",
          right: "20px",
          bottom: "20px",
          zIndex: 3500,
          padding: "12px 18px",
          borderRadius: "999px",
          border: "1px solid rgba(255,255,255,0.45)",
          background: "linear-gradient(135deg, var(--theme-main, #4a90e2), var(--theme-dark, #1e3a8a))",
          color: "#fff",
          fontWeight: 800,
          fontSize: "14px",
          cursor: "pointer",
          boxShadow: "0 10px 26px rgba(15,23,42,0.32)",
        }}
      >
        {open ? "✕ Close AI" : "✨ Shift AI"}
      </button>

      {open && (
        <div
          ref={resizeRef}
          style={{
            position: "fixed",
            right: "20px",
            bottom: "74px",
            zIndex: 3500,
            width: maximized ? "calc(100vw - 40px)" : `min(${size.width}px, calc(100vw - 32px))`,
            height: maximized ? "calc(100vh - 100px)" : `min(${size.height}px, calc(100vh - 100px))`,
            display: "flex",
            flexDirection: "column",
            borderRadius: "18px",
            background: "#ffffff",
            color: "#0f172a",
            border: "1px solid #cbd5e1",
            boxShadow: "0 20px 50px rgba(15,23,42,0.32)",
            overflow: "hidden",
          }}
        >
          {/* Top-left drag resize handle */}
          {!maximized && (
            <div
              onPointerDown={startResize}
              title="Drag to resize"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "18px",
                height: "18px",
                cursor: "nwse-resize",
                zIndex: 10,
              }}
            />
          )}

          {/* Header */}
          <div
            style={{
              padding: "10px 12px",
              background: "var(--theme-main, #4a90e2)",
              color: "#fff",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              userSelect: "none",
            }}
          >
            {/* Line 1: Title */}
            <strong style={{ fontSize: "14px", lineHeight: 1.2 }}>
              Shift AI Copilot
            </strong>

            {/* Line 2: Controls */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "6px",
                flexWrap: "nowrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  style={{
                    fontSize: "12px",
                    borderRadius: "8px",
                    padding: "4px 6px",
                    border: "none",
                  }}
                >
                  <option value="gemini">☁️ Gemini (Free)</option>
                  <option value="groq">⚡ Groq (Free Backup)</option>
                </select>
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  title="Teach AI permanent warehouse rules"
                  style={{
                    fontSize: "12px",
                    borderRadius: "8px",
                    padding: "4px 8px",
                    border: "none",
                    cursor: "pointer",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  + Rule ({memory.rules.length})
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Minimize"
                  style={{
                    fontSize: "12px",
                    borderRadius: "7px",
                    padding: "4px 8px",
                    border: "none",
                    background: "rgba(255,255,255,0.22)",
                    color: "#fff",
                    cursor: "pointer",
                    fontWeight: 700,
                  }}
                >
                  —
                </button>
                <button
                  type="button"
                  onClick={() => setMaximized((v) => !v)}
                  title={maximized ? "Restore size" : "Maximize"}
                  style={{
                    fontSize: "12px",
                    borderRadius: "7px",
                    padding: "4px 8px",
                    border: "none",
                    background: "rgba(255,255,255,0.22)",
                    color: "#fff",
                    cursor: "pointer",
                    fontWeight: 700,
                  }}
                >
                  {maximized ? "❐" : "⬜"}
                </button>
                                <button
                  type="button"
                  onClick={resetAndCloseChat}
                  title="End chat session & close"
                  style={{
                    fontSize: "12px",
                    borderRadius: "7px",
                    padding: "4px 8px",
                    border: "none",
                    background: "rgba(239,68,68,0.85)",
                    color: "#fff",
                    cursor: "pointer",
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
          </div>

          {/* Quick action chips */}
          <div
            style={{
              display: "flex",
              gap: "6px",
              padding: "8px 10px",
              overflowX: "auto",
              borderBottom: "1px solid #e2e8f0",
              background: "#f8fafc",
            }}
          >
            {[
              "Give me a Shift EOS summary",
              "Where should I move staff right now?",
              "Check dollies & bagged totes status",
              "Open Pick Calculator",
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                style={{
                  whiteSpace: "nowrap",
                  fontSize: "11px",
                  padding: "5px 9px",
                  borderRadius: "999px",
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                  padding: "9px 12px",
                  borderRadius: "12px",
                  fontSize: "13px",
                  lineHeight: 1.45,
                  whiteSpace: "pre-wrap",
                  background: m.role === "user" ? "#2563eb" : "#f1f5f9",
                  color: m.role === "user" ? "#fff" : "#0f172a",
                }}
              >
                {m.content}
                {m.role === "assistant" && idx > 0 && (
                  <div style={{ marginTop: "6px", display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      onClick={() => rateReply(idx, "up")}
                      style={{
                        border: "none",
                        background: m.rated === "up" ? "#bbf7d0" : "transparent",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      👍
                    </button>
                    <button
                      type="button"
                      onClick={() => rateReply(idx, "down")}
                      style={{
                        border: "none",
                        background: m.rated === "down" ? "#fecaca" : "transparent",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      👎
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: "12px", color: "#64748b" }}>Thinking...</div>}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              display: "flex",
              gap: "6px",
              padding: "10px",
              borderTop: "1px solid #e2e8f0",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about shift, staffing, or say 'Open...'"
              style={{
                flex: 1,
                padding: "8px 10px",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "8px 14px",
                borderRadius: "10px",
                border: "none",
                background: "var(--theme-main, #4a90e2)",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </form>
                    {/* Disclaimer Footer */}
          <div
            style={{
              padding: "6px 10px",
              fontSize: "11px",
              textAlign: "center",
              color: "#64748b",
              background: "#f8fafc",
              borderTop: "1px solid #e2e8f0",
              fontWeight: 'bold',
            }}
          >
            AI results may not be accurate and can make mistakes. Always verify shift numbers before making decisions.
          </div>
        </div>
      )}

      {/* Teach AI Rules Dialog Box */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 4000,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(460px, 100%)",
              maxHeight: "80vh",
              display: "flex",
              flexDirection: "column",
              background: "#ffffff",
              color: "#0f172a",
              borderRadius: "16px",
              border: "1px solid #cbd5e1",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.35)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "14px 16px",
                background: "var(--theme-main, #4a90e2)",
                color: "#fff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: "15px" }}>
                Teach Shift AI — Rules ({memory.rules.length})
              </strong>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                style={{
                  border: "none",
                  background: "rgba(255,255,255,0.2)",
                  color: "#fff",
                  borderRadius: "8px",
                  padding: "4px 9px",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleAddRule}
              style={{
                padding: "14px 16px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>
                Add a permanent rule for the AI to follow:
              </label>
              <textarea
                rows={3}
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="e.g. Always finish Ottawa Spoke before 23:15, or pull 1 picker when dollies fall behind by 10+..."
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setRulesOpen(false)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "9px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    color: "#334155",
                    fontWeight: 600,
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!newRule.trim()}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "9px",
                    border: "none",
                    background: "var(--theme-main, #4a90e2)",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: newRule.trim() ? "pointer" : "not-allowed",
                    opacity: newRule.trim() ? 1 : 0.6,
                    fontSize: "13px",
                  }}
                >
                  Save Rule
                </button>
              </div>
            </form>
            

            <div
              style={{
                padding: "12px 16px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                background: "#f8fafc",
              }}
            >
              {memory.rules.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b", textAlign: "center", padding: "12px 0" }}>
                  No rules saved yet. Add your first shift rule above.
                </div>
              ) : (
                memory.rules.map((rule, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "10px",
                      padding: "9px 11px",
                      background: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      fontSize: "13px",
                      lineHeight: 1.4,
                    }}
                  >
                    <span>{rule}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(idx)}
                      title="Delete rule"
                      style={{
                        border: "none",
                        background: "#fee2e2",
                        color: "#b91c1c",
                        borderRadius: "6px",
                        padding: "2px 7px",
                        cursor: "pointer",
                        fontWeight: 700,
                        fontSize: "12px",
                        flexShrink: 0,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}