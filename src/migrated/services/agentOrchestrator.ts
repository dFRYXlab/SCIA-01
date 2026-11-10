/**
 * SCIA-01: Migrated Agent Orchestrator.
 * Central coordinator implementing the original 10-state finite state machine (FSM),
 * milestone-driven execution, authority propagation lattice, and structural provenance integrity.
 */

import {
  runXrdPhaseIdentificationAgent,
  XRD_MATCH_TOLERANCE_DEGREES,
  type XrdProcessingParams,
  type XrdAgentInput,
  type XrdDetectedPeak,
} from '../tools/scientificRunners.js';
import { XRD_REFERENCE_SET } from '../tools/codXrdReference.js';
import { ClaimBoundaryService } from './claimBoundaryService.js';
import { planObjective } from './objectivePlanner.js';
import { calculatePropagatedClaimCeiling } from './authorityGate.js';
import { assertSessionProvenanceIntegrity, ProvenanceIntegrityError } from './provenanceIntegrity.js';
import type {
  AgentDecision,
  AgentExecutionState,
  AgentRunProvenance,
  AgentRunSession,
  EvidenceRecord,
  InvestigationPlanStep,
  NextRecommendedAction,
  ScientificClaim,
  ToolExecutionRecord,
  ValidationGap,
} from '../types/canonicalScientificRun.js';

export interface OrchestrationCallbacks {
  onStateChange?: (state: AgentExecutionState, detail?: string) => void;
  onToolComplete?: (toolRecord: ToolExecutionRecord) => void;
}

export { ProvenanceIntegrityError, assertSessionProvenanceIntegrity };

const claimBoundaryService = new ClaimBoundaryService();

/**
 * Executes a bounded scientific investigation in DIFARYX Agent Mode architecture.
 */
