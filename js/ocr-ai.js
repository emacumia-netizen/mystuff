/* Myke — Data Collection AI Assistant ("Scatta foto")
   Step-by-step screenshot OCR (free Tesseract.js) + always-on natural chat input + mandatory confirmation */
(function () {
  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  const KNOWN_SUBJECTS = [
    "Matematica", "Mathematics", "Mate",
    "Italiano", "Letteratura Italiana", "Italian Literature",
    "Inglese", "Lingua Inglese", "English",
    "Fisica", "Physics",
    "Storia", "History",
    "Filosofia", "Philosophy",
    "Scienze", "Scienze Naturali", "Natural Sciences",
    "Informatica", "Computer Science", "Info",
    "Latino", "Greco",
    "Arte", "Storia dell'Arte", "Disegno e Storia dell'Arte", "Disegno",
    "Educazione Fisica", "Scienze Motorie", "Motoria",
    "Religione", "Chimica", "Biologia", "Geografia",
    "Diritto", "Economia", "Economia Aziendale",
    "Francese", "Spagnolo", "Tedesco",
    "Musica", "Tecnologia", "Educazione Civica",
    "Sistemi e Reti", "TPSIT", "Telecomunicazioni", "Elettrotecnica", "Meccanica"
  ];

  const SUBJECT_ALIASES = {
    mate: "Matematica",
    info: "Informatica",
    motoria: "Educazione Fisica"
  };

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

  const WEEKDAYS_IT = {
    domenica: 0, sunday: 0,
    lunedì: 1, lunedi: 1, monday: 1,
    martedì: 2, martedi: 2, tuesday: 2,
    mercoledì: 3, mercoledi: 3, wednesday: 3,
    giovedì: 4, giovedi: 4, thursday: 4,
    venerdì: 5, venerdi: 5, friday: 5,
    sabato: 6, saturday: 6
  };

  const STEPS = [
    {
      id: "grades",
      labelIt: "1. Voti e Medie",
      labelEn: "1. Grades & Averages",
      promptIt: "Ciao! Sono **Myke**, il tuo assistente per importare i dati nel registro.\n\n**Passo 1/4 — Voti e Medie:** mandami uno **screenshot** (o scatta una foto) della schermata voti. Se qualcosa non si legge bene, **scrivimelo direttamente qui in chat** (es. *\"Matematica 8+ scritto ieri, Fisica 6 e mezzo orale, media storia 7.5\"*) e lo capisco subito!",
      promptEn: "Hi! I'm **Myke**, your assistant for importing school register data.\n\n**Step 1/4 — Grades & Averages:** send me a **screenshot** or photo of your grades. If anything is unclear, just **type it directly in chat** (e.g. *\"Math 8+ written yesterday, Physics 6.5 oral\"*) and I'll add it right away!"
    },
    {
      id: "absences",
      labelIt: "2. Assenze e Ritardi",
      labelEn: "2. Absences & Delays",
      promptIt: "**Passo 2/4 — Assenze, Ritardi, Uscite e Assenze Parziali:** inviami lo screen del libretto presenze oppure scrivimi in chat (es. *\"Ritardo alle 8:20 il 10/12 da giustificare bus, assenza parziale ieri alle 11:00 visita\"*). Se non ne hai, premi **Avanti**.",
      promptEn: "**Step 2/4 — Absences, Delays, Early Exits & Partial Absences:** upload your attendance screenshot or type them here in chat (e.g. *\"Late arrival 08:20 on 10/12 unjustified bus\"*). Tap **Next** to skip."
    },
    {
      id: "agenda",
      labelIt: "3. Compiti e Verifiche",
      labelEn: "3. Homework & Exams",
      promptIt: "**Passo 3/4 — Compiti e Verifiche:** manda lo screen della tua Agenda o scrivimi direttamente in chat (es. *\"Domani verifica di storia sulla rivoluzione francese, venerdì compiti di matematica pag 214\"*). Se vuoi saltare, premi **Avanti**.",
      promptEn: "**Step 3/4 — Homework & Exams:** send your Agenda screenshot or type directly in chat (e.g. *\"Tomorrow history exam French Revolution, Friday math homework p. 214\"*). Tap **Next** to skip."
    },
    {
      id: "notes",
      labelIt: "4. Note e Meriti",
      labelEn: "4. Notes & Merits",
      promptIt: "**Passo 4/4 — Note, Annotazioni e Meriti:** carica lo screen delle note o scrivimele qui in chat (es. *\"Nota di merito Prof. Conti per ottimo lavoro\"*). Quando hai finito, premi **Riepilogo e Importa**!",
      promptEn: "**Step 4/4 — Notes, Annotations & Merits:** upload your notes screenshot or type them in chat. When ready, tap **Review & Import**!"
    }
  ];

  function esc(str) {
    return window.MyStudyViews.esc(str);
  }

  function isItalian() {
    return (window.MyStudyStore && window.MyStudyStore.state.settings.language) === "it";
  }

  function todayIso() {
    return window.MyStudyStore.offsetDate(0);
  }

  function nextWeekdayIso(targetDow) {
    const now = new Date();
    let diff = (targetDow - now.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    return window.MyStudyStore.offsetDate(diff);
  }

  /* ==================== 1. FREE OCR ENGINE (Tesseract.js) ==================== */
  let tesseractLoadPromise = null;

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = TESSERACT_CDN;
      script.async = true;
      script.onload = () => {
        if (window.Tesseract) resolve(window.Tesseract);
        else reject(new Error("OCR non inizializzato."));
      };
      script.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error("Non riesco a scaricare il motore OCR offline. Nessun problema: scrivimi i dati direttamente qui sotto in chat e li capisco subito!"));
      };
      document.head.appendChild(script);
    });
    return tesseractLoadPromise;
  }

  function preprocessImageFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 2000;
          const minDim = 1000;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const largest = Math.max(w, h);
          if (largest > maxDim) {
            const scale = maxDim / largest;
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          } else if (largest < minDim && largest > 0) {
            const scale = Math.min(2.2, minDim / largest);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);

          // Adaptive grayscale + contrast (handles both light and dark screenshots!)
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          let sumLum = 0;
          const step = Math.max(4, Math.floor(d.length / 40000) * 4);
          let samples = 0;
          for (let i = 0; i < d.length; i += step) {
            sumLum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            samples++;
          }
          const isDarkScreenshot = samples > 0 && (sumLum / samples) < 115;

          const contrast = 1.3;
          for (let i = 0; i < d.length; i += 4) {
            let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (isDarkScreenshot) lum = 255 - lum; // Invert dark-mode screenshots to black text on white!
            const adj = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
            d[i] = d[i + 1] = d[i + 2] = adj;
          }
          ctx.putImageData(imgData, 0, 0);

          resolve({ previewUrl: url, processedUrl: canvas.toDataURL("image/png") });
        } catch {
          resolve({ previewUrl: url, processedUrl: url });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Impossibile leggere questa immagine."));
      };
      img.src = url;
    });
  }

  async function runFreeOcr(imageDataUrl, onProgress) {
    const Tesseract = await loadTesseract();
    const result = await Tesseract.recognize(imageDataUrl, "ita+eng", {
      logger: m => {
        if (onProgress && m && typeof m.progress === "number") {
          onProgress(Math.round(m.progress * 100), m.status || "recognizing");
        }
      }
    });
    return (result && result.data && result.data.text) ? result.data.text : "";
  }

  /* ==================== 2. NATURAL LANGUAGE + MULTI-LINE OCR PARSER ==================== */
  function normalizeSpokenItalian(text) {
    return String(text || "")
      .replace(/\b(10|[1-9])\s+e\s+mezzo\b/gi, "$1½")
      .replace(/\b(10|[1-9])\s+mezzo\b/gi, "$1½")
      .replace(/\b(10|[1-9])\s+pi[uù]\b/gi, "$1+")
      .replace(/\b(10|[1-9])\s+meno\b/gi, "$1-")
      .replace(/\balle\s+(\d{1,2})\s+e\s+mezza\b/gi, "alle $1:30")
      .replace(/\balle\s+(\d{1,2})(?!\s*[:.]\d)\b/gi, "alle $1:00")
      .replace(/\bdieci\b/gi, "10")
      .replace(/\bnove\b/gi, "9")
      .replace(/\botto\b/gi, "8")
      .replace(/\bsette\b/gi, "7")
      .replace(/\bsei\b/gi, "6")
      .replace(/\bcinque\b/gi, "5")
      .replace(/\bquattro\b/gi, "4");
  }

  function extractDateFromLine(line, fallbackIso) {
    const lower = line.toLowerCase();
    const yearNow = new Date().getFullYear();

    // Relative dates in natural chat
    if (/\b(dopodomani)\b/i.test(lower)) return window.MyStudyStore.offsetDate(2);
    if (/\b(domani|tomorrow)\b/i.test(lower)) return window.MyStudyStore.offsetDate(1);
    if (/\b(ieri|yesterday)\b/i.test(lower)) return window.MyStudyStore.offsetDate(-1);
    if (/\b(oggi|today)\b/i.test(lower)) return window.MyStudyStore.offsetDate(0);

    // YYYY-MM-DD
    const isoM = line.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (isoM) {
      return `${isoM[1]}-${String(isoM[2]).padStart(2, "0")}-${String(isoM[3]).padStart(2, "0")}`;
    }

    // DD/MM/YYYY or DD/MM/YY or DD/MM
    for (const m of line.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)) {
      const dd = Number(m[1]);
      const mm = Number(m[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        let yy = m[3] ? Number(m[3]) : yearNow;
        if (yy < 100) yy += 2000;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    // DD-MM-YYYY or DD.MM.YYYY
    for (const m of line.matchAll(/\b(\d{1,2})[.-](\d{1,2})[.-](\d{2,4})\b/g)) {
      const dd = Number(m[1]);
      const mm = Number(m[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        let yy = Number(m[3]);
        if (yy < 100) yy += 2000;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    // DD mese (e.g. "14 dic", "5 novembre 2026")
    const wordM = line.match(/\b(\d{1,2})\s+([a-zA-Zàèéìòù]{3,10})(?:\s+(20\d{2}))?\b/i);
    if (wordM) {
      const dd = Number(wordM[1]);
      const mm = MONTHS_MAP[wordM[2].toLowerCase()];
      if (mm && dd >= 1 && dd <= 31) {
        const yy = wordM[3] ? Number(wordM[3]) : yearNow;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    // Weekday name (e.g. "venerdì", "lunedì")
    for (const [wName, dow] of Object.entries(WEEKDAYS_IT)) {
      const re = new RegExp(`(?:^|[^a-zàèéìòù])${wName}(?:$|[^a-zàèéìòù])`, "i");
      if (re.test(lower)) return nextWeekdayIso(dow);
    }

    return fallbackIso || todayIso();
  }

  function hasExplicitDate(line) {
    const lower = line.toLowerCase();
    if (/(?:^|[^a-zàèéìòù])(oggi|ieri|domani|dopodomani|today|yesterday|tomorrow|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?:$|[^a-zàèéìòù])/i.test(lower)) return true;
    if (/\b20\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/.test(line)) return true;
    if (/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/.test(line)) return true;
    if (/\b\d{1,2}[.-]\d{1,2}[.-]\d{2,4}\b/.test(line)) return true;
    const wm = line.match(/\b(\d{1,2})\s+([a-zA-Zàèéìòù]{3,10})\b/i);
    if (wm && MONTHS_MAP[wm[2].toLowerCase()]) return true;
    return false;
  }

  function extractTimeFromLine(line) {
    const m = line.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (!m) return "";
    return `${String(m[1]).padStart(2, "0")}:${m[2]}`;
  }

  function detectSubjectInLine(line) {
    const lower = line.toLowerCase();
    let best = null;
    for (const sub of KNOWN_SUBJECTS) {
      const escaped = sub.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(?:^|[^a-zàèéìòù])(${escaped})(?:$|[^a-zàèéìòù])`, "i");
      const m = re.exec(lower);
      if (m) {
        const pos = m.index;
        if (!best || pos < best.pos || (pos === best.pos && sub.length > best.sub.length)) {
          best = { sub, pos };
        }
      }
    }
    if (!best) return null;
    return SUBJECT_ALIASES[best.sub.toLowerCase()] || best.sub;
  }

  function stripDatesFromLine(line) {
    return line
      .replace(/\b(dopodomani|domani|ieri|oggi|tomorrow|yesterday|today)\b/gi, " ")
      .replace(/\b20\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/g, " ")
      .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, " ")
      .replace(/\b\d{1,2}[.-]\d{1,2}[.-]\d{2,4}\b/g, " ")
      .replace(/\b\d{1,2}\s+(?:gen|gennaio|feb|febbraio|mar|marzo|apr|aprile|mag|maggio|giu|giugno|lug|luglio|ago|agosto|set|sett|settembre|ott|ottobre|nov|novembre|dic|dicembre|jan|january|february|march|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|november|dec|december)\b(?:\s+20\d{2})?/gi, " ");
  }

  function extractGradeToken(textWithoutDates) {
    const cleaned = textWithoutDates
      .replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, " ")
      .replace(/\bp(?:ag)?\.?\s*\d+(?:\s*[-–]\s*\d+)?/gi, " ")
      .replace(/\b(?:es|n)\.?\s*\d+(?:\s*[-–]\s*\d+)?/gi, " ")
      .replace(/\b\d+\s*(?:ore|h|min|minuti|%)\b/gi, " ");

    const patterns = [
      /\b(10|[1-9])\s*(?:½|1\/2)(?=\s|$|[,;.)|])/,
      /\b(10|[1-9])\s*([+-])(?=\s|$|[,;.)|])/,
      /\b(10(?:[.,]0{1,2})?|[1-9][.,]\d{1,2})\b/,
      /(?:voto|preso|valutazione|media|scritto|orale|pratico|verifica|test|interrogazione)\s*[:\-]?\s*(10|[1-9])\b/i,
      /(?:^|\s|[:\-|])(10|[1-9])(?=\s|$|[,;.)|])/
    ];

    for (const pat of patterns) {
      const m = cleaned.match(pat);
      if (m) {
        let rawToken = m[0].trim();
        if (pat === patterns[0]) rawToken = `${m[1]}½`;
        else if (pat === patterns[1]) rawToken = `${m[1]}${m[2]}`;
        else if (pat === patterns[2]) rawToken = m[1].replace(",", ".");
        else if (pat === patterns[3] || pat === patterns[4]) rawToken = m[1];
        const parsed = window.MyStudyStore.parseGradeInput(rawToken);
        if (parsed && parsed.value >= 1 && parsed.value <= 10) return parsed;
      }
    }
    return null;
  }

  /* Split natural-language chat messages into clean logical clauses without breaking decimal commas like 7,5 */
  function splitIntoUnits(rawText, isNaturalChat) {
    const normalized = normalizeSpokenItalian(rawText).replace(/\r/g, "\n");
    const rawLines = normalized.split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(l => l.length >= 1);

    if (!isNaturalChat) {
      // Multi-line OCR merging: if a line is ONLY a grade (e.g. "8+" or "7½") and next/prev line has subject, keep rolling context!
      return rawLines;
    }

    // For natural chat input, also split on ";" or ", " (when NOT between digits like 7,5) or " e " before a new subject/keyword
    const units = [];
    for (const line of rawLines) {
      const bySemi = line.split(/\s*;\s*|\s*,\s+(?!\d)/);
      for (const part of bySemi) {
        // Split on " e " when followed by a subject, grade keyword, absence keyword, or homework keyword
        const subParts = part.split(/\s+e\s+(?=(?:ho\s+preso|preso|voto|media|assenza|ritardo|uscita|compit[oi]|verifica|interrogazione|progetto|nota|annotazione|domani|ieri|oggi|luned|marted|mercoled|gioved|venerd|sabato|\d+(?:[.,]\d|[+-]|½)|matematica|italiano|inglese|fisica|storia|filosofia|scienze|informatica|latino|greco|arte|chimica|biologia|diritto|economia|francese|spagnolo|tedesco|geografia|mate|info))/i);
        subParts.forEach(s => {
          const clean = s.trim();
          if (clean.length >= 2) units.push(clean);
        });
      }
    }
    return units;
  }

  function parseSchoolText(rawText, stepHint = "auto", isNaturalChat = false) {
    const out = {
      subjects: [],
      grades: [],
      averages: [],
      absences: [],
      agenda: [],
      notes: []
    };

    const lines = splitIntoUnits(rawText, isNaturalChat);
    let currentSubject = null;
    let currentDate = todayIso();
    let lastAddedGrade = null;

    const addSubject = s => {
      if (s && !out.subjects.some(x => x.toLowerCase() === s.toLowerCase())) {
        out.subjects.push(s);
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lower = line.toLowerCase();

      const detectedSub = detectSubjectInLine(line);
      if (detectedSub) {
        currentSubject = detectedSub;
        addSubject(detectedSub);
      }

      if (hasExplicitDate(line)) {
        currentDate = extractDateFromLine(line, currentDate);
      }
      const date = hasExplicitDate(line) ? extractDateFromLine(line, todayIso()) : currentDate;
      const time = extractTimeFromLine(line);
      const noDates = stripDatesFromLine(line);

      // Multi-line OCR helper: if a line is ONLY a date or type right after a grade was added, enrich that grade!
      if (!isNaturalChat && lastAddedGrade && !detectedSub && !extractGradeToken(noDates)) {
        if (hasExplicitDate(line) && line.length <= 20) {
          lastAddedGrade.date = date;
          continue;
        }
        if (/^(scritto|orale|pratico|grafico|scritto\/grafico)$/i.test(line.trim())) {
          lastAddedGrade.type = /orale/i.test(line) ? "oral" : /pratico/i.test(line) ? "practical" : "written";
          continue;
        }
      }

      // 1. Absences / Delays / Early Exits / Partial Absences
      const isPartial = /\b(assenza\s+parziale|parziale|ass\.?\s*parz\.?|ap\b)/i.test(lower);
      const isEarlyExit = /\b(uscita\s+anticipat[ae]|uscita\s+alle|uscito\s+alle|early\s+exit)\b/i.test(lower);
      const isDelay = /\b(ritardo|rit\.?\s*breve|ingresso\s+in\s+ritardo|entrata\s+posticipata|late\s+arrival)\b/i.test(lower);
      const isAbsence = /\b(assenza|assente|assenze|giorno\s+di\s+assenza|absence)\b/i.test(lower) && !/\b0\s*assenze\b/i.test(lower);

      if ((isPartial || isEarlyExit || isDelay || isAbsence) && (stepHint === "absences" || stepHint === "auto" || isNaturalChat || !/\b(voto|media|compito|nota)\b/i.test(lower))) {
        lastAddedGrade = null;
        let type = "absence";
        if (isPartial) type = "partialAbsence";
        else if (isEarlyExit) type = "earlyExit";
        else if (isDelay) type = "delay";

        const unjustifiedExplicit = /\b(da\s+giustificare|non\s+giustificat[aoe]|ingiustificat[aoe]|unjustified)\b/i.test(lower);
        const justifiedExplicit = !unjustifiedExplicit && /\b(giustificat[aoe]|approvat[aoe]|justified)\b/i.test(lower);

        let reason = noDates
          .replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, "")
          .replace(/\b(ho\s+fatto|ero|sono\s+stato|un|una|per\s+colpa\s+del|per\s+colpa\s+della|per|assenza\s+parziale|uscita\s+anticipat[ae]|ingresso\s+in\s+ritardo|entrata\s+posticipata|ritardo\s+breve|ritardo|assenza|assente|giustificat[aoe]|da\s+giustificare|non\s+giustificat[aoe]|ore|alle)\b/gi, "")
          .replace(/^[\s\-–:|•,]+|[\s\-–:|•,]+$/g, "")
          .replace(/\s+/g, " ")
          .trim();

        out.absences.push({
          id: window.MyStudyStore.uid("scan_ab"),
          type,
          date,
          time,
          reason: reason.slice(0, 120),
          justified: justifiedExplicit
        });
        continue;
      }

      // 2. Notes (Disciplinary, Merit, Annotation)
      const isDisciplinary = /\b(nota\s+disciplinare|disciplinare|richiamo|provvedimento|sanzione)\b/i.test(lower);
      const isMerit = /\b(nota\s+di\s+merito|merito|encomio|lodevole|complimenti)\b/i.test(lower);
      const isAnnotation = /\b(annotazione|nota\s+docente|nota\s+del|promemoria\s+docente)\b/i.test(lower) || (stepHint === "notes" && line.length > 12 && !detectedSub);

      if ((isDisciplinary || isMerit || isAnnotation) && (stepHint === "notes" || stepHint === "auto" || isNaturalChat || isDisciplinary || isMerit)) {
        lastAddedGrade = null;
        const category = isDisciplinary ? "disciplinary" : isMerit ? "merit" : "annotation";
        const profMatch = line.match(/\b(Prof\.?(?:ssa)?\s+[A-Z][a-zàèéìòù]+(?:\s+[A-Z][a-zàèéìòù]+)?)/);
        const content = noDates
          .replace(/\b(nota\s+disciplinare|nota\s+di\s+merito|annotazione|visionata|da\s+leggere|presa\s+visione)\b/gi, "")
          .replace(/^[\s\-–:|•]+|[\s\-–:|•]+$/g, "")
          .trim() || line;

        out.notes.push({
          id: window.MyStudyStore.uid("scan_n"),
          category,
          subject: detectedSub || currentSubject || "",
          author: profMatch ? profMatch[1] : "Docente",
          date,
          content,
          acknowledged: /\b(visionata|letta|acknowledged)\b/i.test(lower)
        });
        continue;
      }

      // 3. Homework / Exams / Projects
      const isExam = /\b(verifica|compito\s+in\s+classe|interrogazione|esame|test\s+di|prova\s+scritta|exam)\b/i.test(lower);
      const isProject = /\b(progetto|presentazione|relazione|elaborato|consegna|project)\b/i.test(lower);
      const isHomework = /\b(compiti|compito|esercizi|esercizio|pag\.|p\.\s*\d|studiare|leggere|ripassare|svolgere|fare\s+es|homework)\b/i.test(lower);

      if ((isExam || isProject || isHomework) && (stepHint === "agenda" || isNaturalChat || (stepHint === "auto" && !/\b(voto|preso|media)\b/i.test(lower)))) {
        lastAddedGrade = null;
        const kind = isExam ? "exam" : isProject ? "project" : "homework";
        const done = /\b(svolto|completato|fatto|done)\b/i.test(lower);
        let title = noDates.replace(/\b(ho|abbiamo|c'è|devo\s+fare)\b/gi, "");
        if (detectedSub) {
          title = title.replace(new RegExp(`\\b(?:di\\s+)?${detectedSub.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), "");
        }
        title = title.replace(/^[\s\-–:|•,]+|[\s\-–:|•,]+$/g, "").replace(/\s+/g, " ").trim() || line;
        out.agenda.push({
          id: window.MyStudyStore.uid("scan_a"),
          subject: detectedSub || currentSubject || "Generale",
          kind,
          title: title.slice(0, 120),
          details: "",
          dueDate: hasExplicitDate(line) ? date : window.MyStudyStore.offsetDate(1),
          priority: kind === "exam" ? "high" : "medium",
          done
        });
        continue;
      }

      // 4. Averages (Medie)
      const isAverageLine = /\b(media|average|avg)\b/i.test(lower) && !/\bnon\s+fa\s+media\b/i.test(lower);
      if (isAverageLine) {
        lastAddedGrade = null;
        const parsedAvg = extractGradeToken(noDates);
        if (parsedAvg) {
          const isGeneral = /\b(generale|totale|complessiva|overall)\b/i.test(lower);
          out.averages.push({
            id: window.MyStudyStore.uid("scan_avg"),
            subject: isGeneral ? "Media Generale" : (detectedSub || currentSubject || "Media Generale"),
            value: parsedAvg.value,
            display: parsedAvg.display,
            date
          });
          continue;
        }
      }

      // 5. Individual Grades (Voti singoli)
      if (stepHint === "grades" || stepHint === "auto" || isNaturalChat) {
        const parsedGrade = extractGradeToken(noDates);
        if (parsedGrade) {
          if (/^\s*[1-5][ª°]?\s*[A-Z]\b/.test(line) && !detectedSub && !/\b(voto|preso|scritto|orale|pratico)\b/i.test(lower)) {
            continue;
          }
          let type = "written";
          if (/\b(orale|interrogazione|oral)\b/i.test(lower)) type = "oral";
          else if (/\b(pratico|laboratorio|lab|grafico|practical)\b/i.test(lower)) type = "practical";

          const term = /\b(2°|2o|secondo\s+quadrimestre|2nd\s+term|pentamestre)\b/i.test(lower) ? 2 : 1;
          const countsInAvg = !/\b(non\s+fa\s+media|blu|formativ[ao]|doesn't\s+count)\b/i.test(lower);

          let desc = noDates;
          if (detectedSub) {
            desc = desc.replace(new RegExp(`\\b(?:in|di)?\\s*${detectedSub.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), "");
          }
          desc = desc
            .replace(/\b(ho\s+preso|preso|in|di|scritto|orale|pratico|grafico|voto|valutazione|non\s+fa\s+media|1°\s*quadrimestre|2°\s*quadrimestre)\b/gi, "")
            .replace(/\b(10|[1-9])\s*(?:½|1\/2|[+-]|[.,]\d{1,2})?/i, "")
            .replace(/^[\s\-–:|•+,]+|[\s\-–:|•,]+$/g, "")
            .replace(/\s+/g, " ")
            .trim();

          // If OCR put the subject on the NEXT line right after a standalone grade badge!
          let subForGrade = detectedSub || currentSubject;
          if (!subForGrade && !isNaturalChat && i + 1 < lines.length) {
            const nextSub = detectSubjectInLine(lines[i + 1]);
            if (nextSub) {
              subForGrade = nextSub;
              currentSubject = nextSub;
              addSubject(nextSub);
            }
          }

          const gObj = {
            id: window.MyStudyStore.uid("scan_g"),
            subject: subForGrade || "Generale",
            value: parsedGrade.value,
            display: parsedGrade.display,
            type,
            term,
            date,
            description: desc.slice(0, 120),
            countsInAvg
          };
          out.grades.push(gObj);
          lastAddedGrade = gObj;
        }
      }
    }

    // Fallback on step 3 (agenda): if user typed a free-form homework note without keywords
    if (stepHint === "agenda" && !out.agenda.length && lines.length) {
      lines.forEach(line => {
        if (line.length < 4) return;
        const sub = detectSubjectInLine(line) || currentSubject || "Generale";
        out.agenda.push({
          id: window.MyStudyStore.uid("scan_a"),
          subject: sub,
          kind: "homework",
          title: stripDatesFromLine(line).trim().slice(0, 120) || line.slice(0, 120),
          details: "",
          dueDate: extractDateFromLine(line, window.MyStudyStore.offsetDate(1)),
          priority: "medium",
          done: false
        });
      });
    }

    return out;
  }

  /* ==================== 3. MYKE DATA COLLECTION CHAT UI ==================== */
  let session = null;

  function createFreshSession() {
    const it = isItalian();
    return {
      stepIndex: 0,
      processing: false,
      showConfirm: false,
      messages: [
        {
          id: "msg_welcome",
          role: "bot",
          text: it ? STEPS[0].promptIt : STEPS[0].promptEn
        }
      ],
      collected: {
        subjects: [],
        grades: [],
        averages: [],
        absences: [],
        agenda: [],
        notes: []
      }
    };
  }

  function countCollected(col) {
    return col.grades.length + col.averages.length + col.absences.length + col.agenda.length + col.notes.length;
  }

  function mergeParsedIntoSession(parsed) {
    const col = session.collected;
    parsed.subjects.forEach(s => {
      if (!col.subjects.some(x => x.toLowerCase() === s.toLowerCase())) col.subjects.push(s);
    });
    col.grades.push(...parsed.grades);
    col.averages.push(...parsed.averages);
    col.absences.push(...parsed.absences);
    col.agenda.push(...parsed.agenda);
    col.notes.push(...parsed.notes);
  }

  function formatSummaryBullets(parsed) {
    const it = isItalian();
    const parts = [];
    if (parsed.grades.length) parts.push(`${parsed.grades.length} ${it ? (parsed.grades.length === 1 ? "voto" : "voti") : "grades"}`);
    if (parsed.averages.length) parts.push(`${parsed.averages.length} ${it ? (parsed.averages.length === 1 ? "media" : "medie") : "averages"}`);
    if (parsed.absences.length) parts.push(`${parsed.absences.length} ${it ? "assenze/ritardi/uscite" : "attendance events"}`);
    if (parsed.agenda.length) parts.push(`${parsed.agenda.length} ${it ? "compiti/verifiche" : "homework/exams"}`);
    if (parsed.notes.length) parts.push(`${parsed.notes.length} ${it ? "note" : "notes"}`);
    return parts;
  }

  function formatBotText(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  function renderChipsForCollected() {
    const col = session.collected;
    const chips = [];
    col.grades.forEach(g => {
      chips.push(`
        <span class="scan-chip pass">
          <strong>${esc(g.display)}</strong> ${esc(g.subject)} <small>(${esc(t(g.type))})</small>
          <button type="button" data-scan-remove="grades:${g.id}" aria-label="Remove">&times;</button>
        </span>
      `);
    });
    col.averages.forEach(a => {
      chips.push(`
        <span class="scan-chip neutral">
          <strong>Media ${esc(a.display)}</strong> ${esc(a.subject)}
          <button type="button" data-scan-remove="averages:${a.id}" aria-label="Remove">&times;</button>
        </span>
      `);
    });
    col.absences.forEach(ab => {
      chips.push(`
        <span class="scan-chip warn">
          <strong>${esc(t(ab.type))}</strong> ${esc(ab.date)}${ab.time ? ` ${esc(ab.time)}` : ""}
          <button type="button" data-scan-remove="absences:${ab.id}" aria-label="Remove">&times;</button>
        </span>
      `);
    });
    col.agenda.forEach(ag => {
      chips.push(`
        <span class="scan-chip purple">
          <strong>${esc(t(ag.kind))}</strong> ${esc(ag.subject)}: ${esc(ag.title.slice(0, 34))}
          <button type="button" data-scan-remove="agenda:${ag.id}" aria-label="Remove">&times;</button>
        </span>
      `);
    });
    col.notes.forEach(n => {
      chips.push(`
        <span class="scan-chip fail">
          <strong>${esc(t(n.category))}</strong> ${esc(n.content.slice(0, 36))}
          <button type="button" data-scan-remove="notes:${n.id}" aria-label="Remove">&times;</button>
        </span>
      `);
    });
    return chips.join("");
  }

  function renderScanUI() {
    const modalBody = document.getElementById("modal-body");
    if (!modalBody || !session) return;

    const it = isItalian();
    const total = countCollected(session.collected);

    if (session.showConfirm) {
      const col = session.collected;
      modalBody.innerHTML = `
        <div class="scan-confirm-box">
          <div class="scan-confirm-icon" aria-hidden="true">!</div>
          <h3 class="scan-confirm-title">${esc(t("scanConfirmTitle"))}</h3>
          <p class="scan-confirm-warning" id="scan-confirm-warning-text">
            Procedendo, tutti i dati attuali verranno eliminati e sostituiti da quelli della scansione. Sei sicuro di voler continuare?
          </p>
          <div class="scan-confirm-summary">
            <div class="mini-stat"><div class="mini-stat-val">${col.grades.length}</div><div class="mini-stat-lbl">${it ? "Voti singoli" : "Grades"}</div></div>
            <div class="mini-stat"><div class="mini-stat-val">${col.averages.length}</div><div class="mini-stat-lbl">${it ? "Medie" : "Averages"}</div></div>
            <div class="mini-stat"><div class="mini-stat-val">${col.absences.length}</div><div class="mini-stat-lbl">${it ? "Assenze / Ritardi" : "Attendance"}</div></div>
            <div class="mini-stat"><div class="mini-stat-val">${col.agenda.length}</div><div class="mini-stat-lbl">${it ? "Compiti / Verifiche" : "Agenda"}</div></div>
            <div class="mini-stat"><div class="mini-stat-val">${col.notes.length}</div><div class="mini-stat-lbl">${it ? "Note" : "Notes"}</div></div>
          </div>
          <div class="scan-confirm-actions">
            <button class="btn btn-secondary" type="button" id="scan-confirm-cancel">${esc(t("cancel"))}</button>
            <button class="btn btn-primary" type="button" id="scan-confirm-proceed">${esc(t("scanConfirmYes"))}</button>
          </div>
        </div>
      `;
      return;
    }

    const stepsHtml = STEPS.map((st, idx) => `
      <button type="button" class="scan-step-pill ${idx === session.stepIndex ? "active" : ""} ${idx < session.stepIndex ? "done" : ""}" data-scan-step="${idx}">
        <span>${esc(it ? st.labelIt : st.labelEn)}</span>
      </button>
    `).join("");

    const msgsHtml = session.messages.map(m => {
      if (m.role === "user") {
        return `
          <div class="chat-msg user">
            <div class="chat-bubble user">
              ${m.imageUrl ? `<img class="chat-thumb" src="${esc(m.imageUrl)}" alt="Screenshot" />` : ""}
              ${m.text ? `<div>${esc(m.text)}</div>` : ""}
            </div>
          </div>
        `;
      }
      return `
        <div class="chat-msg bot">
          <div class="chat-avatar myke-avatar" title="Myke">M</div>
          <div class="chat-bubble bot">
            <div class="chat-sender-name">Myke</div>
            <div>${formatBotText(m.text)}</div>
            ${m.progress != null ? `
              <div class="ocr-progress-wrap">
                <div class="ocr-progress-track"><div class="ocr-progress-fill" style="width:${m.progress}%"></div></div>
                <span class="ocr-progress-label">${m.progress}%</span>
              </div>
            ` : ""}
            ${m.rawText ? `
              <details class="ocr-raw-details">
                <summary>${it ? "Vedi testo letto dallo screen" : "View OCR text"}</summary>
                <pre>${esc(m.rawText)}</pre>
              </details>
            ` : ""}
          </div>
        </div>
      `;
    }).join("");

    const chipsHtml = renderChipsForCollected();

    modalBody.innerHTML = `
      <div class="scan-chat-shell">
        <div class="scan-stepper">${stepsHtml}</div>

        <div class="scan-chat-feed" id="scan-chat-feed">${msgsHtml}</div>

        ${total > 0 ? `
          <div class="scan-collected-tray">
            <div class="scan-tray-header">
              <strong>${it ? "Dati raccolti da Myke" : "Data collected by Myke"} (${total})</strong>
              <span style="font-size:0.72rem;color:var(--text-muted);">${it ? "Tocca × per rimuovere" : "Tap × to remove"}</span>
            </div>
            <div class="scan-chips-wrap">${chipsHtml}</div>
          </div>
        ` : ""}

        <div class="scan-chat-controls">
          <!-- Always-visible Messenger-style Chat Bar (Camera + Screen + Type directly to Myke) -->
          <form id="scan-chat-form" class="myke-chat-bar">
            <label class="myke-icon-btn ${session.processing ? "disabled" : ""}" title="${esc(t("scanTakeCamera"))}">
              ${Icons.camera}
              <input type="file" id="scan-camera-input" accept="image/*" capture="environment" ${session.processing ? "disabled" : ""} style="display:none;" />
            </label>
            <label class="myke-icon-btn ${session.processing ? "disabled" : ""}" title="${esc(t("scanUploadGallery"))}">
              ${Icons.image}
              <input type="file" id="scan-gallery-input" accept="image/*" ${session.processing ? "disabled" : ""} style="display:none;" />
            </label>
            <input class="myke-chat-input" name="chatMessage" id="scan-chat-input" autocomplete="off" ${session.processing ? "disabled" : ""} placeholder="${it ? "Scrivi a Myke (es. Matematica 8+ scritto ieri, Ritardo 8:20)..." : "Type to Myke (e.g. Math 8+ written yesterday, Delay 8:20)..."}" />
            <button class="btn btn-primary btn-sm myke-send-btn" type="submit" ${session.processing ? "disabled" : ""}>${it ? "Invia" : "Send"}</button>
          </form>

          <div class="scan-nav-row">
            <span style="font-size:0.74rem;color:var(--text-muted);">
              ${it ? "Carica uno screen oppure scrivi a mano qui sopra" : "Upload a screenshot or type directly above"}
            </span>
            <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
              ${session.stepIndex < STEPS.length - 1 ? `
                <button class="btn btn-sm btn-secondary" type="button" id="scan-next-step" ${session.processing ? "disabled" : ""}>
                  ${it ? "Avanti" : "Next"} &rarr;
                </button>
              ` : ""}
              <button class="btn btn-sm btn-primary" type="button" id="scan-open-confirm" ${total === 0 || session.processing ? "disabled" : ""}>
                ${esc(t("scanFinishReview"))} (${total})
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const feed = document.getElementById("scan-chat-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  function advanceToStep(index) {
    if (!session) return;
    session.stepIndex = Math.max(0, Math.min(STEPS.length - 1, index));
    const st = STEPS[session.stepIndex];
    session.messages.push({
      id: window.MyStudyStore.uid("msg"),
      role: "bot",
      text: isItalian() ? st.promptIt : st.promptEn
    });
    renderScanUI();
  }

  async function handleImageSelected(file) {
    if (!file || !session || session.processing) return;
    session.processing = true;
    const it = isItalian();
    const step = STEPS[session.stepIndex];

    const userMsgId = window.MyStudyStore.uid("msg");
    const botMsgId = window.MyStudyStore.uid("msg");

    try {
      const { previewUrl, processedUrl } = await preprocessImageFile(file);
      session.messages.push({
        id: userMsgId,
        role: "user",
        imageUrl: previewUrl,
        text: file.name || "screenshot.png"
      });
      session.messages.push({
        id: botMsgId,
        role: "bot",
        text: it ? "Sto leggendo lo screenshot con l'OCR gratuito..." : "Reading your screenshot with free OCR...",
        progress: 5
      });
      renderScanUI();

      const rawText = await runFreeOcr(processedUrl, pct => {
        const bm = session.messages.find(m => m.id === botMsgId);
        if (bm) {
          bm.progress = Math.max(5, Math.min(99, pct));
          renderScanUI();
        }
      });

      const parsed = parseSchoolText(rawText, step.id, false);
      mergeParsedIntoSession(parsed);
      const summary = formatSummaryBullets(parsed);

      const bm = session.messages.find(m => m.id === botMsgId);
      if (bm) {
        bm.progress = null;
        bm.rawText = rawText.trim() || "(nessun testo rilevato)";
        if (summary.length) {
          bm.text = it
            ? `Perfetto! Dallo screen ho estratto: **${summary.join(", ")}**.\nSe manca qualcosa o ho letto male un numero, **scrivimelo qui sotto in chat**! Altrimenti premi **Avanti** o **Riepilogo e Importa**.`
            : `Got it! From your screenshot I extracted: **${summary.join(", ")}**.\nIf anything is missing or misread, just **type it in chat below**! Otherwise tap **Next** or **Review & Import**.`;
        } else {
          bm.text = it
            ? "Non sono riuscito a leggere bene i dati da questo screen (a volte le foto mosse o i font piccoli confondono l'OCR). **Scrivimeli direttamente qui sotto in chat** (es. *\"Matematica 8+ scritto 12/12, Fisica 6 e mezzo orale\"*) e li inserisco subito io!"
            : "I couldn't read clear entries from that screenshot. Just **type them directly in chat below** (e.g. *\"Math 8+ written 12/12, Physics 6.5 oral\"*) and I'll parse them immediately!";
        }
      }
    } catch (err) {
      const bm = session.messages.find(m => m.id === botMsgId);
      const errMsg = err && err.message ? err.message : "Errore durante la lettura dell'immagine. Scrivimi i dati qui sotto in chat!";
      if (bm) {
        bm.progress = null;
        bm.text = errMsg;
      } else {
        session.messages.push({ id: botMsgId, role: "bot", text: errMsg });
      }
    } finally {
      session.processing = false;
      renderScanUI();
    }
  }

  function handleChatMessage(rawText) {
    if (!session || !rawText.trim()) return;
    const it = isItalian();
    const step = STEPS[session.stepIndex];
    const clean = rawText.trim();

    session.messages.push({
      id: window.MyStudyStore.uid("msg"),
      role: "user",
      text: clean
    });

    // Check conversational commands ("avanti", "salta", "fatto", "importa")
    if (/^(avanti|salta|prossimo|next|skip)$/i.test(clean)) {
      if (session.stepIndex < STEPS.length - 1) {
        advanceToStep(session.stepIndex + 1);
      } else {
        session.messages.push({
          id: window.MyStudyStore.uid("msg"),
          role: "bot",
          text: it
            ? "Siamo già all'ultimo passo! Premi **Riepilogo e Importa** per confermare e salvare tutto nel registro."
            : "We're already on the final step! Tap **Review & Import** to confirm and save."
        });
        renderScanUI();
      }
      return;
    }

    const parsed = parseSchoolText(clean, step.id, true);
    mergeParsedIntoSession(parsed);
    const summary = formatSummaryBullets(parsed);

    session.messages.push({
      id: window.MyStudyStore.uid("msg"),
      role: "bot",
      text: summary.length
        ? (it
            ? `Capito! Ho aggiunto: **${summary.join(", ")}** (li vedi nei badge qui sotto).\nVuoi aggiungere altro per questo passo, mandare un altro screen o passare al prossimo?`
            : `Got it! Added: **${summary.join(", ")}** (shown in the chips below).\nWant to add more or move to the next step?`)
        : (it
            ? "Non ho trovato un voto, un'assenza, un compito o una nota chiara in questo messaggio. Prova scrivendo così:\n• *\"Matematica 8+ scritto 12/12\"*\n• *\"Ritardo 8:20 oggi da giustificare bus\"*\n• *\"Domani verifica di storia\"*\n• *\"Nota di merito Prof. Conti\"*"
            : "I didn't spot a clear grade, absence, homework, or note. Try writing like:\n• *\"Math 8+ written 12/12\"*\n• *\"Late arrival 08:20 today bus\"*\n• *\"Tomorrow history exam\"*")
    });

    renderScanUI();
    const inp = document.getElementById("scan-chat-input");
    if (inp) inp.focus();
  }

  window.MyStudyScan = {
    parseSchoolText,

    open() {
      session = createFreshSession();
      const overlay = document.getElementById("modal-overlay");
      const dialog = document.getElementById("modal-dialog");
      document.getElementById("modal-title").textContent = t("scanModalTitle");
      document.getElementById("modal-badge-icon").innerHTML = Icons.camera;
      dialog.classList.add("scan-dialog");
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      renderScanUI();
    },

    cleanup() {
      const dialog = document.getElementById("modal-dialog");
      if (dialog) dialog.classList.remove("scan-dialog");
      session = null;
    },

    handleClick(e) {
      if (!session) return false;

      const stepBtn = e.target.closest("[data-scan-step]");
      if (stepBtn && !session.processing) {
        const idx = Number(stepBtn.dataset.scanStep);
        if (idx !== session.stepIndex) advanceToStep(idx);
        return true;
      }

      if (e.target.closest("#scan-next-step")) {
        advanceToStep(session.stepIndex + 1);
        return true;
      }

      const remBtn = e.target.closest("[data-scan-remove]");
      if (remBtn) {
        const [bucket, id] = remBtn.dataset.scanRemove.split(":");
        if (Array.isArray(session.collected[bucket])) {
          session.collected[bucket] = session.collected[bucket].filter(x => x.id !== id);
          renderScanUI();
        }
        return true;
      }

      if (e.target.closest("#scan-open-confirm")) {
        if (countCollected(session.collected) > 0) {
          session.showConfirm = true;
          renderScanUI();
        }
        return true;
      }

      if (e.target.closest("#scan-confirm-cancel")) {
        session.showConfirm = false;
        renderScanUI();
        return true;
      }

      if (e.target.closest("#scan-confirm-proceed")) {
        window.MyStudyStore.replaceAllFromScan(session.collected);
        window.MyStudyModals.close();
        window.MyStudyApp.toast(t("scanImportedToast"));
        return true;
      }

      return false;
    },

    handleChange(e) {
      if (!session) return false;
      if ((e.target.id === "scan-camera-input" || e.target.id === "scan-gallery-input") && e.target.files && e.target.files[0]) {
        handleImageSelected(e.target.files[0]);
        e.target.value = "";
        return true;
      }
      return false;
    },

    handleSubmit(e) {
      if (!session) return false;
      if (e.target.id === "scan-chat-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const msg = String(fd.get("chatMessage") || "");
        if (msg.trim()) handleChatMessage(msg);
        return true;
      }
      return false;
    }
  };
})();
