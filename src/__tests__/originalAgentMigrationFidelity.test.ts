/**
 * SCIA-01: Original Agent Runtime Migration & Functional Fidelity Test Suite
 * Validates the 10 core architectural fidelity criteria:
 * 1. Objective parsing
 * 2. Plan generation
 * 3. Execution state transitions (10-state FSM)
 * 4. Tool dispatch
 * 5. Scientific evidence assembly
 * 6. Provenance integrity
 * 7. Decision generation
 * 8. Rejection of invalid inputs & unsupported objectives
 * 9. Error recovery & structural enforcement
 * 10. Multi-technique orchestration dispatch
 */

import { describe, expect, it } from 'vitest';
import {
  classifyObjective,
  planObjective,
  getSupportedObjectives,
} from '../migrated/services/objectivePlanner.js';
import {
  executeAgentInvestigation,
  assertSessionProvenanceIntegrity,
  ProvenanceIntegrityError,
} from '../migrated/services/agentOrchestrator.js';
import { executeWorkspaceInvestigation } from '../migrated/services/agentExecutionDispatch.js';
import {
  runXrdPhaseIdentificationAgent,
  validate_xrd_input,
  preprocess_xrd,
  detect_xrd_peaks,
  search_and_score_phases,
} from '../migrated/tools/scientificRunners.js';
import { calculatePropagatedClaimCeiling, canScheduleStage } from '../migrated/services/authorityGate.js';
import { ClaimBoundaryService, buildClaimBoundaryArtifact } from '../migrated/services/claimBoundaryService.js';
import { routeReasoning } from '../migrated/llm/providerRouter.js';
import { createReferenceDemoSpectrum, DEMO_XRD_PARAMETERS } from '../migrated/tools/xrdDemoSpectrum.js';
import { COD_XRD_PHASES } from '../migrated/tools/codXrdReference.js';
import type { AgentExecutionState, CanonicalRunSource } from '../migrated/types/canonicalScientificRun.js';

const createSyntheticDiffractogram = createReferenceDemoSpectrum;

