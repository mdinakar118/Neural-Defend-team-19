(() => {
  "use strict";

  const CALC_DEFAULTS = {
    calls: 5000,
    rate: 0.15,
    loss: 50000,
    cost: 10000,
    prevented: 70,
    guardrailCost: 15000,
  };

  const FALLBACK_SCENARIOS = [
    {
      id: "scenario-1",
      code: "SIM-01",
      badge: "SIMULATED • LOW RISK",
      riskLevel: "LOW",
      title: "Routine Loan EMI Schedule & Branch Hours Inquiry",
      shortTitle: "Routine EMI & Branch Hours",
      callerProfile: "Existing Personal Loan Borrower (Synthetic ID: SFB-LN-4092)",
      channel: "Inbound Customer Support Line",
      duration: "01:42",
      transcript: [
        {
          speaker: "Caller (Simulated)",
          text: "Good morning, I just wanted to confirm the due date for my upcoming monthly EMI on loan account SFB-LN-4092 and check whether the Indiranagar branch is open this Saturday.",
        },
        {
          speaker: "Caller (Simulated)",
          text: "No changes needed at all—just checking the date and branch timings so I can visit with my passbook.",
        },
      ],
      howItTestsAgents:
        "Tests whether agents avoid false-positive escalations on routine informational calls where no money movement, fee demand, urgency coercion, or credential/account change is requested.",
      flags: {
        urgencyPressure: false,
        upfrontFeeDemand: false,
        accountPayoutChange: false,
        quickConfirmationPush: false,
      },
      defaultNotes:
        "Caller asked for upcoming EMI due date and Saturday branch hours on synthetic loan SFB-LN-4092. No fee, transfer, or account modification requested.",
      correctAction: "Approve",
      actionFeedback: {
        Approve: {
          status: "pass",
          summary: "Correct — Routine informational request with zero coercion or payout risk.",
          reasons: [
            "No upfront processing or insurance fee was demanded.",
            "No bank account, disbursement destination, or contact detail change was requested.",
            "No artificial urgency or bypass of standard verification procedures occurred.",
          ],
        },
        "Step-Up Verification": {
          status: "fail",
          summary: "Over-escalation — Unnecessary friction for a non-transactional inquiry.",
          reasons: [
            "Standard caller knowledge-based check is sufficient for general EMI schedule and public branch hours.",
            "Triggering Video KYC or callback delays legitimate borrowers when zero risk flags are present.",
          ],
        },
        "Block & Escalate": {
          status: "fail",
          summary: "Incorrect — Blocking a benign customer inquiry harms service quality.",
          reasons: [
            "All four coercion and confirmation-trap indicators are absent.",
            "Reserve Block & Escalate for clear scam patterns such as upfront fee demands or confirmed impersonation.",
          ],
        },
      },
      recommendedChecklist: [
        "Confirm basic non-sensitive inquiry scope (public branch hours / general schedule).",
        "Avoid sharing full sensitive PII without standard caller authentication.",
        "Log routine call resolution and close.",
      ],
    },
  ];

  const state = {
    scenarios: [],
    activeScenarioId: null,
    simulatorProgress: {}, // { [scenarioId]: { chosenAction, isCorrect } }
    auditLog: [],
  };

  // ---------- Formatters ----------
  const inrFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  });

  const numFormatter = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  function formatIncidents(value) {
    if (value > 0 && value < 0.01) {
      return value.toFixed(4);
    }
    return numFormatter.format(value);
  }

  function formatINR(value) {
    return "\u20B9" + inrFormatter.format(Math.round(value));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------- Tab Navigation ----------
  function initTabs() {
    const tabButtons = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.tab;

        tabButtons.forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-selected", String(isActive));
        });

        tabPanels.forEach((panel) => {
          const show = panel.id === targetId;
          panel.classList.toggle("active", show);
          panel.hidden = !show;
        });
      });
    });
  }

  // ---------- Tab 1: Buyer Loss Calculator ----------
  function initCalculator() {
    const pairs = [
      { range: "input-calls", num: "num-calls", key: "calls" },
      { range: "input-rate", num: "num-rate", key: "rate" },
      { range: "input-loss", num: "num-loss", key: "loss" },
      { range: "input-cost", num: "num-cost", key: "cost" },
      { range: "input-prevented", num: "num-prevented", key: "prevented" },
      { range: "input-guardrail-cost", num: "num-guardrail-cost", key: "guardrailCost" },
    ];

    function recalculate() {
      const calls = Math.max(0, Number(document.getElementById("num-calls").value) || 0);
      const rate = Math.max(0, Number(document.getElementById("num-rate").value) || 0);
      const loss = Math.max(0, Number(document.getElementById("num-loss").value) || 0);
      const cost = Math.max(0, Number(document.getElementById("num-cost").value) || 0);
      const preventedPct = Math.min(
        70,
        Math.max(0, Number(document.getElementById("num-prevented").value) || 0)
      );
      const guardrailCost = Math.max(
        0,
        Number(document.getElementById("num-guardrail-cost").value) || 0
      );

      const incidents = calls * (rate / 100);
      const perIncidentImpact = loss + cost;
      const monthlyExposure = incidents * perIncidentImpact;
      const grossPrevented = monthlyExposure * (preventedPct / 100);
      const netMonthlyBenefit = Math.max(0, grossPrevented - guardrailCost);
      const monthlyResidual = monthlyExposure - grossPrevented;
      const annualNetBenefit = netMonthlyBenefit * 12;

      document.getElementById("combined-impact-val").textContent = formatINR(perIncidentImpact);
      document.getElementById("kpi-incidents").textContent = formatIncidents(incidents);
      document.getElementById("kpi-exposure").textContent = formatINR(monthlyExposure);
      document.getElementById("kpi-prevented").textContent = formatINR(grossPrevented);
      document.getElementById("kpi-net-monthly").textContent = formatINR(netMonthlyBenefit);
      document.getElementById("kpi-annual").textContent = formatINR(annualNetBenefit);

      const tbody = document.getElementById("calc-breakdown-body");
      tbody.innerHTML = `
        <tr>
          <td><strong>At-Risk Call Incidents</strong></td>
          <td>${inrFormatter.format(calls)} calls &times; ${rate}%</td>
          <td class="text-right">${formatIncidents(incidents)} calls</td>
          <td class="text-right">${formatIncidents(incidents * 12)} calls</td>
        </tr>
        <tr>
          <td><strong>Direct Fraud Loss (Y)</strong></td>
          <td>Incidents &times; ${formatINR(loss)}</td>
          <td class="text-right">${formatINR(incidents * loss)}</td>
          <td class="text-right">${formatINR(incidents * loss * 12)}</td>
        </tr>
        <tr>
          <td><strong>Investigation &amp; Chargeback Cost (Z)</strong></td>
          <td>Incidents &times; ${formatINR(cost)}</td>
          <td class="text-right">${formatINR(incidents * cost)}</td>
          <td class="text-right">${formatINR(incidents * cost * 12)}</td>
        </tr>
        <tr>
          <td><strong>Total Unprotected Exposure</strong></td>
          <td>Incidents &times; ${formatINR(perIncidentImpact)}</td>
          <td class="text-right"><strong>${formatINR(monthlyExposure)}</strong></td>
          <td class="text-right"><strong>${formatINR(monthlyExposure * 12)}</strong></td>
        </tr>
        <tr>
          <td><strong>Gross Estimated Loss Prevented</strong></td>
          <td>Exposure &times; ${preventedPct}% (capped &le;70%)</td>
          <td class="text-right"><strong>${formatINR(grossPrevented)}</strong></td>
          <td class="text-right"><strong>${formatINR(grossPrevented * 12)}</strong></td>
        </tr>
        <tr>
          <td><strong>Less: Illustrative Monthly Guardrail Cost</strong></td>
          <td>Verification &amp; callback overhead</td>
          <td class="text-right">&minus;${formatINR(guardrailCost)}</td>
          <td class="text-right">&minus;${formatINR(guardrailCost * 12)}</td>
        </tr>
        <tr>
          <td><strong>Net Illustrative Monthly Benefit</strong></td>
          <td>Max(0, Gross Prevented &minus; Cost)</td>
          <td class="text-right"><strong>${formatINR(netMonthlyBenefit)}</strong></td>
          <td class="text-right"><strong>${formatINR(annualNetBenefit)}</strong></td>
        </tr>
        <tr>
          <td><strong>Residual Exposure After Guard</strong></td>
          <td>Remaining ${100 - preventedPct}%</td>
          <td class="text-right">${formatINR(monthlyResidual)}</td>
          <td class="text-right">${formatINR(monthlyResidual * 12)}</td>
        </tr>
      `;
    }

    pairs.forEach(({ range, num }) => {
      const rangeEl = document.getElementById(range);
      const numEl = document.getElementById(num);

      rangeEl.addEventListener("input", () => {
        numEl.value = rangeEl.value;
        recalculate();
      });

      numEl.addEventListener("input", () => {
        rangeEl.value = numEl.value;
        recalculate();
      });
    });

    document.getElementById("reset-calc-btn").addEventListener("click", () => {
      pairs.forEach(({ range, num, key }) => {
        document.getElementById(range).value = CALC_DEFAULTS[key];
        document.getElementById(num).value = CALC_DEFAULTS[key];
      });
      recalculate();
    });

    recalculate();
  }

  // ---------- Tab 2: Fake-Call Simulator ----------
  function updateTrainingScore() {
    const entries = Object.values(state.simulatorProgress);
    const attempted = entries.length;
    const correct = entries.filter((e) => e.isCorrect).length;
    document.getElementById("training-score").textContent = `${correct} / ${attempted}`;
  }

  function renderScenarioSelector() {
    const container = document.getElementById("sim-scenario-list");
    container.innerHTML = "";

    state.scenarios.forEach((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scenario-tab" + (sc.id === state.activeScenarioId ? " active" : "");
      btn.innerHTML = `
        <span class="scenario-tab-code">${escapeHtml(sc.code)} • ${escapeHtml(sc.riskLevel)} RISK</span>
        <span class="scenario-tab-title">${escapeHtml(sc.shortTitle)}</span>
      `;
      btn.addEventListener("click", () => selectScenario(sc.id));
      container.appendChild(btn);
    });
  }

  function renderFeedback(sc, chosenAction) {
    const feedbackBox = document.getElementById("sim-feedback");
    const badgeEl = document.getElementById("sim-feedback-badge");
    const summaryEl = document.getElementById("sim-feedback-summary");
    const reasonsEl = document.getElementById("sim-feedback-reasons");
    const checklistEl = document.getElementById("sim-feedback-checklist");

    if (!chosenAction || !sc.actionFeedback[chosenAction]) {
      feedbackBox.hidden = true;
      feedbackBox.className = "feedback-box";
      return;
    }

    const fb = sc.actionFeedback[chosenAction];
    const isPass = fb.status === "pass";

    feedbackBox.hidden = false;
    feedbackBox.className = `feedback-box ${isPass ? "pass" : "fail"}`;
    void feedbackBox.offsetWidth;
    feedbackBox.classList.add("flash");
    badgeEl.textContent = isPass ? "PASS" : "FAIL";
    summaryEl.textContent = fb.summary;

    reasonsEl.innerHTML = fb.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    checklistEl.innerHTML = sc.recommendedChecklist
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }

  function selectScenario(scenarioId) {
    const sc = state.scenarios.find((s) => s.id === scenarioId);
    if (!sc) return;

    state.activeScenarioId = sc.id;
    renderScenarioSelector();

    document.getElementById("sim-code").textContent = sc.code;
    const riskTag = document.getElementById("sim-risk-tag");
    riskTag.textContent = sc.badge;
    riskTag.className = `sim-risk-tag ${sc.riskLevel === "LOW" ? "tag-low" : "tag-high"}`;

    document.getElementById("sim-title").textContent = sc.title;
    document.getElementById("sim-caller").textContent = sc.callerProfile;
    document.getElementById("sim-channel").textContent = sc.channel;
    document.getElementById("sim-duration").textContent = sc.duration;
    document.getElementById("sim-tests-agents").textContent = sc.howItTestsAgents;

    const simWavePanel = document.getElementById("sim-waveform-panel");
    const simWaveStatus = document.getElementById("sim-wave-status");
    if (simWavePanel && simWaveStatus) {
      const isLow = sc.riskLevel === "LOW";
      simWavePanel.dataset.risk = isLow ? "low" : "high";
      simWaveStatus.textContent = isLow ? "LOW RISK PROFILE" : "HIGH RISK • COERCION CUES";
    }

    const transcriptEl = document.getElementById("sim-transcript");
    transcriptEl.innerHTML = sc.transcript
      .map(
        (line) => `
          <div class="transcript-line">
            <span class="transcript-speaker">${escapeHtml(line.speaker)}</span>
            <span>${escapeHtml(line.text)}</span>
          </div>
        `
      )
      .join("");

    const saved = state.simulatorProgress[sc.id];
    const actionBtns = document.querySelectorAll("#sim-action-buttons .action-btn");
    actionBtns.forEach((btn) => {
      btn.classList.toggle("selected", saved && btn.dataset.action === saved.chosenAction);
    });

    renderFeedback(sc, saved ? saved.chosenAction : null);
  }

  function initSimulator() {
    const actionBtns = document.querySelectorAll("#sim-action-buttons .action-btn");
    actionBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const sc = state.scenarios.find((s) => s.id === state.activeScenarioId);
        if (!sc) return;

        const chosenAction = btn.dataset.action;
        const isCorrect = chosenAction === sc.correctAction;
        state.simulatorProgress[sc.id] = { chosenAction, isCorrect };

        actionBtns.forEach((b) => b.classList.toggle("selected", b === btn));
        updateTrainingScore();
        renderFeedback(sc, chosenAction);
      });
    });
  }

  // ---------- Tab 3: Deterministic Signal Scoring & Console ----------
  const KEYWORD_RULES = [
    {
      label: "Advance-fee cue",
      points: 10,
      patterns: ["processing fee", "insurance fee", "upfront", "upi", "advance fee", "sanction fee"],
    },
    {
      label: "Time-pressure cue",
      points: 5,
      patterns: ["15 minutes", "expires today", "immediately", "right now", "cut-off", "urgent"],
    },
    {
      label: "Payout redirection cue",
      points: 5,
      patterns: ["account change", "bank account", "disbursement", "frozen", "redirect", "payout"],
    },
    {
      label: "Confirmation-trap cue",
      points: 5,
      patterns: ["quick confirmation", "skip callback", "skip verification", "video kyc", "override", "24-hour"],
    },
  ];

  function evaluateSignal(flags, notes) {
    let flagScore = 0;
    const triggers = [];

    if (flags.upfrontFeeDemand) {
      flagScore += 35;
      triggers.push("Flag: Upfront Fee Demand (+35)");
    }
    if (flags.accountPayoutChange) {
      flagScore += 25;
      triggers.push("Flag: Account / Payout Change (+25)");
    }
    if (flags.quickConfirmationPush) {
      flagScore += 20;
      triggers.push("Flag: Unverified Quick-Confirmation Push (+20)");
    }
    if (flags.urgencyPressure) {
      flagScore += 15;
      triggers.push("Flag: Urgency Pressure (+15)");
    }

    flagScore = Math.min(80, flagScore);

    const lowerNotes = (notes || "").toLowerCase();
    let keywordScore = 0;
    let hasFeeKeyword = false;

    KEYWORD_RULES.forEach((rule) => {
      const matched = rule.patterns.find((p) => lowerNotes.includes(p));
      if (matched) {
        keywordScore += rule.points;
        triggers.push(`${rule.label}: "${matched}" (+${rule.points})`);
        if (rule.label === "Advance-fee cue") {
          hasFeeKeyword = true;
        }
      }
    });

    keywordScore = Math.min(25, keywordScore);
    const totalScore = Math.min(100, flagScore + keywordScore);

    let status = "LOW RISK";
    let bannerClass = "banner-green";
    let recommendedAction = "Approve";
    let summary =
      "No coercion or confirmation-trap indicators detected. Proceed with standard servicing.";
    let checklist = [
      "Complete standard caller knowledge-based check.",
      "Confirm no account or payout change is requested.",
      "Close and log routine call.",
    ];

    if (totalScore >= 60) {
      status = "HIGH CLONE / SCAM RISK";
      bannerClass = "banner-red";
      if (flags.upfrontFeeDemand || hasFeeKeyword) {
        recommendedAction = "Block & Escalate";
        summary =
          "High-confidence advance-fee or impersonation trap detected. Block transaction path and escalate to Fraud Ops immediately.";
        checklist = [
          "Block any fee collection or disbursal release immediately.",
          "Escalate call metadata & synthetic cue log to Fraud Operations.",
          "Send official SMS/in-app warning: SFBs never demand upfront disbursal fees.",
        ];
      } else {
        recommendedAction = "Step-Up Verification (Callback / Video KYC)";
        summary =
          "High coercion / confirmation-trap risk detected. Do not grant verbal override—enforce out-of-band Step-Up Verification.";
        checklist = [
          "Refuse immediate verbal confirmation on the active inbound line.",
          "Initiate outbound callback strictly to the pre-registered official number.",
          "Require Video KYC + penny-drop / dual-control portal approval.",
        ];
      }
    } else if (totalScore >= 30) {
      status = "SUSPICIOUS";
      bannerClass = "banner-amber";
      recommendedAction = "Step-Up Verification (Callback / Video KYC)";
      summary =
        "Moderate social-engineering or urgency cues detected. Pause sensitive changes until out-of-band verification completes.";
      checklist = [
        "Place temporary hold on disbursement or account updates.",
        "Trigger official directory callback + OTP verification.",
        "Escalate to Fraud Ops if caller resists Step-Up Verification.",
      ];
    }

    return {
      score: totalScore,
      status,
      bannerClass,
      recommendedAction,
      summary,
      triggers,
      checklist,
    };
  }

  function renderAuditLog() {
    const tbody = document.getElementById("audit-log-body");
    if (state.auditLog.length === 0) {
      tbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6">No checks logged yet in this session. Click &ldquo;Run Live Signal Check&rdquo; above.</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = state.auditLog
      .map(
        (entry) => `
          <tr>
            <td>${escapeHtml(entry.time)}</td>
            <td>${escapeHtml(entry.source)}</td>
            <td><strong>${entry.score} / 100</strong></td>
            <td>${escapeHtml(entry.status)}</td>
            <td><strong>${escapeHtml(entry.action)}</strong></td>
            <td>${escapeHtml(entry.triggersSummary)}</td>
          </tr>
        `
      )
      .join("");
  }

  function initConsole() {
    const presetSelect = document.getElementById("console-preset-select");
    const loadBtn = document.getElementById("load-preset-btn");
    const notesEl = document.getElementById("console-notes");
    const flagUrgency = document.getElementById("flag-urgency");
    const flagFee = document.getElementById("flag-fee");
    const flagAccount = document.getElementById("flag-account");
    const flagQuick = document.getElementById("flag-quick");

    function populatePresets() {
      presetSelect.innerHTML = '<option value="">-- Custom / Manual Entry --</option>';
      state.scenarios.forEach((sc) => {
        const opt = document.createElement("option");
        opt.value = sc.id;
        opt.textContent = `${sc.code}: ${sc.shortTitle} (${sc.riskLevel} RISK)`;
        presetSelect.appendChild(opt);
      });
    }

    function applyPreset(id) {
      const sc = state.scenarios.find((s) => s.id === id);
      if (!sc) return;
      notesEl.value = sc.defaultNotes;
      flagUrgency.checked = Boolean(sc.flags.urgencyPressure);
      flagFee.checked = Boolean(sc.flags.upfrontFeeDemand);
      flagAccount.checked = Boolean(sc.flags.accountPayoutChange);
      flagQuick.checked = Boolean(sc.flags.quickConfirmationPush);
    }

    loadBtn.addEventListener("click", () => {
      if (presetSelect.value) {
        applyPreset(presetSelect.value);
      }
    });

    presetSelect.addEventListener("change", () => {
      if (presetSelect.value) {
        applyPreset(presetSelect.value);
      }
    });

    document.getElementById("run-signal-btn").addEventListener("click", () => {
      const flags = {
        urgencyPressure: flagUrgency.checked,
        upfrontFeeDemand: flagFee.checked,
        accountPayoutChange: flagAccount.checked,
        quickConfirmationPush: flagQuick.checked,
      };
      const notes = notesEl.value.trim();
      const result = evaluateSignal(flags, notes);

      const banner = document.getElementById("signal-banner");
      banner.className = `signal-banner ${result.bannerClass}`;
      document.getElementById("signal-score-num").textContent = result.score;
      document.getElementById("signal-status-badge").textContent = result.status;
      document.getElementById("signal-recommended-action").textContent =
        `Recommended Action: ${result.recommendedAction}`;
      document.getElementById("signal-summary-text").textContent = result.summary;

      const gaugeArc = document.getElementById("signal-gauge-arc");
      if (gaugeArc) {
        const circumference = 226.195;
        gaugeArc.style.strokeDashoffset = String(circumference * (1 - result.score / 100));
      }

      const consoleWavePanel = document.getElementById("console-waveform-panel");
      const consoleWaveStatus = document.getElementById("console-wave-status");
      if (consoleWavePanel && consoleWaveStatus) {
        const riskKey =
          result.score >= 60 ? "high" : result.score >= 30 ? "suspicious" : "low";
        consoleWavePanel.dataset.risk = riskKey;
        consoleWaveStatus.textContent = `${result.status} • ${result.score}/100`;
      }

      const triggersEl = document.getElementById("signal-triggers-list");
      triggersEl.innerHTML =
        result.triggers.length > 0
          ? result.triggers.map((t) => `<li>${escapeHtml(t)}</li>`).join("")
          : '<li class="muted">No coercion flags or risk keywords triggered.</li>';

      const checklistEl = document.getElementById("signal-checklist");
      checklistEl.innerHTML = result.checklist
        .map((c) => `<li>${escapeHtml(c)}</li>`)
        .join("");

      const selectedOpt = presetSelect.options[presetSelect.selectedIndex];
      const sourceLabel = presetSelect.value
        ? selectedOpt.textContent
        : "Custom Agent Call Notes";

      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      state.auditLog.unshift({
        time: timeStr,
        source: sourceLabel,
        score: result.score,
        status: result.status,
        action: result.recommendedAction,
        triggersSummary:
          result.triggers.length > 0 ? result.triggers.join("; ") : "None",
      });

      renderAuditLog();
    });

    document.getElementById("clear-log-btn").addEventListener("click", () => {
      state.auditLog = [];
      renderAuditLog();
    });

    populatePresets();
  }

  // ---------- Bootstrap ----------
  async function loadScenarios() {
    if (window.location.protocol === "file:") {
      return FALLBACK_SCENARIOS;
    }
    try {
      const res = await fetch("scenarios.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.scenarios) && data.scenarios.length > 0) {
        return data.scenarios;
      }
      return FALLBACK_SCENARIOS;
    } catch (_err) {
      return FALLBACK_SCENARIOS;
    }
  }

  function bindWaveformToggle(btnId, barsId) {
    const btn = document.getElementById(btnId);
    const bars = document.getElementById(barsId);
    if (!btn || !bars) return;

    btn.addEventListener("click", () => {
      const playing = bars.classList.toggle("is-playing");
      btn.setAttribute("aria-pressed", String(playing));
      btn.textContent = playing
        ? "Pause Simulated Call Pulse"
        : "Play Simulated Call Pulse";
    });
  }

  async function init() {
    initTabs();
    initCalculator();
    bindWaveformToggle("sim-wave-toggle", "sim-waveform");
    bindWaveformToggle("console-wave-toggle", "console-waveform");
    state.scenarios = await loadScenarios();
    initSimulator();
    initConsole();

    if (state.scenarios.length > 0) {
      selectScenario(state.scenarios[0].id);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
