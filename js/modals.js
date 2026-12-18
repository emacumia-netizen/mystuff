/* Universal Add / Edit Modals for all MyStudy entities */
(function () {
  const esc = str => window.MyStudyViews.esc(str);

  function subjectFieldHtml(selectedId, allowEmpty = false) {
    const subjects = window.MyStudyStore.state.subjects;
    if (!subjects.length && !allowEmpty) {
      return `
        <input class="form-input" name="newSubjectName" required placeholder="${esc(t("newSubjectPlaceholder"))}" />
        <input type="hidden" name="subjectId" value="__new__" />
      `;
    }
    const emptyOpt = allowEmpty ? `<option value="">—</option>` : "";
    const opts = subjects.map(s => `<option value="${s.id}" ${s.id === selectedId ? "selected" : ""}>${esc(s.name)}</option>`).join("");
    const createOpt = `<option value="__new__">${esc(t("newSubjectOption"))}</option>`;
    return `
      <select class="form-select" name="subjectId" data-subject-select ${allowEmpty ? "" : "required"}>${emptyOpt}${opts}${createOpt}</select>
      <input class="form-input hidden" name="newSubjectName" data-new-subject-input style="margin-top:8px;" placeholder="${esc(t("newSubjectPlaceholder"))}" />
    `;
  }

  function resolveSubjectId(fd, allowEmpty = false) {
    const rawId = fd.get("subjectId");
    if (rawId === "__new__") {
      return window.MyStudyStore.ensureSubjectByName(fd.get("newSubjectName"));
    }
    if (!rawId && !allowEmpty) {
      const typed = String(fd.get("newSubjectName") || "").trim();
      if (typed) return window.MyStudyStore.ensureSubjectByName(typed);
    }
    return rawId || "";
  }

  const modalOverlay = () => document.getElementById("modal-overlay");
  const modalTitle = () => document.getElementById("modal-title");
  const modalIcon = () => document.getElementById("modal-badge-icon");
  const modalBody = () => document.getElementById("modal-body");

  window.MyStudyModals = {
    close() {
      modalOverlay().classList.remove("open");
      modalOverlay().setAttribute("aria-hidden", "true");
      if (window.MyStudyScan) window.MyStudyScan.cleanup();
    },

    open(type, existing = null, preset = {}) {
      const store = window.MyStudyStore;
      const today = store.offsetDate(0);
      let title = "";
      let icon = Icons.plus;
      let html = "";

      if (type === "grade") {
        const g = existing || {
          id: "",
          subjectId: preset.subjectId || (store.state.subjects[0] && store.state.subjects[0].id) || "",
          value: 7.5,
          display: "7½",
          type: "written",
          term: 1,
          date: today,
          description: "",
          countsInAvg: true
        };
        title = existing ? `${t("edit")} ${t("grades")}` : t("addGrade");
        icon = Icons.grades;
        const presets = ["4", "5", "5½", "6", "6½", "7", "7+", "7½", "8", "8½", "9", "10"];
        html = `
          <form id="modal-form" data-entity="grade" data-id="${esc(g.id)}">
            <div class="form-group">
              <label class="form-label">${t("subject")}</label>
              ${subjectFieldHtml(g.subjectId)}
            </div>
            <div class="form-group">
              <label class="form-label">${t("gradeValue")} (e.g. 7.5, 7+, 8-, 6½)</label>
              <input class="form-input" name="gradeRaw" id="grade-raw-input" value="${esc(g.display || g.value)}" required placeholder="7.5 / 7+ / 6½" />
              <div class="quick-grade-pills">
                ${presets.map(p => `<button type="button" class="grade-preset" data-grade-preset="${p}">${p}</button>`).join("")}
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("gradeType")}</label>
                <select class="form-select" name="type">
                  <option value="written" ${g.type === "written" ? "selected" : ""}>${t("written")}</option>
                  <option value="oral" ${g.type === "oral" ? "selected" : ""}>${t("oral")}</option>
                  <option value="practical" ${g.type === "practical" ? "selected" : ""}>${t("practical")}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${t("term")}</label>
                <select class="form-select" name="term">
                  <option value="1" ${Number(g.term) === 1 ? "selected" : ""}>${t("term1")}</option>
                  <option value="2" ${Number(g.term) === 2 ? "selected" : ""}>${t("term2")}</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("date")}</label>
              <input class="form-input" type="date" name="date" value="${esc(g.date)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">${t("description")}</label>
              <textarea class="form-textarea" name="description" placeholder="Topic, chapter, test notes...">${esc(g.description)}</textarea>
            </div>
            <div class="toggle-row">
              <span style="font-size:0.86rem;font-weight:700;">${t("countsInAvg")}</span>
              <label class="switch">
                <input type="checkbox" name="countsInAvg" ${g.countsInAvg !== false ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "agenda") {
        const a = existing || {
          id: "",
          subjectId: (store.state.subjects[0] && store.state.subjects[0].id) || "",
          kind: "homework",
          title: "",
          details: "",
          dueDate: store.offsetDate(1),
          priority: "medium",
          done: false
        };
        title = existing ? `${t("edit")} ${t("agendaShort")}` : t("addHomework");
        icon = Icons.agenda;
        html = `
          <form id="modal-form" data-entity="agenda" data-id="${esc(a.id)}">
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("subject")}</label>
                ${subjectFieldHtml(a.subjectId)}
              </div>
              <div class="form-group">
                <label class="form-label">${t("category")}</label>
                <select class="form-select" name="kind">
                  <option value="homework" ${a.kind === "homework" ? "selected" : ""}>${t("homework")}</option>
                  <option value="exam" ${a.kind === "exam" ? "selected" : ""}>${t("exam")}</option>
                  <option value="project" ${a.kind === "project" ? "selected" : ""}>${t("project")}</option>
                  <option value="reminder" ${a.kind === "reminder" ? "selected" : ""}>${t("reminder")}</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("title")}</label>
              <input class="form-input" name="title" value="${esc(a.title)}" required placeholder="Exercises p. 120 / Written test..." />
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("dueDate")}</label>
                <input class="form-input" type="date" name="dueDate" value="${esc(a.dueDate)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${t("priority")}</label>
                <select class="form-select" name="priority">
                  <option value="low" ${a.priority === "low" ? "selected" : ""}>${t("low")}</option>
                  <option value="medium" ${a.priority === "medium" ? "selected" : ""}>${t("medium")}</option>
                  <option value="high" ${a.priority === "high" ? "selected" : ""}>${t("high")}</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("details")}</label>
              <textarea class="form-textarea" name="details" placeholder="Pages, study material, notes...">${esc(a.details)}</textarea>
            </div>
            <div class="toggle-row">
              <span style="font-size:0.86rem;font-weight:700;">${t("completed")}</span>
              <label class="switch">
                <input type="checkbox" name="done" ${a.done ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "absence") {
        const ab = existing || {
          id: "",
          type: preset.type || "absence",
          date: today,
          time: "",
          reason: "",
          justified: false
        };
        title = existing ? `${t("edit")} ${t("absences")}` : t("addAbsence");
        icon = Icons.absences;
        html = `
          <form id="modal-form" data-entity="absence" data-id="${esc(ab.id)}">
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("category")}</label>
                <select class="form-select" name="type">
                  <option value="absence" ${ab.type === "absence" ? "selected" : ""}>${t("absence")}</option>
                  <option value="delay" ${ab.type === "delay" ? "selected" : ""}>${t("delay")}</option>
                  <option value="earlyExit" ${ab.type === "earlyExit" ? "selected" : ""}>${t("earlyExit")}</option>
                  <option value="partialAbsence" ${ab.type === "partialAbsence" ? "selected" : ""}>${t("partialAbsence")}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${t("date")}</label>
                <input class="form-input" type="date" name="date" value="${esc(ab.date)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("time")} (for Late Arrival / Early Exit)</label>
              <input class="form-input" type="time" name="time" value="${esc(ab.time)}" />
            </div>
            <div class="form-group">
              <label class="form-label">${t("reason")}</label>
              <input class="form-input" name="reason" value="${esc(ab.reason)}" placeholder="Health, family, transport..." />
            </div>
            <div class="toggle-row">
              <span style="font-size:0.86rem;font-weight:700;">${t("justified")}</span>
              <label class="switch">
                <input type="checkbox" name="justified" ${ab.justified ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "note") {
        const n = existing || {
          id: "",
          category: "personal",
          subjectId: "",
          author: "",
          date: today,
          content: "",
          acknowledged: true
        };
        title = existing ? `${t("edit")} ${t("notes")}` : t("addNote");
        icon = Icons.notes;
        html = `
          <form id="modal-form" data-entity="note" data-id="${esc(n.id)}">
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("category")}</label>
                <select class="form-select" name="category">
                  <option value="personal" ${n.category === "personal" ? "selected" : ""}>${t("personal")}</option>
                  <option value="merit" ${n.category === "merit" ? "selected" : ""}>${t("merit")}</option>
                  <option value="annotation" ${n.category === "annotation" ? "selected" : ""}>${t("annotation")}</option>
                  <option value="disciplinary" ${n.category === "disciplinary" ? "selected" : ""}>${t("disciplinary")}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${t("subject")}</label>
                ${subjectFieldHtml(n.subjectId, true)}
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("author")}</label>
                <input class="form-input" name="author" value="${esc(n.author)}" placeholder="Prof. ... / Personal" />
              </div>
              <div class="form-group">
                <label class="form-label">${t("date")}</label>
                <input class="form-input" type="date" name="date" value="${esc(n.date)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("content")}</label>
              <textarea class="form-textarea" name="content" required placeholder="Write note...">${esc(n.content)}</textarea>
            </div>
            <div class="toggle-row">
              <span style="font-size:0.86rem;font-weight:700;">${t("acknowledged")}</span>
              <label class="switch">
                <input type="checkbox" name="acknowledged" ${n.acknowledged ? "checked" : ""} />
                <span class="slider"></span>
              </label>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "lesson") {
        const l = existing || {
          id: "",
          subjectId: (store.state.subjects[0] && store.state.subjects[0].id) || "",
          date: today,
          hours: 1,
          topic: ""
        };
        title = existing ? `${t("edit")} ${t("lessons")}` : t("addLesson");
        icon = Icons.lessons;
        html = `
          <form id="modal-form" data-entity="lesson" data-id="${esc(l.id)}">
            <div class="form-group">
              <label class="form-label">${t("subject")}</label>
              ${subjectFieldHtml(l.subjectId)}
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("date")}</label>
                <input class="form-input" type="date" name="date" value="${esc(l.date)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${t("hours")}</label>
                <input class="form-input" type="number" min="1" max="8" name="hours" value="${esc(l.hours || 1)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("description")}</label>
              <textarea class="form-textarea" name="topic" required placeholder="Topics covered during class...">${esc(l.topic)}</textarea>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "subject") {
        const s = existing || { id: "", name: "", teacher: "", color: "#c62828" };
        title = existing ? `${t("edit")} ${t("subject")}` : t("addSubject");
        icon = Icons.subject;
        const palette = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#ef6c00", "#00796b", "#0277bd", "#ad1457", "#455a64"];
        html = `
          <form id="modal-form" data-entity="subject" data-id="${esc(s.id)}">
            <div class="form-group">
              <label class="form-label">${t("subject")}</label>
              <input class="form-input" name="name" value="${esc(s.name)}" required placeholder="e.g. Biology, Philosophy, Art..." />
            </div>
            <div class="form-group">
              <label class="form-label">${t("teacher")}</label>
              <input class="form-input" name="teacher" value="${esc(s.teacher)}" placeholder="Prof. ..." />
            </div>
            <div class="form-group">
              <label class="form-label">${t("color")}</label>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <input type="color" name="color" id="subject-color-input" value="${esc(s.color)}" style="width:42px;height:36px;border:none;background:none;cursor:pointer;" />
                ${palette.map(col => `<button type="button" data-pick-color="${col}" style="width:26px;height:26px;border-radius:50%;background:${col};border:2px solid var(--surface);box-shadow:0 0 0 1px var(--border);"></button>`).join("")}
              </div>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "slot") {
        const sl = existing || {
          id: "",
          day: preset.day || 1,
          startTime: "08:00",
          endTime: "09:00",
          subjectId: (store.state.subjects[0] && store.state.subjects[0].id) || "",
          room: ""
        };
        const daysFull = t("daysFull");
        title = existing ? `${t("edit")} ${t("timetable")}` : t("addSlot");
        icon = Icons.timetable;
        html = `
          <form id="modal-form" data-entity="slot" data-id="${esc(sl.id)}">
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("day")}</label>
                <select class="form-select" name="day">
                  ${[1, 2, 3, 4, 5, 6].map(d => `<option value="${d}" ${Number(sl.day) === d ? "selected" : ""}>${daysFull[d]}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${t("subject")}</label>
                ${subjectFieldHtml(sl.subjectId)}
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("startTime")}</label>
                <input class="form-input" type="time" name="startTime" value="${esc(sl.startTime)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${t("endTime")}</label>
                <input class="form-input" type="time" name="endTime" value="${esc(sl.endTime)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("room")}</label>
              <input class="form-input" name="room" value="${esc(sl.room)}" placeholder="Room 204 / Lab..." />
            </div>
            <div class="modal-actions">
              ${existing ? `<button class="btn btn-danger" type="button" id="modal-delete-slot" data-slot-id="${esc(sl.id)}" style="margin-right:auto;">${t("delete")}</button>` : ""}
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "notice") {
        const no = existing || { id: "", title: "", category: "School", date: today, body: "", read: false };
        title = existing ? `${t("edit")} ${t("notices")}` : t("addNotice");
        icon = Icons.notices;
        html = `
          <form id="modal-form" data-entity="notice" data-id="${esc(no.id)}">
            <div class="form-group">
              <label class="form-label">${t("title")}</label>
              <input class="form-input" name="title" value="${esc(no.title)}" required placeholder="Circular / Event / Reminder..." />
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("category")}</label>
                <input class="form-input" name="category" value="${esc(no.category)}" placeholder="School, Family, Trip..." />
              </div>
              <div class="form-group">
                <label class="form-label">${t("date")}</label>
                <input class="form-input" type="date" name="date" value="${esc(no.date)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("details")}</label>
              <textarea class="form-textarea" name="body" required placeholder="Announcement details...">${esc(no.body)}</textarea>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      } else if (type === "community") {
        const p = existing || {
          id: "",
          category: "studentLife",
          source: store.state.settings.schoolName || "MySchool Community",
          sourceUrl: "",
          region: "Italia",
          date: today,
          title: "",
          summary: "",
          body: ""
        };
        title = existing ? `${t("edit")} ${t("community")}` : t("addCommunityPost");
        icon = Icons.community;
        html = `
          <form id="modal-form" data-entity="community" data-id="${esc(p.id)}">
            <div class="form-group">
              <label class="form-label">${t("title")}</label>
              <input class="form-input" name="title" value="${esc(p.title)}" required placeholder="Italian school news headline..." />
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("category")}</label>
                <select class="form-select" name="category">
                  <option value="ministry" ${p.category === "ministry" ? "selected" : ""}>${t("catMinistry")}</option>
                  <option value="maturita" ${p.category === "maturita" ? "selected" : ""}>${t("catMaturita")}</option>
                  <option value="studentLife" ${p.category === "studentLife" ? "selected" : ""}>${t("catStudentLife")}</option>
                  <option value="orientation" ${p.category === "orientation" ? "selected" : ""}>${t("catOrientation")}</option>
                  <option value="calendar" ${p.category === "calendar" ? "selected" : ""}>${t("catCalendar")}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${t("sourceLabel")}</label>
                <input class="form-input" name="source" value="${esc(p.source)}" placeholder="MIM, Skuola.net, Liceo..." />
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="form-group">
                <label class="form-label">${t("date")}</label>
                <input class="form-input" type="date" name="date" value="${esc(p.date)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${t("sourceUrlLabel")}</label>
                <input class="form-input" type="url" name="sourceUrl" value="${esc(p.sourceUrl || "")}" placeholder="https://..." />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("summaryLabel")}</label>
              <input class="form-input" name="summary" value="${esc(p.summary)}" placeholder="Short 1-2 sentence overview..." />
            </div>
            <div class="form-group">
              <label class="form-label">${t("articleBodyLabel")}</label>
              <textarea class="form-textarea" name="body" required placeholder="Share full school news or start a discussion...">${esc(p.body)}</textarea>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" type="button" data-close-modal>${t("cancel")}</button>
              <button class="btn btn-primary" type="submit">${t("save")}</button>
            </div>
          </form>
        `;
      }

      modalTitle().textContent = title;
      modalIcon().innerHTML = icon;
      modalBody().innerHTML = html;
      modalOverlay().classList.add("open");
      modalOverlay().setAttribute("aria-hidden", "false");

      const firstInput = modalBody().querySelector("input:not([type=hidden]):not([type=checkbox]), textarea, select");
      if (firstInput) setTimeout(() => firstInput.focus(), 60);
    },

    handleSubmit(form) {
      const store = window.MyStudyStore;
      const entity = form.dataset.entity;
      const existingId = form.dataset.id;
      const fd = new FormData(form);

      if (entity === "grade") {
        const parsed = store.parseGradeInput(fd.get("gradeRaw"));
        if (!parsed) {
          window.MyStudyApp.toast("Please enter a valid grade (1–10, e.g. 7.5, 7+, 6½)");
          return;
        }
        const subjectId = resolveSubjectId(fd);
        if (!subjectId) {
          window.MyStudyApp.toast("Please enter or select a subject");
          return;
        }
        store.upsert("grades", {
          id: existingId || store.uid("g"),
          subjectId,
          value: parsed.value,
          display: parsed.display,
          type: fd.get("type"),
          term: Number(fd.get("term")) || 1,
          date: fd.get("date"),
          description: String(fd.get("description") || "").trim(),
          countsInAvg: fd.get("countsInAvg") === "on"
        });
      } else if (entity === "agenda") {
        const subjectId = resolveSubjectId(fd);
        if (!subjectId) {
          window.MyStudyApp.toast("Please enter or select a subject");
          return;
        }
        store.upsert("agenda", {
          id: existingId || store.uid("a"),
          subjectId,
          kind: fd.get("kind"),
          title: String(fd.get("title") || "").trim(),
          details: String(fd.get("details") || "").trim(),
          dueDate: fd.get("dueDate"),
          priority: fd.get("priority"),
          done: fd.get("done") === "on"
        });
      } else if (entity === "absence") {
        store.upsert("absences", {
          id: existingId || store.uid("ab"),
          type: fd.get("type"),
          date: fd.get("date"),
          time: String(fd.get("time") || "").trim(),
          reason: String(fd.get("reason") || "").trim(),
          justified: fd.get("justified") === "on"
        });
      } else if (entity === "note") {
        store.upsert("notes", {
          id: existingId || store.uid("n"),
          category: fd.get("category"),
          subjectId: resolveSubjectId(fd, true),
          author: String(fd.get("author") || "").trim() || t("personal"),
          date: fd.get("date"),
          content: String(fd.get("content") || "").trim(),
          acknowledged: fd.get("acknowledged") === "on"
        });
      } else if (entity === "lesson") {
        const subjectId = resolveSubjectId(fd);
        if (!subjectId) {
          window.MyStudyApp.toast("Please enter or select a subject");
          return;
        }
        store.upsert("lessons", {
          id: existingId || store.uid("l"),
          subjectId,
          date: fd.get("date"),
          hours: Number(fd.get("hours")) || 1,
          topic: String(fd.get("topic") || "").trim()
        });
      } else if (entity === "subject") {
        store.upsert("subjects", {
          id: existingId || store.uid("sub"),
          name: String(fd.get("name") || "").trim(),
          teacher: String(fd.get("teacher") || "").trim(),
          color: fd.get("color") || "#c62828"
        });
      } else if (entity === "slot") {
        const subjectId = resolveSubjectId(fd);
        if (!subjectId) {
          window.MyStudyApp.toast("Please enter or select a subject");
          return;
        }
        store.upsert("timetable", {
          id: existingId || store.uid("tt"),
          day: Number(fd.get("day")) || 1,
          startTime: fd.get("startTime"),
          endTime: fd.get("endTime"),
          subjectId,
          room: String(fd.get("room") || "").trim()
        });
      } else if (entity === "notice") {
        const prev = existingId ? store.state.notices.find(x => x.id === existingId) : null;
        store.upsert("notices", {
          id: existingId || store.uid("no"),
          title: String(fd.get("title") || "").trim(),
          category: String(fd.get("category") || "School").trim(),
          date: fd.get("date"),
          body: String(fd.get("body") || "").trim(),
          read: prev ? prev.read : false
        });
      } else if (entity === "community") {
        const prev = existingId ? (store.state.communityPosts || []).find(x => x.id === existingId) : null;
        store.upsert("communityPosts", {
          id: existingId || store.uid("cm"),
          category: fd.get("category") || "studentLife",
          source: String(fd.get("source") || "").trim() || store.state.settings.schoolName || "MySchool Community",
          sourceUrl: String(fd.get("sourceUrl") || "").trim(),
          region: prev ? prev.region : "Community",
          date: fd.get("date"),
          featured: prev ? prev.featured : false,
          title: String(fd.get("title") || "").trim(),
          summary: String(fd.get("summary") || "").trim(),
          body: String(fd.get("body") || "").trim(),
          likes: prev ? prev.likes : 1,
          liked: prev ? prev.liked : true,
          saved: prev ? prev.saved : false,
          comments: prev ? prev.comments : [],
          isUserPost: true
        });
      }

      this.close();
      window.MyStudyApp.toast(t("savedToast"));
    }
  };
})();
