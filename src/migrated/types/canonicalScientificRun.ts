/**
 * SCIA-01: Migrated Canonical Scientific Run Types
 * Preserves the exact contracts of the original DIFARYX Agent Mode architecture.
 */

export type AgentExecutionState =
  | 'IDLE'
  | 'PLANNING'
  | 'INGESTING'
  | 'RUNNING_TOOL'
  | 'EVIDENCE_READY'
  | 'BOUNDING_CLAIMS'
  | 'IDENTIFYING_GAPS'
  | 'DECISION_READY'
  | 'COMPLETED'
  | 'FAILED';

export type SupportedObjectiveType =
  | 'PHASE_IDENTIFICATION'
  | 'UNEXPLAINED_PEAK_INVESTIGATION'
  | 'UNSUPPORTED_OBJECTIVE';

export type ScientificCapabilityStatus =
  | 'VERIFIED'
  | 'BOUNDED'
  | 'VALIDATION_BLOCKED'
  | 'UNAVAILABLE';

export type ClaimLevel = 'preliminary' | 'bounded' | 'validated';

export interface InvestigationPlanStep {
  stepId: string;
  toolName: string;
  requiredCapability: ScientificCapabilityStatus;
  expectedOutput: string;
}

export interface AgentObjective {
  rawObjective: string;
  interpretedType: SupportedObjectiveType;
  primaryTechnique: 'xrd' | 'xps' | 'ftir' | 'raman' | 'multi';
  targetMaterial?: string;
  investigationPlan: InvestigationPlanStep[];
  rejectionReason?: string;
}

export interface ToolExecutionRecord {
  toolExecutionId?: string;
  toolName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  inputSummary?: Record<string, any>;
  outputSummary?: Record<string, any>;
  outputs?: Record<string, any>;
  errorMessage?: string;
}

export interface EvidenceRecord {
  evidenceId: string;
  producingToolExecutionId?: string;
  outputKey?: string;
  technique: 'xrd' | 'xps' | 'ftir' | 'raman';
  evidenceType: 'raw_spectrum' | 'peak_table' | 'candidate_match' | 'conflict_analysis' | 'reference_context' | 'element_envelope';
  data: Record<string, any>;
  qualityMetrics?: Record<string, any>;
  sourceReferenceId?: string;
}

export interface ScientificClaim {
  claimId: string;
  statement: string;
  claimLevel: ClaimLevel;
  supportingEvidenceIds: string[];
  confidenceScore?: number;
}

export interface ValidationGap {
  gapId: string;
  reason: string;
  blockingLevel: 'decision_blocking' | 'claim_limiting' | 'advisory';
}

export interface ContradictionRecord {
  contradictionId: string;
  conflictType: string;
  description: string;
  involvedEvidenceIds: string[];
}

export interface AgentDecision {
  verdict: string;
  justifyingClaimIds: string[];
  justifyingGapIds?: string[];
  isSufficientEvidence: boolean;
}

export interface NextRecommendedAction {
  actionType: string;
  description: string;
  rationale: string;
}

export interface AgentRunProvenance {
  engineVersion: string;
  executionDurationMs: number;
  datasetProvenance: string;
}

export interface CanonicalRunSource {
  projectId: string;
  datasetId: string;
  sourceLabel: string;
  sampleIdentity: string;
  technique: 'XRD' | 'XPS' | 'FTIR' | 'Raman';
  fidelity?: 'FULL_RESOLUTION' | 'COMPACTED';
  xLabel: string;
  yLabel: string;
  dataPoints: Array<{ x: number; y: number }>;
}

export interface AgentRunSession {
  runId: string;
  createdAt: string;
  executionKind?: string;
  sourceDatasetIds?: string[];
  sourceIdentity?: { datasetId: string; projectId: string };
  sourceScientificRunIds: string[];
  objective: AgentObjective;
  executionState: AgentExecutionState;
  toolExecutions: ToolExecutionRecord[];
  evidence: EvidenceRecord[];
  claims: ScientificClaim[];
  contradictions: ContradictionRecord[];
  validationGaps: ValidationGap[];
  decision: AgentDecision;
  nextRecommendedAction: NextRecommendedAction;
  provenance: AgentRunProvenance;
}
