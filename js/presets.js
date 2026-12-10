/**
 * presets.js
 * Predefined educational scenarios for Banker's Algorithm.
 */

(function (global) {
  "use strict";

  var PRESETS = {
    "classic-safe": {
      id: "classic-safe",
      name: "Classic Safe Example (5 Processes, 3 Resources)",
      description:
        "Standard textbook Banker's Algorithm scenario. P0 cannot run initially, so it waits until P1, P3, and P4 release resources.",
      processes: 5,
      resources: 3,
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2]
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3]
      ],
      available: [3, 3, 2],
      sampleRequest: null
    },

    "unsafe-state": {
      id: "unsafe-state",
      name: "Unsafe State Example (Partial Progress, Then Stuck)",
      description:
        "P0 completes in Pass 1 and releases its resources, but the remaining processes still cannot satisfy their Need.",
      processes: 4,
      resources: 3,
      allocation: [
        [1, 0, 0],
        [2, 1, 1],
        [1, 1, 2],
        [0, 1, 1]
      ],
      max: [
        [1, 1, 0],
        [5, 3, 3],
        [4, 3, 4],
        [3, 3, 3]
      ],
      available: [0, 1, 0],
      sampleRequest: null
    },

    "zero-available": {
      id: "zero-available",
      name: "Zero Available Resources Example",
      description:
        "Demonstrates that a system with Available = (0, 0) can still be safe if a process has Need = (0, 0) and releases resources.",
      processes: 3,
      resources: 2,
      allocation: [
        [2, 1],
        [1, 0],
        [0, 2]
      ],
      max: [
        [2, 1],
        [3, 1],
        [2, 3]
      ],
      available: [0, 0],
      sampleRequest: null
    },

    "safe-request": {
      id: "safe-request",
      name: "Safe Resource Request (P1 requests 1, 0, 2)",
      description:
        "Uses the classic 5-process state with a request from P1 for (1, 0, 2). Passes Need, Available, and Safety checks.",
      processes: 5,
      resources: 3,
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2]
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3]
      ],
      available: [3, 3, 2],
      sampleRequest: {
        processIndex: 1,
        request: [1, 0, 2]
      }
    },

    "unsafe-request": {
      id: "unsafe-request",
      name: "Unsafe Resource Request (P0 requests 2, 3, 0)",
      description:
        "P0 requests (2, 3, 0), which passes Request <= Need and Request <= Available, but leaves the system unsafe.",
      processes: 5,
      resources: 3,
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2]
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3]
      ],
      available: [3, 3, 2],
      sampleRequest: {
        processIndex: 0,
        request: [2, 3, 0]
      }
    },

    "custom": {
      id: "custom",
      name: "Custom Scenario",
      description: "Editable starter template for experimenting with your own values.",
      processes: 3,
      resources: 3,
      allocation: [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0]
      ],
      max: [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0]
      ],
      available: [0, 0, 0],
      sampleRequest: null,
      isCustom: true
    }
  };

  function getPreset(id) {
    var preset = PRESETS[id];
    if (!preset) return null;
    return {
      id: preset.id,
      name: preset.name,
      description: preset.description,
      processes: preset.processes,
      resources: preset.resources,
      allocation: preset.allocation.map(function (row) { return row.slice(); }),
      max: preset.max.map(function (row) { return row.slice(); }),
      available: preset.available.slice(),
      sampleRequest: preset.sampleRequest
        ? {
            processIndex: preset.sampleRequest.processIndex,
            request: preset.sampleRequest.request.slice()
          }
        : null,
      isCustom: Boolean(preset.isCustom)
    };
  }

  function listPresets() {
    return Object.keys(PRESETS).map(function (key) {
      return getPreset(key);
    });
  }

  global.BankerPresets = {
    PRESETS: PRESETS,
    getPreset: getPreset,
    listPresets: listPresets
  };
})(window);
