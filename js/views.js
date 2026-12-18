/* All views for MyStudy (Dashboard, Grades, Agenda, Absences, Notes, Timetable, Lessons, Notices, Settings) */
(function () {
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    const dt = new Date(y, m - 1, d);
    const lang = window.MyStudyStore.state.settings.language === "it" ? "it-IT" : "en-US";
    return dt.toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" });
  }

  function formatFullToday() {
    const lang = window.MyStudyStore.state.settings.language === "it" ? "it-IT" : "en-US";
    return new Date().toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return t("goodMorning");
    if (h < 18) return t("goodAfternoon");
    return t("goodEvening");
  }

  function formatShortSlashDate(iso) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}`;
  }

  function formatSmartType(type) {
    const it = window.MyStudyStore.state.settings.language === "it";
    if (type === "oral") return it ? "Orale" : "Oral";
    if (type === "practical") return it ? "Pratico" : "Practical";
    return it ? "Scritto/Grafico" : "Written/Graphic";
  }

  const MINI_CAL_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const MINI_EDIT_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  const BACK_ARROW_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;

  /* Local UI filter state */
  const uiState = {
    gradeTerm: "all",
    gradeType: "all",
    gradeTab: "bySubject",
    expandedSubjects: {},
    agendaFilter: "all",
    agendaSubject: "all",
    agendaDate: null,
    absenceFilter: "all",
    noteFilter: "all",
    lessonSubject: "all",
    lessonSearch: "",
    communityCategory: "all",
    communitySearch: "",
    expandedNews: {},
    openComments: {},
    smartDayOffset: 0,
    smartAgendaOffset: null,
    smartAgendaCat: "all",
    smartGradesTab: "latest",
    smartSubjectId: null,
    smartSubjectTab: "latest"
  };

  window.MyStudyViews = {
    uiState,
    esc,
    formatDate,
    formatShortSlashDate,
    formatSmartType,

    _isSmart() {
      return window.MyStudyStore.state.settings.viewStyle === "smart";
    },

    _wrapSmartPage(title, innerHtml, backNav = "registro") {
      if (!this._isSmart()) return innerHtml;
      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-header-back-row" style="margin-bottom:0;">
              ${backNav ? `<button class="smart-back-btn" data-nav="${backNav}" type="button" aria-label="Back">${BACK_ARROW_SVG}</button>` : ""}
              <h2 class="smart-curved-title" style="flex:1;">${esc(title)}</h2>
            </div>
          </div>
          <div class="smart-sheet">${innerHtml}</div>
        </div>
      `;
    },

    /* ==================== 1. HOME / DASHBOARD ==================== */
    dashboard() {
      if (window.MyStudyStore.state.settings.viewStyle === "smart") {
        return this.smartOggi();
      }
      return this._classicDashboard();
    },

    /* ==================== 1B. MYSTUDY SMART — REGISTRO ==================== */
    registro() {
      const store = window.MyStudyStore;
      const st = store.state;
      const hideAvg = st.settings.hideAverages;
      const overallAvg = store.getOverallAverage("all");
      const term1Avg = store.getOverallAverage("1");
      const term2Avg = store.getOverallAverage("2");
      const pass = Number(st.settings.passingGrade) || 6.0;

      const avgColor = avg => {
        if (hideAvg || avg == null) return "#a3a3a3";
        if (avg >= pass) return "#6bbf24";
        if (avg >= pass - 1) return "#ea9215";
        return "#dc2626";
      };

      const pillClass = avg => {
        if (hideAvg || avg == null) return "empty";
        if (avg >= pass) return "pass";
        if (avg >= pass - 1) return "warn";
        return "fail";
      };

      const r = 45;
      const circ = 2 * Math.PI * r;
      const pct = overallAvg != null ? Math.max(0, Math.min(1, overallAvg / 10)) : 0;
      const offset = hideAvg ? circ : circ * (1 - pct);
      const ringStroke = avgColor(overallAvg);

      const recentGrades = st.grades.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

      const countType = type => st.absences.filter(a => a.type === type).length;
      const countUnjust = type => st.absences.filter(a => a.type === type && !a.justified).length;

      const absCount = countType("absence");
      const absUnj = countUnjust("absence");
      const delCount = countType("delay");
      const delUnj = countUnjust("delay");
      const parCount = countType("partialAbsence");
      const parUnj = countUnjust("partialAbsence");
      const exitCount = countType("earlyExit");
      const exitUnj = countUnjust("earlyExit");

      const pendingAgendaCount = st.agenda.filter(a => !a.done).length;
      const notesCount = st.notes.length;

      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-curved-title-row">
              <h2 class="smart-curved-title">${t("smartRegister")}</h2>
              <div class="smart-mode-pills">
                <button class="smart-mode-pill" data-nav="dashboard" type="button">${t("smartToday")}</button>
                <button class="smart-mode-pill active" data-nav="registro" type="button">${t("smartRegister")}</button>
              </div>
            </div>
          </div>

          <div class="smart-sheet">
            <!-- Media valutazioni + Valutazioni card (matches Smart reference) -->
            <section class="smart-card">
              <div class="smart-card-head">
                <span class="smart-card-title">${t("mediaValutazioni")}</span>
                <button class="btn-icon" id="smart-eye-toggle" type="button" title="${t("hideAvgTitle")}">
                  ${hideAvg ? Icons.eyeOff : Icons.eye}
                </button>
              </div>

              <div class="smart-media-grid">
                <div class="smart-ring" data-nav="grades" style="cursor:pointer;">
                  <svg viewBox="0 0 110 110">
                    <circle class="smart-ring-track" cx="55" cy="55" r="${r}"></circle>
                    <circle class="smart-ring-fill" cx="55" cy="55" r="${r}"
                      stroke="${ringStroke}"
                      stroke-dasharray="${circ.toFixed(2)}"
                      stroke-dashoffset="${offset.toFixed(2)}"></circle>
                  </svg>
                  <div class="smart-ring-center">
                    <span class="smart-ring-num" style="color:${hideAvg ? "var(--text-muted)" : ringStroke}">
                      ${hideAvg ? "••" : (overallAvg != null ? overallAvg.toFixed(1) : "—")}
                    </span>
                    <span class="smart-ring-sub">${st.settings.language === "it" ? "Media" : "Avg"}</span>
                  </div>
                </div>

                <div class="smart-term-bars">
                  <div class="smart-term-item" data-nav="grades" style="cursor:pointer;">
                    <div class="smart-term-pill ${pillClass(term1Avg)}">
                      ${hideAvg ? "•••" : (term1Avg != null ? term1Avg.toFixed(1) : "—")}
                    </div>
                    <span class="smart-term-lbl">${t("term1")}</span>
                  </div>
                  <div class="smart-term-item" data-nav="grades" style="cursor:pointer;">
                    <div class="smart-term-pill ${pillClass(term2Avg)}">
                      ${hideAvg ? "•••" : (term2Avg != null ? term2Avg.toFixed(1) : "0")}
                    </div>
                    <span class="smart-term-lbl">${t("term2")}</span>
                  </div>
                </div>
              </div>

              <div class="smart-card-head" style="margin-bottom:10px;cursor:pointer;" data-nav="grades">
                <span class="smart-card-title">${st.settings.language === "it" ? "Valutazioni" : t("grades")} <span class="smart-arrow">&rarr;</span></span>
              </div>

              ${recentGrades.length ? `
                <div class="smart-grades-mini-grid">
                  ${recentGrades.map(g => {
                    const sub = store.getSubject(g.subjectId);
                    const status = store.getGradeStatus(g.value, g.countsInAvg !== false);
                    return `
                      <div class="smart-grade-mini" data-smart-grade-detail="${g.id}">
                        <div class="smart-pastel-circle ${status}">${esc(g.display || g.value)}</div>
                        <div class="smart-grade-subname">${esc(sub.name)}</div>
                      </div>
                    `;
                  }).join("")}
                </div>
              ` : `<p style="font-size:0.82rem;color:var(--text-secondary);">${t("noGradesDesc")}</p>`}
            </section>

            <!-- Assenze 2x2 Color-Coded Circle Card -->
            <section class="smart-card">
              <div class="smart-card-head" style="cursor:pointer;" data-nav="absences">
                <span class="smart-card-title">${t("absences")} <span class="smart-arrow">&rarr;</span></span>
              </div>

              <div class="smart-abs-grid">
                <div class="smart-abs-item" data-nav="absences">
                  <div class="smart-abs-dot red">${absCount}</div>
                  <div>
                    <div class="smart-abs-title">${st.settings.language === "it" ? "Assenze" : t("absences")}</div>
                    <div class="smart-abs-sub">${absUnj} ${t("toJustify")}</div>
                  </div>
                </div>
                <div class="smart-abs-item" data-nav="absences">
                  <div class="smart-abs-dot orange">${delCount}</div>
                  <div>
                    <div class="smart-abs-title">${st.settings.language === "it" ? "Ritardi" : t("delay")}</div>
                    <div class="smart-abs-sub">${delUnj} ${t("toJustify")}</div>
                  </div>
                </div>
                <div class="smart-abs-item" data-nav="absences">
                  <div class="smart-abs-dot blue">${parCount}</div>
                  <div>
                    <div class="smart-abs-title">${t("partialAbsence")}</div>
                    <div class="smart-abs-sub">${parUnj} ${t("toJustify")}</div>
                  </div>
                </div>
                <div class="smart-abs-item" data-nav="absences">
                  <div class="smart-abs-dot yellow">${exitCount}</div>
                  <div>
                    <div class="smart-abs-title">${st.settings.language === "it" ? "Uscite" : t("earlyExit")}</div>
                    <div class="smart-abs-sub">${exitUnj} ${t("toJustify")}</div>
                  </div>
                </div>
              </div>
            </section>

            <!-- Bottom 2-Column Smart Action Tiles -->
            <div class="smart-links-grid">
              <button class="smart-link-tile" data-nav="notes" type="button">
                <span class="smart-link-tile-title">${t("notes")}</span>
                <div class="smart-link-tile-bottom">
                  <span class="smart-link-tile-meta">${notesCount} ${t("notes").toLowerCase()}</span>
                  <span class="smart-arrow">&rarr;</span>
                </div>
              </button>
              <button class="smart-link-tile" data-nav="agenda" type="button">
                <span class="smart-link-tile-title">${t("agendaShort")}</span>
                <div class="smart-link-tile-bottom">
                  <span class="smart-link-tile-meta">${pendingAgendaCount} ${t("pending").toLowerCase()}</span>
                  <span class="smart-arrow">&rarr;</span>
                </div>
              </button>
              <button class="smart-link-tile" data-nav="myke" type="button">
                <span class="smart-link-tile-title">${t("myke")}</span>
                <div class="smart-link-tile-bottom">
                  <span class="smart-link-tile-meta">${st.settings.language === "it" ? "Tutor studio" : "Study coach"}</span>
                  <span class="smart-arrow">&rarr;</span>
                </div>
              </button>
              <button class="smart-link-tile" data-nav="community" type="button">
                <span class="smart-link-tile-title">${t("community")}</span>
                <div class="smart-link-tile-bottom">
                  <span class="smart-link-tile-meta">${st.settings.language === "it" ? "News scuola" : "School news"}</span>
                  <span class="smart-arrow">&rarr;</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      `;
    },

    /* ==================== 1C. MYSTUDY SMART — OGGI ==================== */
    smartOggi() {
      const store = window.MyStudyStore;
      const st = store.state;
      const it = st.settings.language === "it";
      const dayNames = t("daysShort");

      const selectedOffset = Number(uiState.smartDayOffset) || 0;
      const selectedIso = store.offsetDate(selectedOffset);

      const days = [];
      for (let off = -3; off <= 3; off++) {
        const iso = store.offsetDate(off);
        const dt = new Date(iso + "T00:00:00");
        days.push({ off, iso, num: dt.getDate(), dow: dayNames[dt.getDay()] });
      }

      const unjustItem = st.absences.find(a => !a.justified);
      const att = store.getAttendanceStats();

      // Tasks for selected day, or next upcoming pending tasks
      const dayTasks = st.agenda.filter(a => a.dueDate === selectedIso);
      const displayTasks = dayTasks.length
        ? dayTasks
        : st.agenda.filter(a => !a.done).slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);

      const recentGrades = st.grades.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-curved-title-row">
              <h2 class="smart-curved-title">${t("smartToday")}</h2>
              <div class="smart-mode-pills">
                <button class="smart-mode-pill active" data-nav="dashboard" type="button">${t("smartToday")}</button>
                <button class="smart-mode-pill" data-nav="registro" type="button">${t("smartRegister")}</button>
              </div>
            </div>

            <div class="smart-day-strip">
              ${days.map(d => `
                <button class="smart-day-btn ${d.off === selectedOffset ? "selected" : ""}" data-smart-day="${d.off}" type="button">
                  <span class="smart-day-dow">${esc(d.dow)}</span>
                  <span class="smart-day-num">${d.num}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="smart-sheet">
            <!-- Amber Unjustified Alert Banner (or Green OK pill) -->
            ${unjustItem ? `
              <button class="smart-alert-banner" data-nav="absences" type="button">
                <div>
                  <div class="smart-alert-title">${t(unjustItem.type)}</div>
                  <div class="smart-alert-sub">${t("toJustify")} &middot; ${formatDate(unjustItem.date)}${unjustItem.time ? ` (${esc(unjustItem.time)})` : ""}</div>
                </div>
                <span class="smart-alert-icon">${Icons.absences}</span>
              </button>
            ` : `
              <button class="smart-alert-banner ok" data-nav="absences" type="button">
                <div>
                  <div class="smart-alert-title">${t("allJustified")}</div>
                  <div class="smart-alert-sub">${t("attendanceRate")}: ${att.rate.toFixed(1)}%</div>
                </div>
                <span class="smart-alert-icon">${Icons.check}</span>
              </button>
            `}

            <!-- Compiti Section -->
            <div class="smart-section-row">
              <span class="smart-section-heading">${it ? "Compiti" : t("homework")}</span>
              <button class="smart-see-all" data-nav="agenda" type="button">${it ? "Vedi Tutti" : t("viewAll")} &rarr;</button>
            </div>
            <section class="smart-card">
              ${displayTasks.length ? displayTasks.map(item => {
                const sub = store.getSubject(item.subjectId);
                return `
                  <div style="display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);" class="${item.done ? "done" : ""}">
                    <button class="task-checkbox ${item.done ? "checked" : ""}" data-toggle-task="${item.id}" type="button" aria-label="${t("markDone")}">
                      ${item.done ? Icons.check : ""}
                    </button>
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:0.84rem;font-weight:800;text-transform:uppercase;letter-spacing:0.02em;">${esc(sub.name)}</div>
                      <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">${formatDate(item.dueDate)} &middot; ${t(item.kind || "homework")}</div>
                      <div style="font-size:0.88rem;margin-top:4px;${item.done ? "text-decoration:line-through;opacity:0.6;" : ""}">${esc(item.title)}</div>
                    </div>
                  </div>
                `;
              }).join("") : `
                <div style="font-size:0.84rem;color:var(--text-secondary);">${it ? "Nessun compito in programma." : "No tasks scheduled."}</div>
              `}
            </section>

            <!-- Valutazioni Section -->
            <div class="smart-section-row">
              <span class="smart-section-heading">${it ? "Valutazioni" : t("grades")}</span>
              <button class="smart-see-all" data-nav="grades" type="button">${it ? "Vedi Tutti" : t("viewAll")} &rarr;</button>
            </div>
            ${recentGrades.length ? `
              <div class="smart-grade-carousel">
                ${recentGrades.map(g => {
                  const sub = store.getSubject(g.subjectId);
                  const status = store.getGradeStatus(g.value, g.countsInAvg !== false);
                  return `
                    <div class="smart-grade-square" data-smart-grade-detail="${g.id}">
                      <div class="smart-pastel-circle ${status}">${esc(g.display || g.value)}</div>
                      <div>
                        <div class="smart-grade-subname">${esc(sub.name)}</div>
                        <div style="font-size:0.74rem;color:var(--text-secondary);margin-top:3px;">${formatSmartType(g.type)} &middot; ${formatShortSlashDate(g.date)}</div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            ` : `
              <div class="smart-card" style="font-size:0.84rem;color:var(--text-secondary);">
                ${it ? "Nessuna valutazione inserita." : "No grades recorded yet."}
              </div>
            `}
          </div>
        </div>
      `;
    },

    _classicDashboard() {
      const store = window.MyStudyStore;
      const st = store.state;
      const hideAvg = st.settings.hideAverages;
      const overallAvg = store.getOverallAverage("all");
      const pendingAgenda = st.agenda.filter(a => !a.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const att = store.getAttendanceStats();
      const unreadNotesCount = st.notes.filter(n => !n.acknowledged).length;
      const unreadNoticesCount = st.notices.filter(n => !n.read).length;

      // Subject stats
      let passingSub = 0;
      let failingSub = 0;
      st.subjects.forEach(s => {
        const a = store.getSubjectAverage(s.id);
        if (a != null) {
          if (a >= (Number(st.settings.passingGrade) || 6)) passingSub++;
          else failingSub++;
        }
      });

      const recentGrades = st.grades.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
      const todayDow = new Date().getDay(); // 0=Sun..6=Sat
      const todaySlots = st.timetable
        .filter(slot => Number(slot.day) === todayDow)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const firstName = (st.settings.studentName || "Student").split(" ")[0];

      return `
        <section class="hero-banner">
          <div class="hero-copy">
            <div class="hero-date">${esc(formatFullToday())}</div>
            <h2 class="hero-greeting">${esc(getGreeting())}, ${esc(firstName)}!</h2>
            <p class="hero-meta">${esc(st.settings.className)} &middot; ${esc(st.settings.schoolName)}</p>
          </div>
          <div class="hero-quick-stats">
            <div class="hero-stat-pill" data-nav="grades">
              <div class="hero-stat-val">${hideAvg ? "•••" : (overallAvg != null ? overallAvg.toFixed(2) : "—")}</div>
              <div class="hero-stat-lbl">${t("overallAverage")}</div>
            </div>
            <div class="hero-stat-pill" data-nav="agenda">
              <div class="hero-stat-val">${pendingAgenda.length}</div>
              <div class="hero-stat-lbl">${t("pendingTasks")}</div>
            </div>
            <div class="hero-stat-pill" data-nav="absences">
              <div class="hero-stat-val">${att.rate.toFixed(0)}%</div>
              <div class="hero-stat-lbl">${t("attendanceRate")}</div>
            </div>
          </div>
        </section>

        <!-- Quick Shortcuts -->
        <section class="cv-shortcuts">
          <button class="shortcut-tile" data-nav="grades" type="button">
            <span class="shortcut-icon" style="background:var(--grade-pass-bg);color:var(--grade-pass);">${Icons.grades}</span>
            <span class="shortcut-label">${t("grades")}</span>
          </button>
          <button class="shortcut-tile" data-nav="agenda" type="button">
            ${pendingAgenda.length ? `<span class="shortcut-count">${pendingAgenda.length}</span>` : ""}
            <span class="shortcut-icon" style="background:var(--primary-soft);color:var(--primary);">${Icons.agenda}</span>
            <span class="shortcut-label">${t("agendaShort")}</span>
          </button>
          <button class="shortcut-tile" data-nav="absences" type="button">
            ${att.unjustified ? `<span class="shortcut-count">${att.unjustified}</span>` : ""}
            <span class="shortcut-icon" style="background:var(--grade-warn-bg);color:var(--grade-warn);">${Icons.absences}</span>
            <span class="shortcut-label">${t("absences")}</span>
          </button>
          <button class="shortcut-tile" data-nav="notes" type="button">
            ${unreadNotesCount ? `<span class="shortcut-count">${unreadNotesCount}</span>` : ""}
            <span class="shortcut-icon" style="background:var(--accent-purple-bg);color:var(--accent-purple);">${Icons.notes}</span>
            <span class="shortcut-label">${t("notes")}</span>
          </button>
          <button class="shortcut-tile" data-nav="timetable" type="button">
            <span class="shortcut-icon" style="background:var(--grade-neutral-bg);color:var(--grade-neutral);">${Icons.timetable}</span>
            <span class="shortcut-label">${t("timetable")}</span>
          </button>
          <button class="shortcut-tile" data-nav="notices" type="button">
            ${unreadNoticesCount ? `<span class="shortcut-count">${unreadNoticesCount}</span>` : ""}
            <span class="shortcut-icon" style="background:var(--accent-teal-bg);color:var(--accent-teal);">${Icons.notices}</span>
            <span class="shortcut-label">${t("notices")}</span>
          </button>
        </section>

        <div class="dashboard-grid">
          <div class="dashboard-col">
            <!-- Overall Average Widget -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${Icons.grades} ${t("overallAverage")}</div>
                <button class="card-link" data-nav="grades" type="button">${t("viewAll")} &rarr;</button>
              </div>
              <div class="avg-ring-wrap">
                ${window.MyStudyCharts.renderAverageRing(overallAvg, hideAvg, 114)}
                <div class="avg-meta-grid">
                  <div class="mini-stat">
                    <div class="mini-stat-val">${st.grades.length}</div>
                    <div class="mini-stat-lbl">${t("totalGrades")}</div>
                  </div>
                  <div class="mini-stat">
                    <div class="mini-stat-val" style="color:var(--grade-pass)">${passingSub}</div>
                    <div class="mini-stat-lbl">${t("passingSubjects")}</div>
                  </div>
                  <div class="mini-stat">
                    <div class="mini-stat-val" style="color:${failingSub ? "var(--grade-fail)" : "var(--text)"}">${failingSub}</div>
                    <div class="mini-stat-lbl">${t("failingSubjects")}</div>
                  </div>
                  <div class="mini-stat">
                    <div class="mini-stat-val">${Number(st.settings.targetAverage).toFixed(1)}</div>
                    <div class="mini-stat-lbl">${t("targetAvg")}</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Recent Grades Widget -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${t("recentGrades")}</div>
                <button class="btn btn-sm btn-secondary" data-open-modal="grade" type="button">+ ${t("add")}</button>
              </div>
              ${recentGrades.length ? `
                <div class="recent-grades-list">
                  ${recentGrades.map(g => this._gradeRow(g, false)).join("")}
                </div>
              ` : `<div class="empty-state" style="padding:18px;"><p class="empty-desc" style="margin:0">${t("noGradesDesc")}</p></div>`}
            </div>

            <!-- Today's Timetable -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${Icons.timetable} ${t("todayTimetable")}</div>
                <button class="card-link" data-nav="timetable" type="button">${t("viewAll")} &rarr;</button>
              </div>
              ${todaySlots.length ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${todaySlots.map(slot => {
                    const sub = store.getSubject(slot.subjectId);
                    return `
                      <div class="timetable-slot" style="border-left-color:${esc(sub.color)}" data-edit-slot="${slot.id}">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                          <span class="slot-subject">${esc(sub.name)}</span>
                          <span class="slot-time">${esc(slot.startTime)} – ${esc(slot.endTime)}</span>
                        </div>
                        <div class="slot-room">${esc(slot.room || "")}${sub.teacher ? ` &middot; ${esc(sub.teacher)}` : ""}</div>
                      </div>
                    `;
                  }).join("")}
                </div>
              ` : `<p style="font-size:0.84rem;color:var(--text-secondary);">${t("noClassesToday")}</p>`}
            </div>
          </div>

          <div class="dashboard-col">
            <!-- Upcoming Homework & Exams -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${Icons.agenda} ${t("upcomingAgenda")}</div>
                <button class="btn btn-sm btn-secondary" data-open-modal="agenda" type="button">+ ${t("add")}</button>
              </div>
              ${pendingAgenda.length ? pendingAgenda.slice(0, 5).map(item => this._agendaRow(item, true)).join("") : `
                <div class="empty-state" style="padding:18px;">
                  <p class="empty-desc" style="margin:0">${t("noAgendaDesc")}</p>
                </div>
              `}
            </div>

            <!-- Attendance Summary -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${Icons.absences} ${t("attendanceSummary")}</div>
                <button class="card-link" data-nav="absences" type="button">${t("viewAll")} &rarr;</button>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;">
                <span style="font-size:0.84rem;font-weight:700;">${t("attendanceRate")}</span>
                <span style="font-size:1.15rem;font-weight:800;color:${att.rate >= 75 ? "var(--grade-pass)" : "var(--grade-fail)"}">${att.rate.toFixed(1)}%</span>
              </div>
              <div class="attendance-bar-track">
                <div class="attendance-bar-fill" style="width:${att.rate.toFixed(1)}%;background:${att.rate >= 75 ? "var(--grade-pass)" : "var(--grade-fail)"}"></div>
              </div>
              <p style="font-size:0.75rem;color:var(--text-muted);margin-bottom:12px;">${t("attendanceRuleHint")}</p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
                <div class="mini-stat">
                  <div class="mini-stat-val" style="color:var(--grade-fail)">${att.absences}</div>
                  <div class="mini-stat-lbl">${t("absence")}</div>
                </div>
                <div class="mini-stat">
                  <div class="mini-stat-val" style="color:var(--grade-warn)">${att.delays}</div>
                  <div class="mini-stat-lbl">${t("delay")}</div>
                </div>
                <div class="mini-stat">
                  <div class="mini-stat-val" style="color:var(--grade-neutral)">${att.earlyExits}</div>
                  <div class="mini-stat-lbl">${t("earlyExit")}</div>
                </div>
              </div>
            </div>

            <!-- Notes & Notices Highlight -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${Icons.community} ${t("community")}</div>
                <button class="card-link" data-nav="community" type="button">${t("viewAll")} &rarr;</button>
              </div>
              ${(st.communityPosts || []).slice(0, 2).map(post => {
                const isIt = st.settings.language === "it";
                const headline = (isIt && post.titleIt) ? post.titleIt : post.title;
                return `
                  <div style="padding:10px 12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border);margin-bottom:8px;cursor:pointer;" data-nav="community">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                      <span class="badge ${this._communityBadgeClass(post.category)}">${esc(post.source)}</span>
                      <span style="font-size:0.73rem;color:var(--text-muted);">${formatDate(post.date)}</span>
                    </div>
                    <p style="font-size:0.84rem;font-weight:700;color:var(--text);">${esc(headline)}</p>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      `;
    },

    /* ==================== 2. GRADES (VOTI) ==================== */
    grades() {
      if (window.MyStudyStore.state.settings.viewStyle === "smart") {
        return this.smartGrades();
      }
      return this._classicGrades();
    },

    /* ==================== 2B. MYSTUDY SMART — VALUTAZIONI ==================== */
    smartGrades() {
      const store = window.MyStudyStore;
      const st = store.state;
      const it = st.settings.language === "it";
      const hideAvg = st.settings.hideAverages;
      const tab = uiState.smartGradesTab || "latest";
      const pass = Number(st.settings.passingGrade) || 6.0;

      const filteredGrades = st.grades.filter(g => {
        if (tab === "term1") return Number(g.term) !== 2;
        if (tab === "term2") return Number(g.term) === 2;
        return true;
      }).sort((a, b) => b.date.localeCompare(a.date));

      const avg = store.calcAverage(filteredGrades);
      const r = 32;
      const circ = 2 * Math.PI * r;
      const pct = avg != null ? Math.max(0, Math.min(1, avg / 10)) : 0;
      const offset = hideAvg ? circ : circ * (1 - pct);
      const ringColor = (hideAvg || avg == null)
        ? "#a3a3a3"
        : avg >= pass ? "#2e7d32" : avg >= pass - 1 ? "#ea9215" : "#c62828";

      const evalWord = filteredGrades.length === 1
        ? (it ? "valutazione" : "grade")
        : (it ? "valutazioni" : "grades");

      const subjectsSorted = st.subjects.slice().sort((a, b) => a.name.localeCompare(b.name));

      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-header-back-row">
              <button class="smart-back-btn" data-nav="registro" type="button" aria-label="Back">${BACK_ARROW_SVG}</button>
              <h2 class="smart-curved-title" style="flex:1;">${it ? "Valutazioni" : t("grades")}</h2>
            </div>

            <div class="smart-filter-pills">
              <button class="smart-filter-pill ${tab === "latest" ? "active" : ""}" data-smart-grades-tab="latest" type="button">${it ? "Ultime valutazioni" : "Latest grades"}</button>
              <button class="smart-filter-pill ${tab === "subjects" ? "active" : ""}" data-smart-grades-tab="subjects" type="button">${it ? "Materie" : "Subjects"}</button>
              <button class="smart-filter-pill ${tab === "term1" ? "active" : ""}" data-smart-grades-tab="term1" type="button">${t("term1")}</button>
              <button class="smart-filter-pill ${tab === "term2" ? "active" : ""}" data-smart-grades-tab="term2" type="button">${t("term2")}</button>
            </div>
          </div>

          <div class="smart-sheet">
            <!-- Media voti generale summary card (Image 2) -->
            <section class="smart-val-summary">
              <div class="smart-val-summary-left">
                <div class="smart-val-summary-title">
                  <span>${it ? "Media voti generale" : "Overall grade average"}</span>
                  <button class="btn-icon" id="smart-eye-toggle" type="button" title="${t("hideAvgTitle")}">${hideAvg ? Icons.eyeOff : Icons.eye}</button>
                </div>
                <div class="smart-val-summary-sub">${filteredGrades.length} ${evalWord}</div>
              </div>
              <div class="smart-ring-sm">
                <svg viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--border)" stroke-width="8"></circle>
                  <circle cx="40" cy="40" r="${r}" fill="none" stroke="${ringColor}" stroke-width="8" stroke-linecap="round"
                    stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
                </svg>
                <span class="smart-ring-sm-num" style="color:${hideAvg ? "var(--text-muted)" : ringColor}">
                  ${hideAvg ? "••" : (avg != null ? avg.toFixed(2) : "—")}
                </span>
              </div>
            </section>

            ${tab === "subjects" ? (
              subjectsSorted.length ? subjectsSorted.map(sub => {
                const subGrades = st.grades.filter(g => g.subjectId === sub.id);
                const subAvg = store.calcAverage(subGrades);
                const status = subAvg == null ? "neutral" : store.getGradeStatus(subAvg, true);
                const subWord = subGrades.length === 1 ? (it ? "valutazione" : "grade") : (it ? "valutazioni" : "grades");
                return `
                  <button class="smart-grade-row-card" data-open-smart-subject="${sub.id}" type="button">
                    <span class="smart-pill-badge ${hideAvg ? "neutral" : status}">
                      ${hideAvg ? "••" : (subAvg != null ? subAvg.toFixed(1) : "—")}
                    </span>
                    <div class="smart-row-main">
                      <div class="smart-row-subject">${esc(sub.name)}</div>
                      <div class="smart-row-meta">
                        <span>${subGrades.length} ${subWord}</span>
                        ${sub.teacher ? `<span>&middot; ${esc(sub.teacher)}</span>` : ""}
                      </div>
                    </div>
                    <span class="smart-chevron-right">&rsaquo;</span>
                  </button>
                `;
              }).join("") : this._emptyState(Icons.grades, t("noData"), t("noGradesDesc"), "grade", t("addGrade"))
            ) : (
              filteredGrades.length ? filteredGrades.map(g => {
                const sub = store.getSubject(g.subjectId);
                const status = store.getGradeStatus(g.value, g.countsInAvg !== false);
                return `
                  <button class="smart-grade-row-card" data-smart-grade-detail="${g.id}" type="button">
                    <span class="smart-pill-badge ${status}">${esc(g.display || g.value)}</span>
                    <div class="smart-row-main">
                      <div class="smart-row-subject">${esc(sub.name)}</div>
                      <div class="smart-row-meta">
                        <span class="smart-meta-chip">${MINI_CAL_SVG} ${formatShortSlashDate(g.date)}</span>
                        <span class="smart-meta-chip">${MINI_EDIT_SVG} ${formatSmartType(g.type)}</span>
                      </div>
                    </div>
                    <span class="smart-chevron-right">&rsaquo;</span>
                  </button>
                `;
              }).join("") : this._emptyState(Icons.grades, t("noData"), t("noGradesDesc"), "grade", t("addGrade"))
            )}
          </div>
        </div>
      `;
    },

    /* ==================== 2C. MYSTUDY SMART — DEDICATED SUBJECT PAGE (Image 3) ==================== */
    subjectDetail() {
      const store = window.MyStudyStore;
      const st = store.state;
      const it = st.settings.language === "it";
      const hideAvg = st.settings.hideAverages;
      const subId = uiState.smartSubjectId || (st.subjects[0] && st.subjects[0].id);
      const sub = store.getSubject(subId);
      const tab = uiState.smartSubjectTab || "latest";

      const subGrades = st.grades.filter(g => {
        if (g.subjectId !== sub.id) return false;
        if (tab === "term1") return Number(g.term) !== 2;
        if (tab === "term2") return Number(g.term) === 2;
        return true;
      }).sort((a, b) => b.date.localeCompare(a.date));

      const avg = store.calcAverage(subGrades);
      const status = (hideAvg || avg == null) ? "neutral" : store.getGradeStatus(avg, true);

      const r = 32;
      const circ = 2 * Math.PI * r;
      const pct = avg != null ? Math.max(0, Math.min(1, avg / 10)) : 0;
      const offset = hideAvg ? circ : circ * (1 - pct);
      const evalWord = subGrades.length === 1 ? (it ? "valutazione" : "grade") : (it ? "valutazioni" : "grades");

      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-header-back-row">
              <button class="smart-back-btn" data-nav="grades" type="button" aria-label="Back">${BACK_ARROW_SVG}</button>
              <h2 class="smart-curved-title" style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sub.name)}</h2>
            </div>

            <div class="smart-filter-pills">
              <button class="smart-filter-pill ${tab === "latest" ? "active" : ""}" data-smart-subject-tab="latest" type="button">${it ? "Ultime valutazioni" : "Latest grades"}</button>
              <button class="smart-filter-pill ${tab === "term1" ? "active" : ""}" data-smart-subject-tab="term1" type="button">${t("term1")}</button>
              <button class="smart-filter-pill ${tab === "term2" ? "active" : ""}" data-smart-subject-tab="term2" type="button">${t("term2")}</button>
            </div>
          </div>

          <div class="smart-sheet">
            <!-- Vibrant Solid Colored Subject Average Banner (Image 3) -->
            <section class="smart-subject-banner ${status}">
              <div class="smart-val-summary-left">
                <div class="smart-val-summary-title">
                  <span>${it ? "Media voti generale" : "Subject average"}</span>
                  <button class="btn-icon" id="smart-eye-toggle" type="button" title="${t("hideAvgTitle")}">${hideAvg ? Icons.eyeOff : Icons.eye}</button>
                </div>
                <div class="smart-val-summary-sub">${subGrades.length} ${evalWord}</div>
              </div>
              <div class="smart-ring-sm">
                <svg viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="${r}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="8"></circle>
                  <circle cx="40" cy="40" r="${r}" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"
                    stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
                </svg>
                <span class="smart-ring-sm-num" style="color:#ffffff;">
                  ${hideAvg ? "••" : (avg != null ? avg.toFixed(1) : "—")}
                </span>
              </div>
            </section>

            ${subGrades.length ? subGrades.map(g => {
              const gStatus = store.getGradeStatus(g.value, g.countsInAvg !== false);
              return `
                <button class="smart-grade-row-card" data-smart-grade-detail="${g.id}" type="button">
                  <span class="smart-pastel-circle ${gStatus}">${esc(g.display || g.value)}</span>
                  <div class="smart-row-main">
                    <div class="smart-row-subject">${esc(sub.name)}</div>
                    <div class="smart-row-meta">
                      <span class="smart-meta-chip">${MINI_CAL_SVG} ${formatShortSlashDate(g.date)}</span>
                      <span class="smart-meta-chip">${MINI_EDIT_SVG} ${formatSmartType(g.type)}</span>
                    </div>
                    <div class="smart-row-term">${Number(g.term) === 2 ? t("term2") : t("term1")}</div>
                  </div>
                  <span class="smart-chevron-right">&rsaquo;</span>
                </button>
              `;
            }).join("") : `
              <div class="smart-card empty-state">
                <p class="empty-desc" style="margin:0;">${t("noGradesDesc")}</p>
              </div>
            `}
          </div>
        </div>
      `;
    },

    _classicGrades() {
      const store = window.MyStudyStore;
      const st = store.state;
      const hideAvg = st.settings.hideAverages;

      const filteredGrades = st.grades.filter(g => {
        if (uiState.gradeTerm !== "all" && String(g.term) !== String(uiState.gradeTerm)) return false;
        if (uiState.gradeType !== "all" && g.type !== uiState.gradeType) return false;
        return true;
      }).sort((a, b) => b.date.localeCompare(a.date));

      const avg = store.calcAverage(filteredGrades);
      const targetAvg = Number(st.settings.targetAverage) || 8.0;
      const passGrade = Number(st.settings.passingGrade) || 6.0;

      const subjectsHtml = st.subjects.map(sub => {
        const subGrades = filteredGrades.filter(g => g.subjectId === sub.id);
        const subAvg = store.calcAverage(subGrades);
        const status = subAvg == null ? "neutral" : store.getGradeStatus(subAvg, true);
        const expanded = !!uiState.expandedSubjects[sub.id];
        const needed = store.calcNeededGrade(subGrades, targetAvg);
        const neededPass = subAvg != null && subAvg < passGrade ? store.calcNeededGrade(subGrades, passGrade) : null;
        const barColor = status === "pass" ? "var(--grade-pass)" : status === "warn" ? "var(--grade-warn)" : status === "fail" ? "var(--grade-fail)" : "var(--grade-neutral)";

        return `
          <div class="subject-card ${expanded ? "expanded" : ""}">
            <div class="subject-card-head" data-toggle-subject="${sub.id}">
              <div class="subject-color-bar" style="background:${esc(sub.color)}"></div>
              <div class="grade-circle ${hideAvg ? "neutral" : status}">
                ${hideAvg ? "••" : (subAvg != null ? subAvg.toFixed(1) : "—")}
              </div>
              <div class="subject-head-info">
                <div class="subject-head-name">${esc(sub.name)}</div>
                <div class="subject-head-sub">${esc(sub.teacher || "")} &middot; ${subGrades.length} ${subGrades.length === 1 ? t("gradeSingle") : t("grades").toLowerCase()}</div>
                <div class="subject-progress-track">
                  <div class="subject-progress-fill" style="width:${hideAvg || subAvg == null ? 0 : (subAvg * 10)}%;background:${barColor}"></div>
                </div>
              </div>
              <button class="btn btn-sm btn-secondary" data-add-grade-subject="${sub.id}" type="button" title="${t("addGrade")}">+</button>
              <span class="subject-chevron">${Icons.chevronDown}</span>
            </div>
            <div class="subject-card-body">
              ${!hideAvg && subAvg != null ? `
                <div class="goal-hint">
                  <span>
                    ${neededPass != null
                      ? `<strong>${t("needForTarget")} ${passGrade.toFixed(1)}:</strong> ${neededPass <= 10 ? neededPass.toFixed(2) : "> 10 (multiple grades)"}`
                      : (subAvg >= targetAvg
                          ? `<strong style="color:var(--grade-pass)">${t("alreadyAbove")} (${targetAvg.toFixed(1)})</strong>`
                          : `<strong>${t("needForTarget")} ${targetAvg.toFixed(1)}:</strong> ${needed <= 10 ? needed.toFixed(2) : "> 10"}`
                        )
                    }
                  </span>
                  <button class="btn btn-sm btn-primary" data-add-grade-subject="${sub.id}" type="button">+ ${t("addGrade")}</button>
                </div>
              ` : `<div style="height:12px"></div>`}
              ${subGrades.length ? `
                <div class="recent-grades-list">
                  ${subGrades.map(g => this._gradeRow(g, true)).join("")}
                </div>
              ` : `<p style="font-size:0.83rem;color:var(--text-secondary);padding:6px 0;">${t("noGradesDesc")}</p>`}
            </div>
          </div>
        `;
      }).join("");

      return `
        <div class="section-header">
          <div class="pill-tabs">
            <button class="pill-tab ${uiState.gradeTab === "bySubject" ? "active" : ""}" data-grade-tab="bySubject" type="button">${t("bySubject")}</button>
            <button class="pill-tab ${uiState.gradeTab === "chronological" ? "active" : ""}" data-grade-tab="chronological" type="button">${t("chronological")}</button>
          </div>
          <button class="btn btn-primary" data-open-modal="grade" type="button">+ ${t("addGrade")}</button>
        </div>

        <div class="filter-bar">
          <button class="chip ${uiState.gradeTerm === "all" ? "active" : ""}" data-grade-term="all" type="button">${t("all")}</button>
          <button class="chip ${uiState.gradeTerm === "1" ? "active" : ""}" data-grade-term="1" type="button">${t("term1")}</button>
          <button class="chip ${uiState.gradeTerm === "2" ? "active" : ""}" data-grade-term="2" type="button">${t("term2")}</button>
          <span style="width:1px;height:18px;background:var(--border);margin:0 4px;"></span>
          <button class="chip ${uiState.gradeType === "all" ? "active" : ""}" data-grade-type="all" type="button">${t("all")}</button>
          <button class="chip ${uiState.gradeType === "written" ? "active" : ""}" data-grade-type="written" type="button">${t("written")}</button>
          <button class="chip ${uiState.gradeType === "oral" ? "active" : ""}" data-grade-type="oral" type="button">${t("oral")}</button>
          <button class="chip ${uiState.gradeType === "practical" ? "active" : ""}" data-grade-type="practical" type="button">${t("practical")}</button>
        </div>

        <!-- Average & Chart Hero Card -->
        <div class="card" style="margin-bottom:18px;">
          <div class="grades-hero-grid">
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
              ${window.MyStudyCharts.renderAverageRing(avg, hideAvg, 122)}
              <span style="font-size:0.76rem;font-weight:700;color:var(--text-secondary);">${filteredGrades.length} ${filteredGrades.length === 1 ? t("gradeSingle") : t("grades").toLowerCase()}</span>
            </div>
            <div>
              <div style="font-size:0.86rem;font-weight:800;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
                <span>${t("gradeTrend")}</span>
                <span class="badge badge-pass">${t("passingThreshold")}: ${passGrade.toFixed(1)}</span>
              </div>
              ${hideAvg
                ? `<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:0.85rem;">${t("averageHidden")}</div>`
                : window.MyStudyCharts.renderGradeTrendChart(filteredGrades, passGrade)}
            </div>
          </div>
        </div>

        ${uiState.gradeTab === "bySubject"
          ? (st.subjects.length
              ? `<div class="subject-cards">${subjectsHtml}</div>`
              : this._emptyState(Icons.grades, t("noData"), t("noGradesDesc"), "grade", t("addGrade")))
          : (filteredGrades.length
              ? `<div class="recent-grades-list">${filteredGrades.map(g => this._gradeRow(g, true)).join("")}</div>`
              : this._emptyState(Icons.grades, t("noData"), t("noGradesDesc"), "grade", t("addGrade"))
            )
        }
      `;
    },

    _gradeRow(g, showActions) {
      const store = window.MyStudyStore;
      const sub = store.getSubject(g.subjectId);
      const status = store.getGradeStatus(g.value, g.countsInAvg !== false);
      const typeLabel = t(g.type || "written");
      return `
        <div class="grade-row">
          <div class="grade-circle sm ${status}" title="${g.countsInAvg === false ? t("doesNotCount") : g.value}">${esc(g.display || g.value)}</div>
          <div class="grade-row-body">
            <div class="grade-row-top">
              <span class="grade-row-subject">${esc(sub.name)}</span>
              <span class="badge badge-muted">${esc(typeLabel)}</span>
              ${g.countsInAvg === false ? `<span class="badge badge-neutral">${t("doesNotCount")}</span>` : ""}
            </div>
            ${g.description ? `<div class="grade-row-desc">${esc(g.description)}</div>` : ""}
            <div class="grade-row-meta">
              <span>${formatDate(g.date)}</span>
              <span>&middot;</span>
              <span>${g.term === 2 ? t("term2") : t("term1")}</span>
            </div>
          </div>
          ${showActions ? `
            <div class="row-actions">
              <button class="btn-icon" data-edit-item="grade:${g.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
              <button class="btn-icon danger" data-delete-item="grades:${g.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
            </div>
          ` : ""}
        </div>
      `;
    },

    /* ==================== 3. AGENDA & HOMEWORK ==================== */
    agenda() {
      if (this._isSmart()) return this.smartAgenda();
      return this._classicAgenda();
    },

    /* ==================== 3B. MYSTUDY SMART — AGENDA (Assistente Virtuale + Color-Strip Cards) ==================== */
    smartAgenda() {
      const store = window.MyStudyStore;
      const st = store.state;
      const it = st.settings.language === "it";
      const s = st.settings;
      const todayIso = store.offsetDate(0);
      const selectedOffset = uiState.smartAgendaOffset; // null = show all dates, number = focused day
      const activeDayIso = selectedOffset != null ? store.offsetDate(selectedOffset) : todayIso;
      const activeDt = new Date(activeDayIso + "T00:00:00");
      const monthName = activeDt.toLocaleDateString(it ? "it-IT" : "en-US", { month: "long" }).toUpperCase();

      const initials = (s.studentName || "MS")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0].toUpperCase())
        .join("") || "MS";

      const dayInitials = it ? ["D", "L", "M", "M", "G", "V", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
      const centerOff = selectedOffset != null ? selectedOffset : 0;
      const days = [];
      for (let off = centerOff - 3; off <= centerOff + 3; off++) {
        const iso = store.offsetDate(off);
        const dt = new Date(iso + "T00:00:00");
        days.push({ off, iso, num: dt.getDate(), dow: dayInitials[dt.getDay()] });
      }

      const warnSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 3 2 20h20L12 3z"/></svg>`;
      const clockSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;

      // Build "Assistente Virtuale" actionable cards (unjustified absences, unread circulars, unread notes, imminent exams)
      const vaCards = [];
      st.absences.filter(a => !a.justified).slice(0, 3).forEach(ab => {
        vaCards.push({
          alert: it ? "GIUSTIFICA MANCANTE" : "JUSTIFICATION NEEDED",
          title: t(ab.type),
          subtitle: ab.reason || (it ? "Da giustificare nel libretto" : "Needs justification"),
          meta: `${formatDate(ab.date)}${ab.time ? ` · ${ab.time}` : ""}`,
          ctaLabel: it ? "GIUSTIFICA" : "JUSTIFY",
          ctaAttr: `data-justify-absence="${ab.id}"`
        });
      });
      st.notices.filter(no => !no.read).slice(0, 3).forEach(no => {
        vaCards.push({
          alert: it ? "CIRCOLARE DA LEGGERE" : "UNREAD CIRCULAR",
          title: no.title,
          subtitle: no.category || (it ? "Bacheca Scuola" : "School Notice"),
          meta: formatDate(no.date),
          ctaLabel: it ? "CONFERMA" : "MARK READ",
          ctaAttr: `data-read-notice="${no.id}"`
        });
      });
      st.notes.filter(n => !n.acknowledged).slice(0, 2).forEach(n => {
        vaCards.push({
          alert: it ? "NOTA DA VISIONARE" : "UNREAD NOTE",
          title: n.author || t(n.category),
          subtitle: n.content.slice(0, 60),
          meta: formatDate(n.date),
          ctaLabel: it ? "CONFERMA" : "ACKNOWLEDGE",
          ctaAttr: `data-ack-note="${n.id}"`
        });
      });
      st.agenda.filter(a => !a.done && a.kind === "exam").slice(0, 2).forEach(ex => {
        const sub = store.getSubject(ex.subjectId);
        vaCards.push({
          alert: it ? "VERIFICA IN ARRIVO" : "UPCOMING EXAM",
          title: sub.name,
          subtitle: ex.title,
          meta: formatDate(ex.dueDate),
          ctaLabel: it ? "PREPARA CON MYKE" : "PREP WITH MYKE",
          ctaAttr: `data-nav="myke"`
        });
      });

      if (!vaCards.length) {
        vaCards.push({
          alert: it ? "TUTTO AGGIORNATO" : "ALL CAUGHT UP",
          title: "MYKE AI",
          subtitle: it ? "Nessuna giustifica o circolare in sospeso." : "No pending justifications or circulars.",
          meta: formatDate(todayIso),
          ctaLabel: it ? "CHIEDI A MYKE" : "ASK MYKE",
          ctaAttr: `data-nav="myke"`
        });
      }

      // Unified Agenda stream: Homework + Exams + Reminders + Circulars (Notices) + Lessons!
      const cat = uiState.smartAgendaCat || "all";
      const unified = [];

      st.agenda.forEach(item => {
        const sub = store.getSubject(item.subjectId);
        const isExam = item.kind === "exam";
        const isReminder = item.kind === "reminder";
        unified.push({
          sortDate: item.dueDate,
          type: isExam ? "exam" : isReminder ? "reminder" : "homework",
          id: item.id,
          done: !!item.done,
          headerTitle: s.className || sub.name,
          headerSub: `${t(item.kind || "homework")}${sub.teacher ? ` · ${sub.teacher}` : ""}`,
          rightPill: sub.name,
          timeText: formatDate(item.dueDate),
          stripColor: isExam ? "red" : isReminder ? "amber" : "green",
          primaryStrip: item.title,
          secondaryStrip: item.details || "",
          secondaryColor: isExam ? "amber" : "red",
          toggleTaskId: item.id
        });
      });

      st.notices.forEach(no => {
        unified.push({
          sortDate: no.date,
          type: "circular",
          id: no.id,
          done: !!no.read,
          headerTitle: no.title,
          headerSub: `${no.category || (it ? "Circolare" : "Circular")} · ${no.read ? t("read") : t("unread")}`,
          rightPill: it ? "CIRCOLARE" : "CIRCULAR",
          timeText: formatDate(no.date),
          stripColor: "blue",
          primaryStrip: no.body,
          secondaryStrip: "",
          readNoticeId: no.read ? "" : no.id
        });
      });

      const filteredStream = unified
        .filter(u => {
          if (cat === "homework" && u.type !== "homework") return false;
          if (cat === "exam" && u.type !== "exam") return false;
          if (cat === "circular" && u.type !== "circular") return false;
          if (cat === "reminder" && u.type !== "reminder") return false;
          if (selectedOffset != null && u.sortDate !== activeDayIso) return false;
          return true;
        })
        .sort((a, b) => a.sortDate.localeCompare(b.sortDate));

      // If filtering a single day returns empty, show hint + quick button to view all dates
      return `
        <div class="smart-page-wrap">
          <div class="smart-curved-header">
            <div class="smart-ag-head-top">
              <div>
                <div class="smart-ag-brand">MyStudy</div>
                <div class="smart-ag-month">${esc(monthName)}</div>
              </div>
              <div class="smart-ag-head-right">
                <button class="smart-back-btn" id="smart-ag-all-dates" type="button" title="${it ? "Mostra tutte le date" : "Show all dates"}">
                  ${Icons.agenda}
                </button>
                <button class="smart-ag-avatar" data-nav="settings" type="button" title="${t("settings")}">${esc(initials)}</button>
              </div>
            </div>

            <div class="smart-day-strip">
              ${days.map(d => `
                <button class="smart-day-btn ${(selectedOffset === null ? d.off === 0 : selectedOffset === d.off) ? "selected" : ""}" data-smart-ag-day="${d.off}" type="button">
                  <span class="smart-day-dow">${esc(d.dow)}</span>
                  <span class="smart-day-num">${d.num}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="smart-sheet">
            <!-- Assistente Virtuale horizontal cards -->
            <div>
              <h3 class="smart-ag-section-title">${t("virtualAssistant")}</h3>
              <div class="smart-va-strip">
                ${vaCards.map(c => `
                  <div class="smart-va-card">
                    <div class="smart-va-top">
                      <span class="smart-va-alert-lbl">${esc(c.alert)}</span>
                      <span class="smart-va-tri">${warnSvg}</span>
                    </div>
                    <div class="smart-va-title">${esc(c.title)}</div>
                    <div style="font-size:0.78rem;color:var(--text-secondary);line-height:1.35;">${esc(c.subtitle)}</div>
                    <div class="smart-va-meta">${clockSvg} <span>${esc(c.meta)}</span></div>
                    <button class="smart-va-cta" ${c.ctaAttr} type="button">${esc(c.ctaLabel)}</button>
                  </div>
                `).join("")}
              </div>
            </div>

            <!-- Unified Agenda Section (Compiti, Verifiche, Promemoria, Circolari) -->
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                <h3 class="smart-ag-section-title" style="margin:0;">${t("agendaShort")}</h3>
                ${selectedOffset != null ? `<button class="chip active" id="smart-ag-all-dates" type="button">${formatDate(activeDayIso)} &times;</button>` : ""}
              </div>

              <div class="filter-bar" style="margin-bottom:12px;">
                <button class="chip ${cat === "all" ? "active" : ""}" data-smart-ag-cat="all" type="button">${t("all")}</button>
                <button class="chip ${cat === "homework" ? "active" : ""}" data-smart-ag-cat="homework" type="button">${it ? "Compiti" : t("homework")}</button>
                <button class="chip ${cat === "exam" ? "active" : ""}" data-smart-ag-cat="exam" type="button">${it ? "Verifiche" : t("examsOnly")}</button>
                <button class="chip ${cat === "reminder" ? "active" : ""}" data-smart-ag-cat="reminder" type="button">${t("reminder")}</button>
                <button class="chip ${cat === "circular" ? "active" : ""}" data-smart-ag-cat="circular" type="button">${t("circulars")}</button>
              </div>

              ${filteredStream.length ? `
                <div style="display:flex;flex-direction:column;gap:12px;">
                  ${filteredStream.map(card => `
                    <article class="smart-ag-card ${card.done ? "done" : ""}">
                      <div class="smart-ag-card-head">
                        <div style="min-width:0;flex:1;">
                          <div class="smart-ag-card-title">${esc(card.headerTitle)}</div>
                          <div class="smart-ag-card-code">${esc(card.headerSub)}</div>
                        </div>
                        <span class="smart-ag-subject-pill">${esc(card.rightPill)}</span>
                      </div>

                      <div class="smart-ag-time-row">
                        <span class="smart-ag-time-left">${clockSvg} <span>${esc(card.timeText)}</span></span>
                        ${card.toggleTaskId ? `
                          <button class="task-checkbox ${card.done ? "checked" : ""}" data-toggle-task="${card.toggleTaskId}" type="button" aria-label="${t("markDone")}">
                            ${card.done ? Icons.check : ""}
                          </button>
                        ` : card.readNoticeId ? `
                          <button class="btn btn-sm btn-primary" data-read-notice="${card.readNoticeId}" type="button">${t("markRead")}</button>
                        ` : ""}
                      </div>

                      <div class="smart-ag-strips">
                        <div class="smart-ag-strip ${card.stripColor}" style="${card.done && card.toggleTaskId ? "text-decoration:line-through;" : ""}">
                          ${esc(card.primaryStrip)}
                        </div>
                        ${card.secondaryStrip ? `
                          <div class="smart-ag-strip ${card.secondaryColor || "red"}">
                            ${esc(card.secondaryStrip)}
                          </div>
                        ` : ""}
                      </div>
                    </article>
                  `).join("")}
                </div>
              ` : `
                <div class="smart-card empty-state">
                  <div class="empty-title">${t("noData")}</div>
                  <div class="empty-desc" style="margin-bottom:${selectedOffset != null ? "12px" : "0"};">
                    ${selectedOffset != null
                      ? (it ? "Nessun impegno o circolare in questa data." : "Nothing scheduled for this date.")
                      : (it ? "Nessun compito, verifica o circolare presente." : "No homework, exams, or circulars yet.")}
                  </div>
                  ${selectedOffset != null ? `<button class="btn btn-sm btn-secondary" id="smart-ag-all-dates" type="button">${it ? "Mostra tutte le date" : "Show all dates"}</button>` : ""}
                </div>
              `}
            </div>
          </div>
        </div>
      `;
    },

    _classicAgenda() {
      const store = window.MyStudyStore;
      const st = store.state;
      const todayStr = store.offsetDate(0);

      // Build 7-day strip starting from yesterday to +5 days
      const days = [];
      for (let i = -1; i <= 5; i++) {
        const iso = store.offsetDate(i);
        const dt = new Date(iso + "T00:00:00");
        const dayTasks = st.agenda.filter(a => a.dueDate === iso);
        days.push({ iso, dt, dayTasks, isToday: iso === todayStr });
      }

      const filtered = st.agenda.filter(a => {
        if (uiState.agendaDate && a.dueDate !== uiState.agendaDate) return false;
        if (uiState.agendaFilter === "pending" && a.done) return false;
        if (uiState.agendaFilter === "completed" && !a.done) return false;
        if (uiState.agendaFilter === "exam" && a.kind !== "exam") return false;
        if (uiState.agendaSubject !== "all" && a.subjectId !== uiState.agendaSubject) return false;
        return true;
      }).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

      // Group by dueDate
      const groups = {};
      filtered.forEach(item => {
        if (!groups[item.dueDate]) groups[item.dueDate] = [];
        groups[item.dueDate].push(item);
      });

      const dayNames = t("daysShort");

      return this._wrapSmartPage(t("agendaShort"), `
        <div class="section-header">
          <div class="pill-tabs">
            <button class="pill-tab ${uiState.agendaFilter === "all" ? "active" : ""}" data-agenda-filter="all" type="button">${t("all")}</button>
            <button class="pill-tab ${uiState.agendaFilter === "pending" ? "active" : ""}" data-agenda-filter="pending" type="button">${t("pending")}</button>
            <button class="pill-tab ${uiState.agendaFilter === "exam" ? "active" : ""}" data-agenda-filter="exam" type="button">${t("examsOnly")}</button>
            <button class="pill-tab ${uiState.agendaFilter === "completed" ? "active" : ""}" data-agenda-filter="completed" type="button">${t("completed")}</button>
          </div>
          <button class="btn btn-primary smart-hide-add" data-open-modal="agenda" type="button">+ ${t("addHomework")}</button>
        </div>

        <!-- Week Strip -->
        <div class="agenda-week-strip">
          ${days.map(d => {
            const isSel = uiState.agendaDate === d.iso;
            const dots = d.dayTasks.slice(0, 3).map(tk => {
              const c = tk.kind === "exam" ? "#9c27b0" : tk.kind === "project" ? "#00897b" : "#d32f2f";
              return `<span class="day-dot" style="background:${isSel ? "#ffffff" : c}"></span>`;
            }).join("");
            return `
              <button class="day-pill ${d.isToday ? "today" : ""} ${isSel ? "selected" : ""}" data-agenda-date="${d.iso}" type="button">
                <span class="day-pill-name">${dayNames[d.dt.getDay()]}</span>
                <span class="day-pill-num">${d.dt.getDate()}</span>
                <span class="day-dots">${dots}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div class="filter-bar">
          <select class="form-select" style="width:auto;min-width:180px;padding:7px 12px;font-size:0.82rem;" id="agenda-subject-filter">
            <option value="all">${t("all")} — ${t("manageSubjects")}</option>
            ${st.subjects.map(s => `<option value="${s.id}" ${uiState.agendaSubject === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
          </select>
          ${uiState.agendaDate ? `<button class="chip active" data-agenda-date="" type="button">${formatDate(uiState.agendaDate)} &times;</button>` : ""}
        </div>

        ${Object.keys(groups).length ? Object.keys(groups).map(dateKey => `
          <div class="timeline-group">
            <div class="timeline-date-label">${formatDate(dateKey)} ${dateKey === todayStr ? `(${t("all") === "All" ? "Today" : "Oggi"})` : ""}</div>
            ${groups[dateKey].map(item => this._agendaRow(item, false)).join("")}
          </div>
        `).join("") : this._emptyState(Icons.agenda, t("noData"), t("noAgendaDesc"), "agenda", t("addHomework"))}
      `, "dashboard");
    },

    _agendaRow(item, compact) {
      const sub = window.MyStudyStore.getSubject(item.subjectId);
      const kindBadge = item.kind === "exam" ? "badge-purple" : item.kind === "project" ? "badge-teal" : item.kind === "reminder" ? "badge-warn" : "badge-fail";
      const prioBadge = item.priority === "high" ? "badge-fail" : item.priority === "medium" ? "badge-warn" : "badge-muted";
      return `
        <div class="task-item ${item.done ? "done" : ""}" style="border-left-color:${esc(sub.color)}">
          <button class="task-checkbox ${item.done ? "checked" : ""}" data-toggle-task="${item.id}" type="button" aria-label="${t("markDone")}">
            ${item.done ? Icons.check : ""}
          </button>
          <div class="task-body">
            <div class="task-top">
              <span class="task-title">${esc(item.title)}</span>
              <span class="badge ${kindBadge}">${t(item.kind || "homework")}</span>
              ${!compact && item.priority ? `<span class="badge ${prioBadge}">${t(item.priority)}</span>` : ""}
            </div>
            ${item.details ? `<div class="task-desc">${esc(item.details)}</div>` : ""}
            <div class="task-meta">
              <strong style="color:${esc(sub.color)}">${esc(sub.name)}</strong>
              <span>&middot;</span>
              <span>${formatDate(item.dueDate)}</span>
            </div>
          </div>
          ${!compact ? `
            <div class="row-actions">
              <button class="btn-icon" data-edit-item="agenda:${item.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
              <button class="btn-icon danger" data-delete-item="agenda:${item.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
            </div>
          ` : ""}
        </div>
      `;
    },

    /* ==================== 4. ABSENCES (ASSENZE) ==================== */
    absences() {
      const store = window.MyStudyStore;
      const att = store.getAttendanceStats();
      const filtered = store.state.absences.filter(a => {
        if (uiState.absenceFilter === "unjustified") return !a.justified;
        if (uiState.absenceFilter !== "all" && a.type !== uiState.absenceFilter) return false;
        return true;
      }).sort((a, b) => b.date.localeCompare(a.date));

      return this._wrapSmartPage(t("absences"), `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon" style="background:var(--grade-fail-bg);color:var(--grade-fail);">${Icons.absences}</span></div>
            <div class="kpi-value" style="color:var(--grade-fail)">${att.absences}</div>
            <div class="kpi-label">${t("absence")}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon" style="background:var(--grade-warn-bg);color:var(--grade-warn);">${Icons.absences}</span></div>
            <div class="kpi-value" style="color:var(--grade-warn)">${att.delays}</div>
            <div class="kpi-label">${t("delay")}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon" style="background:var(--grade-neutral-bg);color:var(--grade-neutral);">${Icons.absences}</span></div>
            <div class="kpi-value" style="color:var(--grade-neutral)">${att.earlyExits}</div>
            <div class="kpi-label">${t("earlyExit")}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">${Icons.notices}</span></div>
            <div class="kpi-value">${att.unjustified}</div>
            <div class="kpi-label">${t("unjustified")}</div>
          </div>
        </div>

        <div class="card" style="margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <strong style="font-size:0.94rem;">${t("attendanceRate")}</strong>
            <strong style="font-size:1.25rem;color:${att.rate >= 75 ? "var(--grade-pass)" : "var(--grade-fail)"}">${att.rate.toFixed(1)}%</strong>
          </div>
          <div class="attendance-bar-track">
            <div class="attendance-bar-fill" style="width:${att.rate.toFixed(1)}%;background:${att.rate >= 75 ? "var(--grade-pass)" : "var(--grade-fail)"}"></div>
          </div>
          <p style="font-size:0.78rem;color:var(--text-secondary);">${t("attendanceRuleHint")}</p>
        </div>

        <div class="section-header">
          <div class="filter-bar" style="margin:0;">
            <button class="chip ${uiState.absenceFilter === "all" ? "active" : ""}" data-abs-filter="all" type="button">${t("all")}</button>
            <button class="chip ${uiState.absenceFilter === "absence" ? "active" : ""}" data-abs-filter="absence" type="button">${t("absence")}</button>
            <button class="chip ${uiState.absenceFilter === "delay" ? "active" : ""}" data-abs-filter="delay" type="button">${t("delay")}</button>
            <button class="chip ${uiState.absenceFilter === "earlyExit" ? "active" : ""}" data-abs-filter="earlyExit" type="button">${t("earlyExit")}</button>
            <button class="chip ${uiState.absenceFilter === "partialAbsence" ? "active" : ""}" data-abs-filter="partialAbsence" type="button">${t("partialAbsence")}</button>
            <button class="chip ${uiState.absenceFilter === "unjustified" ? "active" : ""}" data-abs-filter="unjustified" type="button">${t("unjustified")}</button>
          </div>
          <button class="btn btn-primary smart-hide-add" data-open-modal="absence" type="button">+ ${t("addAbsence")}</button>
        </div>

        ${filtered.length ? filtered.map(ev => {
          const code = ev.type === "absence" ? "A" : ev.type === "delay" ? "R" : ev.type === "partialAbsence" ? "AP" : "U";
          const styleMap = {
            absence: "background:var(--grade-fail-bg);color:var(--grade-fail);",
            delay: "background:var(--grade-warn-bg);color:var(--grade-warn);",
            earlyExit: "background:var(--grade-neutral-bg);color:var(--grade-neutral);",
            partialAbsence: "background:var(--accent-purple-bg);color:var(--accent-purple);"
          };
          return `
            <div class="event-card">
              <div class="event-type-badge" style="${styleMap[ev.type] || styleMap.absence}">${code}</div>
              <div class="event-body">
                <div class="event-title">
                  ${t(ev.type)} ${ev.time ? `<span style="font-weight:600;color:var(--text-secondary);">(${esc(ev.time)})</span>` : ""}
                  <span class="badge ${ev.justified ? "badge-pass" : "badge-fail"}" style="margin-left:6px;">${ev.justified ? t("justified") : t("unjustified")}</span>
                </div>
                <div class="event-sub">${formatDate(ev.date)}${ev.reason ? ` &middot; ${esc(ev.reason)}` : ""}</div>
              </div>
              <div class="row-actions">
                ${!ev.justified ? `<button class="btn btn-sm btn-success" data-justify-absence="${ev.id}" type="button">${t("justifyNow")}</button>` : ""}
                <button class="btn-icon" data-edit-item="absence:${ev.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
                <button class="btn-icon danger" data-delete-item="absences:${ev.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
              </div>
            </div>
          `;
        }).join("") : this._emptyState(Icons.absences, t("noData"), t("noAbsencesDesc"), "absence", t("addAbsence"))}
      `, "registro");
    },

    /* ==================== 5. NOTES (NOTE) ==================== */
    notes() {
      const store = window.MyStudyStore;
      const filtered = store.state.notes.filter(n => uiState.noteFilter === "all" || n.category === uiState.noteFilter)
        .sort((a, b) => b.date.localeCompare(a.date));

      return this._wrapSmartPage(t("notes"), `
        <div class="section-header">
          <div class="filter-bar" style="margin:0;">
            <button class="chip ${uiState.noteFilter === "all" ? "active" : ""}" data-note-filter="all" type="button">${t("all")}</button>
            <button class="chip ${uiState.noteFilter === "merit" ? "active" : ""}" data-note-filter="merit" type="button">${t("merit")}</button>
            <button class="chip ${uiState.noteFilter === "annotation" ? "active" : ""}" data-note-filter="annotation" type="button">${t("annotation")}</button>
            <button class="chip ${uiState.noteFilter === "disciplinary" ? "active" : ""}" data-note-filter="disciplinary" type="button">${t("disciplinary")}</button>
            <button class="chip ${uiState.noteFilter === "personal" ? "active" : ""}" data-note-filter="personal" type="button">${t("personal")}</button>
          </div>
          <button class="btn btn-primary smart-hide-add" data-open-modal="note" type="button">+ ${t("addNote")}</button>
        </div>

        ${filtered.length ? filtered.map(n => {
          const sub = n.subjectId ? store.getSubject(n.subjectId) : null;
          return `
            <div class="note-card ${esc(n.category)}">
              <div class="note-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="badge ${this._noteBadgeClass(n.category)}">${t(n.category)}</span>
                  ${sub ? `<span class="badge badge-muted" style="border-left:3px solid ${esc(sub.color)}">${esc(sub.name)}</span>` : ""}
                  <span class="badge ${n.acknowledged ? "badge-pass" : "badge-warn"}">${n.acknowledged ? t("acknowledged") : t("unread")}</span>
                </div>
                <div class="row-actions">
                  <button class="btn-icon" data-edit-item="note:${n.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
                  <button class="btn-icon danger" data-delete-item="notes:${n.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
                </div>
              </div>
              <div class="note-text">${esc(n.content)}</div>
              <div class="note-footer">
                <span><strong>${esc(n.author || "—")}</strong> &middot; ${formatDate(n.date)}</span>
                ${!n.acknowledged ? `<button class="btn btn-sm btn-primary" data-ack-note="${n.id}" type="button">${Icons.check} ${t("acknowledge")}</button>` : ""}
              </div>
            </div>
          `;
        }).join("") : this._emptyState(Icons.notes, t("noData"), t("noNotesDesc"), "note", t("addNote"))}
      `, "registro");
    },

    _noteBadgeClass(cat) {
      if (cat === "merit") return "badge-pass";
      if (cat === "annotation") return "badge-warn";
      if (cat === "disciplinary") return "badge-fail";
      return "badge-neutral";
    },

    /* ==================== 6. TIMETABLE (ORARIO) ==================== */
    timetable() {
      const store = window.MyStudyStore;
      const daysFull = t("daysFull");
      const todayDow = new Date().getDay();
      const schoolDays = [1, 2, 3, 4, 5, 6];

      return this._wrapSmartPage(t("timetable"), `
        <div class="section-header smart-hide-add">
          <h2 class="section-title">${Icons.timetable} ${t("timetable")}</h2>
          <button class="btn btn-primary" data-open-modal="slot" type="button">+ ${t("addSlot")}</button>
        </div>

        <div class="timetable-grid">
          ${schoolDays.map(d => {
            const slots = store.state.timetable
              .filter(s => Number(s.day) === d)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            return `
              <div class="timetable-col ${todayDow === d ? "today" : ""}">
                <div class="timetable-day-header">
                  <span>${daysFull[d]}</span>
                  <button class="btn-icon smart-hide-add" data-add-slot-day="${d}" title="${t("addSlot")}" type="button">${Icons.plus}</button>
                </div>
                ${slots.length ? slots.map(slot => {
                  const sub = store.getSubject(slot.subjectId);
                  return `
                    <div class="timetable-slot" style="border-left-color:${esc(sub.color)}" data-edit-slot="${slot.id}">
                      <div class="slot-time">${esc(slot.startTime)} – ${esc(slot.endTime)}</div>
                      <div class="slot-subject">${esc(sub.name)}</div>
                      ${slot.room ? `<div class="slot-room">${esc(slot.room)}</div>` : ""}
                    </div>
                  `;
                }).join("") : `<p style="font-size:0.76rem;color:var(--text-muted);text-align:center;margin-top:20px;">—</p>`}
              </div>
            `;
          }).join("")}
        </div>
      `, "registro");
    },

    /* ==================== 7. LESSONS (ARGOMENTI) ==================== */
    lessons() {
      const store = window.MyStudyStore;
      const q = uiState.lessonSearch.trim().toLowerCase();
      const filtered = store.state.lessons.filter(l => {
        if (uiState.lessonSubject !== "all" && l.subjectId !== uiState.lessonSubject) return false;
        if (q) {
          const subName = store.getSubject(l.subjectId).name.toLowerCase();
          if (!l.topic.toLowerCase().includes(q) && !subName.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => b.date.localeCompare(a.date));

      return this._wrapSmartPage(t("lessons"), `
        <div class="section-header">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="search" class="search-input" id="lesson-search-input" placeholder="${t("searchPlaceholder")}" value="${esc(uiState.lessonSearch)}" />
            <select class="form-select" style="width:auto;min-width:170px;padding:8px 12px;font-size:0.84rem;" id="lesson-subject-filter">
              <option value="all">${t("all")} — ${t("manageSubjects")}</option>
              ${store.state.subjects.map(s => `<option value="${s.id}" ${uiState.lessonSubject === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
            </select>
          </div>
          <button class="btn btn-primary smart-hide-add" data-open-modal="lesson" type="button">+ ${t("addLesson")}</button>
        </div>

        ${filtered.length ? filtered.map(l => {
          const sub = store.getSubject(l.subjectId);
          return `
            <div class="note-card" style="border-left-color:${esc(sub.color)}">
              <div class="note-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="color:${esc(sub.color)}">${esc(sub.name)}</strong>
                  <span class="badge badge-muted">${l.hours || 1}h</span>
                  <span style="font-size:0.78rem;color:var(--text-muted);">${formatDate(l.date)}</span>
                </div>
                <div class="row-actions">
                  <button class="btn-icon" data-edit-item="lesson:${l.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
                  <button class="btn-icon danger" data-delete-item="lessons:${l.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
                </div>
              </div>
              <div class="note-text">${esc(l.topic)}</div>
            </div>
          `;
        }).join("") : this._emptyState(Icons.lessons, t("noData"), t("noLessonsDesc"), "lesson", t("addLesson"))}
      `, "registro");
    },

    /* ==================== 8. NOTICES (BACHECA) ==================== */
    notices() {
      const list = window.MyStudyStore.state.notices.slice().sort((a, b) => b.date.localeCompare(a.date));
      return this._wrapSmartPage(t("notices"), `
        <div class="section-header smart-hide-add">
          <h2 class="section-title">${Icons.notices} ${t("notices")}</h2>
          <button class="btn btn-primary" data-open-modal="notice" type="button">+ ${t("addNotice")}</button>
        </div>

        ${list.length ? list.map(no => `
          <div class="note-card" style="border-left-color:${no.read ? "var(--border-strong)" : "var(--primary)"}">
            <div class="note-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-weight:800;font-size:0.96rem;">${esc(no.title)}</span>
                <span class="badge badge-muted">${esc(no.category || "School")}</span>
                <span class="badge ${no.read ? "badge-pass" : "badge-fail"}">${no.read ? t("read") : t("unread")}</span>
              </div>
              <div class="row-actions">
                <button class="btn-icon" data-edit-item="notice:${no.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
                <button class="btn-icon danger" data-delete-item="notices:${no.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
              </div>
            </div>
            <div class="note-text">${esc(no.body)}</div>
            <div class="note-footer">
              <span>${formatDate(no.date)}</span>
              ${!no.read ? `<button class="btn btn-sm btn-primary" data-read-notice="${no.id}" type="button">${Icons.check} ${t("markRead")}</button>` : ""}
            </div>
          </div>
        `).join("") : this._emptyState(Icons.notices, t("noData"), t("noNoticesDesc"), "notice", t("addNotice"))}
      `, "registro");
    },

    /* ==================== 8.5 MYSCHOOL COMMUNITY (ITALIAN SCHOOL NEWS) ==================== */
    community() {
      const store = window.MyStudyStore;
      const isIt = store.state.settings.language === "it";
      const posts = store.state.communityPosts || [];
      const q = uiState.communitySearch.trim().toLowerCase();

      const filtered = posts.filter(p => {
        if (uiState.communityCategory === "saved" && !p.saved) return false;
        if (uiState.communityCategory !== "all" && uiState.communityCategory !== "saved" && p.category !== uiState.communityCategory) return false;
        if (q) {
          const hay = [p.title, p.titleIt, p.summary, p.summaryIt, p.body, p.bodyIt, p.source, p.region].filter(Boolean).join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.date.localeCompare(a.date));

      const savedCount = posts.filter(p => p.saved).length;

      return this._wrapSmartPage(t("community"), `
        <section class="community-hero">
          <div class="tricolor-bar" aria-hidden="true"></div>
          <div class="community-hero-top">
            <div>
              <div class="hero-date">${t("officialPortals")} &middot; Italia</div>
              <h2 class="hero-greeting" style="font-size:1.38rem;">${t("community")}</h2>
              <p class="hero-meta">${t("communitySubtitle")}</p>
            </div>
            <button class="topbar-cta smart-hide-add" data-open-modal="community" type="button" style="flex-shrink:0;">
              <span>+</span>
              <span>${t("addCommunityPost")}</span>
            </button>
          </div>
          <div class="community-portals">
            <a class="portal-chip" href="https://www.mim.gov.it" target="_blank" rel="noopener noreferrer">MIM (mim.gov.it) ${Icons.external}</a>
            <a class="portal-chip" href="https://www.orizzontescuola.it" target="_blank" rel="noopener noreferrer">Orizzonte Scuola ${Icons.external}</a>
            <a class="portal-chip" href="https://www.skuola.net" target="_blank" rel="noopener noreferrer">Skuola.net ${Icons.external}</a>
            <a class="portal-chip" href="https://www.tecnicadellascuola.it" target="_blank" rel="noopener noreferrer">Tecnica della Scuola ${Icons.external}</a>
          </div>
        </section>

        <div class="section-header" style="margin-bottom:12px;">
          <input type="search" class="search-input" id="community-search-input" style="flex:1;max-width:340px;" placeholder="${t("searchPlaceholder")}" value="${esc(uiState.communitySearch)}" />
          <div class="filter-bar" style="margin:0;">
            <button class="chip ${uiState.communityCategory === "all" ? "active" : ""}" data-comm-cat="all" type="button">${t("all")}</button>
            <button class="chip ${uiState.communityCategory === "ministry" ? "active" : ""}" data-comm-cat="ministry" type="button">${t("catMinistry")}</button>
            <button class="chip ${uiState.communityCategory === "maturita" ? "active" : ""}" data-comm-cat="maturita" type="button">${t("catMaturita")}</button>
            <button class="chip ${uiState.communityCategory === "studentLife" ? "active" : ""}" data-comm-cat="studentLife" type="button">${t("catStudentLife")}</button>
            <button class="chip ${uiState.communityCategory === "orientation" ? "active" : ""}" data-comm-cat="orientation" type="button">${t("catOrientation")}</button>
            <button class="chip ${uiState.communityCategory === "calendar" ? "active" : ""}" data-comm-cat="calendar" type="button">${t("catCalendar")}</button>
            <button class="chip ${uiState.communityCategory === "saved" ? "active" : ""}" data-comm-cat="saved" type="button">${t("savedOnly")}${savedCount ? ` (${savedCount})` : ""}</button>
          </div>
        </div>

        ${filtered.length ? `
          <div class="news-grid">
            ${filtered.map(post => this._newsCard(post, isIt)).join("")}
          </div>
        ` : this._emptyState(Icons.community, t("noData"), t("noCommunityDesc"), "community", t("addCommunityPost"))}
      `, "registro");
    },

    _communityBadgeClass(cat) {
      if (cat === "ministry") return "badge-fail";
      if (cat === "maturita") return "badge-purple";
      if (cat === "studentLife") return "badge-pass";
      if (cat === "orientation") return "badge-teal";
      if (cat === "calendar") return "badge-warn";
      return "badge-neutral";
    },

    _communityCategoryLabel(cat) {
      const map = {
        ministry: "catMinistry",
        maturita: "catMaturita",
        studentLife: "catStudentLife",
        orientation: "catOrientation",
        calendar: "catCalendar"
      };
      return t(map[cat] || "community");
    },

    _newsCard(post, isIt) {
      const title = (isIt && post.titleIt) ? post.titleIt : post.title;
      const summary = (isIt && post.summaryIt) ? post.summaryIt : post.summary;
      const body = (isIt && post.bodyIt) ? post.bodyIt : post.body;
      const expanded = !!uiState.expandedNews[post.id];
      const commentsOpen = !!uiState.openComments[post.id];
      const comments = post.comments || [];

      return `
        <article class="news-card ${post.featured ? "featured" : ""}">
          <div class="news-meta-top">
            <div class="news-tags">
              ${post.featured ? `<span class="badge badge-fail">${t("featuredStory")}</span>` : ""}
              <span class="badge ${this._communityBadgeClass(post.category)}">${this._communityCategoryLabel(post.category)}</span>
              <span class="badge badge-muted">${esc(post.source)}</span>
              ${post.region ? `<span class="badge badge-muted">${esc(post.region)}</span>` : ""}
            </div>
            <div style="display:flex;align-items:center;gap:4px;">
              <span style="font-size:0.75rem;color:var(--text-muted);">${formatDate(post.date)}</span>
              ${post.isUserPost ? `
                <button class="btn-icon" data-edit-item="community:${post.id}" title="${t("edit")}" type="button">${Icons.edit}</button>
                <button class="btn-icon danger" data-delete-item="communityPosts:${post.id}" title="${t("delete")}" type="button">${Icons.trash}</button>
              ` : ""}
            </div>
          </div>

          <h3 class="news-title">${esc(title)}</h3>
          ${summary ? `<p class="news-summary">${esc(summary)}</p>` : ""}

          ${expanded && body ? `<div class="news-full-body">${esc(body)}</div>` : ""}

          <div class="news-footer">
            <div class="news-actions">
              <button class="news-action-btn ${post.liked ? "liked" : ""}" data-like-post="${post.id}" type="button">
                ${post.liked ? Icons.heartFill : Icons.heart}
                <span>${post.likes || 0}</span>
              </button>
              <button class="news-action-btn" data-toggle-comments="${post.id}" type="button">
                ${Icons.comment}
                <span>${comments.length}</span>
              </button>
              <button class="news-action-btn ${post.saved ? "saved" : ""}" data-save-post="${post.id}" type="button" aria-label="${t("savedOnly")}">
                ${post.saved ? Icons.bookmarkFill : Icons.bookmark}
              </button>
              ${body ? `
                <button class="news-action-btn" data-expand-news="${post.id}" type="button">
                  ${expanded ? t("readLess") : t("readMore")}
                </button>
              ` : ""}
            </div>
            ${post.sourceUrl ? `
              <a class="news-source-link" href="${esc(post.sourceUrl)}" target="_blank" rel="noopener noreferrer">
                ${t("openSource")} ${Icons.external}
              </a>
            ` : ""}
          </div>

          ${commentsOpen ? `
            <div class="comments-drawer">
              ${comments.length ? comments.map(c => `
                <div class="comment-item">
                  <div class="comment-head">
                    <strong>${esc(c.author)}</strong>
                    <span>${formatDate(c.date)}</span>
                  </div>
                  <div>${esc(c.text)}</div>
                </div>
              `).join("") : `<p style="font-size:0.78rem;color:var(--text-muted);">${t("comments")}: 0</p>`}
              <form class="comment-form" data-comment-form="${post.id}">
                <input name="commentText" placeholder="${t("addCommentPlaceholder")}" required />
                <button class="btn btn-sm btn-primary" type="submit">${t("postComment")}</button>
              </form>
            </div>
          ` : ""}
        </article>
      `;
    },

    /* ==================== 8.6 MYKE AI STUDY COACH ==================== */
    myke() {
      return this._wrapSmartPage(t("myke"), window.MykeCoach.renderView(), "dashboard");
    },

    /* ==================== 9. SETTINGS & SUBJECTS ==================== */
    settings() {
      const s = window.MyStudyStore.state.settings;
      const subjects = window.MyStudyStore.state.subjects;
      const it = s.language === "it";
      const isDark = s.theme === "dark";

      return this._wrapSmartPage(t("settings"), `
        <div class="settings-grid">
          <div style="display:flex;flex-direction:column;gap:18px;">
            <!-- Add / Import Register Data (Primary entry point in Smart Mode) -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${it ? "Aggiungi al Registro" : "Add to Register"}</div>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:12px;">
                ${it ? "Inserisci voti, assenze (anche parziali), compiti, note o importa i tuoi file JSON." : "Add grades, absences (including partial), homework, notes, or import your JSON files."}
              </p>
              <div class="settings-add-grid">
                <button class="btn btn-primary" data-open-scan type="button" style="grid-column:1 / -1;">
                  ${Icons.fileJson} ${t("scanPhoto")}
                </button>
                <button class="btn btn-secondary" data-open-modal="grade" type="button">+ ${t("addGrade")}</button>
                <button class="btn btn-secondary" data-open-modal="absence" type="button">+ ${t("addAbsence")}</button>
                <button class="btn btn-secondary" data-open-partial-absence type="button">+ ${t("partialAbsence")}</button>
                <button class="btn btn-secondary" data-open-modal="agenda" type="button">+ ${t("addHomework")}</button>
                <button class="btn btn-secondary" data-open-modal="note" type="button">+ ${t("addNote")}</button>
                <button class="btn btn-secondary" data-open-modal="slot" type="button">+ ${t("addSlot")}</button>
                <button class="btn btn-secondary" data-open-modal="lesson" type="button">+ ${t("addLesson")}</button>
                <button class="btn btn-secondary" data-open-modal="notice" type="button">+ ${t("addNotice")}</button>
                <button class="btn btn-secondary" data-open-modal="community" type="button">+ ${t("addCommunityPost")}</button>
              </div>
            </div>

            <!-- Appearance & Language Controls (always accessible even without topbar in Smart Mode) -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">${it ? "Aspetto e Lingua" : "Appearance & Language"}</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button class="btn btn-secondary" id="settings-theme-btn" type="button">
                  ${isDark ? Icons.sun : Icons.moon}
                  <span>${isDark ? t("lightMode") : t("darkMode")}</span>
                </button>
                <button class="btn btn-secondary" id="settings-lang-btn" type="button">
                  <span>${it ? "Lingua: Italiano (EN)" : "Language: English (IT)"}</span>
                </button>
                <button class="btn btn-secondary" id="settings-hide-avg-btn" type="button">
                  ${s.hideAverages ? Icons.eyeOff : Icons.eye}
                  <span>${s.hideAverages ? (it ? "Mostra Medie" : "Show Averages") : (it ? "Nascondi Medie" : "Hide Averages")}</span>
                </button>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">${t("studentProfile")} ${s.username ? `<span class="badge badge-muted">@${esc(s.username)}</span>` : ""}</div>
                <button class="btn btn-sm btn-danger" id="settings-logout-btn" type="button">${Icons.logout} ${t("logout")}</button>
              </div>
              <form id="profile-settings-form">
                <div class="form-group">
                  <label class="form-label">${t("studentName")}</label>
                  <input class="form-input" name="studentName" value="${esc(s.studentName)}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${t("className")}</label>
                  <input class="form-input" name="className" value="${esc(s.className)}" />
                </div>
                <div class="form-grid" style="margin-bottom:14px;">
                  <div class="form-group">
                    <label class="form-label">${t("schoolName")}</label>
                    <input class="form-input" name="schoolName" value="${esc(s.schoolName)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">${t("schoolYear")}</label>
                    <input class="form-input" name="schoolYear" value="${esc(s.schoolYear)}" />
                  </div>
                </div>
                <div class="form-grid" style="margin-bottom:14px;">
                  <div class="form-group">
                    <label class="form-label">${t("passingThreshold")}</label>
                    <input class="form-input" type="number" step="0.5" min="1" max="10" name="passingGrade" value="${esc(s.passingGrade)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">${t("targetAvg")}</label>
                    <input class="form-input" type="number" step="0.5" min="1" max="10" name="targetAverage" value="${esc(s.targetAverage)}" />
                  </div>
                </div>
                <button class="btn btn-primary" type="submit">${t("save")}</button>
              </form>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:18px;">
            <div class="card">
              <div class="card-header">
                <div class="card-title">${t("displayStyle")}</div>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:12px;">${t("displayStyleDesc")}</p>
              <div class="style-picker-grid">
                <button type="button" class="style-option-card ${(s.viewStyle || "default") === "default" ? "active" : ""}" data-set-style="default">
                  <div class="style-preview-box">
                    <div class="style-preview-default-top"></div>
                    <div class="style-preview-default-body">
                      <div class="style-preview-block"></div>
                      <div class="style-preview-block"></div>
                    </div>
                  </div>
                  <div class="style-option-head">
                    <span class="style-option-title">${t("styleDefaultTitle")}</span>
                    ${(s.viewStyle || "default") === "default" ? `<span class="badge badge-pass">${t("styleActive")}</span>` : ""}
                  </div>
                  <span class="style-option-desc">${t("styleDefaultDesc")}</span>
                </button>

                <button type="button" class="style-option-card ${s.viewStyle === "smart" ? "active" : ""}" data-set-style="smart">
                  <div class="style-preview-box">
                    <div class="style-preview-smart-top"></div>
                    <div class="style-preview-smart-sheet">
                      <div class="style-preview-smart-ring"></div>
                      <div class="style-preview-smart-bars">
                        <div class="style-preview-smart-bar"></div>
                        <div class="style-preview-smart-bar muted"></div>
                      </div>
                    </div>
                  </div>
                  <div class="style-option-head">
                    <span class="style-option-title">${t("styleSmartTitle")}</span>
                    ${s.viewStyle === "smart" ? `<span class="badge badge-pass">${t("styleActive")}</span>` : ""}
                  </div>
                  <span class="style-option-desc">${t("styleSmartDesc")}</span>
                </button>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">${t("manageSubjects")} (${subjects.length})</div>
                <button class="btn btn-sm btn-primary" data-open-modal="subject" type="button">+ ${t("addSubject")}</button>
              </div>
              <div class="subject-pill-list">
                ${subjects.length ? subjects.map(sub => `
                  <div class="subject-manage-row">
                    <span class="color-swatch" style="background:${esc(sub.color)}"></span>
                    <div style="flex:1;min-width:0;">
                      <div style="font-weight:700;font-size:0.88rem;">${esc(sub.name)}</div>
                      <div style="font-size:0.75rem;color:var(--text-secondary);">${esc(sub.teacher || "")}</div>
                    </div>
                    <button class="btn-icon" data-edit-item="subject:${sub.id}" type="button">${Icons.edit}</button>
                    <button class="btn-icon danger" data-delete-item="subjects:${sub.id}" type="button">${Icons.trash}</button>
                  </div>
                `).join("") : `<p style="font-size:0.84rem;color:var(--text-secondary);">${t("noSubjectsDesc")}</p>`}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">${t("dataManagement")}</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button class="btn btn-secondary" id="export-json-btn" type="button">${t("exportData")}</button>
                <label class="btn btn-secondary" style="cursor:pointer;">
                  ${t("importData")}
                  <input type="file" id="import-json-input" accept="application/json" style="display:none;" />
                </label>
                <button class="btn btn-danger" id="clear-all-btn" type="button">${t("clearAll")}</button>
              </div>
            </div>
          </div>
        </div>
      `, "registro");
    },

    _emptyState(icon, title, desc, modalType, btnLabel) {
      const isSmart = this._isSmart();
      return `
        <div class="card empty-state">
          <div class="empty-icon">${icon}</div>
          <div class="empty-title">${title}</div>
          <div class="empty-desc">${desc}</div>
          ${isSmart
            ? `<button class="btn btn-secondary" data-nav="settings" type="button">${t("settings")}</button>`
            : `<button class="btn btn-primary" data-open-modal="${modalType}" type="button">+ ${btnLabel}</button>`}
        </div>
      `;
    }
  };
})();
