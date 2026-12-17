import React, { useEffect, useRef, useState } from "react";
import Papa from "papaparse";
import { doc, onSnapshot, setDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import "./App.css";
import "./App1.css";
import TotesUsedCard from "./TotesUsedCard";
import BaggedTotesCard from "./BaggedTotesCard";
import PickAndBaggedCombinedCard from "./PickCard";
import ShiftEOSCard from "./ShiftEOSCard";
import FrameloadFreezer from "./FrameloadFreezer";
import BarcodeCard from "./Barcode";
import StaffAllocation from "./staffallocation";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import { initFx3d } from "./fx3d";
import AICopilot from "./AICopilot";

const DATADOC = doc(db, "totes", "data");

const CLEAR_DOCUMENTS = [
  doc(db, "totes", "data"),
  doc(db, "totes", "shiftEOS"),
  doc(db, "totes", "pickCalculator"),
  doc(db, "totes", "staffAllocation"),
  doc(db, "totes", "freezerCalc"),
  doc(db, "totes", "barcodeGenerator"),
  doc(db, "totes", "dollies"),
  doc(db, "totes", "dolliesUsed"),
  doc(db, "totes", "totesUsed"),
  doc(db, "totes", "baggedTotes"),
];

const EFFECT_OPTIONS = [
  { value: "none", label: "No effect" },
  { value: "water", label: "Underwater" },
  { value: "fire", label: "Volcano" },
  { value: "storm", label: "Thunderstorm" },
  { value: "fairy", label: "Fairy land" },
  { value: "christmas", label: "Christmas" },
  { value: "canada", label: "Autumn" },
  { value: "canadaday", label: "Canada" },
  { value: "ice", label: "Ice" },
  { value: 'voila', label: '🚚 Voilà' },
  { value: "space", label: "Space" },
];

// Theme color applied once when an effect is picked.
const EFFECT_THEMES = {
  water: "blue",
  fire: "orange",
  storm: "black",
  fairy: "pink",
  christmas: "red",
  canada: "orange",
  canadaday: "red",
  ice: "white",
  voila: 'blue',
  space: "black",
};

function readSavedAppearance() {
  try {
    return localStorage.getItem("shift-planner-appearance") === "3d"
      ? "3d"
      : "2d";
  } catch {
    return "2d";
  }
}

function readSavedEffect() {
  try {
    const saved = localStorage.getItem("shift-planner-effect");

    if (saved === "none" || EFFECT_THEMES[saved]) {
      return saved;
    }

    // Migrate from the older separate checkbox keys.
    if (localStorage.getItem("shift-planner-fire") === "on") return "fire";
    if (localStorage.getItem("shift-planner-underwater") === "on") {
      return "water";
    }

    return "none";
  } catch {
    return "none";
  }
}

function Header({
  theme,
  setTheme,
  appearance,
  setAppearance,
  effect,
  onEffectChange,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleOutside = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const activeEffectLabel =
    EFFECT_OPTIONS.find((opt) => opt.value === effect)?.label || "No effect";

  const themeOptions = [
    { name: "blue", label: "Blue", color: "#4a90e2" },
    { name: "red", label: "Red", color: "#d32f2f" },
    { name: "black", label: "Black", color: "#222222" },
    { name: "pink", label: "Pink", color: "#d96cb3" },
    { name: "orange", label: "Orange", color: "#f28c28" },
    { name: "white", label: "White", color: "#f8fafc" },
  ];

  return (
    <header className="header">
      <h1 className="header-title">Shift Planner</h1>

      <div className="header-controls">
        {appearance === "3d" && (
          <div className="effect-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="effect-select effect-dropdown__trigger"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              title="Visual effect"
            >
              {activeEffectLabel}
            </button>

            {menuOpen && (
              <div className="effect-dropdown__menu" role="listbox">
                {EFFECT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={effect === option.value}
                    className={`effect-dropdown__item ${
                      option.value === "none" ? "effect-dropdown__item--full" : ""
                    } ${effect === option.value ? "active" : ""}`}
                    onClick={() => {
                      onEffectChange(option.value);
                      setMenuOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div
          className="appearance-toggle"
          role="group"
          aria-label="Display appearance"
        >
          <button
            type="button"
            className={`appearance-toggle__button ${
              appearance === "2d" ? "active" : ""
            }`}
            aria-pressed={appearance === "2d"}
            onClick={() => setAppearance("2d")}
          >
            2D
          </button>

          <button
            type="button"
            className={`appearance-toggle__button ${
              appearance === "3d" ? "active" : ""
            }`}
            aria-pressed={appearance === "3d"}
            onClick={() => setAppearance("3d")}
          >
            3D
          </button>
        </div>

        <div className="theme-picker">
          {themeOptions.map((item) => (
            <button
              key={item.name}
              type="button"
              className={`theme-dot ${
                theme === item.name ? "active" : ""
              }`}
              style={{ backgroundColor: item.color }}
              onClick={() => setTheme(item.name)}
              aria-label={`Switch to ${item.label} theme`}
              aria-pressed={theme === item.name}
              title={item.label}
            />
          ))}
        </div>
      </div>
    </header>
  );
}

function parseToteCell(cell) {
  if (!cell && cell !== 0) return 0;

  const str = String(cell).trim();

  if (!str) return 0;

  const slashMatch = str.match(/^\s*-?\d+\s*\/\s*(-?\d+)\s*$/);

  if (slashMatch) {
    const denominator = parseInt(slashMatch[1], 10);
    return Number.isNaN(denominator) ? 0 : Math.abs(denominator);
  }

  const matches = str.match(/-?\d+/g);

  if (!matches) return 0;

  const numbers = matches
    .map((value) => parseInt(value, 10))
    .filter((value) => !Number.isNaN(value));

  return numbers.length ? Math.abs(numbers[0]) : 0;
}

function normaliseHeader(header) {
  return String(header || "")
    .replace(/\uFEFF/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getColumnKeys(headers) {
  const headerMap = {};

  headers.forEach((header) => {
    headerMap[normaliseHeader(header)] = header;
  });

  const findHeader = (...names) => {
    for (const name of names) {
      const found = headerMap[normaliseHeader(name)];

      if (found) return found;
    }

    return undefined;
  };

  const findMatchingHeader = (pattern) =>
    headers.find((header) => pattern.test(normaliseHeader(header)));

  return {
    consignmentKey:
      findHeader("Consignment") ||
      findMatchingHeader(/consignment/i),

    ambientKey:
      findHeader("Completed Totes - Ambient") ||
      findMatchingHeader(/completed totes.*ambient/i) ||
      findMatchingHeader(/ambient/i),

    chilledKey:
      findHeader("Completed Totes - Chilled") ||
      findMatchingHeader(/completed totes.*chill/i) ||
      findMatchingHeader(/chill|chilled/i),

    freezerKey:
      findHeader("Completed Totes - Freezer") ||
      findMatchingHeader(/completed totes.*freezer/i) ||
      findMatchingHeader(/freezer/i),

    shipmentKey:
      findHeader("Shipment") ||
      findMatchingHeader(/^shipment$/i),

    shipmentTypeKey:
      findHeader("Shipment type") ||
      findMatchingHeader(/^shipment type$/i),

    dispatchKey:
      findHeader("Dispatch time") ||
      findMatchingHeader(/^dispatch time$/i) ||
      findMatchingHeader(/dispatch.*time/i),
  };
}

function getRouteName(row, shipmentKey, shipmentTypeKey, dispatchKey) {
  const shipment = String(row[shipmentKey] || "").trim();
  const shipmentType = String(row[shipmentTypeKey] || "").trim();
  const dispatch = String(row[dispatchKey] || "").trim();

  if (
    /^route[-\s]?\d+/i.test(shipment) ||
    /\broute[-\s]?\d+/i.test(shipment) ||
    /\bdirect\b/i.test(shipmentType)
  ) {
    return "Vans";
  }

  const isSpokeTransfer =
    /\bspoke\b/i.test(shipmentType) ||
    /\btransfer\b/i.test(shipmentType);

  const allTimes = dispatch.match(/\b\d{1,2}:\d{2}\b/g);
  const rawTime = allTimes?.[allTimes.length - 1];

  if (!rawTime) {
    return isSpokeTransfer ? "Spoke" : "Vans";
  }

  const [hourText, minuteText] = rawTime.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return isSpokeTransfer ? "Spoke" : "Vans";
  }

  const time = `${String(hour).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")}`;

  const spokeTimes = {
    "23:15": "Ottawa Spoke",
    "23:16": "Ottawa Spoke",
    "23:17": "Ottawa Spoke",
    "02:30": "2:30 Etobicoke Spoke",
    "03:30": "3:30 Etobicoke Spoke",
    "04:40": "4:40 Etobicoke Spoke",
    "08:00": "8:00 Etobicoke Spoke",
    "09:30": "9:30 Etobicoke Spoke",
    "10:00": "10:00 Etobicoke Spoke",
  };

  if (spokeTimes[time]) {
    return spokeTimes[time];
  }

  return isSpokeTransfer ? "Spoke" : "Vans";
}

export default function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [routesInfo, setRoutesInfo] = useState({});
  const [grandTotals, setGrandTotals] = useState({
    ambient: 0,
    chilled: 0,
    freezer: 0,
    total: 0,
  });

  const [slideIndex, setSlideIndex] = useState(0);
  const [appearance, setAppearance] = useState(readSavedAppearance);
  const [effect, setEffect] = useState(readSavedEffect);
  const [theme, setTheme] = useState(() => {
    if (readSavedAppearance() !== "3d") return "blue";

    return EFFECT_THEMES[readSavedEffect()] || "blue";
  });
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [clearAllMessage, setClearAllMessage] = useState("");
  const [clearDialogError, setClearDialogError] = useState("");

  const rowsRef = useRef([]);
  const clearAllTimerRef = useRef(null);
  const clearDialogRef = useRef(null);
  const cancelClearButtonRef = useRef(null);
  const clearInProgressRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-appearance", appearance);

    try {
      localStorage.setItem("shift-planner-appearance", appearance);
    } catch {
      // Appearance still works if browser storage is unavailable.
    }
  }, [appearance]);

  useEffect(() => {
    if (appearance !== "3d") return undefined;

    return initFx3d();
  }, [appearance]);

  useEffect(() => {
    const root = document.documentElement;

    Object.keys(EFFECT_THEMES).forEach((name) => {
      root.removeAttribute(`data-${name}`);
    });

    if (EFFECT_THEMES[effect]) {
      root.setAttribute(`data-${effect}`, "on");
    }

    try {
      localStorage.setItem("shift-planner-effect", effect);
    } catch {
      // The effect still works if browser storage is unavailable.
    }
  }, [effect]);

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  useEffect(() => {
    const unsubscribe = onSnapshot(DATADOC, (snapshot) => {
      const savedRows = snapshot.exists() ? snapshot.data().rows || [] : [];

      const nextRoutesInfo = {};
      const nextGrandTotals = {
        ambient: 0,
        chilled: 0,
        freezer: 0,
        total: 0,
      };

      savedRows.forEach((row) => {
        const route = row.route || "Spoke";

        if (!nextRoutesInfo[route]) {
          nextRoutesInfo[route] = {
            totals: {
              ambient: 0,
              chilled: 0,
              freezer: 0,
              total: 0,
            },
            rows: [],
          };
        }

        const ambient = Number(row.ambient) || 0;
        const chilled = Number(row.chilled) || 0;
        const freezer = Number(row.freezer) || 0;
        const total = ambient + chilled + freezer;

        nextRoutesInfo[route].totals.ambient += ambient;
        nextRoutesInfo[route].totals.chilled += chilled;
        nextRoutesInfo[route].totals.freezer += freezer;
        nextRoutesInfo[route].totals.total += total;
        nextRoutesInfo[route].rows.push(row);

        nextGrandTotals.ambient += ambient;
        nextGrandTotals.chilled += chilled;
        nextGrandTotals.freezer += freezer;
        nextGrandTotals.total += total;
      });

      setRows(savedRows);
      setRoutesInfo(nextRoutesInfo);
      setGrandTotals(nextGrandTotals);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!clearAllMessage) return undefined;

    if (clearAllTimerRef.current) {
      clearTimeout(clearAllTimerRef.current);
    }

    clearAllTimerRef.current = setTimeout(() => {
      setClearAllMessage("");
      clearAllTimerRef.current = null;
    }, 3000);

    return () => {
      if (clearAllTimerRef.current) {
        clearTimeout(clearAllTimerRef.current);
        clearAllTimerRef.current = null;
      }
    };
  }, [clearAllMessage]);

  // Choosing an effect sets a matching color once.
  // Changing the color afterwards does not touch the effect.
  const handleEffectChange = (name) => {
    setEffect(name);

    if (EFFECT_THEMES[name]) {
      setTheme(EFFECT_THEMES[name]);
    }
  };

  const openClearDialog = () => {
    if (clearInProgressRef.current) return;

    setClearDialogError("");

    const dialog = clearDialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      cancelClearButtonRef.current?.focus();
    }
  };

  const closeClearDialog = () => {
    if (clearInProgressRef.current) return;

    clearDialogRef.current?.close();
    setClearDialogError("");
  };

  const handleClearDialogCancel = (event) => {
    if (clearInProgressRef.current) {
      event.preventDefault();
    }
  };

  const handleFiles = (files, notify) => {
    Array.from(files).forEach((file) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.replace(/\uFEFF/g, "").trim(),

        complete: async (results) => {
          const dataRows = results.data || [];

          if (!dataRows.length) return;

          const headers = Object.keys(dataRows[0]);

          const {
            consignmentKey,
            ambientKey,
            chilledKey,
            freezerKey,
            shipmentKey,
            shipmentTypeKey,
            dispatchKey,
          } = getColumnKeys(headers);

          if (!consignmentKey || !dispatchKey) {
            console.error("CSV headers found:", headers);

            notify?.("CSV could not find Consignment or Dispatch time column");

            return;
          }

          const latestRows = rowsRef.current;
          const knownConsignments = new Set(
            latestRows.map((row) =>
              String(row.consignment || "").trim().toLowerCase()
            )
          );

          const newRows = [];
          let duplicatesDetected = 0;

          dataRows.forEach((row) => {
            const consignment = String(row[consignmentKey] || "").trim();
            const consignmentKeyNormalised = consignment.toLowerCase();

            if (!consignment || knownConsignments.has(consignmentKeyNormalised)) {
              if (consignment) duplicatesDetected += 1;
              return;
            }

            knownConsignments.add(consignmentKeyNormalised);

            const route = getRouteName(
              row,
              shipmentKey,
              shipmentTypeKey,
              dispatchKey
            );

            newRows.push({
              consignment,
              route,
              shipment: shipmentKey
                ? String(row[shipmentKey] || "").trim()
                : "",
              shipmentType: shipmentTypeKey
                ? String(row[shipmentTypeKey] || "").trim()
                : "",
              dispatchTime: String(row[dispatchKey] || "").trim(),
              ambient: ambientKey ? parseToteCell(row[ambientKey]) : 0,
              chilled: chilledKey ? parseToteCell(row[chilledKey]) : 0,
              freezer: freezerKey ? parseToteCell(row[freezerKey]) : 0,
            });
          });

          if (duplicatesDetected > 0) {
            notify?.(
              `${duplicatesDetected} duplicate line${
                duplicatesDetected > 1 ? "s" : ""
              } ignored`
            );
          }

          if (!newRows.length) return;

          try {
            await setDoc(
              DATADOC,
              {
                rows: [...latestRows, ...newRows],
              },
              { merge: true }
            );
          } catch (error) {
            console.error("Firestore upload error:", error);
          }
        },

        error: (error) => {
          console.error("CSV parsing error:", error);
          notify?.("Could not read CSV file");
        },
      });
    });
  };

  const onFileChange = (event, notify) => {
    if (!event.target.files.length) return;

    handleFiles(event.target.files, notify);
    event.target.value = null;
  };

  const clearAll = async () => {
    try {
      await setDoc(DATADOC, { rows: [] }, { merge: true });
    } catch (error) {
      console.error("Clear uploaded data error:", error);
    }
  };

  const clearEverything = async () => {
    if (clearInProgressRef.current) return;

    clearInProgressRef.current = true;
    setIsClearingAll(true);
    setClearDialogError("");
    setClearAllMessage("");

    try {
      const uniqueDocuments = Array.from(
        new Map(
          CLEAR_DOCUMENTS.map((documentReference) => [
            documentReference.path,
            documentReference,
          ])
        ).values()
      );

      const batch = writeBatch(db);

      uniqueDocuments.forEach((documentReference) => {
        batch.set(documentReference, {});
      });

      await batch.commit();

      rowsRef.current = [];

      window.dispatchEvent(
        new CustomEvent("shift-planner-clear-all", {
          detail: {
            clearedAt: Date.now(),
          },
        })
      );

      setRows([]);
      setRoutesInfo({});
      setGrandTotals({
        ambient: 0,
        chilled: 0,
        freezer: 0,
        total: 0,
      });
      setSlideIndex(0);

      clearDialogRef.current?.close();

      setClearAllMessage("All configured slide data cleared");
    } catch (error) {
      console.error("Clear all Firebase data error:", error);

      setClearDialogError(
        "Could not clear the saved data. Check your connection and permissions, then try again."
      );
    } finally {
      clearInProgressRef.current = false;
      setIsClearingAll(false);
    }
  };

  const deleteRoutesFromRoute = async (
    routeName,
    amount,
    deleteAllRows = false
  ) => {
    const routeRows = rows.filter((row) => row.route === routeName);

    if (!routeRows.length) return;

    const numberToDelete = deleteAllRows
      ? routeRows.length
      : Math.min(
          Math.max(parseInt(amount, 10) || 0, 0),
          routeRows.length
        );

    if (!numberToDelete) return;

    const consignmentsToDelete = new Set(
      routeRows.slice(-numberToDelete).map((row) => row.consignment)
    );

    const updatedRows = rows.filter(
      (row) => !consignmentsToDelete.has(row.consignment)
    );

    try {
      await setDoc(DATADOC, { rows: updatedRows }, { merge: true });
    } catch (error) {
      console.error("Delete route data error:", error);
    }
  };

  const deleteConsignment = async (consignment) => {
    const normalised = String(consignment || "").trim().toLowerCase();

    if (!normalised) return false;

    const updatedRows = rows.filter(
      (row) =>
        String(row.consignment || "").trim().toLowerCase() !== normalised
    );

    if (updatedRows.length === rows.length) return false;

    try {
      await setDoc(DATADOC, { rows: updatedRows }, { merge: true });
      return true;
    } catch (error) {
      console.error("Delete consignment error:", error);
      return false;
    }
  };

  if (loading) {
    return <p className="app-loading">Loading...</p>;
  }

  return (
    <div className="app-container">
      <Header
        theme={theme}
        setTheme={setTheme}
        appearance={appearance}
        setAppearance={setAppearance}
        effect={effect}
        onEffectChange={handleEffectChange}
      />

      <main className="app-main">
        <div className="app-shell">
          <div className="app-layout">
            <aside className="sidebar-nav" aria-label="Calculator sections">
              <nav className="carousel-links">
                <button
                  type="button"
                  onClick={() => setSlideIndex(0)}
                  className={slideIndex === 0 ? "active" : ""}
                >
                  Shift EOS
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(1)}
                  className={slideIndex === 1 ? "active" : ""}
                >
                  Staff Allocation
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(2)}
                  className={slideIndex === 2 ? "active" : ""}
                >
                  Totes Used
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(3)}
                  className={slideIndex === 3 ? "active" : ""}
                >
                  Bagged Totes
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(4)}
                  className={slideIndex === 4 ? "active" : ""}
                >
                  Pick Calculator
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(5)}
                  className={slideIndex === 5 ? "active" : ""}
                >
                  Frameload/Freezer
                </button>

                <button
                  type="button"
                  onClick={() => setSlideIndex(6)}
                  className={slideIndex === 6 ? "active" : ""}
                >
                  Barcode Generator
                </button>
              </nav>

              <button
                type="button"
                className="sidebar-clear-all-btn"
                onClick={openClearDialog}
                disabled={isClearingAll}
                aria-haspopup="dialog"
                aria-controls="clear-all-dialog"
              >
                {isClearingAll ? "Clearing..." : "Clear All"}
              </button>
            </aside>

            <section className="carousel-panel">
              <div className="carousel-container">
                <Carousel
                  selectedItem={slideIndex}
                  onChange={setSlideIndex}
                  showThumbs={false}
                  showStatus={false}
                  showIndicators={false}
                  infiniteLoop={false}
                  swipeable
                  emulateTouch={false}
                >
                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <ShiftEOSCard />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <StaffAllocation />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <TotesUsedCard
                        rows={rows}
                        routesInfo={routesInfo}
                        grandTotals={grandTotals}
                        onFileChange={onFileChange}
                        clearAll={clearAll}
                        deleteRoutesFromRoute={deleteRoutesFromRoute}
                        deleteConsignment={deleteConsignment}
                      />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <BaggedTotesCard grandTotals={grandTotals} />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <PickAndBaggedCombinedCard />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <FrameloadFreezer grandTotals={grandTotals} />
                    </div>
                  </div>

                  <div className="carousel-slide">
                    <div className="slide-scroll-area">
                      <BarcodeCard />
                    </div>
                  </div>
                </Carousel>
              </div>
            </section>
          </div>
        </div>
      </main>

      <dialog
        ref={clearDialogRef}
        id="clear-all-dialog"
        className="sp-clear-dialog"
        aria-labelledby="clear-all-dialog-title"
        aria-describedby="clear-all-dialog-description"
        aria-busy={isClearingAll}
        onCancel={handleClearDialogCancel}
      >
        <div className="sp-clear-dialog__header">
          <span className="sp-clear-dialog__label">Reset saved data</span>

          <h2 id="clear-all-dialog-title">Clear all slide data?</h2>
        </div>

        <div className="sp-clear-dialog__body">
          <p id="clear-all-dialog-description">
            This will reset the saved Firebase documents configured for this
            app, including uploaded consignments, Shift EOS, Staff Allocation,
            Pick Calculator, freezer calculations, barcode data, dollies,
            Totes Used, and Bagged Totes.
          </p>

          <p className="sp-clear-dialog__warning">
            This affects shared saved data, not just this screen. This action
            cannot be undone.
          </p>

          {clearDialogError && (
            <p className="sp-clear-dialog__error" role="alert">
              {clearDialogError}
            </p>
          )}

          {isClearingAll && (
            <p className="sp-clear-dialog__progress" role="status">
              Clearing saved data. Please wait...
            </p>
          )}
        </div>

        <div className="sp-clear-dialog__actions">
          <button
            ref={cancelClearButtonRef}
            type="button"
            className="sp-clear-dialog__button sp-clear-dialog__button--cancel"
            onClick={closeClearDialog}
            disabled={isClearingAll}
          >
            Cancel
          </button>

          <button
            type="button"
            className="sp-clear-dialog__button sp-clear-dialog__button--danger"
            onClick={clearEverything}
            disabled={isClearingAll}
          >
            {isClearingAll ? "Clearing..." : "Clear Everything"}
          </button>
        </div>
      </dialog>

      {clearAllMessage && (
        <div className="toast-notification-center" role="status">
          {clearAllMessage}
        </div>
      )}

      <AICopilot
        grandTotals={grandTotals}
        routesInfo={routesInfo}
        setSlideIndex={setSlideIndex}
        onEffectChange={handleEffectChange}
      />

    </div>
  );
}