/* Multi-Account Auth & Per-User Persistent Register Store for MyStudy */
(function () {
  const SESSION_KEY = "mystudy_session_token_v2";
  const PREFS_KEY = "mystudy_prefs_v2";
  const LOCAL_DB_KEY = "mystudy_local_accounts_v2";

  const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
  const isLocalDevServer =
    (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") &&
    window.location.protocol === "http:";

  function offsetDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) return Object.assign({ theme: "light", language: "en", viewStyle: "default" }, JSON.parse(raw));
    } catch {}
    return { theme: "light", language: "en", viewStyle: "default" };
  }

  function savePrefs(theme, language, viewStyle) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ theme, language, viewStyle: viewStyle || "default" }));
    } catch {}
  }

  function createDefaultCommunityPosts() {
    return [
      {
        id: "cm_1",
        category: "ministry",
        source: "MIM · Orizzonte Scuola",
        sourceUrl: "https://www.orizzontescuola.it",
        region: "National",
        date: offsetDate(0),
        featured: true,
        title: "MIM allocates €17 million for student lockers and digital device storage",
        titleIt: "Il MIM stanzia quasi 17 milioni di euro per armadietti e gestione dispositivi digitali",
        summary: "New Ministry of Education and Merit funding helps Italian high schools install personal lockers and secure smartphone storage cabinets.",
        summaryIt: "Nuovo avviso del Ministero dell'Istruzione e del Merito per dotare gli istituti superiori di armadietti per studenti e spazi dedicati ai dispositivi.",
        body: "The Ministry of Education and Merit (MIM) has published a December 2026 funding notice worth nearly €17 million dedicated to Italian secondary schools. Institutes can apply for grants to purchase student lockers and organized storage cabinets for mobile devices during class hours, supporting focused learning environments and modern classroom logistics.",
        bodyIt: "Il Ministero dell'Istruzione e del Merito (MIM) ha pubblicato l'avviso di dicembre 2026 da quasi 17 milioni di euro rivolto agli istituti scolastici italiani. Le scuole potranno richiedere i fondi per l'acquisto di armadietti personali per gli studenti e soluzioni attrezzate per la custodia dei dispositivi digitali durante le lezioni.",
        likes: 128,
        liked: false,
        saved: false,
        comments: [
          { id: "c_1", author: "Giulia · 5ª A Milano", date: offsetDate(0), text: "Finally! Carrying all textbooks and lab notebooks every day was getting heavy." },
          { id: "c_2", author: "Luca · 4ª C Roma", date: offsetDate(0), text: "Hope our school applies before the deadline!" }
        ]
      },
      {
        id: "cm_2",
        category: "maturita",
        source: "Skuola.net · MIM",
        sourceUrl: "https://www.skuola.net",
        region: "Esame di Stato",
        date: offsetDate(-1),
        featured: false,
        title: "Maturità Reform Recap: 4-subject focused oral exam and Student Curriculum",
        titleIt: "Riforma Maturità: colloquio orale su 4 materie chiave e valorizzazione del Curriculum",
        summary: "A guide for 4th and 5th year students on the updated Italian State Exam format, disciplinary correction areas, and oral structure.",
        summaryIt: "Guida per studenti di quarta e quinta superiore sulle novità dell'Esame di Stato: colloquio mirato su quattro discipline e nuovi criteri di correzione.",
        body: "Following the Maturità reform introduced by MIM, the oral interview focuses on four key core subjects rather than forced cross-subject links, highlighting civic education, PCTO / school-work pathways, and the Student Curriculum. Written exams remain anchored to the 6-hour Italian essay and the track-specific second paper.",
        bodyIt: "Con le novità introdotte dal MIM per la Maturità, il colloquio orale si concentra su quattro discipline fondamentali, superando i collegamenti forzati e dando risalto all'Educazione Civica, ai percorsi scuola-lavoro e al Curriculum dello Studente. Confermate la prima prova scritta di italiano (6 ore) e la seconda prova d'indirizzo.",
        likes: 94,
        liked: false,
        saved: false,
        comments: [
          { id: "c_3", author: "Sara · 5ª B Torino", date: offsetDate(-1), text: "Focusing on 4 core subjects makes preparing the oral much clearer and less stressful." }
        ]
      },
      {
        id: "cm_3",
        category: "calendar",
        source: "Calendario Scolastico",
        sourceUrl: "https://www.mim.gov.it",
        region: "All Regions",
        date: offsetDate(-2),
        featured: false,
        title: "Christmas Holidays 2026/2027: Regional dates across Italy",
        titleIt: "Vacanze di Natale 2026/2027: le date regione per regione in Italia",
        summary: "Classes pause between December 22–23 across almost all Italian regions, returning to school on Thursday, January 7, 2027.",
        summaryIt: "Le lezioni si fermano tra il 22 e il 23 dicembre nella maggior parte delle regioni italiane, con rientro in aula giovedì 7 gennaio 2027.",
        body: "Across Lombardia, Lazio, Veneto, Emilia-Romagna, Campania, Piemonte, and Sicilia, winter break starts around December 23, 2026 (with some institutes beginning December 22 via school autonomy) and runs through Epiphany on January 6, 2027. Students return to class on Thursday, January 7, 2027 — check your school's Bacheca for local bridge days.",
        bodyIt: "In Lombardia, Lazio, Veneto, Emilia-Romagna, Campania, Piemonte e Sicilia le vacanze natalizie iniziano intorno al 23 dicembre 2026 (con anticipi al 22 dicembre in alcuni istituti per autonomia scolastica) e proseguono fino all'Epifania del 6 gennaio 2027. Il rientro in classe è fissato per giovedì 7 gennaio 2027.",
        likes: 215,
        liked: false,
        saved: false,
        comments: []
      },
      {
        id: "cm_4",
        category: "orientation",
        source: "MIM · Salone dello Studente",
        sourceUrl: "https://www.mim.gov.it",
        region: "Bari · Verona",
        date: offsetDate(-3),
        featured: false,
        title: "Salone dello Studente & Job&Orienta: Digital Portfolio and university guidance",
        titleIt: "Salone dello Studente e Job&Orienta: Digital Portfolio e orientamento post-diploma",
        summary: "December orientation fairs showcase the E-Portfolio on Unica, ITS Academy pathways, and new technical-professional school tracks.",
        summaryIt: "Gli appuntamenti di orientamento di dicembre mettono al centro l'E-Portfolio su Unica, i percorsi ITS Academy e la nuova filiera tecnico-professionale.",
        body: "At December's Salone dello Studente in Bari and Job&Orienta in Verona, the Ministry highlighted how high school students can document skills, language certificates, and competitions inside their Digital E-Portfolio on the Unica platform to prepare for university admission tests and ITS Academy programs.",
        bodyIt: "Al Salone dello Studente di Bari e a Job&Orienta di Verona, il Ministero ha illustrato come gli studenti delle superiori possono valorizzare competenze, certificazioni linguistiche e progetti nell'E-Portfolio digitale sulla piattaforma Unica in vista di università e ITS Academy.",
        likes: 61,
        liked: false,
        saved: false,
        comments: []
      },
      {
        id: "cm_5",
        category: "ministry",
        source: "MIM · Funzione Pubblica",
        sourceUrl: "https://www.mim.gov.it",
        region: "National",
        date: offsetDate(-4),
        featured: false,
        title: "Over 13,000 new teacher positions authorized for the 2027/2028 school year",
        titleIt: "Autorizzati oltre 13.000 nuovi posti per docenti per l'anno scolastico 2027/2028",
        summary: "New decree expands hiring across common subjects and special education support (sostegno) to strengthen teaching continuity.",
        summaryIt: "Il nuovo provvedimento autorizza assunzioni su posti comuni e di sostegno per garantire maggiore continuità didattica nelle classi.",
        body: "A newly signed decree authorizes over 13,000 permanent teacher positions spanning common curricular subjects and sostegno (inclusion support) for the upcoming 2027/2028 academic year, alongside updated competition commissions to speed up hiring before September.",
        bodyIt: "Un nuovo DPCM autorizza oltre 13.000 nuovi posti di docenti tra cattedre comuni e posti di sostegno per l'anno scolastico 2027/2028, accompagnato dall'avvio delle commissioni per i concorsi con l'obiettivo di assicurare continuità didattica fin da settembre.",
        likes: 47,
        liked: false,
        saved: false,
        comments: []
      },
      {
        id: "cm_6",
        category: "studentLife",
        source: "Sinergie di Scuola · MIM",
        sourceUrl: "https://www.sinergiediscuola.it",
        region: "High Schools",
        date: offsetDate(-5),
        featured: false,
        title: "National High School Contest 'Scegli la Strada Giusta!' now open",
        titleIt: "Aperto il bando nazionale 'Scegli la Strada Giusta!' per le scuole superiori",
        summary: "Italian secondary classes can submit creative videos, podcasts, or posters on road safety and active citizenship.",
        summaryIt: "Le classi delle scuole secondarie di secondo grado possono partecipare con video, podcast o campagne grafiche su sicurezza stradale e cittadinanza attiva.",
        body: "High school classes across Italy can enter the national 'Scegli la Strada Giusta!' competition by producing short multimedia campaigns, podcasts, or posters promoting road safety and responsible mobility. Winning schools receive audiovisual equipment and recognition valid for civic education credits.",
        bodyIt: "Le classi delle scuole superiori di tutta Italia possono partecipare al concorso nazionale 'Scegli la Strada Giusta!' realizzando brevi video, podcast o campagne grafiche dedicate alla sicurezza stradale e alla mobilità consapevole. In palio attrezzature multimediali e attestati validi per i percorsi di Educazione Civica.",
        likes: 73,
        liked: false,
        saved: false,
        comments: []
      }
    ];
  }

  /* Completely empty personal school register for every newly created account */
  function createEmptyRegister(profile = {}) {
    const prefs = loadPrefs();
    return {
      settings: {
        theme: prefs.theme || "light",
        language: prefs.language || "en",
        viewStyle: prefs.viewStyle || "default",
        hideAverages: false,
        studentName: profile.name || "",
        className: profile.grade || "",
        schoolName: profile.school || "",
        username: profile.username || "",
        schoolYear: "2026/2027",
        passingGrade: 6.0,
        targetAverage: 8.0,
        totalSchoolDays: 200
      },
      subjects: [],
      grades: [],
      agenda: [],
      absences: [],
      notes: [],
      lessons: [],
      timetable: [],
      notices: [],
      communityPosts: createDefaultCommunityPosts()
    };
  }

  function normalizeRegister(reg, user = {}) {
    const empty = createEmptyRegister(user);
    if (!reg || typeof reg !== "object") return empty;
    const merged = Object.assign(empty, reg);
    merged.settings = Object.assign(empty.settings, reg.settings || {});
    if (user.username) merged.settings.username = user.username;
    if (!merged.settings.studentName && user.name) merged.settings.studentName = user.name;
    if (!merged.settings.schoolName && user.school) merged.settings.schoolName = user.school;
    if (!merged.settings.className && user.grade) merged.settings.className = user.grade;
    if (!Array.isArray(merged.communityPosts) || !merged.communityPosts.length) {
      merged.communityPosts = createDefaultCommunityPosts();
    }
    return merged;
  }

  /* Local offline fallback DB (used only if opened via file:// without server.js) */
  function readLocalDb() {
    try {
      const raw = localStorage.getItem(LOCAL_DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { accounts: [], sessions: {} };
  }

  function writeLocalDb(db) {
    try {
      localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
    } catch {}
  }

  async function simpleHash(str) {
    if (window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(str);
      const buf = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  let syncTimer = null;
  let serverApiAvailable = isLocalDevServer;

  async function tryApiFetch(url, options) {
    if (!serverApiAvailable) return null;
    try {
      const res = await fetch(url, options);
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.status === 404 || res.status === 405 || !ct.includes("application/json")) {
        serverApiAvailable = false;
        return null;
      }
      return res;
    } catch {
      serverApiAvailable = false;
      return null;
    }
  }

  const store = {
    state: createEmptyRegister(),
    user: null,
    token: localStorage.getItem(SESSION_KEY) || "",
    authenticated: false,
    authReady: false,
    listeners: [],

    subscribe(fn) {
      this.listeners.push(fn);
    },

    notify() {
      this.listeners.forEach(fn => fn(this.state));
    },

    async initAuth() {
      const token = localStorage.getItem(SESSION_KEY) || "";
      this.token = token;
      if (!token) {
        this.authenticated = false;
        this.user = null;
        this.state = createEmptyRegister();
        this.authReady = true;
        this.notify();
        return;
      }

      if (serverApiAvailable) {
        const res = await tryApiFetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res) {
          if (res.ok) {
            const data = await res.json();
            this.user = data.user;
            this.state = normalizeRegister(data.register, data.user);
            this.authenticated = true;
            this.authReady = true;
            savePrefs(this.state.settings.theme, this.state.settings.language, this.state.settings.viewStyle);
            this.notify();
            return;
          }
          localStorage.removeItem(SESSION_KEY);
          this.token = "";
          this.user = null;
          this.authenticated = false;
          this.state = createEmptyRegister();
          this.authReady = true;
          this.notify();
          return;
        }
      }

      const db = readLocalDb();
      const userId = db.sessions[token];
      const acc = db.accounts.find(a => a.id === userId);
      if (acc) {
        this.user = { id: acc.id, username: acc.username, name: acc.name, school: acc.school, grade: acc.grade };
        this.state = normalizeRegister(acc.register, this.user);
        this.authenticated = true;
        this.authReady = true;
        this.notify();
        return;
      }

      localStorage.removeItem(SESSION_KEY);
      this.token = "";
      this.user = null;
      this.authenticated = false;
      this.state = createEmptyRegister();
      this.authReady = true;
      this.notify();
    },

    async register() {
      throw new Error("MyStudy: creazione account temporaneamente sospesa. Carica il tuo file JSON per recuperare il tuo account.");
    },

    /* Recover full account + register from an exported MyStudy JSON backup and log directly in */
    async recoverFromJSON(rawText) {
      let cleaned = String(rawText || "").trim();
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        throw new Error("Il file selezionato non è un JSON valido.");
      }

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Formato backup account non valido. Usa un file JSON esportato da MyStudy (Impostazioni → Esporta JSON).");
      }

      const hasRegisterKeys =
        parsed.settings ||
        Array.isArray(parsed.grades) ||
        Array.isArray(parsed.agenda) ||
        Array.isArray(parsed.absences) ||
        Array.isArray(parsed.subjects);
      if (!hasRegisterKeys) {
        throw new Error("Questo file JSON non contiene dati di un account MyStudy.");
      }

      const s = parsed.settings || {};
      const recoveredUser = {
        username: String(s.username || s.studentName || "studente").trim().toLowerCase().replace(/\s+/g, ".") || "studente",
        name: String(s.studentName || "Studente").trim(),
        school: String(s.schoolName || "").trim(),
        grade: String(s.className || "").trim()
      };
      const normalized = normalizeRegister(parsed, recoveredUser);

      if (serverApiAvailable) {
        const res = await tryApiFetch("/api/auth/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ register: normalized })
        });
        if (res) {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Errore nel recupero dell'account.");
          this.token = data.token;
          this.user = data.user;
          this.state = normalizeRegister(data.register, data.user);
          this.authenticated = true;
          localStorage.setItem(SESSION_KEY, this.token);
          savePrefs(this.state.settings.theme, this.state.settings.language, this.state.settings.viewStyle);
          this.notify();
          return data.user;
        }
      }

      // Static hosting (Vercel / iOS PWA / offline) recovery into localStorage
      const db = readLocalDb();
      let acc = db.accounts.find(a => a.username.toLowerCase() === recoveredUser.username.toLowerCase());
      const token = uid("tok");
      if (acc) {
        acc.name = recoveredUser.name;
        acc.school = recoveredUser.school;
        acc.grade = recoveredUser.grade;
        acc.register = normalized;
      } else {
        const id = uid("usr");
        const passHash = await simpleHash(`${recoveredUser.username}:${uid("rec")}`);
        acc = {
          id,
          username: recoveredUser.username,
          passHash,
          name: recoveredUser.name,
          school: recoveredUser.school,
          grade: recoveredUser.grade,
          createdAt: new Date().toISOString(),
          register: normalized
        };
        db.accounts.push(acc);
      }
      db.sessions[token] = acc.id;
      writeLocalDb(db);

      this.token = token;
      this.user = { id: acc.id, username: acc.username, name: acc.name, school: acc.school, grade: acc.grade };
      this.state = normalized;
      this.authenticated = true;
      localStorage.setItem(SESSION_KEY, token);
      savePrefs(this.state.settings.theme, this.state.settings.language, this.state.settings.viewStyle);
      this.notify();
      return this.user;
    },

    async login({ username, password }) {
      if (serverApiAvailable) {
        const res = await tryApiFetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password })
        });
        if (res) {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Invalid username or password.");
          this.token = data.token;
          this.user = data.user;
          this.state = normalizeRegister(data.register, data.user);
          this.authenticated = true;
          localStorage.setItem(SESSION_KEY, this.token);
          savePrefs(this.state.settings.theme, this.state.settings.language, this.state.settings.viewStyle);
          this.notify();
          return data.user;
        }
      }

      // Client-side / static-hosting fallback
      const db = readLocalDb();
      const acc = db.accounts.find(a => a.username.toLowerCase() === username.toLowerCase());
      const passHash = await simpleHash(`${username.toLowerCase()}:${password}`);
      if (!acc || acc.passHash !== passHash) {
        throw new Error("Invalid username or password.");
      }
      const token = uid("tok");
      db.sessions[token] = acc.id;
      writeLocalDb(db);

      this.token = token;
      this.user = { id: acc.id, username: acc.username, name: acc.name, school: acc.school, grade: acc.grade };
      this.state = normalizeRegister(acc.register, this.user);
      this.authenticated = true;
      localStorage.setItem(SESSION_KEY, token);
      this.notify();
      return this.user;
    },

    async logout() {
      const token = this.token;
      if (serverApiAvailable && token) {
        await tryApiFetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      if (token) {
        const db = readLocalDb();
        delete db.sessions[token];
        writeLocalDb(db);
      }

      localStorage.removeItem(SESSION_KEY);
      this.token = "";
      this.user = null;
      this.authenticated = false;
      this.state = createEmptyRegister();
      this.notify();
    },

    save() {
      savePrefs(this.state.settings.theme, this.state.settings.language, this.state.settings.viewStyle);

      if (this.authenticated && this.token) {
        if (serverApiAvailable) {
          clearTimeout(syncTimer);
          const payload = JSON.stringify({ register: this.state });
          const tok = this.token;
          syncTimer = setTimeout(() => {
            tryApiFetch("/api/register", {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${tok}`
              },
              body: payload
            });
          }, 80);
        } else if (this.user) {
          const db = readLocalDb();
          const acc = db.accounts.find(a => a.id === this.user.id);
          if (acc) {
            acc.register = this.state;
            acc.name = this.state.settings.studentName || acc.name;
            acc.school = this.state.settings.schoolName || acc.school;
            acc.grade = this.state.settings.className || acc.grade;
            writeLocalDb(db);
          }
        }
      }

      this.notify();
    },

    uid,
    offsetDate,

    getSubject(id) {
      return this.state.subjects.find(s => s.id === id) || { id: "", name: "General", teacher: "", color: "#c62828" };
    },

    /* Ensure subject exists or create one inline by name */
    ensureSubjectByName(name) {
      const clean = String(name || "").trim();
      if (!clean) return "";
      const existing = this.state.subjects.find(s => s.name.toLowerCase() === clean.toLowerCase());
      if (existing) return existing.id;
      const palette = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#ef6c00", "#00796b", "#0277bd", "#ad1457"];
      const color = palette[this.state.subjects.length % palette.length];
      const newSub = { id: uid("sub"), name: clean, teacher: "", color };
      this.state.subjects.push(newSub);
      return newSub.id;
    },

    /* Parse Italian grade notation like 7+, 8-, 6½, 7.5 */
    parseGradeInput(raw) {
      const str = String(raw).trim().replace(",", ".");
      if (!str) return null;
      const halfMatch = str.match(/^(\d+(?:\.\d+)?)\s*(?:½|1\/2)$/);
      if (halfMatch) {
        const val = parseFloat(halfMatch[1]) + 0.5;
        return { value: Math.min(10, Math.max(1, val)), display: `${halfMatch[1]}½` };
      }
      const plusMatch = str.match(/^(\d+(?:\.\d+)?)\+$/);
      if (plusMatch) {
        const val = parseFloat(plusMatch[1]) + 0.25;
        return { value: Math.min(10, Math.max(1, val)), display: `${plusMatch[1]}+` };
      }
      const minusMatch = str.match(/^(\d+(?:\.\d+)?)-$/);
      if (minusMatch) {
        const val = parseFloat(minusMatch[1]) - 0.25;
        return { value: Math.min(10, Math.max(1, val)), display: `${minusMatch[1]}-` };
      }
      const num = parseFloat(str);
      if (isNaN(num)) return null;
      const clamped = Math.min(10, Math.max(1, Math.round(num * 100) / 100));
      let display = String(clamped);
      if (clamped % 1 === 0.5) display = `${Math.floor(clamped)}½`;
      else if (clamped % 1 === 0.25) display = `${Math.floor(clamped)}+`;
      else if (clamped % 1 === 0.75) display = `${Math.ceil(clamped)}-`;
      return { value: clamped, display };
    },

    getGradeStatus(value, countsInAvg = true) {
      if (!countsInAvg) return "neutral";
      const pass = Number(this.state.settings.passingGrade) || 6.0;
      if (value >= pass) return "pass";
      if (value >= pass - 1.0) return "warn";
      return "fail";
    },

    calcAverage(gradesList) {
      const valid = gradesList.filter(g => g.countsInAvg !== false && typeof g.value === "number");
      if (!valid.length) return null;
      const sum = valid.reduce((acc, g) => acc + g.value, 0);
      return sum / valid.length;
    },

    getOverallAverage(termFilter = "all") {
      const list = this.state.grades.filter(g => termFilter === "all" || String(g.term) === String(termFilter));
      return this.calcAverage(list);
    },

    getSubjectAverage(subjectId, termFilter = "all") {
      const list = this.state.grades.filter(g => g.subjectId === subjectId && (termFilter === "all" || String(g.term) === String(termFilter)));
      return this.calcAverage(list);
    },

    calcNeededGrade(gradesList, target) {
      const valid = gradesList.filter(g => g.countsInAvg !== false);
      if (!valid.length) return target;
      const sum = valid.reduce((acc, g) => acc + g.value, 0);
      const needed = target * (valid.length + 1) - sum;
      return Math.round(needed * 100) / 100;
    },

    getAttendanceStats() {
      const absences = this.state.absences.filter(a => a.type === "absence").length;
      const delays = this.state.absences.filter(a => a.type === "delay").length;
      const earlyExits = this.state.absences.filter(a => a.type === "earlyExit").length;
      const partialAbsences = this.state.absences.filter(a => a.type === "partialAbsence").length;
      const unjustified = this.state.absences.filter(a => !a.justified).length;
      const totalDays = Number(this.state.settings.totalSchoolDays) || 200;
      const missedEquivalent = absences + delays * 0.2 + earlyExits * 0.35 + partialAbsences * 0.4;
      const rate = Math.max(0, Math.min(100, ((totalDays - missedEquivalent) / totalDays) * 100));
      return { absences, delays, earlyExits, partialAbsences, unjustified, rate };
    },

    upsert(collection, item) {
      const arr = this.state[collection];
      const idx = arr.findIndex(x => x.id === item.id);
      if (idx >= 0) arr[idx] = item;
      else arr.unshift(item);
      this.save();
    },

    remove(collection, id) {
      this.state[collection] = this.state[collection].filter(x => x.id !== id);
      this.save();
    },

    clearAll() {
      const s = this.state.settings;
      this.state = createEmptyRegister({
        name: s.studentName,
        school: s.schoolName,
        grade: s.className,
        username: s.username
      });
      this.state.settings.theme = s.theme;
      this.state.settings.language = s.language;
      this.state.settings.viewStyle = s.viewStyle || "default";
      this.state.settings.passingGrade = s.passingGrade;
      this.state.settings.targetAverage = s.targetAverage;
      this.save();
    },

    /* Replace entire personal register with OCR-scanned dataset (preserving profile/settings & community) */
    replaceAllFromScan(scanned) {
      const prevSettings = Object.assign({}, this.state.settings);
      const prevCommunity = Array.isArray(this.state.communityPosts) ? this.state.communityPosts : createDefaultCommunityPosts();

      const fresh = createEmptyRegister({
        name: prevSettings.studentName,
        school: prevSettings.schoolName,
        grade: prevSettings.className,
        username: prevSettings.username
      });
      fresh.settings = prevSettings;
      fresh.communityPosts = prevCommunity;

      const palette = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#ef6c00", "#00796b", "#0277bd", "#ad1457", "#455a64"];
      const subMap = new Map();
      const getOrCreateSubId = name => {
        const clean = String(name || "").trim();
        if (!clean) return "";
        const key = clean.toLowerCase();
        if (subMap.has(key)) return subMap.get(key);
        const id = uid("sub");
        const color = palette[fresh.subjects.length % palette.length];
        fresh.subjects.push({ id, name: clean, teacher: "", color });
        subMap.set(key, id);
        return id;
      };

      (scanned.subjects || []).forEach(s => getOrCreateSubId(typeof s === "string" ? s : s.name));

      (scanned.grades || []).forEach(g => {
        const parsed = this.parseGradeInput(g.display || g.value);
        if (!parsed) return;
        const subjectId = getOrCreateSubId(g.subject || "Generale");
        fresh.grades.push({
          id: uid("g"),
          subjectId,
          value: parsed.value,
          display: parsed.display,
          type: g.type || "written",
          term: Number(g.term) === 2 ? 2 : 1,
          date: g.date || offsetDate(0),
          description: String(g.description || "").trim(),
          countsInAvg: g.countsInAvg !== false
        });
      });

      // If averages were detected for subjects with no individual grades, import them as summary grades so averages are preserved
      (scanned.averages || []).forEach(avg => {
        const subjectId = getOrCreateSubId(avg.subject || "Media Generale");
        const hasIndividual = fresh.grades.some(g => g.subjectId === subjectId);
        if (!hasIndividual && typeof avg.value === "number") {
          const parsed = this.parseGradeInput(avg.value);
          if (parsed) {
            fresh.grades.push({
              id: uid("g"),
              subjectId,
              value: parsed.value,
              display: Number(avg.value).toFixed(2).replace(/\.00$/, ""),
              type: "written",
              term: 1,
              date: avg.date || offsetDate(0),
              description: "Media importata da scansione OCR",
              countsInAvg: true
            });
          }
        }
      });

      (scanned.absences || []).forEach(a => {
        fresh.absences.push({
          id: uid("ab"),
          type: ["absence", "delay", "earlyExit", "partialAbsence"].includes(a.type) ? a.type : "absence",
          date: a.date || offsetDate(0),
          time: String(a.time || "").trim(),
          reason: String(a.reason || "").trim(),
          justified: !!a.justified
        });
      });

      (scanned.agenda || []).forEach(item => {
        const subjectId = getOrCreateSubId(item.subject || "Generale");
        fresh.agenda.push({
          id: uid("a"),
          subjectId,
          kind: ["homework", "exam", "project", "reminder"].includes(item.kind) ? item.kind : "homework",
          title: String(item.title || "Compito").trim(),
          details: String(item.details || "").trim(),
          dueDate: item.dueDate || offsetDate(1),
          priority: item.priority || "medium",
          done: !!item.done
        });
      });

      (scanned.notes || []).forEach(n => {
        const subjectId = n.subject ? getOrCreateSubId(n.subject) : "";
        fresh.notes.push({
          id: uid("n"),
          category: ["merit", "annotation", "disciplinary", "personal"].includes(n.category) ? n.category : "annotation",
          subjectId,
          author: String(n.author || "Docente").trim(),
          date: n.date || offsetDate(0),
          content: String(n.content || "").trim(),
          acknowledged: !!n.acknowledged
        });
      });

      this.state = fresh;
      this.save();
    },

    /* Selective replacement from 4-step Myke JSON Import (only replaces steps that were provided; skipped steps remain untouched) */
    importFromJsonSteps(payload) {
      const st = this.state;
      const palette = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#ef6c00", "#00796b", "#0277bd", "#ad1457", "#455a64", "#5d4037", "#00838f", "#283593"];

      const getOrCreateSubjectId = name => {
        const clean = String(name || "").trim();
        if (!clean) return "";
        const found = st.subjects.find(s => s.name.toLowerCase() === clean.toLowerCase());
        if (found) return found.id;
        const newSub = {
          id: uid("sub"),
          name: clean,
          teacher: "",
          color: palette[st.subjects.length % palette.length]
        };
        st.subjects.push(newSub);
        return newSub.id;
      };

      // Step 1: Grades — replace old grades if provided
      if (Array.isArray(payload.grades)) {
        const newGrades = [];
        payload.grades.forEach(g => {
          const subjectId = getOrCreateSubjectId(g.subject || "Generale");
          const numericVal = typeof g.value === "number" && !isNaN(g.value) ? g.value : null;
          const parsed = this.parseGradeInput(g.display || numericVal);
          const finalVal = numericVal != null ? Math.min(10, Math.max(1, numericVal)) : (parsed ? parsed.value : null);
          if (finalVal == null) return;
          newGrades.push({
            id: uid("g"),
            subjectId,
            value: finalVal,
            display: String(g.display || (parsed ? parsed.display : finalVal)),
            type: ["written", "oral", "practical"].includes(g.type) ? g.type : "written",
            term: Number(g.term) === 2 ? 2 : 1,
            date: g.date || offsetDate(0),
            description: String(g.description || "").trim(),
            countsInAvg: g.countsInAvg !== false
          });
        });
        st.grades = newGrades;
      }

      // Step 2: Absences & Delays — replace old absences if provided
      if (Array.isArray(payload.absences)) {
        st.absences = payload.absences.map(a => ({
          id: uid("ab"),
          type: ["absence", "delay", "earlyExit", "partialAbsence"].includes(a.type) ? a.type : "absence",
          date: a.date || offsetDate(0),
          time: String(a.time || "").trim(),
          reason: String(a.reason || "").trim(),
          justified: !!a.justified
        }));
      }

      // Step 3: Reminders (Promemoria) — replace existing reminders if provided
      if (Array.isArray(payload.reminders)) {
        const keepOtherAgenda = st.agenda.filter(item => item.kind !== "reminder" && item.kind !== "exam");
        const importedReminders = payload.reminders.map(r => ({
          id: uid("a"),
          subjectId: getOrCreateSubjectId(r.subject || "Generale"),
          kind: r.kind === "exam" ? "exam" : "reminder",
          title: String(r.title || "Promemoria").trim(),
          details: String(r.details || "").trim(),
          dueDate: r.dueDate || offsetDate(1),
          priority: ["low", "medium", "high"].includes(r.priority) ? r.priority : "medium",
          done: !!r.done
        }));
        st.agenda = [...importedReminders, ...keepOtherAgenda];
      }

      // Step 4: Homework (Compiti) — replace existing homework/projects if provided
      if (Array.isArray(payload.homework)) {
        const keepOtherAgenda = st.agenda.filter(item => item.kind !== "homework" && item.kind !== "project");
        const importedHw = payload.homework.map(h => ({
          id: uid("a"),
          subjectId: getOrCreateSubjectId(h.subject || "Generale"),
          kind: h.kind === "project" ? "project" : "homework",
          title: String(h.title || "Compito").trim(),
          details: String(h.details || "").trim(),
          dueDate: h.dueDate || offsetDate(1),
          priority: ["low", "medium", "high"].includes(h.priority) ? h.priority : "medium",
          done: !!h.done
        }));
        st.agenda = [...importedHw, ...keepOtherAgenda];
      }

      // Prune subjects that are no longer referenced by any grade, agenda, lesson, note, or timetable slot
      const usedSubjectIds = new Set([
        ...st.grades.map(x => x.subjectId),
        ...st.agenda.map(x => x.subjectId),
        ...st.lessons.map(x => x.subjectId),
        ...st.notes.map(x => x.subjectId),
        ...st.timetable.map(x => x.subjectId)
      ]);
      st.subjects = st.subjects.filter(s => usedSubjectIds.has(s.id));

      this.save();
    },

    exportJSON() {
      return JSON.stringify(this.state, null, 2);
    },

    importJSON(raw) {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.grades)) {
        throw new Error("Invalid MyStudy backup file");
      }
      this.state = normalizeRegister(parsed, this.user || {});
      this.save();
    }
  };

  window.MyStudyStore = store;
})();
