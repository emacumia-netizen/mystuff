/* Main Application Controller for MyStudy */
(function () {
  const NAV_ITEMS = [
    { id: "dashboard", icon: "home", labelKey: "dashboard" },
    { id: "grades", icon: "grades", labelKey: "grades" },
    { id: "agenda", icon: "agenda", labelKey: "agendaShort" },
    { id: "absences", icon: "absences", labelKey: "absences" },
    { id: "notes", icon: "notes", labelKey: "notes" },
    { id: "timetable", icon: "timetable", labelKey: "timetable" },
    { id: "lessons", icon: "lessons", labelKey: "lessons" },
    { id: "notices", icon: "notices", labelKey: "notices" },
    { id: "community", icon: "community", labelKey: "community" },
    { id: "myke", icon: "sparkles", labelKey: "myke" },
    { id: "settings", icon: "settings", labelKey: "settings" }
  ];

  const MOBILE_TABS = ["dashboard", "grades", "agenda", "absences", "more"];

  let currentView = "dashboard";
  let fabOpen = false;

  const App = {
    async init() {
      this.applyTheme();
      this.bindGlobalEvents();
      window.MyStudyStore.subscribe(() => this.renderAll());
      await window.MyStudyStore.initAuth();
      this.renderAll();
    },

    showAuthError(msg) {
      const box = document.getElementById("auth-error");
      if (!box) return;
      if (!msg) {
        box.classList.add("hidden");
        box.textContent = "";
      } else {
        box.classList.remove("hidden");
        box.textContent = msg;
      }
    },

    openSmartGradeSheet(gradeId) {
      if (window.MyStudyStore.state.settings.viewStyle !== "smart") return;
      const store = window.MyStudyStore;
      const g = store.state.grades.find(x => x.id === gradeId);
      if (!g) return;
      const sub = store.getSubject(g.subjectId);
      const status = store.getGradeStatus(g.value, g.countsInAvg !== false);
      const it = store.state.settings.language === "it";
      const esc = window.MyStudyViews.esc;
      const dateStr = window.MyStudyViews.formatShortSlashDate(g.date);
      const typeStr = window.MyStudyViews.formatSmartType(g.type);
      const termStr = Number(g.term) === 2 ? t("term2") : t("term1");
      const calSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

      const sheet = document.getElementById("smart-bottom-sheet");
      const overlay = document.getElementById("smart-sheet-overlay");
      if (!sheet || !overlay) return;

      sheet.innerHTML = `
        <div class="sheet-handle" aria-hidden="true"></div>
        <h3 class="sheet-subject-title" id="smart-sheet-title">${esc(sub.name)}</h3>

        <div class="sheet-grade-hero">
          <div class="sheet-term-label">${esc(termStr)}</div>
          <div class="smart-pill-badge xl ${status}">${esc(g.display || g.value)}</div>
          ${g.countsInAvg === false ? `<span class="badge badge-neutral">${t("doesNotCount")}</span>` : ""}
        </div>

        <div class="sheet-info-box">
          <div class="sheet-info-primary">${esc(typeStr)}</div>
          <div class="sheet-info-sub">${calSvg} <span>${esc(dateStr)}</span></div>
        </div>

        <div class="sheet-info-box">
          <div class="sheet-nota-label">${it ? "NOTA FAMIGLIA:" : "FAMILY NOTE:"}</div>
          <div class="sheet-nota-body">${g.description ? esc(g.description) : `<span style="color:var(--text-muted);">${it ? "Nessuna nota inserita" : "No description added"}</span>`}</div>
        </div>

        <div class="sheet-actions">
          <button class="btn btn-sm btn-secondary" data-open-smart-subject="${sub.id}" type="button">
            ${it ? "Apri materia" : "Open subject"} &rarr;
          </button>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-sm btn-secondary" data-sheet-edit-grade="${g.id}" type="button">${Icons.edit} ${t("edit")}</button>
            <button class="btn btn-sm btn-danger" data-sheet-delete-grade="${g.id}" type="button">${Icons.trash} ${t("delete")}</button>
          </div>
        </div>
      `;

      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
    },

    closeSmartGradeSheet() {
      const overlay = document.getElementById("smart-sheet-overlay");
      if (!overlay) return;
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
    },

    async logout() {
      this.closeFab();
      this.closeSmartGradeSheet();
      window.MyStudyModals.close();
      await window.MyStudyStore.logout();
      if (window.MykeCoach) window.MykeCoach.reset();
      currentView = "dashboard";
      this.showAuthError("");
      this.toast(t("loggedOutToast"));
    },

    applyTheme() {
      const s = window.MyStudyStore.state.settings;
      const theme = s.theme || "light";
      const style = s.viewStyle || "default";
      document.documentElement.setAttribute("data-theme", theme);
      document.documentElement.setAttribute("data-style", style);
    },

    setViewStyle(style) {
      const s = window.MyStudyStore.state.settings;
      const next = style === "smart" ? "smart" : "default";
      if (s.viewStyle === next) return;
      s.viewStyle = next;
      if (next === "default" && (currentView === "registro" || currentView === "oggi" || currentView === "subjectDetail")) {
        currentView = currentView === "subjectDetail" ? "grades" : "dashboard";
      }
      this.closeSmartGradeSheet();
      this.applyTheme();
      window.MyStudyStore.save();
      this.toast(next === "smart" ? t("styleSwitchedSmart") : t("styleSwitchedDefault"));
    },

    navigate(viewId) {
      if (viewId === "more") {
        this.openMoreSheet();
        return;
      }
      if (!window.MyStudyViews[viewId]) return;
      currentView = viewId;
      this.closeFab();
      this.renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    openMoreSheet() {
      const modalTitle = document.getElementById("modal-title");
      const modalIcon = document.getElementById("modal-badge-icon");
      const modalBody = document.getElementById("modal-body");
      const overlay = document.getElementById("modal-overlay");
      modalTitle.textContent = t("more");
      modalIcon.innerHTML = Icons.grid;
      const isSmart = window.MyStudyStore.state.settings.viewStyle === "smart";
      const extra = isSmart
        ? ["grades", "absences", "notes", "timetable", "lessons", "notices", "community", "settings"]
        : ["myke", "community", "notes", "timetable", "lessons", "notices", "settings"];
      modalBody.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">
          ${extra.map(id => {
            const item = NAV_ITEMS.find(n => n.id === id);
            return `
              <button class="shortcut-tile" data-more-nav="${id}" type="button" style="padding:18px 12px;">
                <span class="shortcut-icon" style="background:var(--primary-soft);color:var(--primary);">${Icons[item.icon]}</span>
                <span class="shortcut-label">${t(item.labelKey)}</span>
              </button>
            `;
          }).join("")}
        </div>
      `;
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
    },

    toggleTheme() {
      const s = window.MyStudyStore.state.settings;
      s.theme = s.theme === "dark" ? "light" : "dark";
      this.applyTheme();
      window.MyStudyStore.save();
    },

    toggleLanguage() {
      const s = window.MyStudyStore.state.settings;
      s.language = s.language === "en" ? "it" : "en";
      window.MyStudyStore.save();
    },

    toggleHideAverages() {
      const s = window.MyStudyStore.state.settings;
      s.hideAverages = !s.hideAverages;
      window.MyStudyStore.save();
    },

    toggleFab() {
      fabOpen = !fabOpen;
      document.getElementById("fab-btn").classList.toggle("open", fabOpen);
      document.getElementById("fab-btn").setAttribute("aria-expanded", String(fabOpen));
      document.getElementById("fab-menu").classList.toggle("open", fabOpen);
      document.getElementById("fab-backdrop").classList.toggle("open", fabOpen);
    },

    closeFab() {
      fabOpen = false;
      document.getElementById("fab-btn").classList.remove("open");
      document.getElementById("fab-btn").setAttribute("aria-expanded", "false");
      document.getElementById("fab-menu").classList.remove("open");
      document.getElementById("fab-backdrop").classList.remove("open");
    },

    toast(message) {
      const wrap = document.getElementById("toast-container");
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = message;
      wrap.appendChild(el);
      setTimeout(() => {
        el.style.opacity = "0";
        el.style.transition = "opacity 0.25s ease";
        setTimeout(() => el.remove(), 260);
      }, 2400);
    },

    renderAll() {
      this.applyTheme();
      const authEl = document.getElementById("auth-screen");
      const appEl = document.getElementById("app");
      if (!window.MyStudyStore.authenticated) {
        authEl.classList.remove("hidden");
        appEl.classList.add("hidden");
        this.renderAuthChrome();
        return;
      }
      authEl.classList.add("hidden");
      appEl.classList.remove("hidden");
      this.renderChrome();
      this.renderSidebar();
      this.renderBottomNav();
      this.renderFabMenu();
      this.renderContent();
    },

    renderAuthChrome() {
      const s = window.MyStudyStore.state.settings;
      const isDark = s.theme === "dark";
      document.getElementById("auth-theme-icon").innerHTML = isDark ? Icons.sun : Icons.moon;
      document.getElementById("auth-lang-label").textContent = s.language.toUpperCase();
      document.getElementById("auth-tagline").textContent = t("authSubtitle");
      const jsonIconEl = document.getElementById("auth-json-icon");
      if (jsonIconEl) jsonIconEl.innerHTML = Icons.fileJson;
      document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
      });
    },

    renderChrome() {
      const s = window.MyStudyStore.state.settings;
      const isSmart = s.viewStyle === "smart";
      const brandLabel = isSmart ? "MyStudy Smart" : "MyStudy";
      document.title = `${brandLabel} — Electronic School Register`;

      const brandTitleEl = document.querySelector(".brand-title");
      if (brandTitleEl) {
        brandTitleEl.innerHTML = isSmart ? `MyStudy<span class="smart-badge-pill">Smart</span>` : "MyStudy";
      }

      const initials = (s.studentName || "MS")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0].toUpperCase())
        .join("") || "MS";

      document.getElementById("sidebar-avatar").textContent = initials;
      document.getElementById("mobile-avatar").textContent = initials;
      document.getElementById("sidebar-student-name").textContent = s.studentName || "Student";
      document.getElementById("sidebar-student-class").textContent = s.className || "";
      document.getElementById("sidebar-year").textContent = s.schoolYear || "2026/2027";

      const navMeta = NAV_ITEMS.find(n => n.id === currentView) || NAV_ITEMS[0];
      const activeSubName = currentView === "subjectDetail"
        ? window.MyStudyStore.getSubject(window.MyStudyViews.uiState.smartSubjectId).name
        : "";
      const topTitle = currentView === "dashboard"
        ? brandLabel
        : currentView === "registro"
          ? (isSmart ? `${brandLabel} · ${t("smartRegister")}` : t("smartRegister"))
          : currentView === "subjectDetail"
            ? activeSubName
            : t(navMeta.labelKey);
      document.getElementById("topbar-title").textContent = topTitle;
      document.getElementById("topbar-subtitle").textContent = currentView === "dashboard" ? s.className : `${s.studentName} · ${s.schoolYear}`;

      const isDark = s.theme === "dark";
      document.getElementById("topbar-theme-icon").innerHTML = isDark ? Icons.sun : Icons.moon;
      document.getElementById("sidebar-theme-icon").innerHTML = isDark ? Icons.sun : Icons.moon;
      document.getElementById("sidebar-theme-label").textContent = isDark ? t("lightMode") : t("darkMode");

      document.getElementById("topbar-lang-label").textContent = s.language.toUpperCase();
      document.getElementById("sidebar-lang-label").textContent = s.language === "en" ? "IT" : "EN";

      document.getElementById("topbar-eye-icon").innerHTML = s.hideAverages ? Icons.eyeOff : Icons.eye;
      document.getElementById("topbar-hide-avg-btn").title = t("hideAvgTitle");
      const logoutIconEl = document.getElementById("sidebar-logout-icon");
      if (logoutIconEl) logoutIconEl.innerHTML = Icons.logout;
      const logoutBtn = document.getElementById("sidebar-logout-btn");
      if (logoutBtn) logoutBtn.title = t("logout");

      document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
      });
    },

    renderSidebar() {
      const st = window.MyStudyStore.state;
      const isSmart = st.settings.viewStyle === "smart";
      const pendingAgenda = st.agenda.filter(a => !a.done).length;
      const unjustified = st.absences.filter(a => !a.justified).length;
      const unreadNotes = st.notes.filter(n => !n.acknowledged).length;
      const unreadNotices = st.notices.filter(n => !n.read).length;

      const badges = {
        agenda: pendingAgenda,
        absences: unjustified,
        notes: unreadNotes,
        notices: unreadNotices
      };

      const items = isSmart
        ? [
            { id: "dashboard", icon: "lessons", labelKey: "smartRegister" },
            { id: "oggi", icon: "home", labelKey: "smartToday" },
            ...NAV_ITEMS.slice(1)
          ]
        : NAV_ITEMS;

      document.getElementById("sidebar-nav").innerHTML = items.map(item => {
        const count = badges[item.id] || 0;
        return `
          <button class="nav-item ${currentView === item.id ? "active" : ""}" data-nav="${item.id}" type="button">
            <span class="nav-icon">${Icons[item.icon]}</span>
            <span>${t(item.labelKey)}</span>
            ${count ? `<span class="nav-badge">${count}</span>` : ""}
          </button>
        `;
      }).join("");
    },

    renderBottomNav() {
      const st = window.MyStudyStore.state;
      const isSmart = st.settings.viewStyle === "smart";
      const hasMoreUnread = st.notes.some(n => !n.acknowledged) || st.notices.some(n => !n.read);
      const pendingAgenda = st.agenda.some(a => !a.done);

      if (isSmart) {
        const smartTabs = [
          { id: "oggi", icon: "home", labelKey: "smartToday" },
          { id: "agenda", icon: "agenda", labelKey: "agendaShort" },
          { id: "dashboard", icon: "lessons", labelKey: "smartRegister" },
          { id: "myke", icon: "sparkles", labelKey: "myke" },
          { id: "more", icon: "grid", labelKey: "more" }
        ];
        const moreViews = ["grades", "subjectDetail", "absences", "notes", "timetable", "lessons", "notices", "community", "settings"];
        document.getElementById("bottom-nav").innerHTML = smartTabs.map(tab => {
          const isActive = tab.id === "more"
            ? moreViews.includes(currentView)
            : tab.id === "dashboard"
              ? (currentView === "dashboard" || currentView === "registro")
              : currentView === tab.id;
          const showDot = (tab.id === "agenda" && pendingAgenda) || (tab.id === "more" && hasMoreUnread);
          return `
            <button class="bottom-nav-item ${isActive ? "active" : ""}" data-nav="${tab.id}" type="button">
              <span class="bn-icon-wrap">${Icons[tab.icon]}</span>
              <span>${t(tab.labelKey)}</span>
              ${showDot ? `<span class="bn-dot"></span>` : ""}
            </button>
          `;
        }).join("");
        return;
      }

      const moreViews = ["myke", "community", "notes", "timetable", "lessons", "notices", "settings"];

      document.getElementById("bottom-nav").innerHTML = MOBILE_TABS.map(id => {
        const isMore = id === "more";
        const item = isMore ? { icon: "grid", labelKey: "more" } : NAV_ITEMS.find(n => n.id === id);
        const isActive = isMore ? moreViews.includes(currentView) : currentView === id;
        const showDot = (id === "agenda" && pendingAgenda) || (isMore && hasMoreUnread);
        return `
          <button class="bottom-nav-item ${isActive ? "active" : ""}" data-nav="${id}" type="button">
            <span class="bn-icon-wrap">${Icons[item.icon]}</span>
            <span>${t(item.labelKey)}</span>
            ${showDot ? `<span class="bn-dot"></span>` : ""}
          </button>
        `;
      }).join("");
    },

    renderFabMenu() {
      const actions = [
        { type: "scan", label: t("scanPhoto"), icon: Icons.fileJson, color: "#b71c1c" },
        { type: "grade", label: t("addGrade"), icon: Icons.grades, color: "#2e7d32" },
        { type: "agenda", label: t("addHomework"), icon: Icons.agenda, color: "#c62828" },
        { type: "absence", label: t("addAbsence"), icon: Icons.absences, color: "#ef6c00" },
        { type: "note", label: t("addNote"), icon: Icons.notes, color: "#6a1b9a" },
        { type: "lesson", label: t("addLesson"), icon: Icons.lessons, color: "#00796b" },
        { type: "subject", label: t("addSubject"), icon: Icons.subject, color: "#1565c0" },
        { type: "slot", label: t("addSlot"), icon: Icons.timetable, color: "#455a64" },
        { type: "notice", label: t("addNotice"), icon: Icons.notices, color: "#ad1457" },
        { type: "community", label: t("addCommunityPost"), icon: Icons.community, color: "#00897b" }
      ];

      document.getElementById("fab-menu").innerHTML = actions.map(a => `
        <button class="fab-action" data-fab-open="${a.type}" type="button" role="menuitem">
          <span>${a.label}</span>
          <span class="fab-action-icon" style="background:${a.color}">${a.icon}</span>
        </button>
      `).join("");
    },

    renderContent() {
      const main = document.getElementById("main-content");
      const renderer = window.MyStudyViews[currentView] || window.MyStudyViews.dashboard;
      main.innerHTML = renderer.call(window.MyStudyViews);
    },

    bindGlobalEvents() {
      // Static buttons
      document.getElementById("fab-btn").addEventListener("click", () => this.toggleFab());
      document.getElementById("fab-backdrop").addEventListener("click", () => this.closeFab());
      document.getElementById("sidebar-add-btn").addEventListener("click", () => this.toggleFab());
      document.getElementById("topbar-add-btn").addEventListener("click", () => this.toggleFab());
      document.getElementById("sidebar-theme-btn").addEventListener("click", () => this.toggleTheme());
      document.getElementById("topbar-theme-btn").addEventListener("click", () => this.toggleTheme());
      document.getElementById("sidebar-lang-btn").addEventListener("click", () => this.toggleLanguage());
      document.getElementById("topbar-lang-btn").addEventListener("click", () => this.toggleLanguage());
      document.getElementById("auth-theme-btn").addEventListener("click", () => this.toggleTheme());
      document.getElementById("auth-lang-btn").addEventListener("click", () => this.toggleLanguage());
      document.getElementById("sidebar-logout-btn").addEventListener("click", () => this.logout());
      document.getElementById("topbar-hide-avg-btn").addEventListener("click", () => this.toggleHideAverages());
      document.getElementById("sidebar-student").addEventListener("click", () => this.navigate("settings"));
      document.getElementById("mobile-profile-btn").addEventListener("click", () => this.navigate("settings"));
      document.getElementById("modal-close").addEventListener("click", () => window.MyStudyModals.close());
      document.getElementById("modal-overlay").addEventListener("click", e => {
        if (e.target === e.currentTarget) window.MyStudyModals.close();
      });
      document.getElementById("smart-sheet-overlay").addEventListener("click", e => {
        if (e.target === e.currentTarget) this.closeSmartGradeSheet();
      });

      document.addEventListener("keydown", e => {
        if (e.key === "Escape") {
          window.MyStudyModals.close();
          this.closeSmartGradeSheet();
          this.closeFab();
        }
      });

      // Delegated clicks across whole app
      document.addEventListener("click", e => {
        const setStyleBtn = e.target.closest("[data-set-style]");
        if (setStyleBtn) {
          this.setViewStyle(setStyleBtn.dataset.setStyle);
          return;
        }

        const smartDayBtn = e.target.closest("[data-smart-day]");
        if (smartDayBtn) {
          window.MyStudyViews.uiState.smartDayOffset = Number(smartDayBtn.dataset.smartDay) || 0;
          this.renderContent();
          return;
        }

        const smartAgDay = e.target.closest("[data-smart-ag-day]");
        if (smartAgDay) {
          const val = Number(smartAgDay.dataset.smartAgDay);
          window.MyStudyViews.uiState.smartAgendaOffset = window.MyStudyViews.uiState.smartAgendaOffset === val ? null : val;
          this.renderContent();
          return;
        }

        if (e.target.closest("#smart-ag-all-dates")) {
          window.MyStudyViews.uiState.smartAgendaOffset = null;
          this.renderContent();
          return;
        }

        const smartAgCat = e.target.closest("[data-smart-ag-cat]");
        if (smartAgCat) {
          window.MyStudyViews.uiState.smartAgendaCat = smartAgCat.dataset.smartAgCat;
          this.renderContent();
          return;
        }

        const smartGradesTab = e.target.closest("[data-smart-grades-tab]");
        if (smartGradesTab) {
          window.MyStudyViews.uiState.smartGradesTab = smartGradesTab.dataset.smartGradesTab;
          this.renderContent();
          return;
        }

        const smartSubTab = e.target.closest("[data-smart-subject-tab]");
        if (smartSubTab) {
          window.MyStudyViews.uiState.smartSubjectTab = smartSubTab.dataset.smartSubjectTab;
          this.renderContent();
          return;
        }

        const openSmartSub = e.target.closest("[data-open-smart-subject]");
        if (openSmartSub) {
          this.closeSmartGradeSheet();
          window.MyStudyViews.uiState.smartSubjectId = openSmartSub.dataset.openSmartSubject;
          window.MyStudyViews.uiState.smartSubjectTab = "latest";
          this.navigate("subjectDetail");
          return;
        }

        const gradeDetailBtn = e.target.closest("[data-smart-grade-detail]");
        if (gradeDetailBtn) {
          this.openSmartGradeSheet(gradeDetailBtn.dataset.smartGradeDetail);
          return;
        }

        const sheetEditBtn = e.target.closest("[data-sheet-edit-grade]");
        if (sheetEditBtn) {
          const found = window.MyStudyStore.state.grades.find(x => x.id === sheetEditBtn.dataset.sheetEditGrade);
          this.closeSmartGradeSheet();
          if (found) window.MyStudyModals.open("grade", found);
          return;
        }

        const sheetDelBtn = e.target.closest("[data-sheet-delete-grade]");
        if (sheetDelBtn) {
          window.MyStudyStore.remove("grades", sheetDelBtn.dataset.sheetDeleteGrade);
          this.closeSmartGradeSheet();
          this.toast(t("deletedToast"));
          return;
        }

        if (e.target.closest("#smart-eye-toggle") || e.target.closest("#settings-hide-avg-btn")) {
          this.toggleHideAverages();
          return;
        }

        if (e.target.closest("#settings-theme-btn")) {
          this.toggleTheme();
          return;
        }

        if (e.target.closest("#settings-lang-btn")) {
          this.toggleLanguage();
          return;
        }

        if (e.target.closest("[data-open-scan]")) {
          window.MyStudyScan.open();
          return;
        }

        if (e.target.closest("[data-open-partial-absence]")) {
          window.MyStudyModals.open("absence", null, { type: "partialAbsence" });
          return;
        }

        if (e.target.closest("#settings-logout-btn")) {
          this.logout();
          return;
        }

        const navBtn = e.target.closest("[data-nav]");
        if (navBtn) {
          this.navigate(navBtn.dataset.nav);
          return;
        }

        const moreNav = e.target.closest("[data-more-nav]");
        if (moreNav) {
          window.MyStudyModals.close();
          this.navigate(moreNav.dataset.moreNav);
          return;
        }

        const fabAction = e.target.closest("[data-fab-open]");
        if (fabAction) {
          this.closeFab();
          if (fabAction.dataset.fabOpen === "scan") {
            window.MyStudyScan.open();
          } else {
            window.MyStudyModals.open(fabAction.dataset.fabOpen);
          }
          return;
        }

        if (window.MyStudyScan && window.MyStudyScan.handleClick(e)) {
          return;
        }

        const mykePrompt = e.target.closest("[data-myke-prompt]");
        if (mykePrompt && window.MykeCoach) {
          window.MykeCoach.ask(mykePrompt.dataset.mykePrompt);
          return;
        }

        if (e.target.closest("#myke-coach-reset") && window.MykeCoach) {
          window.MykeCoach.reset();
          this.renderContent();
          return;
        }

        const openModalBtn = e.target.closest("[data-open-modal]");
        if (openModalBtn) {
          window.MyStudyModals.open(openModalBtn.dataset.openModal);
          return;
        }

        const closeModalBtn = e.target.closest("[data-close-modal]");
        if (closeModalBtn) {
          window.MyStudyModals.close();
          return;
        }

        // Grade preset pills inside modal
        const presetBtn = e.target.closest("[data-grade-preset]");
        if (presetBtn) {
          const inp = document.getElementById("grade-raw-input");
          if (inp) inp.value = presetBtn.dataset.gradePreset;
          return;
        }

        // Subject color swatch picker
        const pickColor = e.target.closest("[data-pick-color]");
        if (pickColor) {
          const inp = document.getElementById("subject-color-input");
          if (inp) inp.value = pickColor.dataset.pickColor;
          return;
        }

        // Quick add grade for specific subject
        const addSubGrade = e.target.closest("[data-add-grade-subject]");
        if (addSubGrade) {
          e.stopPropagation();
          window.MyStudyModals.open("grade", null, { subjectId: addSubGrade.dataset.addGradeSubject });
          return;
        }

        // Expand/Collapse subject card
        const toggleSub = e.target.closest("[data-toggle-subject]");
        if (toggleSub) {
          const id = toggleSub.dataset.toggleSubject;
          window.MyStudyViews.uiState.expandedSubjects[id] = !window.MyStudyViews.uiState.expandedSubjects[id];
          this.renderContent();
          return;
        }

        // Grade tabs & filters
        const gTab = e.target.closest("[data-grade-tab]");
        if (gTab) {
          window.MyStudyViews.uiState.gradeTab = gTab.dataset.gradeTab;
          this.renderContent();
          return;
        }
        const gTerm = e.target.closest("[data-grade-term]");
        if (gTerm) {
          window.MyStudyViews.uiState.gradeTerm = gTerm.dataset.gradeTerm;
          this.renderContent();
          return;
        }
        const gType = e.target.closest("[data-grade-type]");
        if (gType) {
          window.MyStudyViews.uiState.gradeType = gType.dataset.gradeType;
          this.renderContent();
          return;
        }

        // Agenda filters & checkbox
        const aFilter = e.target.closest("[data-agenda-filter]");
        if (aFilter) {
          window.MyStudyViews.uiState.agendaFilter = aFilter.dataset.agendaFilter;
          this.renderContent();
          return;
        }
        const aDate = e.target.closest("[data-agenda-date]");
        if (aDate) {
          const val = aDate.dataset.agendaDate;
          window.MyStudyViews.uiState.agendaDate = window.MyStudyViews.uiState.agendaDate === val ? null : (val || null);
          this.renderContent();
          return;
        }
        const toggleTask = e.target.closest("[data-toggle-task]");
        if (toggleTask) {
          const id = toggleTask.dataset.toggleTask;
          const item = window.MyStudyStore.state.agenda.find(a => a.id === id);
          if (item) {
            item.done = !item.done;
            window.MyStudyStore.save();
          }
          return;
        }

        // Absences filters & quick justify
        const absFilter = e.target.closest("[data-abs-filter]");
        if (absFilter) {
          window.MyStudyViews.uiState.absenceFilter = absFilter.dataset.absFilter;
          this.renderContent();
          return;
        }
        const justifyBtn = e.target.closest("[data-justify-absence]");
        if (justifyBtn) {
          const item = window.MyStudyStore.state.absences.find(a => a.id === justifyBtn.dataset.justifyAbsence);
          if (item) {
            item.justified = true;
            if (!item.reason) item.reason = "Family / Health";
            window.MyStudyStore.save();
            this.toast(t("justifiedToast"));
          }
          return;
        }

        // Notes filter & acknowledge
        const noteFilter = e.target.closest("[data-note-filter]");
        if (noteFilter) {
          window.MyStudyViews.uiState.noteFilter = noteFilter.dataset.noteFilter;
          this.renderContent();
          return;
        }
        const ackBtn = e.target.closest("[data-ack-note]");
        if (ackBtn) {
          const item = window.MyStudyStore.state.notes.find(n => n.id === ackBtn.dataset.ackNote);
          if (item) {
            item.acknowledged = true;
            window.MyStudyStore.save();
            this.toast(t("ackToast"));
          }
          return;
        }

        // Notice mark read
        const readNoticeBtn = e.target.closest("[data-read-notice]");
        if (readNoticeBtn) {
          const item = window.MyStudyStore.state.notices.find(n => n.id === readNoticeBtn.dataset.readNotice);
          if (item) {
            item.read = true;
            window.MyStudyStore.save();
            this.toast(t("ackToast"));
          }
          return;
        }

        // Timetable add/edit/delete
        const addSlotDay = e.target.closest("[data-add-slot-day]");
        if (addSlotDay) {
          window.MyStudyModals.open("slot", null, { day: Number(addSlotDay.dataset.addSlotDay) });
          return;
        }
        const editSlot = e.target.closest("[data-edit-slot]");
        if (editSlot) {
          const sl = window.MyStudyStore.state.timetable.find(s => s.id === editSlot.dataset.editSlot);
          if (sl) window.MyStudyModals.open("slot", sl);
          return;
        }
        const delSlotBtn = e.target.closest("#modal-delete-slot");
        if (delSlotBtn) {
          window.MyStudyStore.remove("timetable", delSlotBtn.dataset.slotId);
          window.MyStudyModals.close();
          this.toast(t("deletedToast"));
          return;
        }

        // Community filters & post interactions
        const commCat = e.target.closest("[data-comm-cat]");
        if (commCat) {
          window.MyStudyViews.uiState.communityCategory = commCat.dataset.commCat;
          this.renderContent();
          return;
        }
        const likeBtn = e.target.closest("[data-like-post]");
        if (likeBtn) {
          const post = (window.MyStudyStore.state.communityPosts || []).find(p => p.id === likeBtn.dataset.likePost);
          if (post) {
            post.liked = !post.liked;
            post.likes = Math.max(0, (post.likes || 0) + (post.liked ? 1 : -1));
            window.MyStudyStore.save();
          }
          return;
        }
        const saveBtn = e.target.closest("[data-save-post]");
        if (saveBtn) {
          const post = (window.MyStudyStore.state.communityPosts || []).find(p => p.id === saveBtn.dataset.savePost);
          if (post) {
            post.saved = !post.saved;
            window.MyStudyStore.save();
          }
          return;
        }
        const expandNews = e.target.closest("[data-expand-news]");
        if (expandNews) {
          const id = expandNews.dataset.expandNews;
          window.MyStudyViews.uiState.expandedNews[id] = !window.MyStudyViews.uiState.expandedNews[id];
          this.renderContent();
          return;
        }
        const toggleComm = e.target.closest("[data-toggle-comments]");
        if (toggleComm) {
          const id = toggleComm.dataset.toggleComments;
          window.MyStudyViews.uiState.openComments[id] = !window.MyStudyViews.uiState.openComments[id];
          this.renderContent();
          return;
        }

        // Generic Edit & Delete
        const editItem = e.target.closest("[data-edit-item]");
        if (editItem) {
          const [type, id] = editItem.dataset.editItem.split(":");
          const map = { grade: "grades", agenda: "agenda", absence: "absences", note: "notes", lesson: "lessons", subject: "subjects", notice: "notices", community: "communityPosts" };
          const found = window.MyStudyStore.state[map[type]].find(x => x.id === id);
          if (found) window.MyStudyModals.open(type, found);
          return;
        }

        const delItem = e.target.closest("[data-delete-item]");
        if (delItem) {
          const [collection, id] = delItem.dataset.deleteItem.split(":");
          window.MyStudyStore.remove(collection, id);
          this.toast(t("deletedToast"));
          return;
        }

        // Data management actions
        if (e.target.closest("#export-json-btn")) {
          const blob = new Blob([window.MyStudyStore.exportJSON()], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `mystudy-backup-${window.MyStudyStore.offsetDate(0)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          this.toast(t("exportData"));
          return;
        }
        if (e.target.closest("#clear-all-btn")) {
          window.MyStudyStore.clearAll();
          this.toast(t("clearAll"));
          return;
        }
      });

      // Delegated form submit
      document.addEventListener("submit", async e => {
        if (e.target.id === "myke-coach-form" && window.MykeCoach) {
          e.preventDefault();
          const fd = new FormData(e.target);
          const q = String(fd.get("coachQuestion") || "").trim();
          if (q) window.MykeCoach.ask(q);
          return;
        }
        if (window.MyStudyScan && window.MyStudyScan.handleSubmit(e)) {
          return;
        }
        if (e.target.id === "login-form") {
          e.preventDefault();
          this.showAuthError("");
          const fd = new FormData(e.target);
          try {
            await window.MyStudyStore.login({
              username: String(fd.get("username") || "").trim(),
              password: String(fd.get("password") || "")
            });
            e.target.reset();
            if (window.MykeCoach) window.MykeCoach.reset();
            currentView = "dashboard";
            this.renderAll();
            this.toast(t("welcomeToast"));
          } catch (err) {
            this.showAuthError(err.message || "Invalid username or password");
          }
          return;
        }
        if (e.target.matches("[data-comment-form]")) {
          e.preventDefault();
          const postId = e.target.dataset.commentForm;
          const post = (window.MyStudyStore.state.communityPosts || []).find(p => p.id === postId);
          const fd = new FormData(e.target);
          const text = String(fd.get("commentText") || "").trim();
          if (post && text) {
            if (!Array.isArray(post.comments)) post.comments = [];
            const s = window.MyStudyStore.state.settings;
            post.comments.push({
              id: window.MyStudyStore.uid("c"),
              author: `${s.studentName || "Student"} · ${s.className || ""}`.trim(),
              date: window.MyStudyStore.offsetDate(0),
              text
            });
            window.MyStudyStore.save();
            this.toast(t("commentPostedToast"));
          }
          return;
        }
        if (e.target.id === "modal-form") {
          e.preventDefault();
          window.MyStudyModals.handleSubmit(e.target);
        } else if (e.target.id === "profile-settings-form") {
          e.preventDefault();
          const fd = new FormData(e.target);
          const s = window.MyStudyStore.state.settings;
          s.studentName = String(fd.get("studentName") || "").trim() || "Student";
          s.className = String(fd.get("className") || "").trim();
          s.schoolName = String(fd.get("schoolName") || "").trim();
          s.schoolYear = String(fd.get("schoolYear") || "").trim();
          s.passingGrade = Number(fd.get("passingGrade")) || 6.0;
          s.targetAverage = Number(fd.get("targetAverage")) || 8.0;
          window.MyStudyStore.save();
          this.toast(t("savedToast"));
        }
      });

      // Delegated change/input listeners
      document.addEventListener("change", e => {
        if (window.MyStudyScan && window.MyStudyScan.handleChange(e)) {
          return;
        }
        if (e.target.matches("[data-subject-select]")) {
          const inp = e.target.parentElement.querySelector("[data-new-subject-input]");
          if (inp) {
            const isNew = e.target.value === "__new__";
            inp.classList.toggle("hidden", !isNew);
            inp.required = isNew;
            if (isNew) inp.focus();
          }
          return;
        }
        if (e.target.id === "agenda-subject-filter") {
          window.MyStudyViews.uiState.agendaSubject = e.target.value;
          this.renderContent();
        } else if (e.target.id === "lesson-subject-filter") {
          window.MyStudyViews.uiState.lessonSubject = e.target.value;
          this.renderContent();
        } else if (e.target.id === "auth-recover-json-input" && e.target.files[0]) {
          const file = e.target.files[0];
          const reader = new FileReader();
          reader.onload = async () => {
            this.showAuthError("");
            try {
              await window.MyStudyStore.recoverFromJSON(String(reader.result || ""));
              if (window.MykeCoach) window.MykeCoach.reset();
              currentView = "dashboard";
              this.renderAll();
              this.toast(t("recoveredToast"));
            } catch (err) {
              this.showAuthError(err && err.message ? err.message : "File JSON non valido.");
            }
          };
          reader.readAsText(file, "utf-8");
          e.target.value = "";
        } else if (e.target.id === "import-json-input" && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              window.MyStudyStore.importJSON(reader.result);
              this.toast(t("savedToast"));
            } catch {
              this.toast("Invalid JSON backup file");
            }
          };
          reader.readAsText(e.target.files[0]);
        }
      });

      document.addEventListener("input", e => {
        if (e.target.id === "lesson-search-input") {
          window.MyStudyViews.uiState.lessonSearch = e.target.value;
          this.renderContent();
          const inp = document.getElementById("lesson-search-input");
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        } else if (e.target.id === "community-search-input") {
          window.MyStudyViews.uiState.communitySearch = e.target.value;
          this.renderContent();
          const inp = document.getElementById("community-search-input");
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        }
      });
    }
  };

  window.MyStudyApp = App;
  document.addEventListener("DOMContentLoaded", () => {
    App.init();
    if ("serviceWorker" in navigator && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
      navigator.serviceWorker.register("/sw.js").catch(err => {
        console.warn("Service Worker registration skipped:", err);
      });
    }
  });
})();
