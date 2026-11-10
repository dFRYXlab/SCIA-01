/**
 * SCIA-01: Migrated Multi-Technique Execution Dispatcher.
 * Retains exact-source validation and dispatches the cleared XRD capability.
 */

import { executeAgentInvestigation, type OrchestrationCallbacks } from './agentOrchestrator.js';
import type { CanonicalRunSource, AgentRunSession } from '../types/canonicalScientificRun.js';
import type { XrdProcessingParams } from '../tools/scientificRunners.js';

export type WorkspaceInvestigationRequest =
  | { technique: 'XRD'; source: CanonicalRunSource; objective: string; params?: XrdProcessingParams; sampleName?: string }
  | { technique: 'XPS'; source: CanonicalRunSource; objective: string; params?: any }
  | { technique: 'FTIR'; source: CanonicalRunSource; objective: string; params?: any }
  | { technique: 'Raman'; source: CanonicalRunSource; objective: string; params?: any };

export async function executeWorkspaceInvestigation(
  request: WorkspaceInvestigationRequest,
  callbacks?: OrchestrationCallbacks,
): Promise<AgentRunSession> {
  if (request.source.technique.toUpperCase() !== request.technique.toUpperCase()) {
    throw new Error('Requested technique does not match the exact source.');
  }

  if (request.technique !== 'XRD') {
    throw new Error(`${request.technique} is unavailable in this publication candidate.`);
  }

  return executeAgentInvestigation(
    request.objective,
    {
      datasetId: request.source.datasetId,
      sampleName: request.sampleName ?? request.source.sampleIdentity,
      sourceLabel: request.source.sourceLabel,
      dataPoints: request.source.dataPoints.map((p: { x: number; y: number }) => ({ ...p })),
    },
    {
      params: request.params,
      callbacks,
      datasetProvenance: `Exact source: ${request.source.datasetId} · ${request.source.sourceLabel}`,
    },
  );
}
