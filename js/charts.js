/* Pure SVG Circular Grade Ring & Interactive Grade Progression Chart */
window.MyStudyCharts = {
  renderAverageRing(avg, hideAvg = false, size = 112) {
    const r = 46;
    const circ = 2 * Math.PI * r;
    const pct = avg != null ? Math.max(0, Math.min(1, avg / 10)) : 0;
    const offset = hideAvg ? circ : circ * (1 - pct);
    const status = avg == null ? "neutral" : window.MyStudyStore.getGradeStatus(avg, true);
    const colorMap = {
      pass: "var(--grade-pass)",
      warn: "var(--grade-warn)",
      fail: "var(--grade-fail)",
      neutral: "var(--grade-neutral)"
    };
    const stroke = hideAvg ? "var(--text-muted)" : colorMap[status];
    const displayVal = hideAvg ? "•••" : (avg != null ? avg.toFixed(2) : "—");

    return `
      <div class="avg-ring" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 110 110">
          <circle class="avg-ring-track" cx="55" cy="55" r="${r}"></circle>
          <circle class="avg-ring-fill" cx="55" cy="55" r="${r}"
            stroke="${stroke}"
            stroke-dasharray="${circ.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"></circle>
        </svg>
        <div class="avg-ring-center">
          <span class="avg-ring-value" style="color:${hideAvg ? "var(--text-muted)" : stroke}">${displayVal}</span>
          <span class="avg-ring-label">${hideAvg ? t("averageHidden") : "/ 10"}</span>
        </div>
      </div>
    `;
  },

  renderGradeTrendChart(grades, passingGrade = 6.0) {
    const sorted = grades
      .filter(g => g.countsInAvg !== false)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));

    if (sorted.length < 2) {
      return `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.84rem;">${t("noGradesDesc")}</div>`;
    }

    const w = 640;
    const h = 190;
    const padL = 34;
    const padR = 20;
    const padT = 18;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const minY = 2;
    const maxY = 10;
    const xPos = idx => padL + (sorted.length === 1 ? plotW / 2 : (idx / (sorted.length - 1)) * plotW);
    const yPos = val => padT + ((maxY - val) / (maxY - minY)) * plotH;

    const points = sorted.map((g, i) => ({ x: xPos(i), y: yPos(g.value), g }));
    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(h - padB).toFixed(1)} L ${points[0].x.toFixed(1)} ${(h - padB).toFixed(1)} Z`;

    const passY = yPos(passingGrade);

    const gridLines = [4, 6, 8, 10].map(val => {
      const y = yPos(val);
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11" font-weight="600">${val}</text>
      `;
    }).join("");

    const dots = points.map(p => {
      const st = window.MyStudyStore.getGradeStatus(p.g.value, true);
      const col = st === "pass" ? "var(--grade-pass)" : st === "warn" ? "var(--grade-warn)" : "var(--grade-fail)";
      const sub = window.MyStudyStore.getSubject(p.g.subjectId).name;
      const shortDate = p.g.date.slice(5);
      return `
        <g>
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.5" fill="var(--surface)" stroke="${col}" stroke-width="3">
            <title>${sub}: ${p.g.display} (${p.g.date})</title>
          </circle>
          <text x="${p.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="600">${shortDate}</text>
        </g>
      `;
    }).join("");

    return `
      <div class="chart-wrap">
        <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t("gradeTrend")}">
          <defs>
            <linearGradient id="gradeAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          ${gridLines}
          <line x1="${padL}" y1="${passY}" x2="${w - padR}" y2="${passY}" stroke="var(--grade-pass)" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.7"/>
          <path d="${areaPath}" fill="url(#gradeAreaGrad)" />
          <path d="${linePath}" fill="none" stroke="var(--primary)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
          ${dots}
        </svg>
      </div>
    `;
  }
};