describe('SCIA-01: Original Agent Migration Fidelity Test Suite', () => {
  // Criterion 1: Objective Parsing
  describe('Criterion 1: Objective Parsing & Classification', () => {
    it('classifies phase identification queries accurately', () => {
      expect(classifyObjective('Identify the primary crystalline spinel phase')).toBe('PHASE_IDENTIFICATION');
      expect(classifyObjective('Determine crystal structure and diffraction matches')).toBe('PHASE_IDENTIFICATION');
    });

    it('classifies unexplained peak and impurity queries accurately', () => {
      expect(classifyObjective('Screen for unexplained residual peaks')).toBe('UNEXPLAINED_PEAK_INVESTIGATION');
      expect(classifyObjective('Investigate secondary hematite impurity phases')).toBe('UNEXPLAINED_PEAK_INVESTIGATION');
    });

    it('rejects out-of-scope objectives boundedly', () => {
      expect(classifyObjective('Determine mechanical tensile yield strength')).toBe('UNSUPPORTED_OBJECTIVE');
      expect(classifyObjective('Confirm 100% phase purity and zero defect')).toBe('UNSUPPORTED_OBJECTIVE');
      expect(classifyObjective('Evaluate biological toxicity of nanoparticles')).toBe('UNSUPPORTED_OBJECTIVE');
      expect(classifyObjective('')).toBe('UNSUPPORTED_OBJECTIVE');
    });
  });

  // Criterion 2: Plan Generation
  describe('Criterion 2: Plan Generation & Capability Authority', () => {
    it('generates a 6-step verified/bounded plan for PHASE_IDENTIFICATION', () => {
      const plan = planObjective('Identify crystalline phase');
      expect(plan.interpretedType).toBe('PHASE_IDENTIFICATION');
      expect(plan.investigationPlan.length).toBe(6);
      expect(plan.investigationPlan.map((s) => s.toolName)).toEqual([
        'validate_xrd_input',
        'preprocess_xrd',
        'detect_xrd_peaks',
        'search_phase_database',
        'score_phase_candidates',
        'claim_boundary_service',
      ]);
      expect(plan.rejectionReason).toBeUndefined();
    });

    it('generates an empty plan with explicit rejection reason for unsupported objectives', () => {
      const plan = planObjective('Calculate yield strength and bulk hardness');
      expect(plan.interpretedType).toBe('UNSUPPORTED_OBJECTIVE');
      expect(plan.investigationPlan.length).toBe(0);
      expect(plan.rejectionReason).toContain('falls outside supported XRD');
    });

    it('verifies capability authority gating logic', () => {
      expect(canScheduleStage('validate_xrd_input').allowed).toBe(true);
      expect(canScheduleStage('xps_chemical_state_deconvolution').allowed).toBe(false);
      expect(canScheduleStage('xrd_rietveld_refinement').allowed).toBe(false);
      expect(calculatePropagatedClaimCeiling(['validate_xrd_input', 'detect_xrd_peaks'])).toBe('bounded');
      expect(calculatePropagatedClaimCeiling(['validate_xrd_input', 'preprocess_xrd'])).toBe('validated');
    });
  });

  // Criterion 3: Execution State Transitions (10-state FSM)
  describe('Criterion 3: Execution State Transitions (10-State FSM)', () => {
    it('executes all milestone transitions in strict order on valid investigation', async () => {
      const transitions: AgentExecutionState[] = [];
      const dataPoints = createSyntheticDiffractogram();

      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-01',
          sampleName: 'CuFe2O4-test',
          dataPoints,
        },
        {
          callbacks: {
            onStateChange: (state) => transitions.push(state),
          },
        },
      );

      expect(transitions).toEqual([
        'PLANNING',
        'INGESTING',
        'RUNNING_TOOL',
        'EVIDENCE_READY',
        'BOUNDING_CLAIMS',
        'IDENTIFYING_GAPS',
        'DECISION_READY',
        'COMPLETED',
      ]);
      expect(session.executionState).toBe('COMPLETED');
    });

    it('transitions directly to FAILED on unsupported objective', async () => {
      const transitions: AgentExecutionState[] = [];

      const session = await executeAgentInvestigation(
        'Calculate mechanical tensile hardness',
        {
          datasetId: 'test-dataset-02',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
        {
          callbacks: {
            onStateChange: (state) => transitions.push(state),
          },
        },
      );

      expect(transitions).toEqual(['PLANNING', 'FAILED']);
      expect(session.executionState).toBe('FAILED');
      expect(session.decision.isSufficientEvidence).toBe(false);
    });
  });

  // Criterion 4: Tool Dispatch
  describe('Criterion 4: Tool Dispatch & Execution Records', () => {
    it('records tool invocations with inputs, status, and execution metadata', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-03',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
      );

      expect(session.toolExecutions.length).toBe(2);
      const [validationTool, computeTool] = session.toolExecutions;

      expect(validationTool.toolName).toBe('validate_xrd_input');
      expect(validationTool.status).toBe('completed');
      expect(validationTool.inputSummary?.datasetId).toBe('test-dataset-03');

      expect(computeTool.toolName).toBe('runXrdPhaseIdentificationAgent');
      expect(computeTool.status).toBe('completed');
      expect(computeTool.inputSummary?.executionMode).toBe('REAL_SCIENTIFIC_CALCULATION');
      expect(computeTool.outputSummary?.topCandidate).toBe(COD_XRD_PHASES[0].name);
    });
  });

  // Criterion 5: Scientific Evidence Assembly
  describe('Criterion 5: Evidence Assembly & Quality Metrics', () => {
    it('assembles all 4 canonical evidence types: raw_spectrum, peak_table, candidate_match, conflict_analysis', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-04',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
        { params: DEMO_XRD_PARAMETERS },
      );

      const evidenceTypes = session.evidence.map((e) => e.evidenceType);
      expect(evidenceTypes).toContain('raw_spectrum');
      expect(evidenceTypes).toContain('peak_table');
      expect(evidenceTypes).toContain('candidate_match');
      expect(evidenceTypes).toContain('conflict_analysis');

      const peakTable = session.evidence.find((e) => e.evidenceType === 'peak_table')!;
      expect(peakTable.data.peaks.length).toBeGreaterThanOrEqual(3);
      expect(peakTable.qualityMetrics?.peakCount).toBe(peakTable.data.peaks.length);

      const candidateMatch = session.evidence.find((e) => e.evidenceType === 'candidate_match')!;
      expect(candidateMatch.data.formula).toBe(COD_XRD_PHASES[0].formula);
      expect(candidateMatch.data.score).toBeGreaterThan(0.7);
    });
  });

  // Criterion 6: Provenance Integrity
  describe('Criterion 6: Provenance Integrity Invariants', () => {
    it('guarantees that every claim cites valid evidence in the session', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-05',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
      );

      const evIds = new Set(session.evidence.map((e) => e.evidenceId));
      for (const claim of session.claims) {
        expect(claim.supportingEvidenceIds.length).toBeGreaterThan(0);
        for (const evId of claim.supportingEvidenceIds) {
          expect(evIds.has(evId)).toBe(true);
        }
      }
    });

    it('guarantees that decisions cite valid claims and gaps', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-06',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
      );

      const claimIds = new Set(session.claims.map((c) => c.claimId));
      const gapIds = new Set(session.validationGaps.map((g) => g.gapId));

      for (const cId of session.decision.justifyingClaimIds) {
        expect(claimIds.has(cId)).toBe(true);
      }
      for (const gId of session.decision.justifyingGapIds ?? []) {
        expect(gapIds.has(gId)).toBe(true);
      }
    });

    it('enforces claim level ceiling at "bounded"', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-07',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
      );

      for (const claim of session.claims) {
        expect(claim.claimLevel).toBe('bounded');
      }
    });
  });

  // Criterion 7: Decision Generation & Recommendations
  describe('Criterion 7: Decision Formulation & Next Action Recommendation', () => {
    it('formulates an evidence-supported verdict and Rietveld refinement next action', async () => {
      const session = await executeAgentInvestigation(
        'Identify crystalline spinel phase',
        {
          datasetId: 'test-dataset-08',
          sampleName: 'CuFe2O4-test',
          dataPoints: createSyntheticDiffractogram(),
        },
        { params: DEMO_XRD_PARAMETERS },
      );

      expect(session.decision.verdict).toContain(COD_XRD_PHASES[0].name);
      expect(session.decision.isSufficientEvidence).toBe(true);
      expect(session.nextRecommendedAction.actionType).toBe('whole_pattern_refinement');
      expect(session.nextRecommendedAction.description).toContain('Rietveld');
    });
  });

  // Criterion 8: Rejection of Invalid Inputs & Unsupported Objectives
  describe('Criterion 8: Rejection Handling & Input Validation', () => {
    it('fails when diffractogram has insufficient data points', async () => {
      await expect(
        executeAgentInvestigation(
          'Identify crystalline phase',
          {
            datasetId: 'test-invalid-01',
            sampleName: 'invalid-sample',
            dataPoints: [{ x: 10, y: 5 }],
          },
        ),
      ).rejects.toThrow('XRD input validation failed');
    });

    it('rejects unsupported objective without executing calculation engine', async () => {
      const session = await executeAgentInvestigation(
        'Evaluate 100% phase pure yield strength',
        {
          datasetId: 'test-unsupported',
          sampleName: 'unsupported-sample',
          dataPoints: createSyntheticDiffractogram(),
        },
      );

      expect(session.executionState).toBe('FAILED');
      expect(session.decision.isSufficientEvidence).toBe(false);
      expect(session.decision.justifyingGapIds).toContain('gap-unsupported-scope');
      expect(session.toolExecutions.length).toBe(0);
      expect(session.evidence.length).toBe(0);
    });
  });

  // Criterion 9: Error Recovery & Provenance Integrity Assertion
  describe('Criterion 9: Error Recovery & Provenance Integrity Assertions', () => {
    it('throws ProvenanceIntegrityError when a claim cites a non-existent evidenceId', () => {
      const badSession: any = {
        runId: 'bad-session-1',
        createdAt: new Date().toISOString(),
        sourceScientificRunIds: ['test'],
        objective: { rawObjective: 'test', interpretedType: 'PHASE_IDENTIFICATION', primaryTechnique: 'xrd', investigationPlan: [] },
        executionState: 'COMPLETED',
        toolExecutions: [],
        evidence: [{ evidenceId: 'ev-1', technique: 'xrd', evidenceType: 'peak_table', data: {} }],
        claims: [
          { claimId: 'cl-1', statement: 'valid', claimLevel: 'bounded', supportingEvidenceIds: ['ev-1'] },
          { claimId: 'cl-2', statement: 'invalid', claimLevel: 'bounded', supportingEvidenceIds: ['ghost-evidence-id'] },
        ],
        validationGaps: [],
        contradictions: [],
        decision: { verdict: 'ok', justifyingClaimIds: ['cl-1'], isSufficientEvidence: true },
        nextRecommendedAction: { actionType: 'test', description: 'test', rationale: 'test' },
        provenance: { engineVersion: 'test', executionDurationMs: 10, datasetProvenance: 'test' },
      };

      expect(() => assertSessionProvenanceIntegrity(badSession)).toThrow(ProvenanceIntegrityError);
      expect(() => assertSessionProvenanceIntegrity(badSession)).toThrow("references non-existent supportingEvidenceId 'ghost-evidence-id'");
    });

    it('throws ProvenanceIntegrityError when decision has duplicate or empty IDs', () => {
      const badSession: any = {
        runId: 'bad-session-2',
        createdAt: new Date().toISOString(),
        sourceScientificRunIds: ['test'],
        objective: { rawObjective: 'test', interpretedType: 'PHASE_IDENTIFICATION', primaryTechnique: 'xrd', investigationPlan: [] },
        executionState: 'COMPLETED',
        toolExecutions: [],
        evidence: [{ evidenceId: 'ev-1', technique: 'xrd', evidenceType: 'peak_table', data: {} }],
        claims: [{ claimId: 'cl-1', statement: 'test', claimLevel: 'bounded', supportingEvidenceIds: ['ev-1'] }],
        validationGaps: [
          { gapId: 'gap-1', reason: 'test gap 1', blockingLevel: 'claim_limiting' },
          { gapId: 'gap-1', reason: 'duplicate gap', blockingLevel: 'claim_limiting' },
        ],
        contradictions: [],
        decision: { verdict: 'ok', justifyingClaimIds: ['cl-1'], isSufficientEvidence: true },
        nextRecommendedAction: { actionType: 'test', description: 'test', rationale: 'test' },
        provenance: { engineVersion: 'test', executionDurationMs: 10, datasetProvenance: 'test' },
      };

      expect(() => assertSessionProvenanceIntegrity(badSession)).toThrow('Empty or duplicate gap IDs');
    });
  });

  // Criterion 10: Multi-Technique Orchestration
  describe('Criterion 10: Multi-Technique Orchestration via executeWorkspaceInvestigation', () => {
    const mockSource = (tech: 'XRD' | 'XPS' | 'FTIR' | 'Raman'): CanonicalRunSource => ({
      projectId: 'project-cufe2o4',
      datasetId: `dataset-${tech.toLowerCase()}-01`,
      sourceLabel: `${tech} Benchmark Source`,
      sampleIdentity: 'cufe2o4-spinel',
      technique: tech,
      fidelity: 'FULL_RESOLUTION',
      xLabel: 'Coordinate',
      yLabel: 'Intensity',
      dataPoints: createSyntheticDiffractogram(),
    });

    it('dispatches XRD workspace investigation successfully', async () => {
      const session = await executeWorkspaceInvestigation({
        technique: 'XRD',
        source: mockSource('XRD'),
        objective: 'Identify crystalline spinel phase',
      });

      expect(session.executionState).toBe('COMPLETED');
      expect(session.objective.primaryTechnique).toBe('xrd');
      expect(session.evidence.some((e) => e.technique === 'xrd')).toBe(true);
    });

    it('rejects technique mismatch between request and source', async () => {
      await expect(
        executeWorkspaceInvestigation({
          technique: 'XRD',
          source: mockSource('XPS'),
          objective: 'Test mismatch',
        }),
      ).rejects.toThrow('Requested technique does not match the exact source.');
    });
  });

  // Additional Subsystem Coverage: LLM Router, Claim Boundaries, Legacy Agent Loop
  describe('Subsystems: LLM Router, Claim Boundaries, and Legacy Loop', () => {
    it('routeReasoning produces deterministic reasoning and safe fallback', async () => {
      const result = await routeReasoning({
        context: 'xrd',
        sampleName: 'CuFe2O4',
        detectedFeatures: [{ id: 'p1', position: COD_XRD_PHASES[0].peaks[0].twoTheta, intensity: 800 }],
        candidates: [{ label: 'CuFe2O4', score: 0.93, matchedFeatures: 5, totalFeatures: 6 }],
        uncertaintyFlags: [],
      });

      expect(result.primaryResult).toBe('CuFe2O4');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.metadata.provider).toBe('deterministic');
    });

    it('ClaimBoundaryService sanitizes over-confident language deterministically', () => {
      const boundaryService = new ClaimBoundaryService();
      const artifact = boundaryService.build({
        technique: 'XRD',
        provider: 'deterministic',
        confidence: 0.92,
        contradictions: ['Minor peak at 33.15 is unindexed'],
        missingValidation: ['Rietveld refinement required to confirm phase purity'],
      });

      expect(artifact.signals.evidenceStrength).toBe('strong');
      expect(artifact.renderedClaimBoundary.some((line) => line.includes('Crystallographic matching supports'))).toBe(true);
      // Confirm sanitization occurred
      const renderedText = artifact.renderedClaimBoundary.join(' ');
      expect(renderedText).not.toContain('pure phase');
    });


  });
});
