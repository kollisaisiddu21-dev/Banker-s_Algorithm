/**
 * algorithm.js
 * Pure, DOM-independent implementation of Banker's Algorithm:
 * - Need matrix calculation
 * - Input & system state validation
 * - Safety Algorithm with full step-by-step trace snapshots
 * - Resource Request Algorithm
 */

(function (global) {
  "use strict";

  /**
   * Deep-clones a 2D array of numbers so original inputs are never mutated.
   * @param {number[][]} matrix
   * @returns {number[][]}
   */
  function cloneMatrix(matrix) {
    return matrix.map(function (row) {
      return row.slice();
    });
  }

  /**
   * Formats a vector like [3, 3, 2] as "(3, 3, 2)" for readable trace messages.
   * @param {number[]} vector
   * @returns {string}
   */
  function formatVector(vector) {
    return "(" + vector.join(", ") + ")";
  }

  /**
   * Calculates the Need matrix: Need[i][j] = Max[i][j] - Allocation[i][j].
   * @param {number[][]} max
   * @param {number[][]} allocation
   * @returns {number[][]}
   */
  function calculateNeed(max, allocation) {
    if (!Array.isArray(max) || !Array.isArray(allocation)) {
      throw new Error("Max and Allocation must be 2D arrays.");
    }
    if (max.length !== allocation.length) {
      throw new Error("Max and Allocation must have the same number of processes.");
    }

    return max.map(function (maxRow, i) {
      var allocRow = allocation[i];
      if (!Array.isArray(maxRow) || !Array.isArray(allocRow) || maxRow.length !== allocRow.length) {
        throw new Error("Row dimension mismatch at process P" + i + ".");
      }
      return maxRow.map(function (maxVal, j) {
        return maxVal - allocRow[j];
      });
    });
  }

  /**
   * Validates Allocation, Max, and Available matrices/vectors.
   * Returns { valid: boolean, errors: string[] }.
   * @param {number[][]} allocation
   * @param {number[][]} max
   * @param {number[]} available
   * @returns {{ valid: boolean, errors: string[] }}
   */
  function validateSystemState(allocation, max, available) {
    var errors = [];

    if (!Array.isArray(allocation) || !Array.isArray(max) || !Array.isArray(available)) {
      return {
        valid: false,
        errors: ["Allocation, Max, and Available must be valid arrays."]
      };
    }

    var processCount = allocation.length;
    if (processCount <= 0) {
      errors.push("Process count must be a positive integer.");
    }

    if (max.length !== processCount) {
      errors.push(
        "Max matrix row count (" + max.length + ") must match Allocation row count (" + processCount + ")."
      );
    }

    var resourceCount = available.length;
    if (resourceCount <= 0) {
      errors.push("Resource count (Available length) must be a positive integer.");
    }

    if (errors.length > 0) {
      return { valid: false, errors: errors };
    }

    // Validate Available vector
    for (var r = 0; r < resourceCount; r++) {
      if (!Number.isInteger(available[r]) || available[r] < 0) {
        errors.push("Available[R" + r + "] must be a non-negative integer.");
      }
    }

    // Validate Allocation and Max matrices
    for (var i = 0; i < processCount; i++) {
      var allocRow = allocation[i];
      var maxRow = max[i];

      if (!Array.isArray(allocRow) || allocRow.length !== resourceCount) {
        errors.push("Allocation row for P" + i + " must have exactly " + resourceCount + " resource values.");
        continue;
      }

      if (!Array.isArray(maxRow) || maxRow.length !== resourceCount) {
        errors.push("Max row for P" + i + " must have exactly " + resourceCount + " resource values.");
        continue;
      }

      for (var j = 0; j < resourceCount; j++) {
        var allocVal = allocRow[j];
        var maxVal = maxRow[j];

        if (!Number.isInteger(allocVal) || allocVal < 0) {
          errors.push("Allocation[P" + i + "][R" + j + "] must be a non-negative integer.");
        }
        if (!Number.isInteger(maxVal) || maxVal < 0) {
          errors.push("Max[P" + i + "][R" + j + "] must be a non-negative integer.");
        }
        if (
          Number.isInteger(allocVal) &&
          Number.isInteger(maxVal) &&
          allocVal >= 0 &&
          maxVal >= 0 &&
          allocVal > maxVal
        ) {
          errors.push(
            "Allocation[P" + i + "][R" + j + "] (" + allocVal + ") cannot exceed Max[P" + i + "][R" + j + "] (" + maxVal + ")."
          );
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Executes Banker's Safety Algorithm and produces independent step snapshots.
   * @param {number[][]} allocation
   * @param {number[][]} max
   * @param {number[]} available
   * @returns {object}
   */
  function generateSafetyTrace(allocation, max, available) {
    var validation = validateSystemState(allocation, max, available);
    if (!validation.valid) {
      return {
        valid: false,
        errors: validation.errors,
        need: null,
        trace: [],
        isSafe: false,
        executionSequence: [],
        executionSequenceLabels: [],
        safeSequence: [],
        safeSequenceLabels: [],
        finalWork: [],
        finalFinish: []
      };
    }

    var allocCopy = cloneMatrix(allocation);
    var maxCopy = cloneMatrix(max);
    var availCopy = available.slice();
    var need = calculateNeed(maxCopy, allocCopy);

    var n = allocCopy.length;
    var m = availCopy.length;
    var work = availCopy.slice();
    var finish = new Array(n).fill(false);
    var executionSequence = [];
    var trace = [];

    // Step 0: Initial State Snapshot
    trace.push({
      stepNumber: 0,
      type: "init",
      pass: 0,
      processIndex: null,
      processLabel: null,
      workBefore: work.slice(),
      need: null,
      comparisons: null,
      canExecute: null,
      skipReason: null,
      allocationReleased: null,
      workAfter: work.slice(),
      finish: finish.slice(),
      executionSequence: [],
      executionSequenceLabels: [],
      safeSequence: [],
      safeSequenceLabels: [],
      message: "Initialized Work = Available " + formatVector(work) + " and Finish = [" + finish.join(", ") + "]."
    });

    var pass = 0;
    var stepCounter = 1;

    while (executionSequence.length < n) {
      pass += 1;
      var madeProgress = false;

      for (var i = 0; i < n; i++) {
        if (finish[i]) {
          continue;
        }

        var workBefore = work.slice();
        var processNeed = need[i].slice();
        var comparisons = [];
        var unmetResources = [];

        for (var j = 0; j < m; j++) {
          var satisfied = processNeed[j] <= workBefore[j];
          comparisons.push({
            resourceIndex: j,
            resourceLabel: "R" + j,
            need: processNeed[j],
            work: workBefore[j],
            satisfied: satisfied
          });
          if (!satisfied) {
            unmetResources.push("R" + j + " (" + processNeed[j] + " > " + workBefore[j] + ")");
          }
        }

        var canExecute = unmetResources.length === 0;

        if (canExecute) {
          var released = allocCopy[i].slice();
          for (var k = 0; k < m; k++) {
            work[k] += released[k];
          }
          finish[i] = true;
          executionSequence.push(i);
          madeProgress = true;

          var execLabels = executionSequence.map(function (idx) { return "P" + idx; });
          var isCompleteNow = executionSequence.length === n;

          trace.push({
            stepNumber: stepCounter++,
            type: "execute",
            pass: pass,
            processIndex: i,
            processLabel: "P" + i,
            workBefore: workBefore,
            need: processNeed,
            comparisons: comparisons,
            canExecute: true,
            skipReason: null,
            allocationReleased: released,
            workAfter: work.slice(),
            finish: finish.slice(),
            executionSequence: executionSequence.slice(),
            executionSequenceLabels: execLabels.slice(),
            safeSequence: isCompleteNow ? executionSequence.slice() : [],
            safeSequenceLabels: isCompleteNow ? execLabels.slice() : [],
            message:
              "Pass " + pass + ": P" + i + " Need " + formatVector(processNeed) + " <= Work " + formatVector(workBefore) +
              ". Executed P" + i + ", released Allocation " + formatVector(released) +
              ", updated Work = " + formatVector(work) + "."
          });
        } else {
          var reason = "Need exceeds Work at " + unmetResources.join(", ") + ".";
          var skipExecLabels = executionSequence.map(function (idx) { return "P" + idx; });
          trace.push({
            stepNumber: stepCounter++,
            type: "skip",
            pass: pass,
            processIndex: i,
            processLabel: "P" + i,
            workBefore: workBefore,
            need: processNeed,
            comparisons: comparisons,
            canExecute: false,
            skipReason: reason,
            allocationReleased: null,
            workAfter: workBefore.slice(),
            finish: finish.slice(),
            executionSequence: executionSequence.slice(),
            executionSequenceLabels: skipExecLabels,
            safeSequence: [],
            safeSequenceLabels: [],
            message:
              "Pass " + pass + ": Skipped P" + i + " — " + reason
          });
        }
      }

      if (!madeProgress) {
        break;
      }
    }

    var isSafe = finish.every(function (done) {
      return done === true;
    });

    var execFinalLabels = executionSequence.map(function (idx) { return "P" + idx; });
    var finalSafeLabels = isSafe ? execFinalLabels.slice() : [];

    // Final Result Snapshot
    trace.push({
      stepNumber: stepCounter,
      type: "complete",
      pass: pass,
      processIndex: null,
      processLabel: null,
      workBefore: work.slice(),
      need: null,
      comparisons: null,
      canExecute: null,
      skipReason: null,
      allocationReleased: null,
      workAfter: work.slice(),
      finish: finish.slice(),
      executionSequence: executionSequence.slice(),
      executionSequenceLabels: execFinalLabels.slice(),
      safeSequence: isSafe ? executionSequence.slice() : [],
      safeSequenceLabels: finalSafeLabels.slice(),
      isSafe: isSafe,
      message: isSafe
        ? "System is in a SAFE state. Safe sequence: " + finalSafeLabels.join(" -> ") + "."
        : "System is in an UNSAFE state. No complete safe sequence exists."
    });

    return {
      valid: true,
      errors: [],
      need: need,
      trace: trace,
      isSafe: isSafe,
      executionSequence: executionSequence.slice(),
      executionSequenceLabels: execFinalLabels,
      safeSequence: isSafe ? executionSequence.slice() : [],
      safeSequenceLabels: finalSafeLabels,
      finalWork: work.slice(),
      finalFinish: finish.slice()
    };
  }

  /**
   * Evaluates a Resource Request for a specific process using Banker's Resource Request Algorithm.
   * Does not mutate original input arrays.
   * @param {number} processIndex
   * @param {number[]} request
   * @param {number[][]} allocation
   * @param {number[][]} max
   * @param {number[]} available
   * @returns {object}
   */
  function evaluateResourceRequest(processIndex, request, allocation, max, available) {
    var systemValidation = validateSystemState(allocation, max, available);
    if (!systemValidation.valid) {
      return {
        valid: false,
        granted: false,
        decision: "INVALID",
        errors: systemValidation.errors,
        requestValidation: { valid: false, withinNeed: false, withinAvailable: false },
        originalState: null,
        tentativeState: null,
        safetyResult: null,
        explanation: "Cannot evaluate request because the current system state is invalid.",
        updatedMatrices: null
      };
    }

    var n = allocation.length;
    var m = available.length;

    if (!Number.isInteger(processIndex) || processIndex < 0 || processIndex >= n) {
      return {
        valid: false,
        granted: false,
        decision: "INVALID",
        errors: ["Process index must be an integer between 0 and " + (n - 1) + "."],
        requestValidation: { valid: false, withinNeed: false, withinAvailable: false },
        originalState: null,
        tentativeState: null,
        safetyResult: null,
        explanation: "Invalid requesting process selected.",
        updatedMatrices: null
      };
    }

    if (!Array.isArray(request) || request.length !== m) {
      return {
        valid: false,
        granted: false,
        decision: "INVALID",
        errors: ["Request vector must contain exactly " + m + " values."],
        requestValidation: { valid: false, withinNeed: false, withinAvailable: false },
        originalState: null,
        tentativeState: null,
        safetyResult: null,
        explanation: "Request vector dimensions do not match resource count.",
        updatedMatrices: null
      };
    }

    for (var r = 0; r < m; r++) {
      if (!Number.isInteger(request[r]) || request[r] < 0) {
        return {
          valid: false,
          granted: false,
          decision: "INVALID",
          errors: ["Request[R" + r + "] must be a non-negative integer."],
          requestValidation: { valid: false, withinNeed: false, withinAvailable: false },
          originalState: null,
          tentativeState: null,
          safetyResult: null,
          explanation: "Request values must be non-negative integers.",
          updatedMatrices: null
        };
      }
    }

    var originalNeed = calculateNeed(max, allocation);
    var originalState = {
      allocation: cloneMatrix(allocation),
      max: cloneMatrix(max),
      available: available.slice(),
      need: cloneMatrix(originalNeed)
    };

    // Step 1: Check Request <= Need[processIndex]
    var withinNeed = true;
    var needViolations = [];
    for (var j = 0; j < m; j++) {
      if (request[j] > originalNeed[processIndex][j]) {
        withinNeed = false;
        needViolations.push("R" + j + " (" + request[j] + " > " + originalNeed[processIndex][j] + ")");
      }
    }

    if (!withinNeed) {
      return {
        valid: true,
        granted: false,
        decision: "DENIED",
        errors: [],
        requestValidation: { valid: false, withinNeed: false, withinAvailable: null },
        originalState: originalState,
        tentativeState: null,
        safetyResult: null,
        explanation:
          "Request denied: P" + processIndex + " exceeded its maximum claim (Request > Need at " +
          needViolations.join(", ") + ").",
        updatedMatrices: null
      };
    }

    // Step 2: Check Request <= Available
    var withinAvailable = true;
    var availViolations = [];
    for (var k = 0; k < m; k++) {
      if (request[k] > available[k]) {
        withinAvailable = false;
        availViolations.push("R" + k + " (" + request[k] + " > " + available[k] + ")");
      }
    }

    if (!withinAvailable) {
      return {
        valid: true,
        granted: false,
        decision: "WAIT",
        errors: [],
        requestValidation: { valid: false, withinNeed: true, withinAvailable: false },
        originalState: originalState,
        tentativeState: null,
        safetyResult: null,
        explanation:
          "Process P" + processIndex + " must wait: insufficient Available resources (Request > Available at " +
          availViolations.join(", ") + ").",
        updatedMatrices: null
      };
    }

    // Step 3: Tentatively allocate resources on cloned copies
    var tentativeAllocation = cloneMatrix(allocation);
    var tentativeAvailable = available.slice();
    var tentativeMax = cloneMatrix(max);

    for (var res = 0; res < m; res++) {
      tentativeAvailable[res] -= request[res];
      tentativeAllocation[processIndex][res] += request[res];
    }

    var tentativeNeed = calculateNeed(tentativeMax, tentativeAllocation);
    var tentativeState = {
      allocation: cloneMatrix(tentativeAllocation),
      max: cloneMatrix(tentativeMax),
      available: tentativeAvailable.slice(),
      need: cloneMatrix(tentativeNeed)
    };

    // Step 4: Run Safety Algorithm on tentative state
    var safetyResult = generateSafetyTrace(tentativeAllocation, tentativeMax, tentativeAvailable);

    if (safetyResult.isSafe) {
      return {
        valid: true,
        granted: true,
        decision: "GRANTED",
        errors: [],
        requestValidation: { valid: true, withinNeed: true, withinAvailable: true },
        originalState: originalState,
        tentativeState: tentativeState,
        safetyResult: safetyResult,
        explanation:
          "Request GRANTED for P" + processIndex + " " + formatVector(request) +
          ". Tentative state is SAFE with sequence: " + safetyResult.safeSequenceLabels.join(" -> ") + ".",
        updatedMatrices: tentativeState
      };
    }

    return {
      valid: true,
      granted: false,
      decision: "DENIED",
      errors: [],
      requestValidation: { valid: true, withinNeed: true, withinAvailable: true },
      originalState: originalState,
      tentativeState: tentativeState,
      safetyResult: safetyResult,
      explanation:
        "Request DENIED for P" + processIndex + " " + formatVector(request) +
        ". Granting it would leave the system in an UNSAFE state; original state preserved.",
      updatedMatrices: null
    };
  }

  global.BankerAlgorithm = {
    calculateNeed: calculateNeed,
    validateSystemState: validateSystemState,
    generateSafetyTrace: generateSafetyTrace,
    evaluateResourceRequest: evaluateResourceRequest
  };
})(window);
