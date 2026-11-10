/**
 * SCIA-01: Standalone Scientific Characterization Intelligence Agent
 * Domain Types and Contracts
 */

export type TechniqueName = 'XRD' | 'XPS' | 'FTIR' | 'Raman' | 'Multi-Technique';

export type AgentExecutionMode = 'deterministic' | 'mock' | 'vertex-gemini' | 'gemma';

export interface AgentConfig {
  mode: AgentExecutionMode;
  geminiApiKey?: string;
  vertexProjectId?: string;
  vertexLocation?: string;
  geminiModel?: string;
  gemmaEndpoint?: string;
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export interface ScientificInvestigationRequest {
  investigationId?: string;
  sampleId: string;
  sampleName?: string;
  technique: TechniqueName;
  inputData?: {
    x?: number[];
    y?: number[];
    dataPoints?: Array<{ x: number; y: number }>;
    metadata?: Record<string, any>;
  };
  parameters?: Record<string, any>;
}

export interface AgentStepRecord {
  id: string;
  label: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startedAt?: string;
  completedAt?: string;
  error?: string;
  outputSummary?: string;
}

export interface CrystallographicMetadata {
  phase: string;
  crystalSystem: string;
  spaceGroup: string;
  latticeParameter: string;
  jcpdsCard?: string;
  codId?: string;
}

export interface ScientificEvidenceNode {
  id: string;
  technique: TechniqueName;
  feature: string;
  interpretation: string;
  confidence: number;
  crystallography?: CrystallographicMetadata;
  chemicalStates?: Array<{ element: string; state: string; bindingEnergy?: number }>;
  vibrationalBands?: Array<{ wavenumber: number; assignment: string }>;
  caveats: string[];
  provenance: {
    sampleId: string;
    generatedAt: string;
    source: 'deterministic' | 'tool_execution' | 'model_inference';
  };
}

export interface AgentDecisionResult {
  investigationId: string;
  sampleId: string;
  technique: TechniqueName;
  decision: string;
  confidence: number;
  primaryPhase?: string;
  corroborationTier: 'STRONG' | 'COMPLEMENTARY' | 'SINGLE_SOURCE' | 'CONTESTED';
  caveats: string[];
  evidence: ScientificEvidenceNode[];
  plan: AgentStepRecord[];
  metadata: {
    executionTimeMs: number;
    mode: AgentExecutionMode;
    timestamp: string;
    version: string;
  };
}
