/* Myke — Dedicated Study Coach & Planning AI Page (separate from "Scatta foto" data capture) */
(function () {
  function esc(str) {
    return window.MyStudyViews.esc(str);
  }

  function isIt() {
    return (window.MyStudyStore && window.MyStudyStore.state.settings.language) === "it";
  }

  function daysBetween(isoA, isoB) {
    const a = new Date(isoA + "T00:00:00");
    const b = new Date(isoB + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  function formatBotHtml(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  function getLiveAnalytics() {
    const store = window.MyStudyStore;
    const st = store.state;
    const today = store.offsetDate(0);
    const pass = Number(st.settings.passingGrade) || 6.0;
    const target = Number(st.settings.targetAverage) || 8.0;

    const pendingAgenda = st.agenda
      .filter(a => !a.done)
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map(a => ({
        ...a,
        subjectName: store.getSubject(a.subjectId).name,
        daysLeft: daysBetween(today, a.dueDate)
      }));

    const upcomingExams = pendingAgenda.filter(a => a.kind === "exam");
    const pendingHomework = pendingAgenda.filter(a => a.kind !== "exam");

    const subjectStats = st.subjects.map(sub => {
      const list = st.grades.filter(g => g.subjectId === sub.id);
      const avg = store.calcAverage(list);
      const neededForPass = avg != null && avg < pass ? store.calcNeededGrade(list, pass) : null;
      const neededForTarget = avg != null && avg < target ? store.calcNeededGrade(list, target) : null;
      return {
        ...sub,
        count: list.length,
        avg,
        neededForPass,
        neededForTarget
      };
    }).sort((a, b) => (a.avg ?? 99) - (b.avg ?? 99));

    const weakSubjects = subjectStats.filter(s => s.avg != null && s.avg < pass);
    const belowTargetSubjects = subjectStats.filter(s => s.avg != null && s.avg >= pass && s.avg < target);
    const overallAvg = store.getOverallAverage("all");
    const att = store.getAttendanceStats();

    return {
      today,
      pass,
      target,
      overallAvg,
      pendingAgenda,
      upcomingExams,
      pendingHomework,
      subjectStats,
      weakSubjects,
      belowTargetSubjects,
      att,
      firstName: (st.settings.studentName || (isIt() ? "Studente" : "Student")).split(" ")[0]
    };
  }

  /* ==================== MYKE STUDY COACH REASONING ENGINE ==================== */
  function buildStudyPlanReply(a, customMinutes = null) {
    const it = isIt();
    if (!a.pendingAgenda.length && !a.weakSubjects.length) {
      return it
        ? `Al momento non hai compiti o verifiche in sospeso nel registro! 🎉\n\nEcco come puoi comunque sfruttare al meglio la settimana:\n• **Ripasso leggero (25 min/giorno):** rivedi gli appunti delle materie principali entro 24h dalla lezione.\n• **Aggiungi le prossime scadenze** nell'Agenda (o usa **Scatta foto** nel menu \`+\`) così potrò creare un calendario di studio su misura per te.`
        : `You have no pending homework or exams right now! 🎉\n\nTo stay ahead:\n• **Light review (25 min/day):** review notes within 24 hours of class.\n• **Add upcoming deadlines** in Agenda so I can build a day-by-day study schedule for you.`;
    }

    const lines = [];
    lines.push(it
      ? `Ecco il tuo **piano di studio personalizzato**, calcolato su ${a.upcomingExams.length} verifiche e ${a.pendingHomework.length} compiti in agenda:`
      : `Here is your **personalized study plan**, built around ${a.upcomingExams.length} upcoming exams and ${a.pendingHomework.length} pending tasks:`
    );

    if (customMinutes) {
      const blocks = Math.max(1, Math.floor(customMinutes / 30));
      lines.push(it
        ? `\n⏱️ Con **${customMinutes} minuti** oggi puoi fare **${blocks} blocchi Pomodoro** (25 min studio + 5 min pausa):`
        : `\n⏱️ With **${customMinutes} minutes** today you can run **${blocks} Pomodoro blocks** (25 min focus + 5 min break):`
      );
    }

    // Score tasks by urgency & exam weight & weak-subject boost
    const scored = a.pendingAgenda.map(item => {
      let score = 0;
      if (item.daysLeft <= 0) score += 100;
      else if (item.daysLeft === 1) score += 85;
      else if (item.daysLeft <= 3) score += 60;
      else if (item.daysLeft <= 7) score += 35;
      else score += 15;
      if (item.kind === "exam") score += 40;
      if (item.priority === "high") score += 20;
      if (a.weakSubjects.some(s => s.id === item.subjectId)) score += 25;
      return { ...item, score };
    }).sort((x, y) => y.score - x.score);

    const topToday = scored.slice(0, customMinutes ? Math.max(1, Math.min(4, Math.floor(customMinutes / 30))) : 3);
    lines.push(it ? "\n**1. Priorità di oggi:**" : "\n**1. Today's top priorities:**");
    topToday.forEach((item, i) => {
      const when = item.daysLeft < 0
        ? (it ? "scaduto!" : "overdue!")
        : item.daysLeft === 0
          ? (it ? "per oggi" : "due today")
          : item.daysLeft === 1
            ? (it ? "per domani" : "due tomorrow")
            : (it ? `tra ${item.daysLeft} giorni` : `in ${item.daysLeft} days`);
      const mins = item.kind === "exam" ? "50 min (2 Pomodoro)" : "25 min (1 Pomodoro)";
      lines.push(`${i + 1}. **${item.subjectName}** — ${item.title} *(${when})* → **${mins}**`);
    });

    if (a.upcomingExams.length) {
      lines.push(it ? "\n**2. Strategia per le prossime verifiche:**" : "\n**2. Exam preparation roadmap:**");
      a.upcomingExams.slice(0, 3).forEach(ex => {
        if (ex.daysLeft <= 1) {
          lines.push(it
            ? `• **${ex.subjectName}** (${ex.title}): verifica imminente! Fai solo **ripasso attivo** (esercizi svolti + ripetere a voce alta) e dormi almeno 7–8 ore.`
            : `• **${ex.subjectName}** (${ex.title}): exam is imminent! Focus on **active recall** + practice problems and get solid sleep.`
          );
        } else if (ex.daysLeft <= 4) {
          lines.push(it
            ? `• **${ex.subjectName}** (${ex.title}, tra ${ex.daysLeft}g): oggi fai schemi/mappe, domani esercizi o simulazione, la sera prima solo ripasso veloce.`
            : `• **${ex.subjectName}** (${ex.title}, in ${ex.daysLeft}d): outline key concepts today, drill exercises tomorrow, light review the night before.`
          );
        } else {
          lines.push(it
            ? `• **${ex.subjectName}** (${ex.title}, tra ${ex.daysLeft}g): inizia con 25 min al giorno da subito per evitare l'accumulo finale.`
            : `• **${ex.subjectName}** (${ex.title}, in ${ex.daysLeft}d): start 25 min/day now to avoid last-minute cramming.`
          );
        }
      });
    }

    if (a.weakSubjects.length) {
      const names = a.weakSubjects.map(s => `${s.name} (${s.avg.toFixed(2)})`).join(", ");
      lines.push(it
        ? `\n**3. Materie da recuperare:** dedica 15–20 min extra di esercizi mirati a **${names}**.`
        : `\n**3. Subjects to boost:** add 15–20 extra minutes of focused practice for **${names}**.`
      );
    }

    return lines.join("\n");
  }

  function buildTodayReply(a, customMinutes = null) {
    const it = isIt();
    const urgent = a.pendingAgenda.filter(x => x.daysLeft <= 2);
    if (!urgent.length && !a.pendingAgenda.length) {
      return buildStudyPlanReply(a, customMinutes);
    }
    const list = urgent.length ? urgent : a.pendingAgenda.slice(0, 3);
    const lines = [
      it
        ? `Ecco la scaletta migliore per **oggi**${customMinutes ? ` (${customMinutes} min disponibili)` : ""}:`
        : `Here is your optimal sequence for **today**${customMinutes ? ` (${customMinutes} min available)` : ""}:`
    ];
    list.slice(0, 4).forEach((item, idx) => {
      const tag = item.kind === "exam" ? (it ? "Verifica" : "Exam") : (it ? "Compito" : "Homework");
      lines.push(`${idx + 1}. **[${tag}] ${item.subjectName}** — ${item.title} (${item.dueDate})`);
    });
    lines.push(it
      ? "\n💡 **Consiglio di Myke:** inizia sempre dal compito più impegnativo o dalla verifica più vicina mentre la concentrazione è al massimo, con telefono in un'altra stanza per blocchi da 25 minuti!"
      : "\n💡 **Myke's tip:** start with the hardest task or closest exam while your focus is sharpest, keeping your phone away for 25-minute blocks!"
    );
    return lines.join("\n");
  }

  function buildGradesAdviceReply(a) {
    const it = isIt();
    const withGrades = a.subjectStats.filter(s => s.avg != null);
    if (!withGrades.length) {
      return it
        ? "Non hai ancora voti inseriti nel registro! Aggiungi i tuoi voti (con `+` oppure con **Scatta foto**) e ti dirò esattamente che voto ti serve in ogni materia per alzare la media."
        : "You don't have any grades logged yet! Add your grades and I'll calculate exactly what score you need in each subject to raise your average.";
    }

    const lines = [
      it
        ? `📊 La tua **media generale attuale** è **${a.overallAvg.toFixed(2)}** (obiettivo: **${a.target.toFixed(1)}**, sufficienza: **${a.pass.toFixed(1)}**).`
        : `📊 Your current **overall average** is **${a.overallAvg.toFixed(2)}** (target: **${a.target.toFixed(1)}**, passing: **${a.pass.toFixed(1)}**).`
    ];

    if (a.weakSubjects.length) {
      lines.push(it ? "\n🔴 **Priorità assoluta (sotto la sufficienza):**" : "\n🔴 **Top priority (below passing):**");
      a.weakSubjects.forEach(s => {
        const need = s.neededForPass <= 10 ? s.neededForPass.toFixed(2) : "> 10 (servono più voti)";
        lines.push(it
          ? `• **${s.name}** (media ${s.avg.toFixed(2)}): ti serve almeno **${need}** al prossimo voto per arrivare a ${a.pass.toFixed(1)}.`
          : `• **${s.name}** (avg ${s.avg.toFixed(2)}): you need at least **${need}** next to reach ${a.pass.toFixed(1)}.`
        );
      });
    }

    if (a.belowTargetSubjects.length) {
      lines.push(it ? `\n🟠 **Materie migliorabili verso il ${a.target.toFixed(1)}:**` : `\n🟠 **Subjects you can push toward ${a.target.toFixed(1)}:**`);
      a.belowTargetSubjects.slice(0, 4).forEach(s => {
        const need = s.neededForTarget <= 10 ? s.neededForTarget.toFixed(2) : (it ? "2+ voti alti" : "2+ high grades");
        lines.push(it
          ? `• **${s.name}** (media ${s.avg.toFixed(2)}): prossimo voto ideale **${need}**.`
          : `• **${s.name}** (avg ${s.avg.toFixed(2)}): ideal next grade **${need}**.`
        );
      });
    }

    if (!a.weakSubjects.length && !a.belowTargetSubjects.length) {
      lines.push(it
        ? "\n🟢 **Ottimo lavoro!** Sei già al pari o sopra il tuo obiettivo in tutte le materie. Mantieni questo ritmo con ripassi costanti!"
        : "\n🟢 **Great job!** You're already at or above your target in every subject. Keep up the consistent reviews!"
      );
    }

    return lines.join("\n");
  }

  function buildNextExamReply(a) {
    const it = isIt();
    if (!a.upcomingExams.length) {
      return it
        ? "Non vedo verifiche programmate in Agenda al momento! Se hai una verifica o interrogazione in arrivo, aggiungila in **Agenda** (categoria *Verifica*) così preparo la tabella di marcia giorno per giorno."
        : "No upcoming exams found in your Agenda! Add your next test or oral exam in **Agenda** (category *Test / Exam*) and I'll build your prep plan.";
    }
    const ex = a.upcomingExams[0];
    const subStat = a.subjectStats.find(s => s.id === ex.subjectId);
    const lines = [
      it
        ? `📝 **Prossima verifica:** **${ex.subjectName}** — *${ex.title}* (${ex.dueDate}, ${ex.daysLeft <= 0 ? "oggi!" : `tra ${ex.daysLeft} giorni`}).`
        : `📝 **Next exam:** **${ex.subjectName}** — *${ex.title}* (${ex.dueDate}, ${ex.daysLeft <= 0 ? "today!" : `in ${ex.daysLeft} days`}).`
    ];
    if (subStat && subStat.avg != null) {
      lines.push(it
        ? `La tua media attuale in ${ex.subjectName} è **${subStat.avg.toFixed(2)}**.`
        : `Your current average in ${ex.subjectName} is **${subStat.avg.toFixed(2)}**.`
      );
    }
    lines.push(it
      ? "\n**Piano in 3 fasi consigliato da Myke:**\n1. **Comprensione e schema (40% del tempo):** rileggi appunti e libro sottolineando solo i concetti chiave e crea una mappa di 1 pagina.\n2. **Pratica attiva (40% del tempo):** fai esercizi senza guardare le soluzioni oppure esponi l'argomento a voce alta a libro chiuso.\n3. **Simulazione e fissaggio (20% del tempo):** rivedi solo gli errori fatti e i punti deboli 12–24 ore prima della verifica."
      : "\n**Myke's 3-phase prep plan:**\n1. **Understand & condense (40%):** summarize key ideas onto a 1-page sheet.\n2. **Active recall (40%):** solve problems closed-book or explain concepts aloud.\n3. **Error review (20%):** drill only your weak spots 12–24h before the exam."
    );
    return lines.join("\n");
  }

  function buildWeeklyHealthReply(a) {
    const it = isIt();
    const att = a.att;
    return it
      ? `⚖️ **Riepilogo settimanale di ${a.firstName}:**\n• **Compiti da svolgere:** ${a.pendingHomework.length}\n• **Verifiche in arrivo:** ${a.upcomingExams.length}\n• **Media generale:** ${a.overallAvg != null ? a.overallAvg.toFixed(2) : "—"}\n• **Presenze:** **${att.rate.toFixed(1)}%** (${att.absences} assenze, ${att.delays} ritardi, ${att.earlyExits} uscite, ${att.partialAbsences || 0} parziali${att.unjustified ? ` — ⚠️ **${att.unjustified} da giustificare**` : ""}).\n\n${att.rate < 80 ? "⚠️ Attenzione alla soglia del 75% di presenze annue: cerca di evitare altre assenze non necessarie!" : "✅ Ottima regolarità nelle presenze!"}`
      : `⚖️ **Weekly overview for ${a.firstName}:**\n• **Pending homework:** ${a.pendingHomework.length}\n• **Upcoming exams:** ${a.upcomingExams.length}\n• **Overall average:** ${a.overallAvg != null ? a.overallAvg.toFixed(2) : "—"}\n• **Attendance:** **${att.rate.toFixed(1)}%** (${att.absences} absences, ${att.delays} delays, ${att.earlyExits} early exits, ${att.partialAbsences || 0} partial${att.unjustified ? ` — ⚠️ **${att.unjustified} unjustified**` : ""}).`;
  }

  function generateCoachReply(question) {
    const a = getLiveAnalytics();
    const q = String(question || "").trim();
    const lower = q.toLowerCase();
    const it = isIt();

    // Detect custom study time mentioned by student (e.g. "2 ore", "90 minuti", "1 ora e mezza")
    let customMinutes = null;
    const hrHalf = lower.match(/\b(\d+)\s*or[ae]\s*e\s*mezz[ao]\b/);
    const hrOnly = lower.match(/\b(\d+(?:[.,]\d+)?)\s*(?:or[ae]|h|hours?)\b/);
    const minOnly = lower.match(/\b(\d{2,3})\s*(?:min|minuti|minutes?)\b/);
    if (hrHalf) customMinutes = Number(hrHalf[1]) * 60 + 30;
    else if (hrOnly) customMinutes = Math.round(parseFloat(hrOnly[1].replace(",", ".")) * 60);
    else if (minOnly) customMinutes = Number(minOnly[1]);

    // Check if asking about a specific subject from the user's register
    const matchedSub = a.subjectStats.find(s => lower.includes(s.name.toLowerCase()));
    if (matchedSub) {
      const subTasks = a.pendingAgenda.filter(t => t.subjectId === matchedSub.id);
      const lines = [
        it
          ? `📚 **Analisi di ${matchedSub.name}:**`
          : `📚 **${matchedSub.name} breakdown:**`
      ];
      if (matchedSub.avg != null) {
        lines.push(it
          ? `• Media attuale: **${matchedSub.avg.toFixed(2)}** su ${matchedSub.count} voti.`
          : `• Current average: **${matchedSub.avg.toFixed(2)}** across ${matchedSub.count} grades.`
        );
        if (matchedSub.neededForPass != null) {
          lines.push(it
            ? `• Per la sufficienza (${a.pass.toFixed(1)}) ti serve **${matchedSub.neededForPass <= 10 ? matchedSub.neededForPass.toFixed(2) : "più di un voto alto"}**.`
            : `• To pass (${a.pass.toFixed(1)}), you need **${matchedSub.neededForPass <= 10 ? matchedSub.neededForPass.toFixed(2) : "multiple strong grades"}**.`
          );
        } else if (matchedSub.neededForTarget != null) {
          lines.push(it
            ? `• Per arrivare all'obiettivo (${a.target.toFixed(1)}) punta a **${matchedSub.neededForTarget <= 10 ? matchedSub.neededForTarget.toFixed(2) : "2 voti alti"}**.`
            : `• To reach your target (${a.target.toFixed(1)}), aim for **${matchedSub.neededForTarget <= 10 ? matchedSub.neededForTarget.toFixed(2) : "2 high grades"}**.`
          );
        }
      } else {
        lines.push(it ? "• Non hai ancora voti registrati in questa materia." : "• No grades recorded yet for this subject.");
      }
      if (subTasks.length) {
        lines.push(it ? "\n**Scadenze in agenda per questa materia:**" : "\n**Upcoming agenda items:**");
        subTasks.forEach(tk => lines.push(`• ${tk.title} *(${tk.dueDate})*`));
      }
      lines.push(it
        ? "\n💡 **Consiglio:** dividi lo studio in sessioni da 25 min: 15 min teoria/schemi + 10 min esercizi o esposizione orale!"
        : "\n💡 **Tip:** split study into 25-min blocks: 15 min concepts/notes + 10 min active exercises or self-testing!"
      );
      return lines.join("\n");
    }

    if (/\b(media|voti|recuper|alzare|sufficien|target|average|grades?)\b/i.test(lower)) {
      return buildGradesAdviceReply(a);
    }
    if (/\b(verifica|interrogazione|esame|exam|test|prepar)\b/i.test(lower)) {
      return buildNextExamReply(a);
    }
    if (/\b(oggi|stasera|pomeriggio|today|now|subito)\b/i.test(lower) || customMinutes != null) {
      return buildTodayReply(a, customMinutes);
    }
    if (/\b(presenz|assenz|ritard|carico|settimana|weekend|attendance|weekly)\b/i.test(lower)) {
      return buildWeeklyHealthReply(a);
    }
    if (/\b(metodo|concentr|ansia|pomodoro|memorizz|study\s+tip|focus)\b/i.test(lower)) {
      return it
        ? `🧠 **Tecniche di studio consigliate da Myke:**\n1. **Tecnica Pomodoro (25+5):** 25 minuti di studio zero distrazioni + 5 minuti di pausa reale (lontano dallo schermo).\n2. **Active Recall:** chiudi il libro e prova a spiegare l'argomento come se dovessi insegnarlo a un compagno.\n3. **Ripetizione spaziata:** ripassa dopo 1 giorno, 3 giorni e 7 giorni — fissa i concetti 3 volte meglio del ripasso notturno!\n\nVuoi che applichi questo metodo alle tue **${a.upcomingExams.length} verifiche** e **${a.pendingHomework.length} compiti**? Scrivimi *"Organizza il mio piano di studio"*!`
        : `🧠 **Myke's top study techniques:**\n1. **Pomodoro (25+5):** 25 min focused work + 5 min screen-free break.\n2. **Active Recall:** close the book and teach the topic aloud.\n3. **Spaced Repetition:** review after 1, 3, and 7 days instead of cramming!`;
    }

    return buildStudyPlanReply(a, customMinutes);
  }

  /* ==================== PAGE STATE & RENDERER ==================== */
  let messages = [];

  function ensureGreeting() {
    const a = getLiveAnalytics();
    const it = isIt();
    const greetingText = it
      ? `Ciao **${a.firstName}**! Sono **Myke**, il tuo tutor AI per organizzare lo studio.\n\nHo analizzato il tuo registro: hai **${a.upcomingExams.length} verifiche** in arrivo e **${a.pendingHomework.length} compiti** da completare${a.weakSubjects.length ? `, più **${a.weakSubjects.length} materie** da potenziare` : ""}.\n\nScegli uno spunto rapido qui sotto oppure scrivimi quanto tempo hai oggi e cosa vuoi preparare!`
      : `Hi **${a.firstName}**! I'm **Myke**, your AI study coach.\n\nI checked your register: you have **${a.upcomingExams.length} upcoming exams** and **${a.pendingHomework.length} pending tasks**.\n\nPick a quick prompt below or tell me how much time you have today!`;

    if (!messages.length) {
      messages.push({ id: "coach_welcome", role: "bot", text: greetingText });
    } else if (messages.length === 1 && messages[0].id === "coach_welcome") {
      messages[0].text = greetingText;
    }
  }

  window.MykeCoach = {
    reset() {
      messages = [];
      ensureGreeting();
    },

    renderView() {
      ensureGreeting();
      const a = getLiveAnalytics();
      const it = isIt();

      const quickPrompts = it ? [
        { label: "Organizza il mio piano di studio", prompt: "Organizza il mio piano di studio" },
        { label: "Cosa studio oggi?", prompt: "Cosa devo studiare oggi?" },
        { label: "Come alzo la media?", prompt: "Come posso alzare la media?" },
        { label: "Prepara prossima verifica", prompt: "Aiutami a preparare la prossima verifica" },
        { label: "Carico settimanale", prompt: "Controlla il mio carico della settimana" }
      ] : [
        { label: "Build my study plan", prompt: "Organize my study plan" },
        { label: "What should I study today?", prompt: "What should I study today?" },
        { label: "How to raise my average?", prompt: "How can I raise my average?" },
        { label: "Prep next exam", prompt: "Help me prepare for my next exam" },
        { label: "Weekly workload", prompt: "Check my weekly workload" }
      ];

      const msgsHtml = messages.map(m => {
        if (m.role === "user") {
          return `
            <div class="chat-msg user">
              <div class="chat-bubble user">${esc(m.text)}</div>
            </div>
          `;
        }
        return `
          <div class="chat-msg bot">
            <div class="chat-avatar myke-avatar" title="Myke">M</div>
            <div class="chat-bubble bot">
              <div class="chat-sender-name">Myke</div>
              <div>${formatBotHtml(m.text)}</div>
            </div>
          </div>
        `;
      }).join("");

      return `
        <section class="hero-banner" style="margin-bottom:16px;">
          <div class="hero-copy">
            <div class="hero-date">${it ? "TUTOR AI PER LO STUDIO" : "AI STUDY COACH"}</div>
            <h2 class="hero-greeting" style="display:flex;align-items:center;gap:10px;">
              <span class="myke-hero-badge">M</span>
              <span>Myke</span>
            </h2>
            <p class="hero-meta">${it ? "Consigli personalizzati su compiti, verifiche e medie in base ai tuoi dati reali" : "Personalized study planning powered by your real homework, exams, and grades"}</p>
          </div>
          <div class="hero-quick-stats">
            <div class="hero-stat-pill" data-nav="agenda">
              <div class="hero-stat-val">${a.upcomingExams.length}</div>
              <div class="hero-stat-lbl">${it ? "Verifiche" : "Exams"}</div>
            </div>
            <div class="hero-stat-pill" data-nav="agenda">
              <div class="hero-stat-val">${a.pendingHomework.length}</div>
              <div class="hero-stat-lbl">${it ? "Compiti" : "Homework"}</div>
            </div>
            <div class="hero-stat-pill" data-nav="grades">
              <div class="hero-stat-val">${a.overallAvg != null ? a.overallAvg.toFixed(2) : "—"}</div>
              <div class="hero-stat-lbl">${t("overallAverage")}</div>
            </div>
          </div>
        </section>

        <div class="card myke-coach-card">
          <div class="card-header" style="margin-bottom:10px;">
            <div class="card-title">${Icons.sparkles} ${it ? "Chatta con Myke" : "Chat with Myke"}</div>
            <button class="btn btn-sm btn-secondary" id="myke-coach-reset" type="button">${it ? "Nuova chat" : "New chat"}</button>
          </div>

          <div class="myke-quick-prompts">
            ${quickPrompts.map(q => `<button type="button" class="chip" data-myke-prompt="${esc(q.prompt)}">${esc(q.label)}</button>`).join("")}
          </div>

          <div class="myke-coach-feed" id="myke-coach-feed">${msgsHtml}</div>

          <form id="myke-coach-form" class="myke-chat-bar" style="margin-top:12px;">
            <input class="myke-chat-input" name="coachQuestion" id="myke-coach-input" autocomplete="off" required placeholder="${it ? "Chiedi a Myke (es. Ho 2 ore oggi, cosa studio? / Come recupero fisica?)..." : "Ask Myke (e.g. I have 2 hours today, what should I study?)..."}" />
            <button class="btn btn-primary myke-send-btn" type="submit">${it ? "Chiedi" : "Ask"}</button>
          </form>
        </div>
      `;
    },

    ask(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      ensureGreeting();
      messages.push({ id: window.MyStudyStore.uid("mc_u"), role: "user", text: clean });
      const reply = generateCoachReply(clean);
      messages.push({ id: window.MyStudyStore.uid("mc_b"), role: "bot", text: reply });
      window.MyStudyApp.renderContent();
      const feed = document.getElementById("myke-coach-feed");
      if (feed) feed.scrollTop = feed.scrollHeight;
      const inp = document.getElementById("myke-coach-input");
      if (inp) inp.focus();
    }
  };
})();
