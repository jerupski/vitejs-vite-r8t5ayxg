import { useEffect, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const NETWORK_RAIL_LOGO_SOURCES = [
  "network-rail-logo.png",
  "network-rail-logo.jpg",
  "network-rail-logo.jpeg",
  "network-rail-logo.png.jpg",
];

function getPublicAssetPath(fileName) {
  const base =
    typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : "/";

  return `${base.replace(/\/$/, "")}/${fileName}`;
}

const masterData = {
  routes: ["Both", "Wales", "Western"],
  functions: [
    "Construction",
    "E&P",
    "Engineering",
    "Other",
    "Portfolio Management",
    "Safety & Sustainable Development",
  ],
  disciplines: [
    "ASPRO",
    "B&C",
    "Construction Services",
    "Enhancements",
    "SP&C",
    "Track",
    "Other",
  ],
  contractors: [
    "ADAS",
    "AECOM",
    "Alstom",
    "AMCO",
    "AmcoGiffen",
    "Amey",
    "Balfour Beatty",
    "Balfour Beatty Rail Ltd",
    "Bam Nuttall",
    "Centregreat Rail Ltd",
    "Colas Rail",
    "Construction Services",
    "Dyer & Butler",
    "Enerveo Ltd",
    "Environmental Forestry UK Ltd",
    "Ground Control Ltd",
    "Hochteif (UK) Construction Ltd",
    "Kier Construction",
    "Morgan Sindall",
    "MPH Construction Ltd",
    "Network Rail",
    "Octavius",
    "QTS Group",
    "RSK/Central Alliance",
    "Siemens",
    "Sisk Rail",
    "SRSA",
    "Taylor Woodrow",
    "Taziker Industrial Ltd",
    "telent",
    "VolkerFitzpatrick Ltd",
    "VolkerRail",
  ],
  answers: ["Yes", "No", "Partial", "N/A"],
  crnOptions: [
    "No",
    "Yes - Corrective Action",
    "Yes - Good Practice",
    "Yes - Supplier NCR Raised",
  ],
};

const questionsList = [
  "Are the relevant supplier processes and assurances adequate, being applied and learning shared?",
  "Is a completed ITP in place for the works proposed/being undertaken?",
  "Is the ITP listed in the Quality Plan or ITP Schedule?",
  "Has the ITP schedule been accepted by the NR Employers representative?",
  "Has ITP been done and ready 28 days before start of project, and where is it stored at?",
  "Does the ITP clearly define the items to be inspected and tested? Does it specify the required tolerances and provide links to relevant checklists? Where are these tolerances documented—within the design documents or the ITP?",
  "Does the ITP stipulate the controlling designs, specifications and standards?",
  "Does the ITP stipulate the inspection and test activity?",
  "Does the ITP stipulate the acceptance criteria - insert tolerance ranges?",
  "Does the ITP stipulate the certification / documentation / records to be generated in support of the inspection and test activities? Does it match or meet ITP certification or Q-Test and is the ITP signed off on ProjectWise and in the latest version?",
  "Does the ITP stipulate the required involvement of various parties including hold and witness points?",
  "For works that have commenced - are partial / complete ITP checklists available to review?",
  "For works that have commenced - have any Non-Conformances been identified and raised as an NCR?",
];

const questionHelpText = {
  2: "See NR Standard - NR/L2/RSE/CONM/001/03 (ITPs)",
  6: "NR-IP-PR-2820 Standard Terms and Conditions for Quality: accepted ITPs shall stipulate the necessary level and frequency of tests and inspections for each aspect of the works and also stipulate item(s) being inspected and tested.",
  12: "The following key information should be recorded on the ITP Check Sheet: a) activity / operation date; b) location; c) drawing reference and revision; d) activities / operations to be inspected or tested; e) testing records / photos, as applicable; f) signature and date of both primary control and independent control, if applicable; g) type of inspection or test; h) outcome of the inspection or test; i) actions taken to correct defects.",
};

const pastelPalette = [
  "#dbeafe",
  "#dcfce7",
  "#fef3c7",
  "#fce7f3",
  "#ede9fe",
  "#ccfbf1",
  "#ffedd5",
  "#e0f2fe",
  "#f3e8ff",
  "#ecfccb",
  "#fee2e2",
  "#cffafe",
  "#fae8ff",
  "#d1fae5",
  "#fef9c3",
  "#e9d5ff",
  "#bfdbfe",
  "#bbf7d0",
  "#fecdd3",
  "#ddd6fe",
  "#fed7aa",
  "#bae6fd",
  "#a7f3d0",
  "#fde68a",
  "#fbcfe8",
  "#c4b5fd",
  "#99f6e4",
  "#fda4af",
  "#c7d2fe",
  "#bef264",
];

const createColorMap = (items, offset = 0) =>
  items.reduce((acc, item, index) => {
    acc[item] = pastelPalette[(index + offset) % pastelPalette.length];
    return acc;
  }, {});

const routeColors = {
  Both: "#e0f2fe",
  Wales: "#dcfce7",
  Western: "#fef3c7",
};

const functionColors = {
  Construction: "#dbeafe",
  "E&P": "#ccfbf1",
  Engineering: "#ede9fe",
  Other: "#f1f5f9",
  "Portfolio Management": "#fce7f3",
  "Safety & Sustainable Development": "#dcfce7",
};

const disciplineColors = {
  ASPRO: "#fef3c7",
  "B&C": "#e0f2fe",
  "Construction Services": "#dcfce7",
  Enhancements: "#fce7f3",
  "SP&C": "#ede9fe",
  Track: "#ffedd5",
  Other: "#f1f5f9",
};

const contractorColors = createColorMap(masterData.contractors, 8);

const answerColors = {
  Yes: "#dcfce7",
  No: "#fee2e2",
  Partial: "#fef3c7",
  "N/A": "#e9d5ff",
};

const crnColors = {
  No: "#e5e7eb",
  "Yes - Corrective Action": "#fee2e2",
  "Yes - Good Practice": "#dcfce7",
  "Yes - Supplier NCR Raised": "#fef3c7",
};

const emptyAction = {
  finding: "",
  correctionRequired: "",
  ownerEmail: "",
  secondaryOwnerEmail: "",
  dueDate: "",
};

const DRAFT_STORAGE_KEY = "itp-inspection-form-draft-local-only-v6";
const EMAIL_HISTORY_KEY = "itp-inspection-form-email-history-v1";

function makeId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getRememberedEmails() {
  try {
    const value = JSON.parse(localStorage.getItem(EMAIL_HISTORY_KEY));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveRememberedEmails(emails) {
  localStorage.setItem(
    EMAIL_HISTORY_KEY,
    JSON.stringify(Array.from(new Set(emails)).slice(0, 50))
  );
}

function createDraftPayload(form) {
  return {
    ...form,
    questions: form.questions.map((q) => ({
      answer: q.answer,
      comments: q.comments,
      photos: [],
    })),
    attachments: form.attachments.map((a) => ({
      id: a.id,
      name: a.name,
    })),
    action1: { ...form.action1 },
    action2: { ...form.action2 },
    savedAt: new Date().toISOString(),
  };
}

function formatDisplayDate(value) {
  if (!value) return "";

  const parts = value.split("-");
  if (parts.length !== 3) return value;

  const [year, month, day] = parts.map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTimeNow() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function buildMailtoUrl({ to = "", cc = "", subject = "", body = "" }) {
  const cleanTo = String(to || "").replace(/;/g, ",");
  const params = new URLSearchParams();

  if (cc) params.set("cc", String(cc).replace(/;/g, ","));
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);

  return `mailto:${cleanTo}?${params.toString()}`;
}

function NetworkRailHeader({ isPdf = false }) {
  const logoHeight = isPdf ? 42 : 56;
  const logoSrc = "/network-rail-logo.png";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 18,
        marginBottom: isPdf ? 18 : 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <img
          src={logoSrc}
          alt="Network Rail logo"
          style={{
            height: logoHeight,
            width: "auto",
            objectFit: "contain",
          }}
        />

        {isPdf ? (
          <h1 style={{ margin: 0 }}>ITP Inspection Form</h1>
        ) : (
          <h2 style={{ margin: 0 }}>ITP Inspection Form</h2>
        )}
      </div>
    </div>
  );
}

  

function CustomPillSelect({
  options,
  value,
  onChange,
  placeholder = "Select",
  colorMap,
  inputStyle,
  menuMaxHeight = 260,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const allOptions = ["Select", ...options];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        style={{
          ...inputStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          userSelect: "none",
          textAlign: "left",
        }}
      >
        {value ? (
          <span
            style={{
              display: "inline-block",
              background: colorMap[value] || "#f1f5f9",
              padding: "4px 10px",
              borderRadius: 999,
              lineHeight: 1.2,
              maxWidth: "calc(100% - 28px)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: "#0f172a",
            }}
            title={value}
          >
            {value}
          </span>
        ) : (
          <span style={{ color: "#64748b" }}>{placeholder}</span>
        )}

        <span
          style={{
            marginLeft: 10,
            fontSize: 12,
            flexShrink: 0,
            color: "#475569",
          }}
        >
          ▼
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: 46,
            left: 0,
            right: 0,
            background: "#ffffff",
            border: "1px solid #cfd6de",
            borderRadius: 10,
            padding: 8,
            zIndex: 100,
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            maxHeight: menuMaxHeight,
            overflowY: "auto",
          }}
        >
          {allOptions.map((option) => {
            const isSelectOption = option === "Select";
            const actualValue = isSelectOption ? "" : option;
            const selected = value === actualValue;

            return (
              <div key={option} style={{ padding: "4px 0" }}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(actualValue);
                    setOpen(false);
                  }}
                  style={{
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      background: isSelectOption
                        ? "#ffffff"
                        : colorMap[option] || "#f1f5f9",
                      padding: "6px 10px",
                      borderRadius: 999,
                      fontWeight: "bold",
                      color: "#0f172a",
                      border: isSelectOption
                        ? "1px dashed #cbd5e1"
                        : "1px solid transparent",
                    }}
                    title={option}
                  >
                    {option}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EmailAutocomplete({
  value,
  onChange,
  inputStyle,
  rememberedEmails,
  placeholder = "Enter email address",
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const suggestions = useMemo(() => {
    const needle = String(value || "").trim().toLowerCase();

    return rememberedEmails
      .filter((email) =>
        needle ? email.toLowerCase().includes(needle) : true
      )
      .slice(0, 8);
  }, [rememberedEmails, value]);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <input
        type="email"
        style={inputStyle}
        value={value || ""}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          if (isValidEmail(value)) {
            onChange(String(value || "").trim());
          }
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
      />

      {open && suggestions.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 46,
            left: 0,
            right: 0,
            background: "#ffffff",
            border: "1px solid #cfd6de",
            borderRadius: 10,
            padding: 8,
            zIndex: 150,
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            maxHeight: 220,
            overflowY: "auto",
          }}
        >
          {suggestions.map((email) => (
            <button
              key={email}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(email);
                setOpen(false);
              }}
              style={{
                width: "100%",
                textAlign: "left",
                border: "none",
                background: "transparent",
                padding: "8px 10px",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 500,
                color: "#111827",
              }}
            >
              {email}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewerInput({ value, onChange, inputStyle }) {
  return (
    <input
      style={inputStyle}
      value={value || ""}
      placeholder="Enter reviewer name"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function NumberAutocomplete({ value, onChange, inputStyle }) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value || "");
  const wrapRef = useRef(null);

  useEffect(() => {
    setInputValue(value || "");
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const suggestions = useMemo(() => {
    const clean = (inputValue || "").replace(/\D/g, "").slice(0, 6);

    if (clean === "") {
      return Array.from({ length: 10 }, (_, i) => String(i));
    }

    const next = [clean];

    if (clean.length < 6) {
      for (let i = 0; i <= 9; i += 1) {
        const suggestion = `${clean}${i}`;
        if (Number(suggestion) <= 999999) next.push(suggestion);
      }
    }

    return Array.from(new Set(next)).slice(0, 12);
  }, [inputValue]);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <input
        style={inputStyle}
        value={inputValue}
        placeholder="Enter code"
        inputMode="numeric"
        maxLength={6}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 6);
          setInputValue(clean);
          onChange(clean);
          setOpen(true);
        }}
      />

      {open && suggestions.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 46,
            left: 0,
            right: 0,
            background: "#ffffff",
            border: "1px solid #cfd6de",
            borderRadius: 10,
            padding: 8,
            zIndex: 100,
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            maxHeight: 220,
            overflowY: "auto",
          }}
        >
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setInputValue(item);
                onChange(item);
                setOpen(false);
              }}
              style={{
                width: "100%",
                textAlign: "left",
                border: "none",
                background: "transparent",
                padding: "8px 10px",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 500,
                color: "#111827",
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StyledDateInput({ value, onChange, inputStyle }) {
  return (
    <div style={{ position: "relative" }}>
      <input
        type="date"
        style={{
          ...inputStyle,
          paddingLeft: 34,
          color: "transparent",
          textShadow: "0 0 0 transparent",
          caretColor: "transparent",
        }}
        value={value}
        onChange={onChange}
      />

      <span
        style={{
          position: "absolute",
          left: 10,
          top: "50%",
          transform: "translateY(-50%)",
          pointerEvents: "none",
          fontSize: 14,
          color: "#64748b",
        }}
      >
        📅
      </span>

      <span
        style={{
          position: "absolute",
          right: 10,
          top: "50%",
          transform: "translateY(-50%)",
          pointerEvents: "none",
          fontSize: 14,
          fontWeight: 500,
          color: value ? "#0f172a" : "#94a3b8",
          letterSpacing: "0.2px",
          whiteSpace: "nowrap",
        }}
      >
        {value ? formatDisplayDate(value) : "dd/mm/yyyy"}
      </span>
    </div>
  );
}

function PdfReport({ form }) {
  const actions = [form.action1, form.action2];

  return (
    <div className="pdf-report">
      <NetworkRailHeader isPdf />

      <section className="pdf-section">
        <h2>Review Details</h2>

        <div className="pdf-grid">
          <p>
            <strong>Reviewer:</strong> {form.reviewer || "Not provided"}
          </p>
          <p>
            <strong>Function:</strong> {form.functionName || "Not selected"}
          </p>
          <p>
            <strong>Discipline:</strong> {form.discipline || "Not selected"}
          </p>
          <p>
            <strong>Review Date:</strong>{" "}
            {formatDisplayDate(form.reviewDate) || "Not set"}
          </p>
          <p>
            <strong>Site Name:</strong> {form.siteName || "Not provided"}
          </p>
          <p>
            <strong>Project Code:</strong>{" "}
            {form.projectCode || "Not provided"}
          </p>
          <p>
            <strong>Contractor:</strong> {form.contractor || "Not selected"}
          </p>
          <p>
            <strong>Route:</strong> {form.route || "Not selected"}
          </p>
        </div>
      </section>

      <section className="pdf-section">
        <h2>Questions</h2>

        {form.questions.map((q, i) => (
          <div key={i} className="print-card">
            <h3>Q{i + 1}</h3>
            <p>{questionsList[i]}</p>
            <p>
              <strong>Answer:</strong> {q.answer || "Not answered"}
            </p>

            {questionHelpText[i + 1] && q.answer && q.answer !== "N/A" && (
              <p>
                <strong>Reference:</strong> {questionHelpText[i + 1]}
              </p>
            )}

            <p>
              <strong>Comments:</strong>{" "}
              {q.comments?.trim() ? q.comments : "No comments"}
            </p>

            {q.photos?.length > 0 && (
              <>
                <p>
                  <strong>Photos:</strong>
                </p>

                <div className="print-photos">
                  {q.photos.map((p) => (
                    <figure key={p.id}>
                      <img
                        src={p.preview}
                        alt={p.name || `Question ${i + 1} photo`}
                      />
                      <figcaption>{p.name || "Photo"}</figcaption>
                    </figure>
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </section>

      <section className="pdf-section">
        <h2>Other Comments</h2>
        <p>{form.otherComments?.trim() || "None"}</p>

        <h2>Learning Summary</h2>
        <p>{form.learningSummary?.trim() || "None"}</p>

        <h2>Construction Review Notice</h2>
        <p>{form.crn || "Not selected"}</p>
      </section>

      <section className="pdf-section">
        <h2>Actions</h2>

        {actions.map((action, i) => (
          <div key={i} className="print-card">
            <h3>Action {i + 1}</h3>
            <p>
              <strong>Assurance Finding:</strong>{" "}
              {action.finding?.trim() || "None"}
            </p>
            <p>
              <strong>Correction Required:</strong>{" "}
              {action.correctionRequired?.trim() || "None"}
            </p>
            <p>
              <strong>Owner Email:</strong>{" "}
              {action.ownerEmail || "Not provided"}
            </p>
            <p>
              <strong>Secondary Owner Email:</strong>{" "}
              {action.secondaryOwnerEmail || "Not provided"}
            </p>
            <p>
              <strong>Due Date:</strong>{" "}
              {formatDisplayDate(action.dueDate) || "Not set"}
            </p>
          </div>
        ))}
      </section>

      <section className="pdf-section">
        <h2>Attachments</h2>

        {form.attachments.length > 0 ? (
          <ul>
            {form.attachments.map((a) => (
              <li key={a.id}>{a.name}</li>
            ))}
          </ul>
        ) : (
          <p>No attachments</p>
        )}
      </section>
    </div>
  );
}

export default function App() {
  const formRef = useRef(null); 
  const previewUrlsRef = useRef([]);
  const learningSummaryRef = useRef(null);
  const pdfReportRef = useRef(null);

  const [form, setForm] = useState({
    reviewer: "",
    functionName: "",
    discipline: "",
    reviewDate: "",
    siteName: "",
    projectCode: "",
    contractor: "",
    route: "",
    questions: questionsList.map(() => ({
      answer: "",
      comments: "",
      photos: [],
    })),
    otherComments: "",
    learningSummary: "",
    crn: "",
    attachments: [],
    action1: { ...emptyAction },
    action2: { ...emptyAction },
  });

  const [rememberedEmails, setRememberedEmails] = useState([]);
  const [saveMessage, setSaveMessage] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [syncStatus, setSyncStatus] = useState("Draft loaded");
  const [syncDetail, setSyncDetail] = useState("Browser draft only");
  const [lastSavedAt, setLastSavedAt] = useState("");

  const isLearningSummaryValid = form.learningSummary.trim().length > 0;

  const getSyncColor = () => {
    if (syncStatus.includes("Unsaved")) return "#b45309";
    if (syncStatus.includes("Saved") || syncStatus.includes("downloaded")) {
      return "#15803d";
    }
    if (
      syncStatus.includes("failed") ||
      syncStatus.includes("Invalid") ||
      syncStatus.includes("cancelled")
    ) {
      return "#dc2626";
    }

    return "#334155";
  };

  const rememberEmail = (email) => {
    const clean = String(email || "").trim();
    if (!clean || !isValidEmail(clean)) return;

    setRememberedEmails((prev) => {
      const next = [clean, ...prev.filter((item) => item !== clean)].slice(
        0,
        50
      );

      saveRememberedEmails(next);
      return next;
    });
  };

  const inputStyle = {
    width: "100%",
    height: 40,
    padding: "8px 10px",
    boxSizing: "border-box",
    border: "1px solid #cfd6de",
    borderRadius: 10,
    background: "#fff",
    outline: "none",
    fontSize: 14,
    fontWeight: 500,
    textAlign: "left",
  };

  const textareaStyle = {
    width: "100%",
    minHeight: 100,
    padding: 10,
    boxSizing: "border-box",
    border: "1px solid #cfd6de",
    borderRadius: 10,
    background: "#fff",
    outline: "none",
    resize: "vertical",
    fontSize: 14,
    fontWeight: 500,
    textAlign: "left",
  };

  const requiredTextareaStyle = {
    ...textareaStyle,
    border: "2px solid #dc2626",
    background: "#fff1f2",
  };

  const photoBox = {
    width: 140,
    minWidth: 140,
    border: "1px solid #d8dee6",
    borderRadius: 12,
    padding: 8,
    background: "#fff",
    boxSizing: "border-box",
    textAlign: "left",
  };

  const sectionCard = {
    background: "#fff",
    border: "1px solid #d8dee6",
    borderRadius: 16,
    padding: 16,
    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
    textAlign: "left",
  };

  const primaryButtonStyle = {
    display: "inline-block",
    padding: "13px 24px",
    border: "1px solid #2563eb",
    borderRadius: 10,
    cursor: "pointer",
    background: "#2563eb",
    fontWeight: "bold",
    color: "#fff",
    boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)",
    fontSize: 15,
  };

  const disabledButtonStyle = {
    ...primaryButtonStyle,
    border: "1px solid #93c5fd",
    background: "#93c5fd",
    cursor: "not-allowed",
    opacity: 0.8,
    boxShadow: "none",
  };

  const uploadButtonStyle = {
    display: "inline-block",
    padding: "10px 16px",
    border: "1px solid #cfd6de",
    borderRadius: 10,
    cursor: "pointer",
    background: "#ffffff",
    fontWeight: "bold",
    color: "#111827",
    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
    textAlign: "left",
  };

  useEffect(() => {
    setRememberedEmails(getRememberedEmails());

    const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!savedDraft) return;

    try {
      const draft = JSON.parse(savedDraft);

      setForm((prev) => ({
        ...prev,
        ...draft,
        questions: questionsList.map((_, i) => ({
          ...prev.questions[i],
          ...(draft.questions?.[i] || {}),
          photos: [],
        })),
        attachments: Array.isArray(draft.attachments)
          ? draft.attachments.map((a) => ({
              id: a.id || makeId("attachment"),
              name: a.name || "Attachment",
            }))
          : [],
        action1: { ...emptyAction, ...(draft.action1 || {}) },
        action2: { ...emptyAction, ...(draft.action2 || {}) },
      }));

      setSyncStatus("Draft loaded");
      setSyncDetail("Browser draft only");
    } catch {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setSyncStatus("Draft load failed");
      setSyncDetail("Browser draft only");
    }
  }, []);

  useEffect(() => {
    setSyncStatus("Unsaved changes");

    const timer = window.setTimeout(() => {
      const payload = createDraftPayload(form);

      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));

      const time = formatTimeNow();

      setLastSavedAt(time);
      setSyncStatus("Saved locally");
      setSyncDetail(`Browser draft only · Last saved ${time}`);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [form]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const revokePreview = (preview) => {
    if (!preview) return;

    URL.revokeObjectURL(preview);
    previewUrlsRef.current = previewUrlsRef.current.filter(
      (url) => url !== preview
    );
  };

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateQuestion = (i, field, value) => {
    setForm((prev) => {
      const q = [...prev.questions];
      const current = q[i];

      if (field === "answer" && value === "") {
        current.photos.forEach((p) => revokePreview(p.preview));
        q[i] = { ...current, answer: "", comments: "", photos: [] };
      } else if (field === "answer" && value === "N/A") {
        current.photos.forEach((p) => revokePreview(p.preview));
        q[i] = { ...current, answer: value, photos: [] };
      } else {
        q[i] = { ...current, [field]: value };
      }

      return { ...prev, questions: q };
    });
  };

  const updateAction = (key, field, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));

    if (field === "ownerEmail" || field === "secondaryOwnerEmail") {
      rememberEmail(value);
    }
  };

  const upload = (i, file) => {
    const preview = URL.createObjectURL(file);
    previewUrlsRef.current.push(preview);

    const img = {
      id: makeId(`${file.name}-${file.lastModified}`),
      file,
      name: file.name,
      preview,
    };

    setForm((prev) => {
      const q = [...prev.questions];

      if (q[i].photos.length >= 5) {
        revokePreview(preview);
        return prev;
      }

      q[i] = {
        ...q[i],
        photos: [...q[i].photos, img],
      };

      return { ...prev, questions: q };
    });
  };

  const removePhoto = (i, id) => {
    setForm((prev) => {
      const q = [...prev.questions];
      const photoToRemove = q[i].photos.find((p) => p.id === id);

      revokePreview(photoToRemove?.preview);

      q[i] = {
        ...q[i],
        photos: q[i].photos.filter((p) => p.id !== id),
      };

      return { ...prev, questions: q };
    });
  };

  const addAttachment = (file) => {
    setForm((prev) => ({
      ...prev,
      attachments: [
        ...prev.attachments,
        {
          id: makeId(`${file.name}-${file.lastModified}`),
          file,
          name: file.name,
        },
      ],
    }));
  };

  const removeAttachment = (id) => {
    setForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== id),
    }));
  };

  const saveDraft = () => {
    const payload = createDraftPayload(form);

    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));

    [
      form.action1.ownerEmail,
      form.action1.secondaryOwnerEmail,
      form.action2.ownerEmail,
      form.action2.secondaryOwnerEmail,
    ].forEach((email) => rememberEmail(email));

    const time = formatTimeNow();

    setLastSavedAt(time);
    setSyncStatus("Saved locally");
    setSyncDetail(`Browser draft only · Last saved ${time}`);
    setSaveMessage(`Draft saved locally at ${time}`);
  };

  const validateFormForExport = ({ requireOwnerEmail = false } = {}) => {
    if (!isLearningSummaryValid) {
      learningSummaryRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      learningSummaryRef.current?.focus();

      return "Learning Summary is mandatory.";
    }

    const emailsToValidate = [
      form.action1.ownerEmail,
      form.action1.secondaryOwnerEmail,
      form.action2.ownerEmail,
      form.action2.secondaryOwnerEmail,
    ].filter(Boolean);

    const invalidEmail = emailsToValidate.find(
      (email) => !isValidEmail(email)
    );

    if (invalidEmail) return `Invalid email address: ${invalidEmail}`;

    if (requireOwnerEmail) {
      const hasOwnerEmail =
        form.action1.ownerEmail.trim() || form.action2.ownerEmail.trim();

      if (!hasOwnerEmail) {
        return "Add at least one Action Owner Email before emailing the PDF.";
      }
    }

    return "";
  };

  const buildPdfFileName = () => {
    const safeSiteName = form.siteName
      ? form.siteName.replace(/[^\w-]+/g, "_")
      : "ITP_Inspection";

    const safeDate = form.reviewDate || new Date().toISOString().slice(0, 10);

    return `${safeSiteName}_${safeDate}_ITP_Inspection_Form.pdf`;
  };

  const createPdfBlob = async () => {
    if (!pdfReportRef.current) return null;
  
    const el = pdfReportRef.current;
  
    // ✅ FORCE VISIBLE
    const original = {
      visibility: el.style.visibility,
      position: el.style.position,
      zIndex: el.style.zIndex,
      top: el.style.top,
      left: el.style.left,
    };
  
    el.style.visibility = "visible";
    el.style.position = "fixed";
    el.style.top = "0";
    el.style.left = "0";
    el.style.zIndex = "9999";
  
    await new Promise((r) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(r)
      )
    );
  
    // ✅ WAIT FOR IMAGES
    await Promise.all(
      Array.from(el.querySelectorAll("img")).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((r) => {
              img.onload = img.onerror = r;
            })
      )
    );
  
    const canvas = await html2canvas(el, {
      scale: 2,
      backgroundColor: "#fff",
    });
  
    // ✅ RESTORE
    Object.assign(el.style, original);
  
    const pdf = new jsPDF("p", "mm", "a4");
  
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
  
    const imgWidth = pageWidth - 20;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const safePageHeight = pageHeight - 20; // ✅ buffer space
    let position = 0;

while (position < imgHeight) {
  if (position > 0) pdf.addPage();

  pdf.addImage(
    canvas,
    "PNG",
    10,
    10 - position,
    imgWidth,
    imgHeight
  );

  position += safePageHeight; // ✅ THIS fixes splitting
}
  
    const margin = 10;

while (position < imgHeight) {
  if (position > 0) pdf.addPage();

  pdf.addImage(
    canvas,
    "PNG",
    margin,
    margin - position,
    imgWidth,
    imgHeight
  );

  position += (pageHeight - margin * 2); // ✅ prevents overlap
}
  
    return pdf.output("blob");
  };

  const downloadBlobAsPdf = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    return true;
  };

  const buildEmailBodyText = (fileName) =>
    [
      "Hello,",
      "",
      "Please find the ITP Inspection Form PDF attached.",
      "",
      "Note: the PDF has just been downloaded. If you did not choose a folder, it will usually be in your Downloads folder. Please attach it to this email before sending.",
      "",
      `PDF file: ${fileName}`,
      "",
      `Site: ${form.siteName || "Not provided"}`,
      `Project Code: ${form.projectCode || "Not provided"}`,
      `Review Date: ${formatDisplayDate(form.reviewDate) || "Not set"}`,
      `Reviewer: ${form.reviewer || "Not provided"}`,
      `Contractor: ${form.contractor || "Not selected"}`,
      `Route: ${form.route || "Not selected"}`,
      "",
      "Actions:",
      "",
      `Action 1 Finding: ${form.action1.finding || "None"}`,
      `Action 1 Correction Required: ${
        form.action1.correctionRequired || "None"
      }`,
      `Action 1 Due Date: ${
        formatDisplayDate(form.action1.dueDate) || "Not set"
      }`,
      "",
      `Action 2 Finding: ${form.action2.finding || "None"}`,
      `Action 2 Correction Required: ${
        form.action2.correctionRequired || "None"
      }`,
      `Action 2 Due Date: ${
        formatDisplayDate(form.action2.dueDate) || "Not set"
      }`,
      "",
      "Regards,",
    ].join("\n");

  const exportToPdf = async () => {
    const validationError = validateFormForExport();

    if (validationError) {
      setSaveMessage(validationError);
      setSyncStatus(validationError);
      return;
    }

    try {
      setIsExporting(true);
      setSaveMessage("Creating PDF...");
      setSyncStatus("Creating PDF...");
      setSyncDetail("Preparing download");

      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(createDraftPayload(form))
      );

      const blob = await createPdfBlob();

      if (!blob) {
        setSaveMessage("PDF export failed");
        setSyncStatus("PDF export failed");
        setSyncDetail("PDF was not created");
        return;
      }

      const fileName = buildPdfFileName();

      downloadBlobAsPdf(blob, fileName);

      setSaveMessage("PDF downloaded");
      setSyncStatus("PDF downloaded");
      setSyncDetail("Attach from Downloads if needed");
    } catch (error) {
      console.error("PDF export failed:", error);
      setSaveMessage(error.message || "PDF export failed");
      setSyncStatus("PDF export failed");
      setSyncDetail("Check browser console");
    } finally {
      setIsExporting(false);
    }
  };

  const emailPdf = async () => {
    const validationError = validateFormForExport({ requireOwnerEmail: true });

    if (validationError) {
      setSaveMessage(validationError);
      setSyncStatus(validationError);
      return;
    }

    try {
      setIsExporting(true);
      setSaveMessage("Creating PDF for Outlook desktop...");
      setSyncStatus("Creating PDF for Outlook desktop...");
      setSyncDetail("Preparing download and email");

      const blob = await createPdfBlob();

      if (!blob) {
        setSaveMessage("PDF email failed");
        setSyncStatus("PDF email failed");
        setSyncDetail("PDF was not created");
        return;
      }

      const fileName = buildPdfFileName();

      downloadBlobAsPdf(blob, fileName);

      const ownerEmails = [
        form.action1.ownerEmail,
        form.action2.ownerEmail,
      ]
        .filter(Boolean)
        .join(",");

      const secondaryOwnerEmails = [
        form.action1.secondaryOwnerEmail,
        form.action2.secondaryOwnerEmail,
      ]
        .filter(Boolean)
        .join(",");

      const safeDate = form.reviewDate || new Date().toISOString().slice(0, 10);

      const subject = `ITP Inspection Form - ${
        form.siteName || "Site"
      } - ${form.reviewDate || safeDate}`;

      const mailtoUrl = buildMailtoUrl({
        to: ownerEmails,
        cc: secondaryOwnerEmails,
        subject,
        body: buildEmailBodyText(fileName),
      });

      window.location.href = mailtoUrl;

      setSaveMessage(
        "PDF downloaded. Outlook desktop should open if it is your default mail app — attach the PDF from Downloads before sending."
      );
      setSyncStatus("PDF downloaded · Outlook email opened");
      setSyncDetail("Attach PDF from Downloads");
    } catch (error) {
      console.error("Outlook email failed:", error);
      setSaveMessage(error.message || "Outlook email failed");
      setSyncStatus("Outlook email failed");
      setSyncDetail("Check default mail app");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #f3f3f3; }
        input[type="date"] { position: relative; }
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0; position: absolute; right: 0; width: 100%; height: 100%; cursor: pointer; }
        input::placeholder, textarea::placeholder { color: #111827; opacity: 1; font-weight: 500; }
        .mandatory-placeholder::placeholder { color: #dc2626; opacity: 1; font-weight: 700; }
        .header-grid { display: grid; grid-template-columns: repeat(4, minmax(220px, 1fr)); gap: 12px; align-items: start; }
        .question-card { background: #fff; border: 1px solid #d8dee6; border-radius: 16px; padding: 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.04); text-align: left; }
        .question-top { display: flex; align-items: flex-start; gap: 12px; }
        .question-answer { width: 220px; max-width: 100%; flex-shrink: 0; }
        .question-text-wrap { flex: 1; font-size: 14px; line-height: 1.45; display: flex; text-align: left; }
        .question-label { width: 32px; flex-shrink: 0; }
        .actions-grid { display: grid; grid-template-columns: repeat(2, minmax(280px, 1fr)); gap: 16px; align-items: start; text-align: left; }
        .actions-grid, .actions-grid * { text-align: left; }
        .attachments-list { display: grid; gap: 8px; margin-top: 10px; }
        .sync-monitor { margin-top: 16px; padding: 12px 14px; background: #ffffff; border: 1px solid #d8dee6; border-radius: 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
        .bottom-export { margin-top: 24px; padding: 18px; background: #ffffff; border: 1px solid #d8dee6; border-radius: 16px; display: flex; justify-content: flex-end; align-items: center; gap: 10px; flex-wrap: wrap; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
        .pdf-export-source {
          visibility: hidden;
          padding: 28px;
          width: 794px;
          background: #ffffff;
          font-family: Arial, sans-serif;
        }
        
        /* GLOBAL LEFT ALIGN */
        .pdf-export-source * {
          text-align: left !important;
        }
        
        /* CONTAINER */
        .pdf-export-source .pdf-report {
          width: 100%;
        }
        
        /* HEADER */
        .pdf-export-source h1 {
          font-size: 22px;
          margin-bottom: 12px;
          border-bottom: 2px solid #000;
          padding-bottom: 6px;
        }
        
        .pdf-export-source h2 {
          font-size: 15px;
          margin-top: 18px;
          margin-bottom: 6px;
          border-bottom: 1px solid #999;
          padding-bottom: 4px;
        }
        
        .pdf-export-source h3 {
          font-size: 13px;
          margin-bottom: 4px;
          font-weight: bold;
        }
        
        /* TEXT */
        .pdf-export-source p {
          font-size: 12px;
          line-height: 1.45;
          margin: 4px 0;
        }
        
        /* GRID */
        .pdf-export-source .pdf-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px 18px;
        }
        
        /* CARDS */
        .pdf-export-source .print-card {
          border: 1px solid #aaa;
          border-radius: 6px;
          padding: 10px;
          margin-bottom: 14px;
          background: #fff;
        
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        /* PHOTOS */
        .pdf-export-source .print-photos {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        
        .pdf-export-source .print-photos img {
          width: 100%;
          max-height: 160px;
          object-fit: contain;
          border: 1px solid #ccc;
        }
        
        /* LISTS */
        .pdf-export-source ul {
          padding-left: 16px;
        }
        
        /* SECTION SPACING */
        .pdf-export-source .pdf-section {
          margin-bottom: 16px;
        }
        
        .pdf-export-source ul { margin-top: 4px; padding-left: 18px; }
        @media (max-width: 1100px) { .header-grid { grid-template-columns: repeat(2, minmax(220px, 1fr)); } }
        @media (max-width: 900px) { .question-top { flex-direction: column; } .question-answer { width: 100%; } .actions-grid { grid-template-columns: 1fr; } }
        @media (max-width: 640px) { .header-grid { grid-template-columns: 1fr; } .bottom-export { justify-content: stretch; } .bottom-export button { width: 100%; } }
      `}</style>

      <div
        className="screen-form"
        style={{
          padding: 24,
          width: "100%",
          margin: 0,
          background: "#f3f3f3",
          fontSize: 13,
          fontWeight: "bold",
          color: "black",
          boxSizing: "border-box",
          textAlign: "left",
        }}
      >
        <NetworkRailHeader />

        <div className="sync-monitor">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: getSyncColor(),
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: 16 }}>●</span>
            <span>
              {syncStatus}
              {lastSavedAt && syncStatus === "Saved locally"
                ? ` · Last saved ${lastSavedAt}`
                : ""}
            </span>
          </div>

          <span style={{ fontWeight: 500, color: "#64748b" }}>
            {syncDetail}
          </span>
        </div>

        <div className="header-grid" style={{ marginTop: 16 }}>
          {[
            ["Reviewer", "reviewer", "reviewer-input"],
            ["Function", "functionName", "custom-function"],
            ["Discipline", "discipline", "custom-discipline"],
            ["Review Date", "reviewDate", "date"],
            ["Site Name", "siteName", "input"],
            ["Project Code", "projectCode", "project-code"],
            ["Contractor", "contractor", "custom-contractor"],
            ["Route", "route", "custom-route"],
          ].map(([label, key, type]) => (
            <div key={key} style={sectionCard}>
              <div
                style={{
                  marginBottom: 8,
                  fontSize: 18,
                  textAlign: "left",
                }}
              >
                {label}
              </div>

              {type === "reviewer-input" && (
                <ReviewerInput
                  value={form.reviewer}
                  onChange={(value) => updateField("reviewer", value)}
                  inputStyle={inputStyle}
                />
              )}

              {type === "input" && (
                <input
                  style={inputStyle}
                  value={form[key]}
                  onChange={(e) => updateField(key, e.target.value)}
                />
              )}

              {type === "project-code" && (
                <NumberAutocomplete
                  value={form.projectCode}
                  onChange={(value) => updateField("projectCode", value)}
                  inputStyle={inputStyle}
                />
              )}

              {type === "date" && (
                <StyledDateInput
                  value={form[key]}
                  onChange={(e) => updateField(key, e.target.value)}
                  inputStyle={inputStyle}
                />
              )}

              {type === "custom-route" && (
                <CustomPillSelect
                  options={masterData.routes}
                  value={form.route}
                  onChange={(value) => updateField("route", value)}
                  colorMap={routeColors}
                  inputStyle={inputStyle}
                />
              )}

              {type === "custom-function" && (
                <CustomPillSelect
                  options={masterData.functions}
                  value={form.functionName}
                  onChange={(value) => updateField("functionName", value)}
                  colorMap={functionColors}
                  inputStyle={inputStyle}
                />
              )}

              {type === "custom-discipline" && (
                <CustomPillSelect
                  options={masterData.disciplines}
                  value={form.discipline}
                  onChange={(value) => updateField("discipline", value)}
                  colorMap={disciplineColors}
                  inputStyle={inputStyle}
                />
              )}

              {type === "custom-contractor" && (
                <CustomPillSelect
                  options={masterData.contractors}
                  value={form.contractor}
                  onChange={(value) => updateField("contractor", value)}
                  colorMap={contractorColors}
                  inputStyle={inputStyle}
                  menuMaxHeight={320}
                />
              )}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20, width: "100%" }}>
          {form.questions.map((q, i) => (
            <div key={i} className="question-card" style={{ marginBottom: 16 }}>
              <div className="question-top">
                <div className="question-text-wrap">
                  <span className="question-label">Q{i + 1}</span>
                  <span>{questionsList[i]}</span>
                </div>

                <div className="question-answer">
                  <CustomPillSelect
                    options={masterData.answers}
                    value={q.answer}
                    onChange={(value) => updateQuestion(i, "answer", value)}
                    colorMap={answerColors}
                    inputStyle={inputStyle}
                    menuMaxHeight={220}
                  />
                </div>
              </div>

              {questionHelpText[i + 1] && q.answer && q.answer !== "N/A" && (
                <div
                  style={{
                    marginTop: 12,
                    color: "#334155",
                    lineHeight: 1.5,
                    textAlign: "left",
                  }}
                >
                  {questionHelpText[i + 1]}
                </div>
              )}

              {q.answer && q.answer !== "N/A" && (
                <>
                  <div style={{ marginTop: 14, marginBottom: 8 }}>
                    Q{i + 1} Comments
                  </div>

                  <textarea
                    style={textareaStyle}
                    value={q.comments}
                    placeholder="Enter value here"
                    onChange={(e) =>
                      updateQuestion(i, "comments", e.target.value)
                    }
                  />

                  <div
                    style={{
                      display: "flex",
                      gap: 12,
                      overflowX: "auto",
                      marginTop: 12,
                      paddingBottom: 4,
                    }}
                  >
                    {q.photos.map((p) => (
                      <div key={p.id} style={photoBox}>
                        <img
                          src={p.preview}
                          alt={p.name || `Question ${i + 1} upload`}
                          style={{
                            width: "100%",
                            height: 90,
                            objectFit: "cover",
                            borderRadius: 8,
                            display: "block",
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => removePhoto(i, p.id)}
                          style={{
                            marginTop: 8,
                            width: "100%",
                            height: 34,
                            border: "1px solid #cfd6de",
                            borderRadius: 8,
                            background: "#fff",
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <label style={uploadButtonStyle}>
                      Add photo
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) upload(i, file);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <span style={{ fontWeight: "normal", color: "#334155" }}>
                      {q.photos.length}/5
                    </span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <div style={sectionCard}>
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              Any other comments
            </span>
          </div>

          <textarea
            style={textareaStyle}
            value={form.otherComments}
            placeholder="Enter value here"
            onChange={(e) => updateField("otherComments", e.target.value)}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginTop: 18,
              marginBottom: 8,
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              Learning summary
            </span>
            <span style={{ color: "#dc2626", fontSize: 14, fontWeight: 700 }}>
              *
            </span>
            <span style={{ color: "#dc2626", fontSize: 14, fontWeight: 700 }}>
              (mandatory)
            </span>
          </div>

          <textarea
            ref={learningSummaryRef}
            className={!isLearningSummaryValid ? "mandatory-placeholder" : ""}
            style={
              isLearningSummaryValid ? textareaStyle : requiredTextareaStyle
            }
            value={form.learningSummary}
            placeholder="Enter value here"
            onChange={(e) => updateField("learningSummary", e.target.value)}
            aria-invalid={!isLearningSummaryValid}
            required
          />

          <div style={{ marginTop: 18, marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              Do you need to raise a Construction Review Notice? (CRN)
            </span>
          </div>

          <CustomPillSelect
            options={masterData.crnOptions}
            value={form.crn}
            onChange={(value) => updateField("crn", value)}
            colorMap={crnColors}
            inputStyle={inputStyle}
            menuMaxHeight={240}
          />
        </div>

        <div className="actions-grid" style={{ marginTop: 20 }}>
          {["action1", "action2"].map((a, i) => (
            <div key={a} style={sectionCard}>
              <div style={{ marginBottom: 8, textAlign: "left" }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>
                  Action {i + 1} - Assurance Finding
                </span>
              </div>

              <textarea
                style={textareaStyle}
                value={form[a].finding}
                placeholder="Enter value here"
                onChange={(e) => updateAction(a, "finding", e.target.value)}
              />

              <div style={{ marginTop: 15, marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>
                  Action {i + 1} - Correction Required
                </span>
              </div>

              <textarea
                style={textareaStyle}
                value={form[a].correctionRequired}
                placeholder="Enter value here"
                onChange={(e) =>
                  updateAction(a, "correctionRequired", e.target.value)
                }
              />

              <div style={{ marginTop: 15, marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>
                  Action {i + 1} - Owner Email
                </span>
              </div>

              <EmailAutocomplete
                value={form[a].ownerEmail}
                onChange={(value) => updateAction(a, "ownerEmail", value)}
                inputStyle={inputStyle}
                rememberedEmails={rememberedEmails}
                placeholder="Enter owner email address"
              />

              <div style={{ marginTop: 15, marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>
                  Action {i + 1} - Secondary Owner Email
                </span>
              </div>

              <EmailAutocomplete
                value={form[a].secondaryOwnerEmail}
                onChange={(value) =>
                  updateAction(a, "secondaryOwnerEmail", value)
                }
                inputStyle={inputStyle}
                rememberedEmails={rememberedEmails}
                placeholder="Enter secondary owner email address"
              />

              <div style={{ marginTop: 15, marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>
                  Action {i + 1} - Due Date
                </span>
              </div>

              <StyledDateInput
                value={form[a].dueDate}
                onChange={(e) => updateAction(a, "dueDate", e.target.value)}
                inputStyle={inputStyle}
              />
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20, width: "100%" }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 500,
              marginBottom: 8,
              textAlign: "left",
              paddingLeft: 0,
            }}
          >
            Attachments
          </div>

          <div style={sectionCard}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <label style={uploadButtonStyle}>
                Upload file
                <input
                  type="file"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) addAttachment(file);
                    e.target.value = "";
                  }}
                />
              </label>

              <span style={{ fontWeight: "normal", color: "#334155" }}>
                {form.attachments.length} file
                {form.attachments.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="attachments-list">
              {form.attachments.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 12px",
                    border: "1px solid #d8dee6",
                    borderRadius: 10,
                    background: "#fff",
                    marginTop: 8,
                    textAlign: "left",
                  }}
                >
                  <span style={{ overflowWrap: "anywhere" }}>{a.name}</span>

                  <button
                    type="button"
                    onClick={() => removeAttachment(a.id)}
                    style={{
                      height: 34,
                      minWidth: 90,
                      border: "1px solid #cfd6de",
                      borderRadius: 8,
                      background: "#fff",
                      cursor: "pointer",
                      fontWeight: "bold",
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bottom-export">
          <span
            style={{
              marginRight: "auto",
              fontWeight: "normal",
              color: "#334155",
            }}
          >
            {saveMessage}
          </span>

          <button type="button" onClick={saveDraft} style={primaryButtonStyle}>
            Save draft
          </button>

          <button
            type="button"
            onClick={emailPdf}
            disabled={!isLearningSummaryValid || isExporting}
            style={
              isLearningSummaryValid && !isExporting
                ? primaryButtonStyle
                : disabledButtonStyle
            }
            title={
              isLearningSummaryValid
                ? "Download PDF then open Outlook desktop email"
                : "Enter a Learning Summary before creating an email"
            }
          >
            Email PDF
          </button>

          <button
            type="button"
            onClick={exportToPdf}
            disabled={!isLearningSummaryValid || isExporting}
            style={
              isLearningSummaryValid && !isExporting
                ? primaryButtonStyle
                : disabledButtonStyle
            }
            title={
              isLearningSummaryValid
                ? "Download PDF"
                : "Enter a Learning Summary before downloading"
            }
          >
            {isExporting ? "Creating PDF..." : "Download PDF"}
          </button>
        </div>
      </div>

      <div ref={pdfReportRef} className="pdf-export-source" aria-hidden="true">
        <PdfReport form={form} />
      </div>
    </>
  );
}
