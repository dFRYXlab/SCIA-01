/**
 * SCIA-01: Migrated Scientific Runners & Tool Handlers.
 * Implements pure algorithmic execution for XRD phase identification, peak detection,
 * baseline estimation, candidate figure-of-merit (FOM) scoring, and conflict analysis.
 *
 * Reference patterns are simulated from pinned COD structures.
 */

import { COD_XRD_PHASES, XRD_REFERENCE_SET } from './codXrdReference.js';

export type ExecutionMode = 'REAL_SCIENTIFIC_CALCULATION';
export const XRD_MATCH_TOLERANCE_DEGREES = 0.25;

export interface XrdPoint {
  x: number; // 2theta
  y: number; // intensity
}

export interface XrdPreprocessedPoint {
  x: number;
  y: number;
  baseline: number;
}

export interface XrdDetectedPeak {
  id: string;
  position: number; // 2theta
  intensity: number;
  fwhm: number;
  prominence: number;
  classification: 'sharp' | 'broad';
}

export interface ReferencePeak {
  twoTheta: number;
  relativeIntensity: number;
  dSpacing: number;
  hkl: string;
}

export interface ReferencePhase {
  id: string;
  name: string;
  formula: string;
  crystalSystem: string;
  spaceGroup: string;
  latticeParameters?: { a: number; b?: number; c?: number };
  source: { codId: string; revision: number; url: string; cifSha256: string };
  peaks: ReferencePeak[];
}

export interface XrdPeakMatch {
  detectedPeakId: string;
  detectedPosition: number;
  referencePosition: number;
  referenceHkl: string;
  deltaTwoTheta: number;
  intensityFactor: number;
}

export interface XrdPhaseCandidate {
  phase: ReferencePhase;
  score: number;
  matches: XrdPeakMatch[];
  matchedReflectionCount: number;
  totalReferencePeaks: number;
}

export interface XrdConflictAnalysis {
  unexplainedPeaks: XrdDetectedPeak[];
  missingStrongPeaks: ReferencePeak[];
  possibleImpurities: Array<{ phase: ReferencePhase; score: number; reason: string }>;
  broadFeatures: XrdDetectedPeak[];
  notes: string[];
}

export interface XrdValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export interface XrdAgentResult {
  executionMode: ExecutionMode;
  validation: XrdValidationResult;
  preprocessedData: XrdPreprocessedPoint[];
  baselineData: XrdPoint[];
  detectedPeaks: XrdDetectedPeak[];
  candidates: XrdPhaseCandidate[];
  conflicts: XrdConflictAnalysis;
  executionLog: Array<{ step: string; timestamp: string; details: string }>;
}

export interface XrdAgentInput {
  datasetId: string;
  sampleName: string;
  sourceLabel?: string;
  dataPoints: XrdPoint[];
}

export interface XrdProcessingParams {
  algorithmVersion?: string;
  smoothingWindow?: number;
  noiseFloorMultiplier?: number;
  minProminence?: number;
  matchTolerance?: number;
}

export const CURATED_XRD_PHASES = COD_XRD_PHASES;

// ── Pure Algorithmic XRD Execution ──

