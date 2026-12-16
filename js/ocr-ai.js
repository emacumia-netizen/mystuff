/* Myke — 4-Step JSON Import Assistant + Built-in Schema Help Guide
   Step 1: Grades JSON | Step 2: Absences & Delays JSON | Step 3: Reminders JSON | Step 4: Homework JSON */
(function () {
  const MONTHS_MAP = {
    gen: 1, gennaio: 1, jan: 1, january: 1,
    feb: 2, febbraio: 2, february: 2,
    mar: 3, marzo: 3, march: 3,
    apr: 4, aprile: 4, april: 4,
    mag: 5, maggio: 5, may: 5,
    giu: 6, giugno: 6, june: 6,
    lug: 7, luglio: 7, july: 7,
    ago: 8, agosto: 8, aug: 8, august: 8,
    set: 9, sett: 9, settembre: 9, sep: 9, sept: 9, september: 9,
    ott: 10, ottobre: 10, oct: 10, october: 10,
    nov: 11, novembre: 11, november: 11,
    dic: 12, dicembre: 12, dec: 12, december: 12
  };

  const STEPS = [
    {
      id: "grades",
      labelIt: "1. Voti",
      labelEn: "1. Grades",
      promptIt: "Ciao! Sono **Myke**. Iniziamo dal **Passo 1/4 — File JSON dei Voti**.\nCarica il file `.json` (o incolla il contenuto JSON qui sotto) per importare i tuoi voti. I vecchi voti verranno sostituiti solo dopo la conferma finale. Se vuoi saltare, premi **Salta**.",
      promptEn: "Hi! I'm **Myke**. Let's start with **Step 1/4 — Grades JSON**.\nUpload your `.json` file (or paste the JSON below). Old grades will only be replaced after final confirmation. Tap **Skip** to skip this step.",
      schemaExample: `[
  {
    "materia": "Disegno e storia dell'arte",
    "voto": 5.75,
    "voto_originale": "6-",
    "data": "09 DIC 26",
    "tipologia": "Scritto"
  },
  {
    "materia": "Matematica (con informatica)",
    "voto": 7.5,
    "voto_originale": "7½",
    "data": "16 DIC 26",
    "tipologia": "Orale",
    "descrizione": "Interrogazione logaritmi",
    "fa_media": true
  }
]`,
      fieldsIt: [
        ["materia", "Nome della materia (obbligatorio)"],
        ["voto", "Valore numerico 1–10, es. 5.75, 7.5, 8 (obbligatorio)"],
        ["voto_originale", "Testo mostrato nel cerchio, es. \"6-\", \"7½\", \"7+\" (opzionale)"],
        ["data", "Es. \"09 DIC 26\", \"09/12/2026\" o \"2026-12-09\""],
        ["tipologia", "\"Scritto\", \"Orale\" o \"Pratico\""],
        ["descrizione / periodo / fa_media", "Campi opzionali (periodo: 1 o 2, fa_media: true/false)"]
      ]
    },
    {
      id: "absences",
      labelIt: "2. Assenze e Ritardi",
      labelEn: "2. Absences & Delays",
      promptIt: "**Passo 2/4 — File JSON di Assenze e Ritardi:** carica il file `.json` (o incolla il JSON) con assenze, ritardi, uscite anticipate e assenze parziali. Premi **Salta** se vuoi mantenere i dati attuali.",
      promptEn: "**Step 2/4 — Absences & Delays JSON:** upload or paste your `.json` file with absences, delays, early exits, and partial absences. Tap **Skip** to keep current attendance data.",
      schemaExample: `[
  {
    "tipo": "Assenza",
    "data": "04 DIC 26",
    "giustificata": true,
    "motivo": "Influenza"
  },
  {
    "tipo": "Ritardo",
    "data": "09 DIC 26",
    "orario": "08:20",
    "giustificata": false,
    "motivo": "Autobus in ritardo"
  },
  {
    "tipo": "Uscita anticipata",
    "data": "11 DIC 26",
    "orario": "12:10",
    "giustificata": true,
    "motivo": "Visita medica"
  },
  {
    "tipo": "Assenza parziale",
    "data": "13 DIC 26",
    "orario": "10:15",
    "giustificata": false,
    "motivo": "Permesso"
  }
]`,
      fieldsIt: [
        ["tipo", "\"Assenza\", \"Ritardo\", \"Uscita anticipata\" o \"Assenza parziale\""],
        ["data", "Es. \"09 DIC 26\", \"09/12/2026\" o \"2026-12-09\""],
        ["orario", "Orario per ritardi/uscite/parziali, es. \"08:20\" (opzionale)"],
        ["giustificata", "true o false (oppure \"stato\": \"Giustificata\" / \"Da giustificare\")"],
        ["motivo", "Motivazione opzionale"]
      ]
    },
    {
      id: "reminders",
      labelIt: "3. Promemoria",
      labelEn: "3. Reminders",
      promptIt: "**Passo 3/4 — File JSON dei Promemoria:** carica il file `.json` (o incolla il JSON) con promemoria, verifiche o scadenze importanti. Premi **Salta** se non vuoi importare promemoria.",
      promptEn: "**Step 3/4 — Reminders JSON:** upload or paste your `.json` file with reminders and exam dates. Tap **Skip** to skip this step.",
      schemaExample: `[
  {
    "titolo": "Verifica di Fisica — Onde",
    "materia": "Fisica",
    "data": "20 DIC 26",
    "tipo": "Verifica",
    "dettagli": "Capitoli 8 e 9 + calcolatrice",
    "priorita": "Alta"
  },
  {
    "titolo": "Consegnare modulo autorizzazione gita",
    "materia": "Generale",
    "data": "18 DIC 26",
    "tipo": "Promemoria",
    "priorita": "Media"
  }
]`,
      fieldsIt: [
        ["titolo", "Testo del promemoria o verifica (obbligatorio)"],
        ["materia", "Nome della materia o \"Generale\""],
        ["data", "Data scadenza, es. \"20 DIC 26\" o \"2026-12-20\""],
        ["tipo", "\"Promemoria\" oppure \"Verifica\" (opzionale, default Promemoria)"],
        ["dettagli / priorita", "Opzionali (priorita: \"Bassa\", \"Media\", \"Alta\")"]
      ]
    },
    {
      id: "homework",
      labelIt: "4. Compiti",
      labelEn: "4. Homework",
      promptIt: "**Passo 4/4 — File JSON dei Compiti:** ultimo passaggio! Carica o incolla il `.json` dei compiti per casa (oppure premi **Salta**). Poi premi **Conferma e Importa** per salvare tutto nel registro!",
      promptEn: "**Step 4/4 — Homework JSON:** final step! Upload or paste your homework `.json` file (or tap **Skip**), then click **Confirm & Import**!",
      schemaExample: `[
  {
    "materia": "Matematica (con informatica)",
    "titolo": "Esercizi pag. 214 n. 14-22",
    "data": "18 DIC 26",
    "dettagli": "Disequazioni logaritmiche",
    "svolto": false,
    "priorita": "Alta"
  },
  {
    "materia": "Lingua e letteratura italiana",
    "titolo": "Riassunto Canto I Gerusalemme Liberata",
    "data": "19 DIC 26",
    "svolto": true
  }
]`,
      fieldsIt: [
        ["materia", "Nome della materia (obbligatorio)"],
        ["titolo", "Descrizione del compito (obbligatorio)"],
        ["data", "Data consegna, es. \"18 DIC 26\" o \"2026-12-18\""],
        ["dettagli", "Note aggiuntive opzionali"],
        ["svolto / priorita", "Opzionali (svolto: true/false, priorita: \"Bassa\"/\"Media\"/\"Alta\")"]
      ]
    }
  ];

  function esc(str) {
    return window.MyStudyViews.esc(str);
  }

  function isIt() {
    return (window.MyStudyStore && window.MyStudyStore.state.settings.language) === "it";
  }

  function formatBotText(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>")
      .replace(/\n/g, "<br>");
  }

  /* ==================== FLEXIBLE ITALIAN DATE & JSON PARSERS ==================== */
  function parseFlexibleDate(raw, fallbackIso) {
    const str = String(raw || "").trim();
    if (!str) return fallbackIso || window.MyStudyStore.offsetDate(0);
    const yearNow = new Date().getFullYear();

    // 1. ISO YYYY-MM-DD
    const isoM = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoM) {
      return `${isoM[1]}-${String(isoM[2]).padStart(2, "0")}-${String(isoM[3]).padStart(2, "0")}`;
    }

    // 2. DD MMM YY / DD MMM YYYY (e.g. "09 DIC 26", "23 OTT 26", "11 SET 2026")
    const wordM = str.match(/^(\d{1,2})\s+([a-zA-Zàèéìòù]{3,12})(?:\s+(\d{2,4}))?$/i);
    if (wordM) {
      const dd = Number(wordM[1]);
      const mm = MONTHS_MAP[wordM[2].toLowerCase()];
      if (mm && dd >= 1 && dd <= 31) {
        let yy = wordM[3] ? Number(wordM[3]) : yearNow;
        if (yy < 100) yy += 2000;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    // 3. DD/MM/YYYY or DD/MM/YY or DD/MM
    const slashM = str.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);
    if (slashM) {
      const dd = Number(slashM[1]);
      const mm = Number(slashM[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        let yy = slashM[3] ? Number(slashM[3]) : yearNow;
        if (yy < 100) yy += 2000;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    return fallbackIso || window.MyStudyStore.offsetDate(0);
  }

  function extractJsonArray(rawText, wrapperKeys) {
    // Strip markdown ```json ... ``` fences if user copied straight from an AI response!
    let cleaned = String(rawText || "").trim();
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === "object") {
      for (const k of wrapperKeys) {
        if (Array.isArray(parsed[k])) return parsed[k];
      }
    }
    throw new Error("Il JSON deve essere una lista (array `[ ... ]`) di elementi.");
  }

  function normalizeGradeType(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("oral") || s.includes("interrog")) return "oral";
    if (s.includes("prat") || s.includes("lab") || s.includes("graf")) return "practical";
    return "written";
  }

  function normalizePriority(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("alt") || s.includes("high") || s.includes("urg")) return "high";
    if (s.includes("bass") || s.includes("low")) return "low";
    return "medium";
  }

  function normalizeAbsenceType(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("parz") || s === "ap" || s.includes("partial")) return "partialAbsence";
    if (s.includes("uscit") || s.includes("early") || s === "u") return "earlyExit";
    if (s.includes("ritard") || s.includes("delay") || s.includes("late") || s === "r") return "delay";
    return "absence";
  }

  function parseStepJson(stepId, rawText) {
    const store = window.MyStudyStore;

    if (stepId === "grades") {
      const arr = extractJsonArray(rawText, ["voti", "grades", "valutazioni", "data", "items"]);
      const items = [];
      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const subject = String(row.materia || row.subject || row.disciplina || "").trim();
        const rawVal = row.voto ?? row.value ?? row.valore ?? row.grade;
        const rawOrig = row.voto_originale ?? row.display ?? row.voto_testo ?? "";
        let value = typeof rawVal === "number" ? rawVal : parseFloat(String(rawVal ?? "").replace(",", "."));
        let display = String(rawOrig || "").trim();

        if (isNaN(value)) {
          const parsed = store.parseGradeInput(display || rawVal);
          if (!parsed) continue;
          value = parsed.value;
          if (!display) display = parsed.display;
        } else if (!display) {
          const parsed = store.parseGradeInput(value);
          display = parsed ? parsed.display : String(value);
        }

        const faMedia = row.fa_media !== undefined
          ? Boolean(row.fa_media)
          : (row.countsInAvg !== undefined ? Boolean(row.countsInAvg) : !Boolean(row.non_fa_media));

        items.push({
          subject: subject || "Generale",
          value: Math.min(10, Math.max(1, value)),
          display,
          type: normalizeGradeType(row.tipologia || row.tipo || row.type),
          term: Number(row.periodo || row.quadrimestre || row.term) === 2 ? 2 : 1,
          date: parseFlexibleDate(row.data || row.date, store.offsetDate(0)),
          description: String(row.descrizione || row.argomento || row.nota || row.description || "").trim(),
          countsInAvg: faMedia
        });
      }
      if (!items.length) throw new Error("Nessun voto valido trovato nel JSON. Verifica i campi \"materia\" e \"voto\".");
      return items;
    }

    if (stepId === "absences") {
      const arr = extractJsonArray(rawText, ["assenze", "absences", "eventi", "presenze", "data", "items"]);
      const items = [];
      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const stato = String(row.stato || row.status || "").toLowerCase();
        let justified = false;
        if (typeof row.giustificata === "boolean") justified = row.giustificata;
        else if (typeof row.justified === "boolean") justified = row.justified;
        else if (stato) justified = stato.includes("giustificat") && !stato.includes("da giust") && !stato.includes("non giust");

        items.push({
          type: normalizeAbsenceType(row.tipo || row.tipologia || row.type || row.evento),
          date: parseFlexibleDate(row.data || row.date, store.offsetDate(0)),
          time: String(row.orario || row.ora || row.time || "").trim(),
          reason: String(row.motivo || row.motivazione || row.reason || row.descrizione || "").trim(),
          justified
        });
      }
      if (!items.length) throw new Error("Nessuna assenza o ritardo valido trovato nel JSON. Verifica il campo \"tipo\" e \"data\".");
      return items;
    }

    if (stepId === "reminders") {
      const arr = extractJsonArray(rawText, ["promemoria", "reminders", "avvisi", "verifiche", "data", "items"]);
      const items = [];
      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const title = String(row.titolo || row.title || row.testo || row.promemoria || row.descrizione || "").trim();
        if (!title) continue;
        const tipoStr = String(row.tipo || row.categoria || row.kind || "").toLowerCase();
        const kind = (tipoStr.includes("verif") || tipoStr.includes("exam") || tipoStr.includes("test") || tipoStr.includes("interrog")) ? "exam" : "reminder";
        items.push({
          subject: String(row.materia || row.subject || "Generale").trim(),
          kind,
          title,
          details: String(row.dettagli || row.descrizione || row.note || row.details || "").trim(),
          dueDate: parseFlexibleDate(row.data || row.scadenza || row.dueDate || row.date, store.offsetDate(1)),
          priority: normalizePriority(row.priorita || row.priority),
          done: Boolean(row.svolto || row.completato || row.done)
        });
      }
      if (!items.length) throw new Error("Nessun promemoria valido trovato nel JSON. Verifica il campo \"titolo\".");
      return items;
    }

    if (stepId === "homework") {
      const arr = extractJsonArray(rawText, ["compiti", "homework", "agenda", "tasks", "data", "items"]);
      const items = [];
      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const title = String(row.titolo || row.title || row.compito || row.descrizione || row.esercizi || "").trim();
        if (!title) continue;
        const tipoStr = String(row.tipo || row.kind || "").toLowerCase();
        const kind = (tipoStr.includes("prog") || tipoStr.includes("project")) ? "project" : "homework";
        items.push({
          subject: String(row.materia || row.subject || "Generale").trim(),
          kind,
          title,
          details: String(row.dettagli || row.note || row.details || "").trim(),
          dueDate: parseFlexibleDate(row.data || row.scadenza || row.consegna || row.dueDate || row.date, store.offsetDate(1)),
          priority: normalizePriority(row.priorita || row.priority),
          done: Boolean(row.svolto || row.completato || row.done)
        });
      }
      if (!items.length) throw new Error("Nessun compito valido trovato nel JSON. Verifica il campo \"titolo\" e \"materia\".");
      return items;
    }

    return [];
  }

  /* ==================== WIZARD STATE & RENDERING ==================== */
  let session = null;

  function createFreshSession() {
    return {
      stepIndex: 0,
      showHelp: false,
      helpTab: "grades",
      showConfirm: false,
      errorMsg: "",
      pasteText: "",
      // null = not loaded / skipped; Array = loaded JSON items ready to replace that section
      loaded: {
        grades: null,
        absences: null,
        reminders: null,
        homework: null
      },
      skipped: {
        grades: false,
        absences: false,
        reminders: false,
        homework: false
      },
      messages: [
        {
          id: "m_0",
          role: "bot",
          text: isIt() ? STEPS[0].promptIt : STEPS[0].promptEn
        }
      ]
    };
  }

  function countLoadedSections() {
    return Object.values(session.loaded).filter(v => Array.isArray(v)).length;
  }

  function totalLoadedItems() {
    return Object.values(session.loaded).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
  }

  function renderHelpView() {
    const it = isIt();
    const activeStep = STEPS.find(s => s.id === session.helpTab) || STEPS[0];
    const aiPrompt = `Converti questo screenshot del mio registro scolastico in un array JSON valido (solo JSON puro senza testo extra) usando ESATTAMENTE questa struttura:\n\n${activeStep.schemaExample}`;

    return `
      <div class="json-help-box">
        <div class="json-help-top">
          <div>
            <h3 style="font-size:1rem;font-weight:800;">${it ? "Guida Struttura File JSON per Myke" : "JSON Structure Guide for Myke"}</h3>
            <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">
              ${it ? "Seleziona una sezione per vedere la struttura esatta del file JSON da caricare." : "Pick a section to view the exact JSON schema Myke expects."}
            </p>
          </div>
          <button class="btn btn-sm btn-secondary" type="button" id="json-close-help">&larr; ${it ? "Torna all'importazione" : "Back to import"}</button>
        </div>

        <div class="scan-stepper" style="margin:12px 0;">
          ${STEPS.map(s => `
            <button type="button" class="scan-step-pill ${session.helpTab === s.id ? "active" : ""}" data-help-tab="${s.id}">
              ${esc(it ? s.labelIt : s.labelEn)}
            </button>
          `).join("")}
        </div>

        <div class="json-schema-fields">
          ${activeStep.fieldsIt.map(([k, desc]) => `
            <div class="schema-field-row">
              <code>"${esc(k)}"</code>
              <span>${esc(desc)}</span>
            </div>
          `).join("")}
        </div>

        <div class="json-code-header">
          <strong>${it ? "Esempio JSON pronto:" : "JSON Example:"}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-secondary" type="button" data-copy-text="schema">${it ? "Copia esempio JSON" : "Copy JSON example"}</button>
            <button class="btn btn-sm btn-primary" type="button" data-copy-text="prompt">${it ? "Copia prompt per generarlo da screen" : "Copy AI prompt"}</button>
          </div>
        </div>
        <pre class="json-code-block" id="json-help-example-code">${esc(activeStep.schemaExample)}</pre>
        <textarea id="json-help-prompt-hidden" style="display:none;">${esc(aiPrompt)}</textarea>
      </div>
    `;
  }

  function renderConfirmView() {
    const it = isIt();
    const ld = session.loaded;
    const summaryRows = [
      { key: "grades", label: it ? "Voti" : "Grades", arr: ld.grades },
      { key: "absences", label: it ? "Assenze e Ritardi" : "Absences & Delays", arr: ld.absences },
      { key: "reminders", label: it ? "Promemoria" : "Reminders", arr: ld.reminders },
      { key: "homework", label: it ? "Compiti" : "Homework", arr: ld.homework }
    ];

    return `
      <div class="scan-confirm-box">
        <div class="scan-confirm-icon" aria-hidden="true">!</div>
        <h3 class="scan-confirm-title">${esc(t("scanConfirmTitle"))}</h3>
        <p class="scan-confirm-warning" id="scan-confirm-warning-text">
          Procedendo, tutti i dati attuali verranno eliminati e sostituiti da quelli della scansione. Sei sicuro di voler continuare?
        </p>
        <div class="scan-confirm-summary" style="grid-template-columns:repeat(4,1fr);">
          ${summaryRows.map(r => `
            <div class="mini-stat">
              <div class="mini-stat-val" style="color:${Array.isArray(r.arr) ? "var(--primary)" : "var(--text-muted)"}">
                ${Array.isArray(r.arr) ? r.arr.length : (it ? "Saltato" : "Skipped")}
              </div>
              <div class="mini-stat-lbl">${esc(r.label)}</div>
            </div>
          `).join("")}
        </div>
        <p style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:16px;">
          ${it ? "Le sezioni marcate come \"Saltato\" non verranno modificate." : "Sections marked \"Skipped\" will remain untouched."}
        </p>
        <div class="scan-confirm-actions">
          <button class="btn btn-secondary" type="button" id="scan-confirm-cancel">${esc(t("cancel"))}</button>
          <button class="btn btn-primary" type="button" id="scan-confirm-proceed">${esc(t("scanConfirmYes"))}</button>
        </div>
      </div>
    `;
  }

  function renderPreviewChips(stepId, items) {
    if (!Array.isArray(items) || !items.length) return "";
    const preview = items.slice(0, 6);
    const chips = preview.map(item => {
      if (stepId === "grades") {
        return `<span class="scan-chip pass"><strong>${esc(item.display)}</strong> ${esc(item.subject)} <small>(${esc(item.date)})</small></span>`;
      }
      if (stepId === "absences") {
        return `<span class="scan-chip warn"><strong>${esc(t(item.type))}</strong> ${esc(item.date)}${item.time ? ` ${esc(item.time)}` : ""}</span>`;
      }
      if (stepId === "reminders") {
        return `<span class="scan-chip purple"><strong>${esc(t(item.kind))}</strong> ${esc(item.title.slice(0, 32))}</span>`;
      }
      return `<span class="scan-chip neutral"><strong>${esc(item.subject)}</strong>: ${esc(item.title.slice(0, 30))}</span>`;
    }).join("");
    const extra = items.length > 6 ? `<span class="scan-chip neutral">+${items.length - 6} altri</span>` : "";
    return `<div class="scan-chips-wrap" style="margin-top:6px;">${chips}${extra}</div>`;
  }

  function renderUI() {
    const modalBody = document.getElementById("modal-body");
    if (!modalBody || !session) return;

    if (session.showHelp) {
      modalBody.innerHTML = renderHelpView();
      return;
    }
    if (session.showConfirm) {
      modalBody.innerHTML = renderConfirmView();
      return;
    }

    const it = isIt();
    const step = STEPS[session.stepIndex];
    const currentLoaded = session.loaded[step.id];
    const totalItems = totalLoadedItems();
    const isLast = session.stepIndex === STEPS.length - 1;

    const stepperHtml = STEPS.map((st, idx) => {
      const hasData = Array.isArray(session.loaded[st.id]);
      const isSkipped = session.skipped[st.id] && !hasData;
      const cls = idx === session.stepIndex ? "active" : hasData ? "done" : "";
      const suffix = hasData ? ` (${session.loaded[st.id].length})` : isSkipped ? " · —" : "";
      return `
        <button type="button" class="scan-step-pill ${cls}" data-scan-step="${idx}">
          <span>${esc(it ? st.labelIt : st.labelEn)}${suffix}</span>
        </button>
      `;
    }).join("");

    const msgsHtml = session.messages.map(m => {
      if (m.role === "user") {
        return `<div class="chat-msg user"><div class="chat-bubble user">${esc(m.text)}</div></div>`;
      }
      return `
        <div class="chat-msg bot">
          <div class="chat-avatar myke-avatar">M</div>
          <div class="chat-bubble bot">
            <div class="chat-sender-name">Myke</div>
            <div>${formatBotText(m.text)}</div>
            ${m.previewStep && Array.isArray(m.previewItems) ? renderPreviewChips(m.previewStep, m.previewItems) : ""}
          </div>
        </div>
      `;
    }).join("");

    modalBody.innerHTML = `
      <div class="scan-chat-shell">
        <div class="json-top-row">
          <div class="scan-stepper" style="flex:1;padding-bottom:0;">${stepperHtml}</div>
          <button class="btn btn-sm btn-secondary json-help-btn" type="button" id="json-open-help" title="${it ? "Vedi struttura JSON richiesta" : "View required JSON schema"}">
            ? ${it ? "Aiuto" : "Help"}
          </button>
        </div>

        <div class="scan-chat-feed" id="scan-chat-feed">${msgsHtml}</div>

        ${session.errorMsg ? `<div class="auth-error" style="margin:0;">${esc(session.errorMsg)}</div>` : ""}

        <div class="json-upload-panel">
          <div class="json-upload-actions">
            <label class="btn btn-primary scan-upload-btn" style="flex:1;">
              ${Icons.fileJson}
              <span>${it ? `Carica file JSON (${step.labelIt.replace(/^\d+\.\s*/, "")})` : `Upload JSON (${step.labelEn.replace(/^\d+\.\s*/, "")})`}</span>
              <input type="file" id="json-file-input" accept=".json,application/json,text/plain" style="display:none;" />
            </label>
            ${Array.isArray(currentLoaded) ? `
              <button class="btn btn-danger btn-sm" type="button" id="json-clear-step">${it ? "Rimuovi file" : "Clear"}</button>
            ` : ""}
          </div>

          <form id="json-paste-form" class="json-paste-form">
            <textarea class="form-textarea" id="json-paste-input" name="jsonRaw" style="min-height:76px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.78rem;" placeholder="${it ? `Oppure incolla qui il JSON di ${step.labelIt.replace(/^\d+\.\s*/, "")} e premi Leggi JSON...` : `Or paste ${step.labelEn} JSON here and click Parse JSON...`}">${esc(session.pasteText)}</textarea>
            <div class="scan-nav-row" style="border-top:none;padding-top:6px;">
              <button class="btn btn-sm btn-secondary" type="submit">${it ? "Leggi JSON incollato" : "Parse pasted JSON"}</button>
              <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
                <button class="btn btn-sm btn-secondary" type="button" id="scan-skip-step">
                  ${it ? "Salta" : "Skip"}${!isLast ? " &rarr;" : ""}
                </button>
                ${Array.isArray(currentLoaded) && !isLast ? `
                  <button class="btn btn-sm btn-primary" type="button" id="scan-next-step">
                    ${it ? "Avanti" : "Next"} &rarr;
                  </button>
                ` : ""}
                <button class="btn btn-sm btn-primary" type="button" id="scan-open-confirm" ${totalItems === 0 ? "disabled" : ""}>
                  ${it ? "Conferma e Importa" : "Confirm & Import"} (${totalItems})
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    const feed = document.getElementById("scan-chat-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  function goToStep(index, announce = true) {
    if (!session) return;
    session.stepIndex = Math.max(0, Math.min(STEPS.length - 1, index));
    session.errorMsg = "";
    session.pasteText = "";
    if (announce) {
      const st = STEPS[session.stepIndex];
      session.messages.push({
        id: window.MyStudyStore.uid("m"),
        role: "bot",
        text: isIt() ? st.promptIt : st.promptEn
      });
    }
    renderUI();
  }

  function processJsonInput(rawText, sourceLabel) {
    const step = STEPS[session.stepIndex];
    const it = isIt();
    session.errorMsg = "";

    try {
      const items = parseStepJson(step.id, rawText);
      session.loaded[step.id] = items;
      session.skipped[step.id] = false;
      session.pasteText = "";

      session.messages.push({
        id: window.MyStudyStore.uid("m"),
        role: "user",
        text: sourceLabel || (it ? `JSON ${step.labelIt} inviato` : `${step.labelEn} JSON submitted`)
      });

      let detailMsg = "";
      if (step.id === "grades") {
        const subCount = new Set(items.map(x => x.subject.toLowerCase())).size;
        const valid = items.filter(x => x.countsInAvg);
        const avg = valid.length ? (valid.reduce((s, x) => s + x.value, 0) / valid.length).toFixed(2) : "—";
        detailMsg = it
          ? `Ottimo! Ho letto **${items.length} voti** in **${subCount} materie** (media stimata: **${avg}**). Premi **Avanti →** per il passo successivo oppure **Conferma e Importa**.`
          : `Awesome! Loaded **${items.length} grades** across **${subCount} subjects** (estimated avg: **${avg}**). Tap **Next →** or **Confirm & Import**.`;
      } else {
        detailMsg = it
          ? `Perfetto! Ho letto **${items.length} elementi** per **${step.labelIt.replace(/^\d+\.\s*/, "")}**. ${session.stepIndex < STEPS.length - 1 ? "Premi **Avanti →** oppure **Conferma e Importa**." : "Premi **Conferma e Importa** per salvare nel registro!"}`
          : `Great! Loaded **${items.length} items** for **${step.labelEn}**.`;
      }

      session.messages.push({
        id: window.MyStudyStore.uid("m"),
        role: "bot",
        text: detailMsg,
        previewStep: step.id,
        previewItems: items
      });

      renderUI();
    } catch (err) {
      session.errorMsg = err && err.message ? err.message : "File JSON non valido. Clicca \"? Aiuto\" per vedere la struttura corretta.";
      renderUI();
    }
  }

  window.MyStudyScan = {
    parseStepJson,
    parseFlexibleDate,

    open() {
      session = createFreshSession();
      const overlay = document.getElementById("modal-overlay");
      const dialog = document.getElementById("modal-dialog");
      document.getElementById("modal-title").textContent = t("scanModalTitle");
      document.getElementById("modal-badge-icon").innerHTML = Icons.fileJson;
      dialog.classList.add("scan-dialog");
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      renderUI();
    },

    cleanup() {
      const dialog = document.getElementById("modal-dialog");
      if (dialog) dialog.classList.remove("scan-dialog");
      session = null;
    },

    handleClick(e) {
      if (!session) return false;

      if (e.target.closest("#json-open-help")) {
        session.helpTab = STEPS[session.stepIndex].id;
        session.showHelp = true;
        renderUI();
        return true;
      }

      if (e.target.closest("#json-close-help")) {
        session.showHelp = false;
        renderUI();
        return true;
      }

      const helpTabBtn = e.target.closest("[data-help-tab]");
      if (helpTabBtn) {
        session.helpTab = helpTabBtn.dataset.helpTab;
        renderUI();
        return true;
      }

      const copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        const mode = copyBtn.dataset.copyText;
        const text = mode === "prompt"
          ? (document.getElementById("json-help-prompt-hidden")?.value || "")
          : (document.getElementById("json-help-example-code")?.textContent || "");
        if (navigator.clipboard && text) {
          navigator.clipboard.writeText(text).then(() => {
            window.MyStudyApp.toast(isIt() ? "Copiato negli appunti!" : "Copied to clipboard!");
          }).catch(() => {});
        }
        return true;
      }

      const stepBtn = e.target.closest("[data-scan-step]");
      if (stepBtn) {
        const idx = Number(stepBtn.dataset.scanStep);
        if (idx !== session.stepIndex) goToStep(idx, true);
        return true;
      }

      if (e.target.closest("#json-clear-step")) {
        const step = STEPS[session.stepIndex];
        session.loaded[step.id] = null;
        renderUI();
        return true;
      }

      if (e.target.closest("#scan-skip-step")) {
        const step = STEPS[session.stepIndex];
        if (!Array.isArray(session.loaded[step.id])) {
          session.skipped[step.id] = true;
        }
        session.messages.push({
          id: window.MyStudyStore.uid("m"),
          role: "user",
          text: isIt() ? `Salta ${step.labelIt}` : `Skip ${step.labelEn}`
        });
        if (session.stepIndex < STEPS.length - 1) {
          goToStep(session.stepIndex + 1, true);
        } else {
          if (totalLoadedItems() > 0) {
            session.showConfirm = true;
            renderUI();
          } else {
            session.messages.push({
              id: window.MyStudyStore.uid("m"),
              role: "bot",
              text: isIt()
                ? "Hai saltato tutti i passaggi! Carica almeno un file JSON cliccando su uno dei 4 step in alto oppure chiudi la finestra."
                : "You skipped all steps! Upload at least one JSON file by picking a step above, or close the window."
            });
            renderUI();
          }
        }
        return true;
      }

      if (e.target.closest("#scan-next-step")) {
        goToStep(session.stepIndex + 1, true);
        return true;
      }

      if (e.target.closest("#scan-open-confirm")) {
        if (countLoadedSections() > 0) {
          session.showConfirm = true;
          renderUI();
        }
        return true;
      }

      if (e.target.closest("#scan-confirm-cancel")) {
        session.showConfirm = false;
        renderUI();
        return true;
      }

      if (e.target.closest("#scan-confirm-proceed")) {
        window.MyStudyStore.importFromJsonSteps(session.loaded);
        window.MyStudyModals.close();
        window.MyStudyApp.toast(t("scanImportedToast"));
        return true;
      }

      return false;
    },

    handleChange(e) {
      if (!session) return false;
      if (e.target.id === "json-file-input" && e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = () => {
          processJsonInput(String(reader.result || ""), file.name);
        };
        reader.onerror = () => {
          session.errorMsg = "Impossibile leggere il file selezionato.";
          renderUI();
        };
        reader.readAsText(file, "utf-8");
        e.target.value = "";
        return true;
      }
      return false;
    },

    handleSubmit(e) {
      if (!session) return false;
      if (e.target.id === "json-paste-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const raw = String(fd.get("jsonRaw") || "").trim();
        if (!raw) {
          session.errorMsg = isIt() ? "Incolla un JSON valido oppure carica un file .json." : "Paste valid JSON or upload a .json file.";
          renderUI();
          return true;
        }
        session.pasteText = raw;
        processJsonInput(raw, isIt() ? "JSON incollato manualmente" : "Pasted JSON");
        return true;
      }
      return false;
    }
  };
})();
