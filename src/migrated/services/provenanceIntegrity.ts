/**
 * SCIA-01: Migrated Provenance Integrity Service.
 * Enforces strict scientific provenance across an AgentRunSession:
 * 1. Every ScientificClaim has >= 1 supportingEvidenceId
 * 2. Every supportingEvidenceId resolves to an EvidenceRecord in the same session
 * 3. Every decision justifyingClaimId resolves to an existing claim
 * 4. Every decision justifyingGapId resolves to an existing ValidationGap
 * 5. Decision has at least one recorded claim or validation-gap basis
 * 6. Evidence, claim, and gap IDs are non-empty and unique
 * 7. Contradictions reference valid evidence in the session
 */

import type {
  AgentRunSession,
  ToolExecutionRecord,
  EvidenceRecord,
  ScientificClaim,
  ValidationGap,
} from '../types/canonicalScientificRun.js';

export class ProvenanceIntegrityError extends Error {
  constructor(message: string) {
    super(`[ProvenanceIntegrityError] ${message}`);
    this.name = 'ProvenanceIntegrityError';
  }
}

export function assertSessionProvenanceIntegrity(session: AgentRunSession): void {
  // Technique-specific checks for XPS Survey
  if (session.executionKind === 'xps_survey') {
    const toolIds = session.toolExecutions.map((t: ToolExecutionRecord) => t.toolExecutionId);
    if (
      toolIds.some((id: string | undefined) => !id?.startsWith(`${session.runId}:tool:`)) ||
      new Set(toolIds).size !== toolIds.length
    ) {
      throw new ProvenanceIntegrityError('Missing, cross-session or duplicate XPS invocation IDs.');
    }
    if (!session.sourceIdentity || !session.sourceDatasetIds?.includes(session.sourceIdentity.datasetId)) {
      throw new ProvenanceIntegrityError('Missing exact XPS dataset identity.');
    }
    for (const evidence of session.evidence) {
      const producer = session.toolExecutions.find(
        (t: ToolExecutionRecord) => t.toolExecutionId === evidence.producingToolExecutionId,
      );
      if (
        !producer ||
        producer.status !== 'completed' ||
        !evidence.outputKey ||
        !producer.outputs ||
        !Object.prototype.hasOwnProperty.call(producer.outputs, evidence.outputKey) ||
        producer.outputs[evidence.outputKey] === null ||
        producer.outputs[evidence.outputKey] === undefined
      ) {
        throw new ProvenanceIntegrityError(
          `Evidence '${evidence.evidenceId}' has no completed producing tool output.`,
        );
      }
    }
    if (session.claims.some((c: ScientificClaim) => c.claimLevel === 'validated' || c.confidenceScore !== undefined)) {
      throw new ProvenanceIntegrityError(
        'Survey screening cannot produce validated claims or invented confidence.',
      );
    }
  }

  // Technique-specific checks for FTIR
  if (session.executionKind === 'ftir_bands') {
    const ids = session.toolExecutions.map((t: ToolExecutionRecord) => t.toolExecutionId);
    if (
      ids.some((id: string | undefined) => !id?.startsWith(`${session.runId}:tool:`)) ||
      new Set(ids).size !== ids.length
    ) {
      throw new ProvenanceIntegrityError('Missing, duplicate or cross-session invocation ID.');
    }
    if (session.claims.some((c: ScientificClaim) => c.claimLevel === 'validated' || c.confidenceScore !== undefined)) {
      throw new ProvenanceIntegrityError(
        'Screening cannot create validated claims or confidence.',
      );
    }
  }

  // Technique-specific checks for Raman
  if (session.executionKind === 'raman_peaks') {
    const ids = session.toolExecutions.map((t: ToolExecutionRecord) => t.toolExecutionId);
    if (
      ids.some((id: string | undefined) => !id?.startsWith(`${session.runId}:tool:`)) ||
      new Set(ids).size !== ids.length
    ) {
      throw new ProvenanceIntegrityError('Missing, duplicate or cross-session invocation ID.');
    }
    if (session.claims.some((c: ScientificClaim) => c.claimLevel === 'validated' || c.confidenceScore !== undefined)) {
      throw new ProvenanceIntegrityError(
        'Raman screening cannot create validated claims or confidence.',
      );
    }
  }

  // Uniqueness and non-empty checks for IDs
  const evidenceIdList: string[] = session.evidence.map((e: EvidenceRecord) => e.evidenceId);
  const claimIdList: string[] = session.claims.map((c: ScientificClaim) => c.claimId);
  const gapIdList: string[] = session.validationGaps.map((g: ValidationGap) => g.gapId);

  const lists: Array<[string, string[]]> = [
    ['evidence', evidenceIdList],
    ['claim', claimIdList],
    ['gap', gapIdList],
  ];

  for (const [label, ids] of lists) {
    if (ids.some((id: string) => !id?.trim()) || new Set(ids).size !== ids.length) {
      throw new ProvenanceIntegrityError(`Empty or duplicate ${label} IDs.`);
    }
  }

  const evidenceIds = new Set(session.evidence.map((e: EvidenceRecord) => e.evidenceId));
  const claimIds = new Set(session.claims.map((c: ScientificClaim) => c.claimId));
  const gapIds = new Set(session.validationGaps.map((g: ValidationGap) => g.gapId));

  // Contradictions referencing evidence
  for (const contradiction of session.contradictions ?? []) {
    for (const id of contradiction.involvedEvidenceIds ?? []) {
      if (!evidenceIds.has(id)) {
        throw new ProvenanceIntegrityError(
          `Contradiction '${contradiction.contradictionId}' references missing evidence '${id}'.`,
        );
      }
    }
  }

  // Decision basis check
  if (!session.decision.justifyingClaimIds?.length && !session.decision.justifyingGapIds?.length) {
    throw new ProvenanceIntegrityError(
      'Decision has no recorded claim or validation-gap basis.',
    );
  }

  // Claim supporting evidence check
  for (const claim of session.claims) {
    if (!claim.supportingEvidenceIds || claim.supportingEvidenceIds.length === 0) {
      throw new ProvenanceIntegrityError(
        `Claim '${claim.claimId}' has no supportingEvidenceIds.`,
      );
    }
    for (const evId of claim.supportingEvidenceIds) {
      if (!evidenceIds.has(evId)) {
        throw new ProvenanceIntegrityError(
          `Claim '${claim.claimId}' references non-existent supportingEvidenceId '${evId}'.`,
        );
      }
    }
  }

  // Decision justifying claim check
  for (const claimId of session.decision.justifyingClaimIds) {
    if (!claimIds.has(claimId)) {
      throw new ProvenanceIntegrityError(
        `Decision references non-existent justifyingClaimId '${claimId}'.`,
      );
    }
  }

  // Decision justifying gap check
  if (session.decision.justifyingGapIds) {
    for (const gapId of session.decision.justifyingGapIds) {
      if (!gapIds.has(gapId)) {
        throw new ProvenanceIntegrityError(
          `Decision references non-existent justifyingGapId '${gapId}'.`,
        );
      }
    }
  }
}
