/**
 * app.js
 * Application state, navigation interactions, configuration management,
 * and step-by-step Safety Simulation controller.
 */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var Alg = window.BankerAlgorithm;
    var Presets = window.BankerPresets;
    var UI = window.BankerUI;

    // Navigation & Theme Elements
    var topNav = document.getElementById("topNav");
    var navToggle = document.getElementById("navToggle");
    var themeToggle = document.getElementById("themeToggle");
    var themeToggleLabel = document.getElementById("themeToggleLabel");
    var navLinks = document.querySelectorAll(".top-nav .nav-link");
    var pageViews = document.querySelectorAll(".page-view");

    var VALID_PAGES = [
      "home",
      "introduction",
      "learn",
      "configuration",
      "simulation",
      "resource-requests",
      "analysis",
      "test-cases",
      "references"
    ];

    // Configuration Elements
    var processCountInput = document.getElementById("processCountInput");
    var resourceCountInput = document.getElementById("resourceCountInput");
    var presetSelect = document.getElementById("presetSelect");
    var presetDescription = document.getElementById("presetDescription");
    var validationBanner = document.getElementById("validationBanner");
    var matricesContainer = document.getElementById("matricesContainer");
    var configRunBtn = document.getElementById("configRunBtn");

    // Simulation Elements
    var simEls = {
      startSimBtn: document.getElementById("startSimBtn"),
      autoPlayBtn: document.getElementById("autoPlayBtn"),
      prevStepBtn: document.getElementById("prevStepBtn"),
      nextStepBtn: document.getElementById("nextStepBtn"),
      resetSimBtn: document.getElementById("resetSimBtn"),
      speedSelect: document.getElementById("speedSelect"),
      stepIndicator: document.getElementById("stepIndicator"),
      simProgressBar: document.getElementById("simProgressBar"),
      currentStepBanner: document.getElementById("currentStepBanner"),
      workFinishContainer: document.getElementById("workFinishContainer"),
      safeSequenceContainer: document.getElementById("safeSequenceContainer"),
      simProcessTableContainer: document.getElementById("simProcessTableContainer"),
      traceLogContainer: document.getElementById("traceLogContainer")
    };

    // Resource Request Elements
    var reqEls = {
      reqProcessSelect: document.getElementById("reqProcessSelect"),
      reqProcessNeedDisplay: document.getElementById("reqProcessNeedDisplay"),
      reqAvailableDisplay: document.getElementById("reqAvailableDisplay"),
      reqInputsContainer: document.getElementById("reqInputsContainer"),
      reqValidationBanner: document.getElementById("reqValidationBanner"),
      reloadPresetBtn: document.getElementById("reloadPresetBtn"),
      checkRequestBtn: document.getElementById("checkRequestBtn"),
      reqResultContainer: document.getElementById("reqResultContainer")
    };

    // Central Application State
    var appState = {
      presetId: "classic-safe",
      lastLoadedPresetId: "classic-safe",
      processes: 5,
      resources: 3,
      allocation: [],
      max: [],
      available: [],
      traceResult: null,
      currentStep: 0,
      isPlaying: false,
      playTimer: null,
      playbackSpeed: 1,
      reqProcessIndex: 0,
      reqValues: [0, 0, 0]
    };

    // ----------------------------------------------------------------------
    // Hash-Based Page Navigation (Phase 7)
    // ----------------------------------------------------------------------
    function closeMobileNav() {
      if (!topNav) return;
      topNav.classList.remove("open");
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    }

    function navigateToPage(pageName) {
      var targetPage = VALID_PAGES.indexOf(pageName) !== -1 ? pageName : "home";

      pageViews.forEach(function (section) {
        var isTarget = section.getAttribute("data-page") === targetPage;
        section.classList.toggle("active", isTarget);
      });

      navLinks.forEach(function (link) {
        var isTarget = link.getAttribute("data-page") === targetPage;
        link.classList.toggle("active", isTarget);
      });

      closeMobileNav();

      if (typeof window.scrollTo === "function") {
        window.scrollTo(0, 0);
      }
    }

    function getHashPage() {
      var raw = (window.location && window.location.hash) ? window.location.hash.replace(/^#/, "") : "";
      return raw || "home";
    }

    if (navToggle && topNav) {
      navToggle.addEventListener("click", function () {
        var isOpen = topNav.classList.contains("open");
        topNav.classList.toggle("open", !isOpen);
        navToggle.setAttribute("aria-expanded", String(!isOpen));
      });
    }

    window.addEventListener("hashchange", function () {
      navigateToPage(getHashPage());
    });

    // ----------------------------------------------------------------------
    // Light / Dark Theme Toggle (Phase 7.1)
    // ----------------------------------------------------------------------
    function applyTheme(theme) {
      var resolved = theme === "light" ? "light" : "dark";
      if (document.documentElement && typeof document.documentElement.setAttribute === "function") {
        document.documentElement.setAttribute("data-theme", resolved);
      }
      if (themeToggleLabel) {
        themeToggleLabel.textContent = resolved === "light" ? "Dark" : "Light";
      }
      try {
        if (window.localStorage) {
          window.localStorage.setItem("banker-theme", resolved);
        }
      } catch (e) {
        // Ignore storage errors in restricted environments
      }
    }

    function getSavedTheme() {
      try {
        if (window.localStorage) {
          return window.localStorage.getItem("banker-theme") === "light" ? "light" : "dark";
        }
      } catch (e) {
        return "dark";
      }
      return "dark";
    }

    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        var current = getSavedTheme();
        applyTheme(current === "light" ? "dark" : "light");
      });
    }

    applyTheme(getSavedTheme());

    // ----------------------------------------------------------------------
    // Configuration Helpers
    // ----------------------------------------------------------------------
    function getAvailablePresets() {
      return Presets.listPresets();
    }

    function updateAutoPlayButton() {
      if (!simEls.autoPlayBtn) return;
      if (appState.isPlaying) {
        simEls.autoPlayBtn.textContent = "Pause";
        simEls.autoPlayBtn.classList.add("is-playing");
      } else {
        simEls.autoPlayBtn.textContent = "Auto Play";
        simEls.autoPlayBtn.classList.remove("is-playing");
      }
    }

    function stopAutoPlay() {
      if (appState.playTimer !== null) {
        clearTimeout(appState.playTimer);
        appState.playTimer = null;
      }
      appState.isPlaying = false;
      updateAutoPlayButton();
    }

    function scheduleNextTick() {
      if (appState.playTimer !== null) {
        clearTimeout(appState.playTimer);
        appState.playTimer = null;
      }
      if (!appState.isPlaying || !appState.traceResult) {
        stopAutoPlay();
        return;
      }
      var lastIdx = appState.traceResult.trace.length - 1;
      if (appState.currentStep >= lastIdx) {
        stopAutoPlay();
        return;
      }

      var delayMs = Math.max(120, Math.round(1000 / (appState.playbackSpeed || 1)));
      appState.playTimer = setTimeout(function () {
        appState.playTimer = null;
        if (!appState.isPlaying || !appState.traceResult) return;

        var maxStep = appState.traceResult.trace.length - 1;
        if (appState.currentStep < maxStep) {
          appState.currentStep += 1;
          UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);
        }

        if (appState.currentStep >= maxStep) {
          stopAutoPlay();
        } else {
          scheduleNextTick();
        }
      }, delayMs);
    }

    function clearSimulation() {
      stopAutoPlay();
      appState.traceResult = null;
      appState.currentStep = 0;
      UI.renderEmptySimulation(simEls);
    }

    function syncResourceRequestUI(preserveResult) {
      if (appState.reqProcessIndex >= appState.processes) {
        appState.reqProcessIndex = 0;
      }
      var nextReq = [];
      for (var j = 0; j < appState.resources; j++) {
        nextReq.push(appState.reqValues[j] !== undefined ? appState.reqValues[j] : 0);
      }
      appState.reqValues = nextReq;
      UI.renderResourceRequestForm(reqEls, appState, appState.reqProcessIndex, appState.reqValues);
      if (!preserveResult) {
        UI.renderResourceRequestEmpty(reqEls);
      }
    }

    function resizeMatrices(newProcesses, newResources) {
      var nextAlloc = [];
      var nextMax = [];
      for (var i = 0; i < newProcesses; i++) {
        var allocRow = [];
        var maxRow = [];
        for (var j = 0; j < newResources; j++) {
          var prevAlloc = appState.allocation[i] && appState.allocation[i][j] !== undefined
            ? appState.allocation[i][j]
            : 0;
          var prevMax = appState.max[i] && appState.max[i][j] !== undefined
            ? appState.max[i][j]
            : 0;
          allocRow.push(prevAlloc);
          maxRow.push(prevMax);
        }
        nextAlloc.push(allocRow);
        nextMax.push(maxRow);
      }

      var nextAvail = [];
      for (var r = 0; r < newResources; r++) {
        nextAvail.push(appState.available[r] !== undefined ? appState.available[r] : 0);
      }

      appState.processes = newProcesses;
      appState.resources = newResources;
      appState.allocation = nextAlloc;
      appState.max = nextMax;
      appState.available = nextAvail;
    }

    function loadPreset(presetId) {
      var preset = Presets.getPreset(presetId);
      if (!preset) return;

      appState.presetId = preset.id;
      appState.lastLoadedPresetId = preset.id;
      appState.processes = preset.processes;
      appState.resources = preset.resources;
      appState.allocation = preset.allocation;
      appState.max = preset.max;
      appState.available = preset.available;

      if (preset.sampleRequest) {
        appState.reqProcessIndex = preset.sampleRequest.processIndex;
        appState.reqValues = preset.sampleRequest.request.slice();
      } else {
        appState.reqProcessIndex = 0;
        appState.reqValues = new Array(preset.resources).fill(0);
      }

      if (processCountInput) processCountInput.value = preset.processes;
      if (resourceCountInput) resourceCountInput.value = preset.resources;
      if (presetSelect) presetSelect.value = preset.id;
      if (presetDescription) presetDescription.textContent = preset.description;

      UI.renderValidationErrors(validationBanner, []);
      UI.renderConfigurationTables(matricesContainer, appState);
      clearSimulation();
      syncResourceRequestUI(false);
    }

    function validateCurrentConfiguration() {
      var errors = [];
      var rawN = processCountInput ? Number(processCountInput.value) : appState.processes;
      var rawM = resourceCountInput ? Number(resourceCountInput.value) : appState.resources;

      if (!Number.isInteger(rawN) || rawN < 1 || rawN > 10) {
        errors.push("Number of processes (n) must be an integer between 1 and 10.");
      }
      if (!Number.isInteger(rawM) || rawM < 1 || rawM > 6) {
        errors.push("Number of resource types (m) must be an integer between 1 and 6.");
      }

      var sysValidation = Alg.validateSystemState(
        appState.allocation,
        appState.max,
        appState.available
      );
      if (!sysValidation.valid) {
        errors = errors.concat(sysValidation.errors);
      }

      return errors;
    }

    function startSimulation(scrollToSection) {
      stopAutoPlay();
      var errors = validateCurrentConfiguration();
      if (errors.length > 0) {
        UI.renderValidationErrors(validationBanner, errors);
        clearSimulation();
        return;
      }

      UI.renderValidationErrors(validationBanner, []);
      var result = Alg.generateSafetyTrace(
        appState.allocation,
        appState.max,
        appState.available
      );

      if (!result.valid) {
        UI.renderValidationErrors(validationBanner, result.errors);
        clearSimulation();
        return;
      }

      appState.traceResult = result;
      appState.currentStep = 0;
      UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);

      if (scrollToSection) {
        if (window.location.hash !== "#simulation") {
          window.location.hash = "#simulation";
        }
        navigateToPage("simulation");
      }
    }

    // ----------------------------------------------------------------------
    // Event Listeners
    // ----------------------------------------------------------------------
    if (presetSelect) {
      presetSelect.addEventListener("change", function (e) {
        loadPreset(e.target.value);
      });
    }

    function handleDimensionChange() {
      var rawN = Number(processCountInput.value);
      var rawM = Number(resourceCountInput.value);

      if (!Number.isInteger(rawN) || rawN < 1 || rawN > 10 || !Number.isInteger(rawM) || rawM < 1 || rawM > 6) {
        UI.renderValidationErrors(validationBanner, [
          "Processes (n) must be an integer from 1 to 10, and Resource Types (m) must be an integer from 1 to 6."
        ]);
        clearSimulation();
        return;
      }

      resizeMatrices(rawN, rawM);
      appState.presetId = "custom";
      if (presetSelect) presetSelect.value = "custom";
      if (presetDescription) {
        presetDescription.textContent = "Custom configuration (" + rawN + " processes, " + rawM + " resource types).";
      }

      UI.renderValidationErrors(validationBanner, []);
      UI.renderConfigurationTables(matricesContainer, appState);
      clearSimulation();
      syncResourceRequestUI(false);
    }

    if (processCountInput) {
      processCountInput.addEventListener("change", handleDimensionChange);
    }
    if (resourceCountInput) {
      resourceCountInput.addEventListener("change", handleDimensionChange);
    }

    if (matricesContainer) {
      matricesContainer.addEventListener("input", function (e) {
        var target = e.target;
        if (!target || !target.classList.contains("matrix-input")) return;

        var mat = target.getAttribute("data-matrix");
        var col = parseInt(target.getAttribute("data-col"), 10);
        var rowAttr = target.getAttribute("data-row");
        var row = rowAttr !== null ? parseInt(rowAttr, 10) : null;

        var rawStr = target.value.trim();
        var parsedVal = rawStr === "" ? NaN : Number(rawStr);

        if (mat === "available") {
          appState.available[col] = parsedVal;
        } else if (mat === "allocation") {
          appState.allocation[row][col] = parsedVal;
        } else if (mat === "max") {
          appState.max[row][col] = parsedVal;
        }

        if (appState.presetId !== "custom") {
          appState.presetId = "custom";
          if (presetSelect) presetSelect.value = "custom";
          if (presetDescription) {
            presetDescription.textContent = "Custom configuration (modified from preset).";
          }
        }

        UI.updateLiveNeedAndHighlights(matricesContainer, appState);
        UI.updateResourceRequestContext(reqEls, appState, appState.reqProcessIndex);

        // If validation errors were displayed, re-check live
        if (validationBanner && !validationBanner.classList.contains("hidden")) {
          UI.renderValidationErrors(validationBanner, validateCurrentConfiguration());
        }

        if (appState.traceResult) {
          clearSimulation();
        }
      });
    }

    if (configRunBtn) {
      configRunBtn.addEventListener("click", function () {
        startSimulation(true);
      });
    }

    if (simEls.startSimBtn) {
      simEls.startSimBtn.addEventListener("click", function () {
        startSimulation(false);
      });
    }

    if (simEls.autoPlayBtn) {
      simEls.autoPlayBtn.addEventListener("click", function () {
        if (appState.isPlaying) {
          stopAutoPlay();
          return;
        }

        if (!appState.traceResult) {
          startSimulation(false);
          if (!appState.traceResult) return;
        } else if (appState.currentStep >= appState.traceResult.trace.length - 1) {
          appState.currentStep = 0;
          UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);
        }

        if (appState.traceResult.trace.length <= 1) return;

        appState.isPlaying = true;
        updateAutoPlayButton();
        scheduleNextTick();
      });
    }

    if (simEls.speedSelect) {
      simEls.speedSelect.addEventListener("change", function (e) {
        var parsed = parseFloat(e.target.value);
        appState.playbackSpeed = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
        if (appState.isPlaying) {
          scheduleNextTick();
        }
      });
    }

    if (simEls.prevStepBtn) {
      simEls.prevStepBtn.addEventListener("click", function () {
        stopAutoPlay();
        if (!appState.traceResult || appState.currentStep <= 0) return;
        appState.currentStep -= 1;
        UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);
      });
    }

    if (simEls.nextStepBtn) {
      simEls.nextStepBtn.addEventListener("click", function () {
        stopAutoPlay();
        if (!appState.traceResult || appState.currentStep >= appState.traceResult.trace.length - 1) return;
        appState.currentStep += 1;
        UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);
      });
    }

    if (simEls.resetSimBtn) {
      simEls.resetSimBtn.addEventListener("click", function () {
        stopAutoPlay();
        if (!appState.traceResult) return;
        appState.currentStep = 0;
        UI.renderSimulationSnapshot(simEls, appState, appState.traceResult, appState.currentStep);
      });
    }

    // ----------------------------------------------------------------------
    // Resource Request Event Listeners (Phase 4)
    // ----------------------------------------------------------------------
    if (reqEls.reqProcessSelect) {
      reqEls.reqProcessSelect.addEventListener("change", function (e) {
        appState.reqProcessIndex = parseInt(e.target.value, 10) || 0;
        UI.updateResourceRequestContext(reqEls, appState, appState.reqProcessIndex);
      });
    }

    if (reqEls.reqInputsContainer) {
      reqEls.reqInputsContainer.addEventListener("input", function (e) {
        var target = e.target;
        if (!target || !target.classList.contains("req-input")) return;
        var col = parseInt(target.getAttribute("data-req-col"), 10);
        var rawStr = target.value.trim();
        var parsedVal = rawStr === "" ? NaN : Number(rawStr);
        appState.reqValues[col] = parsedVal;
        target.classList.toggle("invalid-cell", !Number.isInteger(parsedVal) || parsedVal < 0);
      });
    }

    if (reqEls.reloadPresetBtn) {
      reqEls.reloadPresetBtn.addEventListener("click", function () {
        loadPreset(appState.lastLoadedPresetId || "classic-safe");
      });
    }

    if (reqEls.checkRequestBtn) {
      reqEls.checkRequestBtn.addEventListener("click", function () {
        var sysErrors = validateCurrentConfiguration();
        if (sysErrors.length > 0) {
          UI.renderValidationErrors(reqEls.reqValidationBanner, sysErrors);
          return;
        }

        var reqErrors = [];
        var procIdx = appState.reqProcessIndex;
        if (!Number.isInteger(procIdx) || procIdx < 0 || procIdx >= appState.processes) {
          reqErrors.push("Please select a valid requesting process.");
        }

        if (!Array.isArray(appState.reqValues) || appState.reqValues.length !== appState.resources) {
          reqErrors.push("Request vector must contain " + appState.resources + " values.");
        } else {
          for (var j = 0; j < appState.resources; j++) {
            var val = appState.reqValues[j];
            if (!Number.isInteger(val) || val < 0) {
              reqErrors.push("Request[R" + j + "] must be a non-negative integer.");
            }
          }
        }

        if (reqErrors.length > 0) {
          UI.renderValidationErrors(reqEls.reqValidationBanner, reqErrors);
          return;
        }

        UI.renderValidationErrors(reqEls.reqValidationBanner, []);

        var evalResult = Alg.evaluateResourceRequest(
          procIdx,
          appState.reqValues.slice(),
          appState.allocation,
          appState.max,
          appState.available
        );

        if (evalResult.granted && evalResult.updatedMatrices) {
          appState.allocation = evalResult.updatedMatrices.allocation.map(function (r) { return r.slice(); });
          appState.available = evalResult.updatedMatrices.available.slice();
          UI.renderConfigurationTables(matricesContainer, appState);
          clearSimulation();
          UI.updateResourceRequestContext(reqEls, appState, appState.reqProcessIndex);
        }

        UI.renderResourceRequestResult(reqEls, procIdx, appState.reqValues.slice(), evalResult);
      });
    }

    // ----------------------------------------------------------------------
    // Custom Number Stepper Controls (Phase 7.2)
    // ----------------------------------------------------------------------
    document.addEventListener("click", function (e) {
      var btn = e.target && typeof e.target.closest === "function" ? e.target.closest(".step-btn") : null;
      if (!btn) return;

      var targetId = btn.getAttribute("data-step-target");
      var input = targetId
        ? document.getElementById(targetId)
        : (btn.parentElement ? btn.parentElement.querySelector("input") : null);
      if (!input || input.disabled) return;

      var delta = parseInt(btn.getAttribute("data-step"), 10) || 0;
      var current = Number(input.value);
      if (!Number.isFinite(current)) current = 0;

      var next = Math.trunc(current) + delta;
      var minAttr = input.getAttribute("min");
      var maxAttr = input.getAttribute("max");
      if (minAttr !== null && minAttr !== "" && Number.isFinite(Number(minAttr))) {
        next = Math.max(Number(minAttr), next);
      }
      if (maxAttr !== null && maxAttr !== "" && Number.isFinite(Number(maxAttr))) {
        next = Math.min(Number(maxAttr), next);
      }

      input.value = String(next);
      if (typeof Event === "function") {
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    // ----------------------------------------------------------------------
    // Initial Boot
    // ----------------------------------------------------------------------
    UI.populatePresetSelect(presetSelect, getAvailablePresets(), "classic-safe");
    loadPreset("classic-safe");
    navigateToPage(getHashPage());
  });
})();
