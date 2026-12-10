/**
 * ui.js
 * DOM rendering for System Configuration matrices, validation feedback,
 * and step-by-step Safety Algorithm visualization.
 */

(function (global) {
  "use strict";

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatVec(vec) {
    return "[" + vec.join(", ") + "]";
  }

  /**
   * Populates the preset selector dropdown from window.BankerPresets.
   */
  function populatePresetSelect(selectEl, presets, selectedId) {
    if (!selectEl) return;
    selectEl.innerHTML = "";
    presets.forEach(function (preset) {
      var opt = document.createElement("option");
      opt.value = preset.id;
      opt.textContent = preset.name;
      if (preset.id === selectedId) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
  }

  /**
   * Builds a matrix table (Allocation, Max, or read-only Need).
   */
  function buildMatrixTable(type, rows, cols, matrixData, editable) {
    var html = '<div class="table-wrap"><table class="matrix-table">';
    html += "<thead><tr><th>Process</th>";
    for (var j = 0; j < cols; j++) {
      html += '<th class="mono">R' + j + "</th>";
    }
    html += "</tr></thead><tbody>";

    for (var i = 0; i < rows; i++) {
      html += '<tr><td class="row-label mono">P' + i + "</td>";
      for (var c = 0; c < cols; c++) {
        var val = matrixData[i] && matrixData[i][c] !== undefined ? matrixData[i][c] : "";
        if (editable) {
          var isInvalid = val === "" || !Number.isInteger(val) || val < 0;
          html +=
            '<td><div class="num-stepper num-stepper-compact">' +
            '<button type="button" class="step-btn" data-step="-1" aria-label="Decrease ' + type + " P" + i + " R" + c + '">−</button>' +
            '<input type="number" min="0" step="1" class="matrix-input' +
            (isInvalid ? " invalid-cell" : "") +
            '" data-matrix="' + type + '" data-row="' + i + '" data-col="' + c + '" value="' +
            escapeHtml(val) + '" aria-label="' + type + " P" + i + " R" + c + '" />' +
            '<button type="button" class="step-btn" data-step="1" aria-label="Increase ' + type + " P" + i + " R" + c + '">+</button>' +
            "</div></td>";
        } else {
          var isNeg = typeof val === "number" && val < 0;
          html +=
            '<td class="need-cell' + (isNeg ? " invalid-need" : "") +
            '" id="need-cell-' + i + "-" + c + '">' + escapeHtml(val) + "</td>";
        }
      }
      html += "</tr>";
    }

    html += "</tbody></table></div>";
    return html;
  }

  /**
   * Renders Available, Allocation, Max, and Need tables inside matricesContainer.
   */
  function renderConfigurationTables(container, state) {
    if (!container) return;

    var n = state.processes;
    var m = state.resources;

    // Available Vector Card
    var availHtml =
      '<div class="matrix-card">' +
      '<div class="matrix-card-header"><h3>Available Resources</h3><span class="badge badge-neutral mono">1 × ' + m + "</span></div>";
    availHtml += '<div class="table-wrap"><table class="matrix-table"><thead><tr>';
    for (var j = 0; j < m; j++) {
      availHtml += '<th class="mono">R' + j + "</th>";
    }
    availHtml += "</tr></thead><tbody><tr>";
    for (var c = 0; c < m; c++) {
      var aVal = state.available[c] !== undefined ? state.available[c] : "";
      var aInvalid = aVal === "" || !Number.isInteger(aVal) || aVal < 0;
      availHtml +=
        '<td><div class="num-stepper num-stepper-compact">' +
        '<button type="button" class="step-btn" data-step="-1" aria-label="Decrease Available R' + c + '">−</button>' +
        '<input type="number" min="0" step="1" class="matrix-input' +
        (aInvalid ? " invalid-cell" : "") +
        '" data-matrix="available" data-col="' + c + '" value="' +
        escapeHtml(aVal) + '" aria-label="Available R' + c + '" />' +
        '<button type="button" class="step-btn" data-step="1" aria-label="Increase Available R' + c + '">+</button>' +
        "</div></td>";
    }
    availHtml += "</tr></tbody></table></div></div>";

    // Compute Need safely if all values are integers; otherwise show "-" for incomplete cells
    var needDisplay = computeSafeNeedDisplay(state.max, state.allocation, n, m);

    var allocCard =
      '<div class="matrix-card">' +
      '<div class="matrix-card-header"><h3>Allocation Matrix</h3><span class="badge badge-neutral mono">' + n + " × " + m + "</span></div>" +
      buildMatrixTable("allocation", n, m, state.allocation, true) +
      "</div>";

    var maxCard =
      '<div class="matrix-card">' +
      '<div class="matrix-card-header"><h3>Maximum Matrix</h3><span class="badge badge-neutral mono">' + n + " × " + m + "</span></div>" +
      buildMatrixTable("max", n, m, state.max, true) +
      "</div>";

    var needCard =
      '<div class="matrix-card">' +
      '<div class="matrix-card-header"><h3>Need Matrix</h3><span class="badge badge-neutral mono">Max − Allocation</span></div>' +
      buildMatrixTable("need", n, m, needDisplay, false) +
      "</div>";

    container.innerHTML =
      '<div class="matrix-grid-2">' + allocCard + maxCard + "</div>" +
      '<div class="matrix-grid-2">' + needCard + availHtml + "</div>";
  }

  /**
   * Computes Need display values using window.BankerAlgorithm.calculateNeed()
   * whenever inputs are valid integers, falling back to "-" only for incomplete cells.
   */
  function computeSafeNeedDisplay(max, allocation, n, m) {
    var allNumbers = true;
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < m; j++) {
        if (!Number.isInteger(max[i][j]) || !Number.isInteger(allocation[i][j])) {
          allNumbers = false;
          break;
        }
      }
      if (!allNumbers) break;
    }

    if (allNumbers && global.BankerAlgorithm && typeof global.BankerAlgorithm.calculateNeed === "function") {
      return global.BankerAlgorithm.calculateNeed(max, allocation);
    }

    var fallback = [];
    for (var r = 0; r < n; r++) {
      var row = [];
      for (var c = 0; c < m; c++) {
        if (Number.isInteger(max[r][c]) && Number.isInteger(allocation[r][c])) {
          row.push(max[r][c] - allocation[r][c]);
        } else {
          row.push("—");
        }
      }
      fallback.push(row);
    }
    return fallback;
  }

  /**
   * Updates only the Need cells and invalid-cell highlights in place while typing.
   */
  function updateLiveNeedAndHighlights(container, state) {
    if (!container) return;
    var n = state.processes;
    var m = state.resources;
    var needDisplay = computeSafeNeedDisplay(state.max, state.allocation, n, m);

    for (var i = 0; i < n; i++) {
      for (var j = 0; j < m; j++) {
        var cell = document.getElementById("need-cell-" + i + "-" + j);
        if (cell) {
          var val = needDisplay[i][j];
          cell.textContent = val;
          cell.classList.toggle("invalid-need", typeof val === "number" && val < 0);
        }
      }
    }

    var inputs = container.querySelectorAll(".matrix-input");
    inputs.forEach(function (input) {
      var mat = input.getAttribute("data-matrix");
      var col = parseInt(input.getAttribute("data-col"), 10);
      var rowAttr = input.getAttribute("data-row");
      var row = rowAttr !== null ? parseInt(rowAttr, 10) : null;
      var numVal;

      if (mat === "available") {
        numVal = state.available[col];
      } else if (mat === "allocation") {
        numVal = state.allocation[row][col];
      } else if (mat === "max") {
        numVal = state.max[row][col];
      }

      var invalid = !Number.isInteger(numVal) || numVal < 0;
      if (mat === "allocation" && !invalid && Number.isInteger(state.max[row][col]) && numVal > state.max[row][col]) {
        invalid = true;
      }
      input.classList.toggle("invalid-cell", invalid);
    });
  }

  /**
   * Renders validation errors inside validationBanner.
   */
  function renderValidationErrors(bannerEl, errors) {
    if (!bannerEl) return;
    if (!errors || errors.length === 0) {
      bannerEl.classList.add("hidden");
      bannerEl.innerHTML = "";
      return;
    }

    var itemsHtml = errors.map(function (err) {
      return "<li>" + escapeHtml(err) + "</li>";
    }).join("");

    bannerEl.innerHTML =
      "<strong>Invalid Configuration — Please fix the following before running:</strong>" +
      "<ul>" + itemsHtml + "</ul>";
    bannerEl.classList.remove("hidden");
  }

  /**
   * Resets the simulation UI to its pre-run state.
   */
  function renderEmptySimulation(els) {
    if (els.prevStepBtn) els.prevStepBtn.disabled = true;
    if (els.nextStepBtn) els.nextStepBtn.disabled = true;
    if (els.resetSimBtn) els.resetSimBtn.disabled = true;
    if (els.stepIndicator) els.stepIndicator.textContent = "Not started";
    if (els.simProgressBar) els.simProgressBar.style.width = "0%";

    if (els.currentStepBanner) {
      els.currentStepBanner.className = "step-banner";
      els.currentStepBanner.innerHTML =
        "Click <strong>Start / Run Simulation</strong> to execute Banker's Safety Algorithm step by step.";
    }

    if (els.workFinishContainer) {
      els.workFinishContainer.innerHTML =
        '<p class="text-muted">Run the simulation to inspect live <span class="mono">Work</span> and <span class="mono">Finish[]</span> updates.</p>';
    }

    if (els.safeSequenceContainer) {
      els.safeSequenceContainer.innerHTML =
        '<p class="text-muted">Execution sequence and final Safe / Unsafe state will appear here.</p>';
    }

    if (els.simProcessTableContainer) {
      els.simProcessTableContainer.innerHTML =
        '<p class="text-muted">Process states (<span class="mono">Allocation</span>, <span class="mono">Max</span>, <span class="mono">Need</span>, <span class="mono">Finish</span>) will be highlighted here during each step.</p>';
    }

    if (els.traceLogContainer) {
      els.traceLogContainer.innerHTML =
        '<p class="text-muted">Detailed comparison logs (<span class="mono">Need[i] ≤ Work</span>) for each evaluated process will be displayed here.</p>';
    }
  }

  /**
   * Renders a specific step snapshot from generateSafetyTrace().
   */
  function renderSimulationSnapshot(els, state, traceResult, stepIndex) {
    var trace = traceResult.trace;
    var snap = trace[stepIndex];
    var totalSteps = trace.length;

    // Controls & Step indicator
    if (els.prevStepBtn) els.prevStepBtn.disabled = stepIndex <= 0;
    if (els.nextStepBtn) els.nextStepBtn.disabled = stepIndex >= totalSteps - 1;
    if (els.resetSimBtn) els.resetSimBtn.disabled = false;
    if (els.stepIndicator) {
      els.stepIndicator.textContent = "Step " + (stepIndex + 1) + " of " + totalSteps;
    }
    if (els.simProgressBar) {
      var pct = totalSteps > 0 ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 0;
      els.simProgressBar.style.width = pct + "%";
    }

    // Current step banner
    if (els.currentStepBanner) {
      var bannerClass = "step-banner";
      if (snap.type === "execute") bannerClass += " step-execute";
      else if (snap.type === "skip") bannerClass += " step-skip";
      else if (snap.type === "complete") bannerClass += snap.isSafe ? " step-safe" : " step-unsafe";

      var bannerHtml = "<div><strong>" +
        (snap.type === "init"
          ? "Initialization"
          : snap.type === "complete"
          ? "Final Result"
          : "Pass " + snap.pass + " — Evaluating " + escapeHtml(snap.processLabel)) +
        ":</strong> " + escapeHtml(snap.message) + "</div>";

      if (snap.comparisons && snap.comparisons.length > 0) {
        bannerHtml += '<div class="comparison-grid">';
        snap.comparisons.forEach(function (comp) {
          var cls = comp.satisfied ? "comp-chip comp-chip-ok mono" : "comp-chip comp-chip-fail mono";
          var op = comp.satisfied ? "≤" : ">";
          bannerHtml +=
            '<span class="' + cls + '">' +
            escapeHtml(comp.resourceLabel) + ": Need " + comp.need + " " + op + " Work " + comp.work +
            "</span>";
        });
        bannerHtml += "</div>";
      }

      els.currentStepBanner.className = bannerClass;
      els.currentStepBanner.innerHTML = bannerHtml;
    }

    // Work Vector & Finish Array
    if (els.workFinishContainer) {
      var wfHtml = '<div class="text-muted">Work Before: <span class="mono">' + formatVec(snap.workBefore) + "</span></div>";
      if (snap.allocationReleased) {
        wfHtml +=
          '<div class="text-muted">Released Allocation[' + escapeHtml(snap.processLabel) + ']: <span class="mono">+' +
          formatVec(snap.allocationReleased) + "</span></div>";
      }
      wfHtml += '<div class="vector-row">';
      snap.workAfter.forEach(function (val, idx) {
        var changed = snap.allocationReleased && snap.allocationReleased[idx] > 0;
        wfHtml +=
          '<span class="vector-pill mono' + (changed ? " vector-pill-updated" : "") + '">' +
          "<strong>R" + idx + ":</strong> " + val +
          "</span>";
      });
      wfHtml += "</div>";

      wfHtml += '<div class="text-muted">Finish Array:</div><div class="vector-row">';
      snap.finish.forEach(function (done, idx) {
        wfHtml +=
          '<span class="vector-pill mono ' + (done ? "finish-true" : "finish-false") + '">' +
          "P" + idx + ": " + (done ? "true" : "false") +
          "</span>";
      });
      wfHtml += "</div>";
      els.workFinishContainer.innerHTML = wfHtml;
    }

    // Execution Sequence & Safe/Unsafe Result
    if (els.safeSequenceContainer) {
      var seqHtml = '<div class="text-muted">Execution Sequence So Far:</div>';
      if (snap.executionSequenceLabels.length === 0) {
        seqHtml += '<p class="text-muted"><em>No processes executed yet.</em></p>';
      } else {
        seqHtml += '<div class="seq-row">';
        snap.executionSequenceLabels.forEach(function (label, idx) {
          if (idx > 0) seqHtml += '<span class="seq-arrow">→</span>';
          seqHtml += '<span class="seq-pill mono">' + escapeHtml(label) + "</span>";
        });
        seqHtml += "</div>";
      }

      if (snap.type === "complete") {
        if (snap.isSafe) {
          seqHtml +=
            '<div class="callout callout-safe mt-md">' +
            "<strong>SAFE STATE:</strong> All processes finished. Complete Safe Sequence: " +
            '<span class="mono">' + escapeHtml(snap.safeSequenceLabels.join(" → ")) + "</span>." +
            "</div>";
        } else {
          seqHtml +=
            '<div class="callout callout-unsafe mt-md">' +
            "<strong>UNSAFE STATE:</strong> Not all processes could finish. No complete safe sequence exists." +
            "</div>";
        }
      }
      els.safeSequenceContainer.innerHTML = seqHtml;
    }

    // Process Evaluation Table
    if (els.simProcessTableContainer) {
      var n = state.allocation.length;
      var tbl = '<table class="data-table sim-process-table"><thead><tr>' +
        "<th>Process</th><th>Allocation</th><th>Max</th><th>Need</th><th>Finish</th><th>Step Status</th>" +
        "</tr></thead><tbody>";

      for (var i = 0; i < n; i++) {
        var isCurrent = snap.processIndex === i;
        var isFinished = snap.finish[i];
        var rowCls = "";
        var statusHtml = isFinished
          ? '<span class="status-pill status-safe">Finished</span>'
          : '<span class="status-pill status-neutral">Waiting</span>';

        if (isCurrent && snap.type === "execute") {
          rowCls = "row-active-execute";
          statusHtml = '<span class="status-pill status-safe">Executed (Current)</span>';
        } else if (isCurrent && snap.type === "skip") {
          rowCls = "row-active-skip";
          statusHtml = '<span class="status-pill status-unsafe">Skipped (Current)</span>';
        } else if (isFinished) {
          rowCls = "row-finished";
        }

        tbl +=
          '<tr class="' + rowCls + '">' +
          '<td class="mono"><strong>P' + i + "</strong></td>" +
          '<td class="mono">' + formatVec(state.allocation[i]) + "</td>" +
          '<td class="mono">' + formatVec(state.max[i]) + "</td>" +
          '<td class="mono">' + formatVec(traceResult.need[i]) + "</td>" +
          '<td class="mono">' + (isFinished ? "true" : "false") + "</td>" +
          "<td>" + statusHtml + "</td>" +
          "</tr>";
      }

      tbl += "</tbody></table>";
      els.simProcessTableContainer.innerHTML = tbl;
    }

    // Step-by-Step Trace Log up to current step
    if (els.traceLogContainer) {
      var logHtml = '<div class="trace-list">';
      for (var s = 0; s <= stepIndex; s++) {
        var item = trace[s];
        var activeCls = s === stepIndex ? " trace-item-active" : "";
        logHtml +=
          '<div class="trace-item' + activeCls + '">' +
          '<span class="mono">[' + (s + 1) + "]</span> " + escapeHtml(item.message) +
          "</div>";
      }
      logHtml += "</div>";
      els.traceLogContainer.innerHTML = logHtml;
    }
  }

  /**
   * Renders the Resource Request process dropdown and resource input fields.
   */
  function renderResourceRequestForm(els, state, selectedProcess, requestValues) {
    if (els.reqProcessSelect) {
      els.reqProcessSelect.innerHTML = "";
      for (var i = 0; i < state.processes; i++) {
        var opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = "P" + i;
        if (i === selectedProcess) opt.selected = true;
        els.reqProcessSelect.appendChild(opt);
      }
    }

    if (els.reqInputsContainer) {
      var html = "";
      for (var j = 0; j < state.resources; j++) {
        var val = requestValues && requestValues[j] !== undefined ? requestValues[j] : 0;
        var invalid = val === "" || !Number.isInteger(val) || val < 0;
        html +=
          '<div class="req-input-item">' +
          '<label for="req-input-' + j + '" class="mono">R' + j + "</label>" +
          '<div class="num-stepper">' +
          '<button type="button" class="step-btn" data-step="-1" aria-label="Decrease Request R' + j + '">−</button>' +
          '<input type="number" min="0" step="1" id="req-input-' + j + '" class="matrix-input req-input' +
          (invalid ? " invalid-cell" : "") +
          '" data-req-col="' + j + '" value="' + escapeHtml(val) + '" aria-label="Request R' + j + '" />' +
          '<button type="button" class="step-btn" data-step="1" aria-label="Increase Request R' + j + '">+</button>' +
          "</div>" +
          "</div>";
      }
      els.reqInputsContainer.innerHTML = html;
    }

    updateResourceRequestContext(els, state, selectedProcess);
  }

  /**
   * Updates the Selected Process Need and Currently Available displays.
   */
  function updateResourceRequestContext(els, state, selectedProcess) {
    var needDisplay = computeSafeNeedDisplay(state.max, state.allocation, state.processes, state.resources);
    if (els.reqProcessNeedDisplay) {
      var procNeed = needDisplay[selectedProcess];
      els.reqProcessNeedDisplay.textContent = procNeed ? formatVec(procNeed) : "—";
    }
    if (els.reqAvailableDisplay) {
      var availValid = state.available.every(function (v) { return Number.isInteger(v) && v >= 0; });
      els.reqAvailableDisplay.textContent = availValid
        ? formatVec(state.available)
        : formatVec(state.available.map(function (v) { return Number.isInteger(v) ? v : "—"; }));
    }
  }

  function renderResourceRequestEmpty(els) {
    if (els.reqValidationBanner) {
      els.reqValidationBanner.classList.add("hidden");
      els.reqValidationBanner.innerHTML = "";
    }
    if (els.reqResultContainer) {
      els.reqResultContainer.innerHTML =
        '<p class="text-muted">Select a process, enter requested resource quantities, and click <strong>Check Resource Request</strong> to evaluate safety.</p>';
    }
  }

  /**
   * Renders the full evaluation breakdown from BankerAlgorithm.evaluateResourceRequest().
   */
  function renderResourceRequestResult(els, processIndex, requestVector, evalResult) {
    if (!els.reqResultContainer) return;

    var decisionLabel = "INVALID REQUEST";
    var decisionClass = "req-decision-invalid";

    if (evalResult.granted) {
      decisionLabel = "REQUEST GRANTED";
      decisionClass = "req-decision-granted";
    } else if (
      evalResult.valid &&
      evalResult.requestValidation &&
      evalResult.requestValidation.withinNeed &&
      evalResult.requestValidation.withinAvailable
    ) {
      decisionLabel = "REQUEST DENIED";
      decisionClass = "req-decision-denied";
    }

    var html =
      '<div class="req-decision-banner ' + decisionClass + '">' +
      "<strong>" + decisionLabel + ":</strong> " + escapeHtml(evalResult.explanation) +
      (evalResult.granted
        ? '<div class="text-muted mt-md">System matrices have been updated with the granted resources. Use <strong>Reload Original Preset</strong> to restore initial values.</div>'
        : '<div class="text-muted mt-md">Original system state has been preserved unchanged.</div>') +
      "</div>";

    // Validation Checks
    var rv = evalResult.requestValidation || {};
    var needCheckText = rv.withinNeed === true ? "Pass (Request ≤ Need)" : rv.withinNeed === false ? "Fail (Request > Need)" : "Not checked";
    var availCheckText = rv.withinAvailable === true ? "Pass (Request ≤ Available)" : rv.withinAvailable === false ? "Fail (Request > Available)" : "Not evaluated";

    html += '<div class="subcard">';
    html += "<h3>Request Evaluation Summary (P" + processIndex + " requesting <span class=\"mono\">" + formatVec(requestVector) + "</span>)</h3>";
    html += '<div class="comparison-grid">';
    html += '<span class="comp-chip ' + (rv.withinNeed ? "comp-chip-ok" : "comp-chip-fail") + '">1. Need Check: ' + escapeHtml(needCheckText) + "</span>";
    html += '<span class="comp-chip ' + (rv.withinAvailable ? "comp-chip-ok" : "comp-chip-fail") + '">2. Available Check: ' + escapeHtml(availCheckText) + "</span>";
    if (evalResult.safetyResult) {
      html += '<span class="comp-chip ' + (evalResult.safetyResult.isSafe ? "comp-chip-ok" : "comp-chip-fail") + '">3. Tentative Safety: ' + (evalResult.safetyResult.isSafe ? "SAFE" : "UNSAFE") + "</span>";
    }
    html += "</div>";

    // Original vs Tentative State Comparison
    if (evalResult.originalState) {
      var orig = evalResult.originalState;
      var tent = evalResult.tentativeState;
      html += '<div class="grid-2 mt-md">';
      html +=
        '<div class="concept-item">' +
        "<h4>Original State (Before Request)</h4>" +
        '<p class="mono">Allocation[P' + processIndex + "]: " + formatVec(orig.allocation[processIndex]) + "</p>" +
        '<p class="mono">Need[P' + processIndex + "]: " + formatVec(orig.need[processIndex]) + "</p>" +
        '<p class="mono">Available: ' + formatVec(orig.available) + "</p>" +
        "</div>";

      if (tent) {
        html +=
          '<div class="concept-item">' +
          "<h4>Tentative State (If Granted)</h4>" +
          '<p class="mono">Allocation[P' + processIndex + "]: " + formatVec(tent.allocation[processIndex]) + "</p>" +
          '<p class="mono">Need[P' + processIndex + "]: " + formatVec(tent.need[processIndex]) + "</p>" +
          '<p class="mono">Available: ' + formatVec(tent.available) + "</p>" +
          "</div>";
      } else {
        html +=
          '<div class="concept-item">' +
          "<h4>Tentative State</h4>" +
          "<p>Not constructed because initial request checks failed.</p>" +
          "</div>";
      }
      html += "</div>";
    }

    // Safety Sequence if tentative state was safe
    if (evalResult.safetyResult) {
      html += '<div class="mt-md">';
      if (evalResult.safetyResult.isSafe) {
        html += '<div class="text-muted">Tentative Safe Sequence:</div><div class="seq-row">';
        evalResult.safetyResult.safeSequenceLabels.forEach(function (lbl, idx) {
          if (idx > 0) html += '<span class="seq-arrow">→</span>';
          html += '<span class="seq-pill mono">' + escapeHtml(lbl) + "</span>";
        });
        html += "</div>";
      } else {
        html += '<p class="text-muted">Safety check on the tentative state found <strong>no complete safe sequence</strong>.</p>';
      }
      html += "</div>";
    }

    html += buildSafetyTraceDetails(processIndex, evalResult, decisionLabel);
    html += "</div>";
    els.reqResultContainer.innerHTML = html;
  }

  /**
   * Builds the collapsed-by-default "View Safety Check Steps" expandable breakdown
   * directly from BankerAlgorithm.evaluateResourceRequest() and generateSafetyTrace() snapshots.
   */
  function buildSafetyTraceDetails(processIndex, evalResult, decisionLabel) {
    var rv = evalResult.requestValidation || {};
    var orig = evalResult.originalState;
    var tent = evalResult.tentativeState;
    var safety = evalResult.safetyResult;

    var html = '<details class="help-panel req-trace-details mt-md">';
    html += "<summary>View Safety Check Steps</summary>";
    html += '<div class="req-trace-body">';

    // A. Request Validation
    html += '<div class="req-trace-section">';
    html += "<h4>A. Request Validation</h4>";
    html += '<div class="comparison-grid">';
    html +=
      '<span class="comp-chip ' + (rv.withinNeed ? "comp-chip-ok" : "comp-chip-fail") + '">' +
      "Request ≤ Need: " + (rv.withinNeed === true ? "PASS" : "FAIL") +
      "</span>";
    if (rv.withinAvailable === true) {
      html += '<span class="comp-chip comp-chip-ok">Request ≤ Available: PASS</span>';
    } else if (rv.withinAvailable === false) {
      html += '<span class="comp-chip comp-chip-fail">Request ≤ Available: FAIL</span>';
    } else {
      html += '<span class="comp-chip">Request ≤ Available: Not evaluated (Need check failed)</span>';
    }
    html += "</div></div>";

    // B. Current State (Before This Request) & C. Tentative State (After Allocation)
    if (orig) {
      html += '<div class="grid-2 req-trace-section">';
      html +=
        '<div class="concept-item">' +
        "<h4>B. Current State (Before This Request)</h4>" +
        '<p class="mono">Allocation[P' + processIndex + "]: " + formatVec(orig.allocation[processIndex]) + "</p>" +
        '<p class="mono">Need[P' + processIndex + "]: " + formatVec(orig.need[processIndex]) + "</p>" +
        '<p class="mono">Available: ' + formatVec(orig.available) + "</p>" +
        "</div>";

      if (tent) {
        html +=
          '<div class="concept-item">' +
          "<h4>C. Tentative State (After Allocation)</h4>" +
          '<p class="mono">Allocation[P' + processIndex + "]: " + formatVec(tent.allocation[processIndex]) + "</p>" +
          '<p class="mono">Need[P' + processIndex + "]: " + formatVec(tent.need[processIndex]) + "</p>" +
          '<p class="mono">Available: ' + formatVec(tent.available) + "</p>" +
          '<p class="text-muted mt-sm"><em>These values are temporary until the safety check succeeds.</em></p>' +
          "</div>";
      } else {
        html +=
          '<div class="concept-item">' +
          "<h4>C. Tentative State (After Allocation)</h4>" +
          "<p>Not constructed because request validation failed.</p>" +
          "</div>";
      }
      html += "</div>";
    }

    // D. Step-by-Step Safety Algorithm
    html += '<div class="req-trace-section">';
    html += "<h4>D. Step-by-Step Safety Algorithm</h4>";
    if (safety && Array.isArray(safety.trace) && safety.trace.length > 0) {
      html += '<div class="req-trace-steps">';
      safety.trace.forEach(function (snap, idx) {
        var stepCls = "req-trace-step";
        var badgeCls = "status-pill status-neutral";
        var badgeText = "Init";

        if (snap.type === "execute") {
          stepCls += " step-ok";
          badgeCls = "status-pill status-safe";
          badgeText = "Executed";
        } else if (snap.type === "skip") {
          stepCls += " step-fail";
          badgeCls = "status-pill status-unsafe";
          badgeText = "Skipped";
        } else if (snap.type === "complete") {
          stepCls += snap.isSafe ? " step-ok" : " step-fail";
          badgeCls = snap.isSafe ? "status-pill status-safe" : "status-pill status-unsafe";
          badgeText = snap.isSafe ? "SAFE" : "UNSAFE";
        }

        var titleText = "Step " + (idx + 1);
        if (snap.type === "init") {
          titleText += " — Initialization";
        } else if (snap.type === "complete") {
          titleText += " — Final Safety Result";
        } else {
          titleText += " — Pass " + snap.pass + ": Evaluating " + escapeHtml(snap.processLabel);
        }

        html += '<div class="' + stepCls + '">';
        html +=
          '<div class="req-step-header">' +
          "<strong>" + titleText + "</strong>" +
          '<span class="' + badgeCls + '">' + badgeText + "</span>" +
          "</div>";

        if (snap.comparisons && snap.comparisons.length > 0) {
          html += '<div class="comparison-grid">';
          snap.comparisons.forEach(function (comp) {
            var cCls = comp.satisfied ? "comp-chip comp-chip-ok mono" : "comp-chip comp-chip-fail mono";
            var op = comp.satisfied ? "≤" : ">";
            html +=
              '<span class="' + cCls + '">' +
              escapeHtml(comp.resourceLabel) + ": Need " + comp.need + " " + op + " Work " + comp.work +
              "</span>";
          });
          html += "</div>";
        }

        html += '<div class="req-step-meta mono">';
        html += "<span>Work Before: " + formatVec(snap.workBefore) + "</span>";
        if (snap.allocationReleased) {
          html += "<span>Released: +" + formatVec(snap.allocationReleased) + "</span>";
        }
        html += "<span>Work After: " + formatVec(snap.workAfter) + "</span>";
        html += "</div>";

        html += '<div class="req-step-meta mono">';
        html +=
          "<span>Finish: [" +
          snap.finish.map(function (f, pIdx) { return "P" + pIdx + ":" + (f ? "true" : "false"); }).join(", ") +
          "]</span>";
        html +=
          "<span>Execution Sequence: " +
          (snap.executionSequenceLabels.length > 0 ? escapeHtml(snap.executionSequenceLabels.join(" → ")) : "None yet") +
          "</span>";
        html += "</div>";

        html += '<p class="req-step-msg">' + escapeHtml(snap.message) + "</p>";
        html += "</div>";
      });
      html += "</div>";
    } else {
      html += '<p class="text-muted">Safety algorithm was not executed because initial request checks did not pass.</p>';
    }
    html += "</div>";

    // E. Final Decision
    html += '<div class="req-trace-section">';
    html += "<h4>E. Final Decision</h4>";
    if (evalResult.granted && safety) {
      html +=
        '<div class="callout callout-safe">' +
        "<strong>" + escapeHtml(decisionLabel) + ":</strong> Complete safe sequence " +
        '<span class="mono">' + escapeHtml(safety.safeSequenceLabels.join(" → ")) + "</span>. " +
        "The tentative state becomes the actual system state." +
        "</div>";
    } else if (safety) {
      html +=
        '<div class="callout callout-unsafe">' +
        "<strong>" + escapeHtml(decisionLabel) + ":</strong> No complete safe sequence exists. " +
        "The tentative allocation is rolled back and the actual system state remains unchanged." +
        "</div>";
    } else {
      html +=
        '<div class="callout callout-unsafe">' +
        "<strong>" + escapeHtml(decisionLabel) + ":</strong> Request failed initial validation; " +
        "the actual system state remains unchanged." +
        "</div>";
    }
    html += "</div>";

    html += "</div></details>";
    return html;
  }

  global.BankerUI = {
    populatePresetSelect: populatePresetSelect,
    renderConfigurationTables: renderConfigurationTables,
    updateLiveNeedAndHighlights: updateLiveNeedAndHighlights,
    renderValidationErrors: renderValidationErrors,
    renderEmptySimulation: renderEmptySimulation,
    renderSimulationSnapshot: renderSimulationSnapshot,
    renderResourceRequestForm: renderResourceRequestForm,
    updateResourceRequestContext: updateResourceRequestContext,
    renderResourceRequestEmpty: renderResourceRequestEmpty,
    renderResourceRequestResult: renderResourceRequestResult
  };
})(window);
