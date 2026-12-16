/* MyStudy AI Photo Scan — Free Client-Side OCR (Tesseract.js) + Italian School Parser + Guided Bot Chat */
(function () {
  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  const KNOWN_SUBJECTS = [
    "Matematica", "Mathematics",
    "Italiano", "Letteratura Italiana", "Italian Literature",
    "Inglese", "Lingua Inglese", "English",
    "Fisica", "Physics",
    "Storia", "History",
    "Filosofia", "Philosophy",
    "Scienze", "Scienze Naturali", "Natural Sciences",
    "Informatica", "Computer Science",
    "Latino", "Greco",
    "Arte", "Storia dell'Arte", "Disegno e Storia dell'Arte", "Disegno",
    "Educazione Fisica", "Scienze Motorie", "Motoria",
    "Religione", "Chimica", "Biologia", "Geografia",
    "Diritto", "Economia", "Economia Aziendale",
    "Francese", "Spagnolo", "Tedesco",
    "Musica", "Tecnologia", "Educazione Civica",
    "Sistemi e Reti", "TPSIT", "Telecomunicazioni", "Elettrotecnica", "Meccanica"
  ];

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
      labelIt: "Voti e Medie",
      labelEn: "Grades & Averages",
      promptIt: "Ciao! Sono l'assistente AI di MyStudy. Partiamo dal passo 1/4: scatta una foto o carica uno screenshot dei tuoi **Voti e Medie** (es. schermata Valutazioni di ClasseViva). Riconoscerò materie, voti singoli (7+, 6½, 8-, decimali), tipo di prova, date e medie.",
      promptEn: "Hi! I'm MyStudy's AI Assistant. Step 1/4: take a photo or upload a screenshot of your **Grades & Averages** (e.g. ClasseViva Valutazioni). I'll extract subjects, individual grades (7+, 6½, 8-, decimals), dates, and averages."
    },
    {
      id: "absences",
      labelIt: "Assenze e Ritardi",
      labelEn: "Absences & Delays",
      promptIt: "Passo 2/4: scatta una foto o carica lo screenshot di **Assenze, Ritardi, Uscite anticipate e Assenze parziali** (es. Libretto Web). Se non ne hai, premi **Salta passaggio**.",
      promptEn: "Step 2/4: take a photo or upload your **Absences, Late Arrivals, Early Exits & Partial Absences** screen. If you don't have any, tap **Skip Step**."
    },
    {
      id: "agenda",
      labelIt: "Compiti e Verifiche",
      labelEn: "Homework & Exams",
      promptIt: "Passo 3/4: carica una foto o screenshot della tua **Agenda / Compiti e Verifiche** per importare scadenze, esercizi e verifiche programmate, oppure premi **Salta passaggio**.",
      promptEn: "Step 3/4: upload a photo or screenshot of your **Agenda / Homework & Exams** to import assignments and tests, or tap **Skip Step**."
    },
    {
      id: "notes",
      labelIt: "Note e Annotazioni",
      labelEn: "Notes & Merits",
      promptIt: "Ultimo passo (4/4): carica una foto delle **Note disciplinari, Annotazioni o Note di merito**, oppure premi **Riepilogo e Importa** per verificare tutto prima di salvare nel registro!",
      promptEn: "Final step (4/4): upload a photo of your **Disciplinary Notes, Teacher Annotations, or Merits**, or tap **Review & Import** to inspect everything before saving!"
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

  /* ==================== 1. FREE OCR LOADER & PREPROCESSOR ==================== */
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
        else reject(new Error("Tesseract loaded without global object"));
      };
      script.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error("Impossibile caricare il motore OCR gratuito (verifica la connessione Internet). Puoi comunque incollare o scrivere il testo manualmente qui sotto."));
      };
      document.head.appendChild(script);
    });
    return tesseractLoadPromise;
  }

  /* Enhance photo contrast & resolution on canvas before running OCR */
  function preprocessImageFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1800;
          const minDim = 900;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const largest = Math.max(w, h);
          if (largest > maxDim) {
            const scale = maxDim / largest;
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          } else if (largest < minDim && largest > 0) {
            const scale = Math.min(2, minDim / largest);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);

          // Gentle grayscale + contrast boost for phone photos & screenshots
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          const contrast = 1.25;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const adj = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
            d[i] = d[i + 1] = d[i + 2] = adj;
          }
          ctx.putImageData(imgData, 0, 0);

          const processedUrl = canvas.toDataURL("image/png");
          resolve({ previewUrl: url, processedUrl });
        } catch (err) {
          resolve({ previewUrl: url, processedUrl: url });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Impossibile leggere l'immagine selezionata."));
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

  /* ==================== 2. INTELLIGENT ITALIAN SCHOOL REGISTER PARSER ==================== */
  function extractDateFromLine(line, fallbackIso) {
    const yearNow = new Date().getFullYear();

    // YYYY-MM-DD
    const isoM = line.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (isoM) {
      return `${isoM[1]}-${String(isoM[2]).padStart(2, "0")}-${String(isoM[3]).padStart(2, "0")}`;
    }

    // DD/MM/YYYY or DD/MM/YY or DD/MM (slash dates)
    for (const m of line.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)) {
      const dd = Number(m[1]);
      const mm = Number(m[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        let yy = m[3] ? Number(m[3]) : yearNow;
        if (yy < 100) yy += 2000;
        return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
      }
    }

    // DD-MM-YYYY or DD.MM.YYYY (3-part dates with dash or dot)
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

    return fallbackIso || todayIso();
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
    return best ? best.sub : null;
  }

  function extractGradeToken(textWithoutDates) {
    // Strip times like 08:20 before searching for grade numbers
    const cleaned = textWithoutDates
      .replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, " ")
      .replace(/\bp(?:ag)?\.?\s*\d+(?:\s*[-–]\s*\d+)?/gi, " ")
      .replace(/\bn\.?\s*\d+(?:\s*[-–]\s*\d+)?/gi, " ")
      .replace(/\b\d+\s*(?:ore|h|min|minuti|%)\b/gi, " ");

    // Match Italian grade formats: 10, 9½, 7 1/2, 8+, 7-, 7.5, 7,25, 6.75
    const patterns = [
      /\b(10|[1-9])\s*(?:½|1\/2)(?=\s|$|[,;.)|])/,
      /\b(10|[1-9])\s*([+-])(?=\s|$|[,;.)|])/,
      /\b(10(?:[.,]0{1,2})?|[1-9][.,]\d{1,2})\b/,
      /(?:voto|valutazione|media|scritto|orale|pratico|verifica|test|interrogazione)\s*[:\-]?\s*(10|[1-9])\b/i,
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

  function stripDatesFromLine(line) {
    return line
      .replace(/\b20\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/g, " ")
      .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, " ")
      .replace(/\b\d{1,2}[.-]\d{1,2}[.-]\d{2,4}\b/g, " ")
      .replace(/\b\d{1,2}\s+(?:gen|gennaio|feb|febbraio|mar|marzo|apr|aprile|mag|maggio|giu|giugno|lug|luglio|ago|agosto|set|sett|settembre|ott|ottobre|nov|novembre|dic|dicembre|jan|january|february|march|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|november|dec|december)\b(?:\s+20\d{2})?/gi, " ");
  }

  function parseSchoolText(rawText, stepHint = "auto") {
    const out = {
      subjects: [],
      grades: [],
      averages: [],
      absences: [],
      agenda: [],
      notes: []
    };

    const lines = String(rawText || "")
      .replace(/\r/g, "\n")
      .split("\n")
      .map(l => l.replace(/\s+/g, " ").trim())
      .filter(l => l.length >= 2);

    let currentSubject = null;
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

      const date = extractDateFromLine(line, todayIso());
      const time = extractTimeFromLine(line);
      const noDates = stripDatesFromLine(line);

      // 1. Check Absences / Delays / Early Exits / Partial Absences
      const isPartial = /\b(assenza\s+parziale|parziale|ass\.?\s*parz\.?|ap\b)/i.test(lower);
      const isEarlyExit = /\b(uscita\s+anticipat[ae]|uscita\s+alle|uscito\s+alle|early\s+exit|uscita\b)/i.test(lower);
      const isDelay = /\b(ritardo|rit\.?\s*breve|ingresso\s+in\s+ritardo|entrata\s+posticipata|late\s+arrival)\b/i.test(lower);
      const isAbsence = /\b(assenza|assente|assenze|giorno\s+di\s+assenza|absence)\b/i.test(lower) && !/\b0\s*assenze\b/i.test(lower);

      if ((isPartial || isEarlyExit || isDelay || isAbsence) && (stepHint === "absences" || stepHint === "auto" || !/\b(voto|media|compito|nota)\b/i.test(lower))) {
        let type = "absence";
        if (isPartial) type = "partialAbsence";
        else if (isEarlyExit) type = "earlyExit";
        else if (isDelay) type = "delay";

        const unjustifiedExplicit = /\b(da\s+giustificare|non\s+giustificat[aoe]|ingiustificat[aoe]|unjustified)\b/i.test(lower);
        const justifiedExplicit = !unjustifiedExplicit && /\b(giustificat[aoe]|approvat[aoe]|justified)\b/i.test(lower);

        let reason = noDates
          .replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, "")
          .replace(/\b(assenza\s+parziale|uscita\s+anticipat[ae]|ingresso\s+in\s+ritardo|entrata\s+posticipata|ritardo\s+breve|ritardo|assenza|assente|giustificat[aoe]|da\s+giustificare|non\s+giustificat[aoe]|ore|alle)\b/gi, "")
          .replace(/^[\s\-–:|•]+|[\s\-–:|•]+$/g, "")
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

      // 2. Check Notes (Disciplinary, Merit, Annotation)
      const isDisciplinary = /\b(nota\s+disciplinare|disciplinare|richiamo|provvedimento|sanzione)\b/i.test(lower);
      const isMerit = /\b(nota\s+di\s+merito|merito|encomio|lodevole|complimenti)\b/i.test(lower);
      const isAnnotation = /\b(annotazione|nota\s+docente|nota\s+del|promemoria\s+docente)\b/i.test(lower) || (stepHint === "notes" && line.length > 14 && !detectedSub);

      if ((isDisciplinary || isMerit || isAnnotation) && (stepHint === "notes" || stepHint === "auto" || isDisciplinary || isMerit)) {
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

      // 3. Check Homework / Exams / Projects
      const isExam = /\b(verifica|compito\s+in\s+classe|interrogazione|esame|test\s+di|prova\s+scritta)\b/i.test(lower);
      const isProject = /\b(progetto|presentazione|relazione|elaborato|consegna)\b/i.test(lower);
      const isHomework = /\b(compiti|compito|esercizi|esercizio|pag\.|p\.\s*\d|studiare|leggere|ripassare|svolgere|fare\s+es|homework)\b/i.test(lower);

      if ((isExam || isProject || isHomework) && (stepHint === "agenda" || (stepHint === "auto" && !/\b(voto|media)\b/i.test(lower)))) {
        const kind = isExam ? "exam" : isProject ? "project" : "homework";
        const done = /\b(svolto|completato|fatto|done)\b/i.test(lower);
        let title = noDates;
        if (detectedSub) {
          title = title.replace(new RegExp(detectedSub.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "");
        }
        title = title.replace(/^[\s\-–:|•]+|[\s\-–:|•]+$/g, "").trim() || line;
        out.agenda.push({
          id: window.MyStudyStore.uid("scan_a"),
          subject: detectedSub || currentSubject || "Generale",
          kind,
          title: title.slice(0, 120),
          details: "",
          dueDate: date,
          priority: kind === "exam" ? "high" : "medium",
          done
        });
        continue;
      }

      // 4. Check Averages (Medie)
      const isAverageLine = /\b(media|average|avg)\b/i.test(lower) && !/\bnon\s+fa\s+media\b/i.test(lower);
      if (isAverageLine) {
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

      // 5. Check Individual Grades (Voti singoli)
      if (stepHint === "grades" || stepHint === "auto") {
        const parsedGrade = extractGradeToken(noDates);
        if (parsedGrade) {
          // Avoid false positives on standalone header lines with just a class name like "4 B"
          if (/^\s*[1-5][ª°]?\s*[A-Z]\b/.test(line) && !detectedSub && !/\b(voto|scritto|orale|pratico)\b/i.test(lower)) {
            continue;
          }
          let type = "written";
          if (/\b(orale|interrogazione|oral)\b/i.test(lower)) type = "oral";
          else if (/\b(pratico|laboratorio|lab|grafico|practical)\b/i.test(lower)) type = "practical";

          const term = /\b(2°|2o|secondo\s+quadrimestre|2nd\s+term|pentamestre)\b/i.test(lower) ? 2 : 1;
          const countsInAvg = !/\b(non\s+fa\s+media|blu|formativ[ao]|doesn't\s+count)\b/i.test(lower);

          let desc = noDates;
          if (detectedSub) {
            desc = desc.replace(new RegExp(detectedSub.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "");
          }
          desc = desc
            .replace(/\b(scritto|orale|pratico|grafico|voto|valutazione|non\s+fa\s+media|1°\s*quadrimestre|2°\s*quadrimestre)\b/gi, "")
            .replace(/\b(10|[1-9])\s*(?:½|1\/2|[+-]|[.,]\d{1,2})?/i, "")
            .replace(/^[\s\-–:|•+]+|[\s\-–:|•]+$/g, "")
            .replace(/\s+/g, " ")
            .trim();

          out.grades.push({
            id: window.MyStudyStore.uid("scan_g"),
            subject: detectedSub || currentSubject || "Generale",
            value: parsedGrade.value,
            display: parsedGrade.display,
            type,
            term,
            date,
            description: desc.slice(0, 120),
            countsInAvg
          });
        }
      }
    }

    // Also allow fallback agenda entry if user uploaded a plain homework line on step 3 without keywords
    if (stepHint === "agenda" && !out.agenda.length && lines.length) {
      lines.forEach(line => {
        if (line.length < 5) return;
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

  /* ==================== 3. GUIDED STEP-BY-STEP AI SCAN CHAT UI ==================== */
  let session = null;

  function createFreshSession() {
    const it = isItalian();
    return {
      stepIndex: 0,
      processing: false,
      showConfirm: false,
      showManualText: false,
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
    return (
      col.grades.length +
      col.averages.length +
      col.absences.length +
      col.agenda.length +
      col.notes.length
    );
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
    if (parsed.grades.length) parts.push(`${parsed.grades.length} ${it ? "voti singoli" : "grades"}`);
    if (parsed.averages.length) parts.push(`${parsed.averages.length} ${it ? "medie" : "averages"}`);
    if (parsed.absences.length) parts.push(`${parsed.absences.length} ${it ? "assenze/ritardi/uscite" : "attendance events"}`);
    if (parsed.agenda.length) parts.push(`${parsed.agenda.length} ${it ? "compiti/verifiche" : "homework/exams"}`);
    if (parsed.notes.length) parts.push(`${parsed.notes.length} ${it ? "note" : "notes"}`);
    return parts;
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
    const currentStep = STEPS[session.stepIndex] || STEPS[STEPS.length - 1];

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
        <span>${idx + 1}. ${esc(it ? st.labelIt : st.labelEn)}</span>
      </button>
    `).join("");

    const msgsHtml = session.messages.map(m => {
      if (m.role === "user") {
        return `
          <div class="chat-msg user">
            <div class="chat-bubble user">
              ${m.imageUrl ? `<img class="chat-thumb" src="${esc(m.imageUrl)}" alt="Foto caricata" />` : ""}
              ${m.text ? `<div>${esc(m.text)}</div>` : ""}
            </div>
          </div>
        `;
      }
      const formattedText = esc(m.text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      return `
        <div class="chat-msg bot">
          <div class="chat-avatar">${Icons.sparkles}</div>
          <div class="chat-bubble bot">
            <div>${formattedText}</div>
            ${m.progress != null ? `
              <div class="ocr-progress-wrap">
                <div class="ocr-progress-track"><div class="ocr-progress-fill" style="width:${m.progress}%"></div></div>
                <span class="ocr-progress-label">${m.progress}%</span>
              </div>
            ` : ""}
            ${m.rawText ? `
              <details class="ocr-raw-details">
                <summary>${it ? "Mostra testo OCR rilevato" : "View extracted OCR text"}</summary>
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
              <strong>${it ? "Elementi riconosciuti pronti all'importazione" : "Recognized items ready to import"} (${total})</strong>
            </div>
            <div class="scan-chips-wrap">${chipsHtml}</div>
          </div>
        ` : ""}

        ${session.showManualText ? `
          <form id="scan-manual-form" class="scan-manual-box">
            <textarea class="form-textarea" name="manualOcrText" required style="min-height:84px;" placeholder="${it ? "Incolla o scrivi il testo della schermata (es: Matematica 8+ scritto 12/12/2026 | Ritardo 08:20 10/12 da giustificare)..." : "Paste or type register text to analyze..."}"></textarea>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
              <button class="btn btn-sm btn-secondary" type="button" id="scan-toggle-manual">${esc(t("cancel"))}</button>
              <button class="btn btn-sm btn-primary" type="submit">${it ? "Analizza testo con AI" : "Analyze text with AI"}</button>
            </div>
          </form>
        ` : ""}

        <div class="scan-chat-controls">
          <div class="scan-upload-row">
            <label class="btn btn-primary scan-upload-btn ${session.processing ? "disabled" : ""}">
              ${Icons.camera}
              <span>${esc(t("scanTakeCamera"))}</span>
              <input type="file" id="scan-camera-input" accept="image/*" capture="environment" ${session.processing ? "disabled" : ""} style="display:none;" />
            </label>
            <label class="btn btn-secondary scan-upload-btn ${session.processing ? "disabled" : ""}">
              ${Icons.image}
              <span>${esc(t("scanUploadGallery"))}</span>
              <input type="file" id="scan-gallery-input" accept="image/*" ${session.processing ? "disabled" : ""} style="display:none;" />
            </label>
          </div>

          <div class="scan-nav-row">
            <button class="btn btn-sm btn-secondary" type="button" id="scan-toggle-manual">
              ${esc(t("scanEditRawText"))}
            </button>
            <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
              ${session.stepIndex < STEPS.length - 1 ? `
                <button class="btn btn-sm btn-secondary" type="button" id="scan-next-step" ${session.processing ? "disabled" : ""}>
                  ${esc(t("scanSkipStep"))} &rarr;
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
        text: `${it ? stLabel(step, true) : stLabel(step, false)} — ${file.name || "foto.jpg"}`
      });
      session.messages.push({
        id: botMsgId,
        role: "bot",
        text: it ? "Sto elaborando l'immagine con OCR gratuito (Tesseract AI)..." : "Analyzing image with free OCR (Tesseract AI)...",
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

      const parsed = parseSchoolText(rawText, step.id);
      mergeParsedIntoSession(parsed);
      const summary = formatSummaryBullets(parsed);

      const bm = session.messages.find(m => m.id === botMsgId);
      if (bm) {
        bm.progress = null;
        bm.rawText = rawText.trim() || "(nessun testo rilevato)";
        if (summary.length) {
          bm.text = it
            ? `Scansione completata! Ho riconosciuto: **${summary.join(", ")}**. Puoi caricare un'altra foto per questo passaggio, passare al successivo o premere **Riepilogo e Importa**.`
            : `Scan complete! Extracted: **${summary.join(", ")}**. You can upload another photo for this step, move to the next step, or tap **Review & Import**.`;
        } else {
          bm.text = it
            ? "Ho letto l'immagine, ma non ho trovato voti o assenze chiari. Prova con una foto più nitida oppure usa **Incolla / Correggi testo OCR** qui sotto per sistemare il testo!"
            : "I read the image, but didn't recognize clear grades or absences. Try a sharper photo or tap **Paste / Edit OCR text** below!";
        }
      }
    } catch (err) {
      const bm = session.messages.find(m => m.id === botMsgId);
      const errMsg = err && err.message ? err.message : "Errore durante l'analisi OCR.";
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

  function handleManualTextAnalyze(rawText) {
    if (!session || !rawText.trim()) return;
    const it = isItalian();
    const step = STEPS[session.stepIndex];
    session.messages.push({
      id: window.MyStudyStore.uid("msg"),
      role: "user",
      text: rawText.trim()
    });
    const parsed = parseSchoolText(rawText, step.id);
    mergeParsedIntoSession(parsed);
    const summary = formatSummaryBullets(parsed);
    session.messages.push({
      id: window.MyStudyStore.uid("msg"),
      role: "bot",
      text: summary.length
        ? (it
            ? `Analisi AI completata! Ho riconosciuto: **${summary.join(", ")}**.`
            : `AI analysis complete! Extracted: **${summary.join(", ")}**.`)
        : (it
            ? "Non ho trovato elementi riconosciuti in questo testo. Prova includendo materia, voto o data (es: `Matematica 8+ scritto 14/12/2026`)."
            : "No school entries detected. Try including subject, grade or date (e.g. `Matematica 8+ scritto 14/12/2026`).")
    });
    session.showManualText = false;
    renderScanUI();
  }

  function stLabel(step, it) {
    return it ? step.labelIt : step.labelEn;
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

      if (e.target.closest("#scan-toggle-manual")) {
        session.showManualText = !session.showManualText;
        renderScanUI();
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
      if (e.target.id === "scan-manual-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        handleManualTextAnalyze(String(fd.get("manualOcrText") || ""));
        return true;
      }
      return false;
    }
  };
})();