export function validate_xrd_input(input: XrdAgentInput): XrdValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.datasetId || !input.datasetId.trim()) {
    errors.push('Missing dataset identifier.');
  }

  if (!input.dataPoints || input.dataPoints.length === 0) {
    errors.push('Empty diffractogram dataset: 0 points provided.');
    return { ok: false, errors, warnings };
  }

  if (input.dataPoints.length < 5) {
    errors.push(`Insufficient diffractogram points: ${input.dataPoints.length} points (minimum 5 required).`);
  }

  let nonFiniteCount = 0;
  for (const pt of input.dataPoints) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
      nonFiniteCount++;
    }
  }

  if (nonFiniteCount > 0) {
    errors.push(`Data contains ${nonFiniteCount} non-finite coordinate pairs.`);
  }

  const minX = Math.min(...input.dataPoints.map((p) => p.x));
  const maxX = Math.max(...input.dataPoints.map((p) => p.x));

  if (minX < 5 || maxX > 130) {
    warnings.push(`Angular range [${minX.toFixed(1)}°, ${maxX.toFixed(1)}°] exceeds standard powder diffraction window.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

export function preprocess_xrd(
  dataPoints: XrdPoint[],
  params?: XrdProcessingParams,
): { preprocessed: XrdPreprocessedPoint[]; baseline: XrdPoint[] } {
  const windowSize = params?.smoothingWindow ?? 5;
  const halfWindow = Math.floor(windowSize / 2);

  // Moving average smoothing
  const smoothedY: number[] = [];
  for (let i = 0; i < dataPoints.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(dataPoints.length - 1, i + halfWindow);
    let sum = 0;
    for (let j = start; j <= end; j++) {
      sum += dataPoints[j].y;
    }
    smoothedY.push(sum / (end - start + 1));
  }

  // Rolling minimum baseline estimation
  const baselineWindow = Math.max(10, Math.floor(dataPoints.length / 10));
  const baselineY: number[] = [];
  for (let i = 0; i < dataPoints.length; i++) {
    const start = Math.max(0, i - baselineWindow);
    const end = Math.min(dataPoints.length - 1, i + baselineWindow);
    let minVal = smoothedY[start];
    for (let j = start; j <= end; j++) {
      if (smoothedY[j] < minVal) minVal = smoothedY[j];
    }
    baselineY.push(minVal);
  }

  const preprocessed: XrdPreprocessedPoint[] = [];
  const baseline: XrdPoint[] = [];

  for (let i = 0; i < dataPoints.length; i++) {
    const base = baselineY[i];
    const corrected = Math.max(0, smoothedY[i] - base);
    preprocessed.push({
      x: dataPoints[i].x,
      y: corrected,
      baseline: base,
    });
    baseline.push({
      x: dataPoints[i].x,
      y: base,
    });
  }

  return { preprocessed, baseline };
}

export function detect_xrd_peaks(
  preprocessedData: XrdPreprocessedPoint[],
  params?: XrdProcessingParams,
): XrdDetectedPeak[] {
  if (preprocessedData.length < 3) return [];

  const noiseMultiplier = params?.noiseFloorMultiplier ?? 2.5;
  const minProminence = params?.minProminence ?? 5.0;

  // Compute standard deviation of corrected intensities as baseline noise
  const values = preprocessedData.map((p) => p.y);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const noiseFloor = stdDev * noiseMultiplier;

  const detected: XrdDetectedPeak[] = [];

  for (let i = 1; i < preprocessedData.length - 1; i++) {
    const prev = preprocessedData[i - 1].y;
    const curr = preprocessedData[i].y;
    const next = preprocessedData[i + 1].y;

    if (curr > prev && curr > next && curr >= noiseFloor) {
      // Estimate local prominence
      const leftWindow = Math.max(0, i - 15);
      const rightWindow = Math.min(preprocessedData.length - 1, i + 15);
      let leftMin = curr;
      let rightMin = curr;
      for (let j = leftWindow; j < i; j++) {
        if (preprocessedData[j].y < leftMin) leftMin = preprocessedData[j].y;
      }
      for (let j = i + 1; j <= rightWindow; j++) {
        if (preprocessedData[j].y < rightMin) rightMin = preprocessedData[j].y;
      }
      const prominence = curr - Math.max(leftMin, rightMin);

      if (prominence >= minProminence) {
        // Estimate FWHM (Full Width at Half Maximum)
        const halfMax = curr / 2;
        let leftIdx = i;
        while (leftIdx > 0 && preprocessedData[leftIdx].y > halfMax) {
          leftIdx--;
        }
        let rightIdx = i;
        while (rightIdx < preprocessedData.length - 1 && preprocessedData[rightIdx].y > halfMax) {
          rightIdx++;
        }
        const fwhm = Math.abs(preprocessedData[rightIdx].x - preprocessedData[leftIdx].x);
        const classification: 'sharp' | 'broad' = fwhm > 0.8 ? 'broad' : 'sharp';

        detected.push({
          id: `peak-${detected.length + 1}-${preprocessedData[i].x.toFixed(2)}`,
          position: Number(preprocessedData[i].x.toFixed(2)),
          intensity: Number(curr.toFixed(1)),
          fwhm: Number(fwhm.toFixed(2)),
          prominence: Number(prominence.toFixed(1)),
          classification,
        });
      }
    }
  }

  return detected;
}

export function search_and_score_phases(
  detectedPeaks: XrdDetectedPeak[],
  tolerance = XRD_MATCH_TOLERANCE_DEGREES,
): { candidates: XrdPhaseCandidate[]; conflicts: XrdConflictAnalysis } {
  if (detectedPeaks.length === 0) {
    return {
      candidates: [],
      conflicts: {
        unexplainedPeaks: [],
        missingStrongPeaks: [],
        possibleImpurities: [],
        broadFeatures: [],
        notes: ['No peaks detected for phase matching.'],
      },
    };
  }

  const maxDetectedIntensity = Math.max(...detectedPeaks.map((p) => p.intensity), 1);
  const normalizedDetected = detectedPeaks.map((p) => ({
    ...p,
    normalizedIntensity: (p.intensity / maxDetectedIntensity) * 100,
  }));

  const candidateResults: XrdPhaseCandidate[] = [];

  for (const phase of CURATED_XRD_PHASES) {
    const matches: XrdPeakMatch[] = [];
    const matchedRefIndices = new Set<number>();
    let totalError = 0;

    for (const det of normalizedDetected) {
      let bestRefIdx = -1;
      let minDelta = Infinity;

      for (let rIdx = 0; rIdx < phase.peaks.length; rIdx++) {
        const refPeak = phase.peaks[rIdx];
        const delta = Math.abs(det.position - refPeak.twoTheta);
        if (delta <= tolerance && delta < minDelta) {
          minDelta = delta;
          bestRefIdx = rIdx;
        }
      }

      if (bestRefIdx !== -1) {
        matchedRefIndices.add(bestRefIdx);
        const matchedRef = phase.peaks[bestRefIdx];
        matches.push({
          detectedPeakId: det.id,
          detectedPosition: det.position,
          referencePosition: matchedRef.twoTheta,
          referenceHkl: matchedRef.hkl,
          deltaTwoTheta: Number(minDelta.toFixed(3)),
          intensityFactor: Math.min(det.normalizedIntensity, matchedRef.relativeIntensity) / 100,
        });
        totalError += minDelta;
      }
    }

    const reflectionCoverage = matchedRefIndices.size / phase.peaks.length;
    const peakPrecision = matches.length / Math.max(detectedPeaks.length, 1);
    const meanError = matches.length > 0 ? totalError / matches.length : tolerance;
    const errorBonus = Math.max(0, 1 - meanError / tolerance);

    const score = Number((reflectionCoverage * 0.5 + peakPrecision * 0.3 + errorBonus * 0.2).toFixed(2));

    candidateResults.push({
      phase,
      score,
      matches,
      matchedReflectionCount: matchedRefIndices.size,
      totalReferencePeaks: phase.peaks.length,
    });
  }

  // Sort descending by FOM score
  candidateResults.sort((a, b) => b.score - a.score);
  const top = candidateResults[0];

  // Conflict analysis
  const matchedPeakIds = new Set(top?.matches.map((m) => m.detectedPeakId) ?? []);
  const unexplainedPeaks = detectedPeaks.filter((p) => !matchedPeakIds.has(p.id) && p.intensity >= 12);
  const broadFeatures = detectedPeaks.filter((p) => p.classification === 'broad');

  // Check missing strong reflections (relative intensity >= 50%)
  const missingStrongPeaks: ReferencePeak[] = [];
  if (top) {
    const matchedRefPositions = new Set(top.matches.map((m) => m.referencePosition));
    for (const p of top.phase.peaks) {
      if (p.relativeIntensity >= 50 && !matchedRefPositions.has(p.twoTheta)) {
        missingStrongPeaks.push(p);
      }
    }
  }

  // Check possible secondary phase explaining residual peaks
  const possibleImpurities: Array<{ phase: ReferencePhase; score: number; reason: string }> = [];
  if (unexplainedPeaks.length > 0 && candidateResults.length > 1) {
    for (let c = 1; c < candidateResults.length; c++) {
      const secondary = candidateResults[c];
      const residualMatches = secondary.matches.filter((m) =>
        unexplainedPeaks.some((u) => u.id === m.detectedPeakId),
      );
      if (residualMatches.length > 0) {
        possibleImpurities.push({
          phase: secondary.phase,
          score: secondary.score,
          reason: `Explains ${residualMatches.length} residual reflection(s) including 2θ ~ ${residualMatches[0].detectedPosition}°`,
        });
      }
    }
  }

  const notes: string[] = [];
  if (top && top.score >= 0.85) {
    notes.push(`Strong reference pattern agreement with ${top.phase.name} (FOM ${top.score}).`);
  } else if (top && top.score >= 0.65) {
    notes.push(`Candidate phase ${top.phase.name} supported with moderate confidence (FOM ${top.score}).`);
  } else {
    notes.push('No candidate phase achieves definitive match threshold.');
  }

  if (unexplainedPeaks.length > 0) {
    notes.push(`${unexplainedPeaks.length} residual reflection(s) unindexed to primary candidate.`);
  }
  if (missingStrongPeaks.length > 0) {
    notes.push(`Expected strong reflection at ${missingStrongPeaks.map((p) => `${p.twoTheta}° (${p.hkl})`).join(', ')} missing or attenuated.`);
  }

  return {
    candidates: candidateResults,
    conflicts: {
      unexplainedPeaks,
      missingStrongPeaks,
      possibleImpurities,
      broadFeatures,
      notes,
    },
  };
}

export function runXrdPhaseIdentificationAgent(
  input: XrdAgentInput,
  params?: XrdProcessingParams,
): XrdAgentResult {
  const log: Array<{ step: string; timestamp: string; details: string }> = [];

  // Step 1: Input Validation
  log.push({ step: 'validate_xrd_input', timestamp: new Date().toISOString(), details: 'Validating point count and range.' });
  const validation = validate_xrd_input(input);
  if (!validation.ok) {
    return {
      executionMode: 'REAL_SCIENTIFIC_CALCULATION',
      validation,
      preprocessedData: [],
      baselineData: [],
      detectedPeaks: [],
      candidates: [],
      conflicts: {
        unexplainedPeaks: [],
        missingStrongPeaks: [],
        possibleImpurities: [],
        broadFeatures: [],
        notes: validation.errors,
      },
      executionLog: log,
    };
  }

  // Step 2: Preprocessing
  log.push({ step: 'preprocess_xrd', timestamp: new Date().toISOString(), details: 'Applying moving average smoothing and baseline correction.' });
  const { preprocessed, baseline } = preprocess_xrd(input.dataPoints, params);

  // Step 3: Peak Detection
  log.push({ step: 'detect_xrd_peaks', timestamp: new Date().toISOString(), details: 'Extracting peak locations, prominence, and FWHM.' });
  const detectedPeaks = detect_xrd_peaks(preprocessed, params);

  // Step 4: Phase Database Search & Scoring
  log.push({ step: 'search_phase_database', timestamp: new Date().toISOString(), details: `Matching against ${XRD_REFERENCE_SET.id} at ${XRD_REFERENCE_SET.wavelengthAngstrom} Å.` });
  const { candidates, conflicts } = search_and_score_phases(detectedPeaks, params?.matchTolerance ?? XRD_MATCH_TOLERANCE_DEGREES);

  log.push({ step: 'analyze_peak_conflicts', timestamp: new Date().toISOString(), details: 'Evaluating residual peaks, missing reflections, and impurities.' });

  return {
    executionMode: 'REAL_SCIENTIFIC_CALCULATION',
    validation,
    preprocessedData: preprocessed,
    baselineData: baseline,
    detectedPeaks,
    candidates,
    conflicts,
    executionLog: log,
  };
}