export async function executeAgentInvestigation(
  rawObjective: string,
  input: XrdAgentInput,
  options?: {
    params?: XrdProcessingParams;
    callbacks?: OrchestrationCallbacks;
    datasetProvenance?: string;
  },
): Promise<AgentRunSession> {
  const startTime = performance.now();
  const runId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  const notify = options?.callbacks?.onStateChange;

  notify?.('PLANNING', 'Interpreting research objective...');

  // Step 1: Objective Interpretation
  const objective = planObjective(rawObjective);
  const toolExecutions: ToolExecutionRecord[] = [];

  // Step 2: Handle Unsupported Objectives Boundedly
  if (objective.interpretedType === 'UNSUPPORTED_OBJECTIVE') {
    notify?.('FAILED', 'Objective exceeds supported XRD scope.');

    const decision: AgentDecision = {
      verdict: 'Investigation rejected: The research objective falls outside supported XRD capabilities.',
      justifyingClaimIds: [],
      justifyingGapIds: ['gap-unsupported-scope'],
      isSufficientEvidence: false,
    };

    const gaps: ValidationGap[] = [
      {
        gapId: 'gap-unsupported-scope',
        reason:
          objective.rejectionReason ??
          'Submitted objective exceeds supported XRD evidence-grounded capabilities.',
        blockingLevel: 'decision_blocking',
      },
    ];

    const nextAction: NextRecommendedAction = {
      actionType: 'refine_objective',
      description: 'Select either Primary Phase Identification or Unexplained Peak Screening.',
      rationale: 'Agent Mode supports crystallographic candidate matching and residual peak detection.',
    };

    const provenance: AgentRunProvenance = {
      engineVersion: '2026.11-scia01',
      executionDurationMs: Math.round(performance.now() - startTime),
      datasetProvenance: options?.datasetProvenance ?? input.sourceLabel ?? `Caller-supplied XRD points: ${input.datasetId}`,
    };

    const failedSession: AgentRunSession = {
      runId,
      createdAt,
      sourceScientificRunIds: [input.datasetId],
      objective,
      executionState: 'FAILED',
      toolExecutions,
      evidence: [],
      claims: [],
      contradictions: [],
      validationGaps: gaps,
      decision,
      nextRecommendedAction: nextAction,
      provenance,
    };

    assertSessionProvenanceIntegrity(failedSession);
    return failedSession;
  }

  // Step 3: Ingestion & Input Verification
  notify?.('INGESTING', 'Validating diffraction data completeness...');
  const ingestStart = new Date().toISOString();

  const inputValidationTool: ToolExecutionRecord = {
    toolName: 'validate_xrd_input',
    status: 'running',
    startedAt: ingestStart,
    inputSummary: { datasetId: input.datasetId, pointCount: input.dataPoints.length },
  };
  toolExecutions.push(inputValidationTool);

  // Step 4: Real Algorithmic Execution
  notify?.('RUNNING_TOOL', 'Executing XRD preprocessing and candidate scoring...');
  const computeStart = new Date().toISOString();
  const parameterOverrides = structuredClone(options?.params ?? {});

  let agentResult: ReturnType<typeof runXrdPhaseIdentificationAgent>;
  try {
    agentResult = runXrdPhaseIdentificationAgent(input, options?.params);
    inputValidationTool.status = agentResult.validation.ok ? 'completed' : 'failed';
    inputValidationTool.completedAt = new Date().toISOString();
    inputValidationTool.outputSummary = {
      valid: agentResult.validation.ok,
      errors: agentResult.validation.errors,
      warnings: agentResult.validation.warnings,
    };
    if (!agentResult.validation.ok) {
      throw new Error(`XRD input validation failed: ${agentResult.validation.errors.join(' ')}`);
    }
  } catch (err: any) {
    inputValidationTool.status = 'failed';
    inputValidationTool.completedAt = new Date().toISOString();
    notify?.('FAILED', `XRD engine failed: ${err?.message || 'Unknown error'}`);

    toolExecutions.push({
      toolName: 'runXrdPhaseIdentificationAgent',
      status: 'failed',
      startedAt: computeStart,
      completedAt: new Date().toISOString(),
      errorMessage: err?.message || 'Execution failed',
    });

    throw err;
  }

  toolExecutions.push({
    toolName: 'runXrdPhaseIdentificationAgent',
    status: 'completed',
    startedAt: computeStart,
    completedAt: new Date().toISOString(),
    inputSummary: {
      datasetId: input.datasetId,
      parameterOverrides,
      executionMode: agentResult.executionMode,
    },
    outputSummary: {
      detectedPeaks: agentResult.detectedPeaks.length,
      topCandidate: agentResult.candidates[0]?.phase.name ?? 'None',
      score: agentResult.candidates[0]?.score ?? null,
      recordedOperationSummaries: agentResult.executionLog,
    },
  });

  // Step 5: Evidence Assembly
  notify?.('EVIDENCE_READY', 'Assembling recorded evidence...');
  const evidence: EvidenceRecord[] = [];

  const rawEvId = `ev-spec-${runId}`;
  evidence.push({
    evidenceId: rawEvId,
    technique: 'xrd',
    evidenceType: 'raw_spectrum',
    data: {
      datasetId: input.datasetId,
      sampleName: input.sampleName,
      pointCount: agentResult.preprocessedData.length,
      baselinePoints: agentResult.baselineData.length,
    },
    qualityMetrics: {
      pointCount: agentResult.preprocessedData.length,
    },
  });

  const peaksEvId = `ev-peaks-${runId}`;
  evidence.push({
    evidenceId: peaksEvId,
    technique: 'xrd',
    evidenceType: 'peak_table',
    data: {
      peaks: agentResult.detectedPeaks.map((p: XrdDetectedPeak) => ({
        id: p.id,
        position: p.position,
        intensity: p.intensity,
        fwhm: p.fwhm,
        classification: p.classification,
      })),
      sharpPeakCount: agentResult.detectedPeaks.filter((p: XrdDetectedPeak) => p.classification === 'sharp').length,
      broadPeakCount: agentResult.detectedPeaks.filter((p: XrdDetectedPeak) => p.classification === 'broad').length,
    },
    qualityMetrics: {
      peakCount: agentResult.detectedPeaks.length,
    },
  });

  const matchEvId = `ev-matches-${runId}`;
  const topCandidate = agentResult.candidates[0] ?? null;
  if (topCandidate) {
    evidence.push({
      evidenceId: matchEvId,
      technique: 'xrd',
      evidenceType: 'candidate_match',
      data: {
        phaseName: topCandidate.phase.name,
        formula: topCandidate.phase.formula,
        crystalSystem: topCandidate.phase.crystalSystem,
        spaceGroup: topCandidate.phase.spaceGroup,
        score: topCandidate.score,
        matchedReflectionCount: topCandidate.matchedReflectionCount,
        totalReferencePeaks: topCandidate.phase.peaks.length,
        referenceSet: XRD_REFERENCE_SET,
        referenceSource: topCandidate.phase.source,
      },
      sourceReferenceId: `COD:${topCandidate.phase.source.codId}`,
    });
  }

  const conflictEvId = `ev-conflicts-${runId}`;
  evidence.push({
    evidenceId: conflictEvId,
    technique: 'xrd',
    evidenceType: 'conflict_analysis',
    data: {
      unexplainedPeaks: agentResult.conflicts.unexplainedPeaks,
      missingStrongPeaks: agentResult.conflicts.missingStrongPeaks,
      possibleImpurities: agentResult.conflicts.possibleImpurities,
      broadFeatures: agentResult.conflicts.broadFeatures,
    },
  });

  // Step 6: Formulate Bounded Claims & Authority Propagation
  notify?.('BOUNDING_CLAIMS', 'Applying authority propagation and claim boundaries...');

  const requiredTools = objective.investigationPlan.map((s: InvestigationPlanStep) => s.toolName);
  const claimCeiling = calculatePropagatedClaimCeiling(requiredTools);

  const claims: ScientificClaim[] = [];

  if (objective.interpretedType === 'PHASE_IDENTIFICATION') {
    if (topCandidate && topCandidate.score >= 0.65) {
      claims.push({
        claimId: `claim-phase-${runId}`,
        statement: `Evidence supports ${topCandidate.phase.name} (${topCandidate.phase.formula}) as the leading crystalline phase candidate with ${topCandidate.matchedReflectionCount} matched reflections.`,
        claimLevel: claimCeiling,
        supportingEvidenceIds: [peaksEvId, matchEvId],
        confidenceScore: topCandidate.score,
      });
    } else {
      claims.push({
        claimId: `claim-no-phase-${runId}`,
        statement: topCandidate
          ? `The best-scoring reference candidate is ${topCandidate.phase.name} (${topCandidate.phase.formula}), but its score is below the 0.65 decision threshold; no phase is assigned.`
          : 'Detected reflections do not match reference database patterns above confidence thresholds.',
        claimLevel: claimCeiling,
        supportingEvidenceIds: topCandidate ? [peaksEvId, matchEvId] : [peaksEvId],
        confidenceScore: topCandidate?.score,
      });
    }
  } else if (objective.interpretedType === 'UNEXPLAINED_PEAK_INVESTIGATION') {
    const impurities = agentResult.conflicts.possibleImpurities;
    const unexplained = agentResult.conflicts.unexplainedPeaks;

    if (impurities.length > 0) {
      const topImpurity = impurities[0];
      claims.push({
        claimId: `claim-impurity-${runId}`,
        statement: `Residual reflections are consistent with possible secondary phase ${topImpurity.phase.name} (${topImpurity.reason}).`,
        claimLevel: claimCeiling,
        supportingEvidenceIds: [peaksEvId, conflictEvId],
        confidenceScore: topImpurity.score,
      });
    } else if (unexplained.length > 0) {
      claims.push({
        claimId: `claim-residual-${runId}`,
        statement: `${unexplained.length} unexplained residual reflection(s) detected; candidate impurity unassigned.`,
        claimLevel: claimCeiling,
        supportingEvidenceIds: [peaksEvId, conflictEvId],
      });
    } else {
      claims.push({
        claimId: `claim-clean-${runId}`,
        statement: 'No unexplained residual peaks with intensity >= 12 detected beyond the primary phase.',
        claimLevel: claimCeiling,
        supportingEvidenceIds: [peaksEvId, conflictEvId],
      });
    }
  }

  // Step 7: Identify Validation Gaps
  notify?.('IDENTIFYING_GAPS', 'Identifying crystallographic validation gaps...');
  const gaps: ValidationGap[] = [];

  gaps.push({
    gapId: 'gap-rietveld-missing',
    reason:
      'Phase purity cannot be independently confirmed without quantitative whole-pattern profile fitting (Rietveld refinement missing).',
    blockingLevel: 'claim_limiting',
  });

  if (agentResult.conflicts.broadFeatures.length > 0) {
    gaps.push({
      gapId: 'gap-amorphous-broad',
      reason:
        'Broad diffuse scattering is present; peak detection cannot isolate overlapping reflections in broad regions.',
      blockingLevel: 'claim_limiting',
    });
  }

  if (agentResult.conflicts.missingStrongPeaks.length > 0) {
    gaps.push({
      gapId: 'gap-missing-ref-peaks',
      reason: 'Expected strong reference reflection(s) are missing or obscured in the observed trace.',
      blockingLevel: 'claim_limiting',
    });
  }

  if (objective.interpretedType === 'UNEXPLAINED_PEAK_INVESTIGATION') {
    gaps.push({
      gapId: 'gap-purity-absence',
      reason:
        'Absence of detected secondary reflections does not establish absolute phase purity (minor phases below detection limits require specialized acquisition).',
      blockingLevel: 'advisory',
    });
  }

  // Invoke ClaimBoundaryService
  claimBoundaryService.build({
    technique: 'xrd',
    provider: 'deterministic',
    confidence: topCandidate?.score ?? 0.5,
    contradictions: agentResult.conflicts.notes,
    missingValidation: gaps.map((g: ValidationGap) => g.reason),
  });

  // Step 8: Formulate Defensible Decision
  notify?.('DECISION_READY', 'Synthesizing defensible scientific decision...');

  let verdict = '';
  if (objective.interpretedType === 'PHASE_IDENTIFICATION') {
    if (topCandidate && topCandidate.score >= 0.85) {
      verdict = `${topCandidate.phase.name} (${topCandidate.phase.crystalSystem}) is consistent with detected diffraction peaks within ±${options?.params?.matchTolerance ?? XRD_MATCH_TOLERANCE_DEGREES}° 2θ.`;
    } else if (topCandidate && topCandidate.score >= 0.65) {
      verdict = `${topCandidate.phase.name} (${topCandidate.phase.crystalSystem}) is supported as the leading candidate, but ambiguity or residual features reduce confidence.`;
    } else {
      verdict = 'No confident crystalline phase assignment: detected reflections do not meet candidate acceptance thresholds.';
    }
  } else {
    if (agentResult.conflicts.possibleImpurities.length > 0) {
      verdict = `Residual reflections are consistent with secondary phase ${agentResult.conflicts.possibleImpurities[0].phase.name}. Quantitative purity is not supported.`;
    } else if (agentResult.conflicts.unexplainedPeaks.length > 0) {
      verdict = 'Unassigned residual reflections observed. Secondary candidate phase unassigned.';
    } else {
      verdict = 'No unexplained residual reflections detected above normalized threshold (I >= 12). Absence of secondary peaks does not establish absolute phase purity.';
    }
  }

  const decision: AgentDecision = {
    verdict,
    justifyingClaimIds: claims.map((c: ScientificClaim) => c.claimId),
    justifyingGapIds: gaps.map((g: ValidationGap) => g.gapId),
    isSufficientEvidence:
      agentResult.validation.ok &&
      agentResult.detectedPeaks.length >= 3 &&
      (objective.interpretedType !== 'PHASE_IDENTIFICATION' ||
        (topCandidate !== null && topCandidate.score >= 0.65 && topCandidate.matchedReflectionCount >= 3)),
  };

  // Step 9: Next Action Recommendation
  const nextAction: NextRecommendedAction = {
    actionType:
      objective.interpretedType === 'UNEXPLAINED_PEAK_INVESTIGATION'
        ? 'surface_chemistry_validation'
        : 'whole_pattern_refinement',
    description:
      objective.interpretedType === 'UNEXPLAINED_PEAK_INVESTIGATION'
        ? 'Perform complementary surface analysis (XPS) or high-count slow-scan XRD to verify secondary phase distribution.'
        : 'Run whole-pattern Rietveld refinement with an approved reference pattern to determine lattice parameters and phase fraction.',
    rationale:
      'Powder XRD peak matching provides position-based candidate assignment; quantitative validation requires external structural refinement.',
  };

  const provenance: AgentRunProvenance = {
    engineVersion: '2026.11-scia01',
    executionDurationMs: Math.round(performance.now() - startTime),
    datasetProvenance: options?.datasetProvenance ?? input.sourceLabel ?? `Caller-supplied XRD points: ${input.datasetId}`,
  };

  const completedSession: AgentRunSession = {
    runId,
    createdAt,
    sourceScientificRunIds: [input.datasetId],
    objective,
    executionState: 'COMPLETED',
    toolExecutions,
    evidence,
    claims,
    contradictions: agentResult.conflicts.notes.map((note: string, i: number) => ({
      contradictionId: `contra-${i}`,
      conflictType: 'peak_conflict',
      description: note,
      involvedEvidenceIds: [peaksEvId, conflictEvId],
    })),
    validationGaps: gaps,
    decision,
    nextRecommendedAction: nextAction,
    provenance,
  };

  try {
    assertSessionProvenanceIntegrity(completedSession);
    notify?.('COMPLETED', 'Investigation completed.');
    return completedSession;
  } catch (err: any) {
    notify?.('FAILED', `Provenance integrity check failed: ${err?.message || 'Structural violation'}`);
    throw err;
  }
}
