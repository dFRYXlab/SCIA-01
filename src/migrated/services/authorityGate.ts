/**
 * SCIA-01: Migrated Scientific Authority Gate.
 * Preserves the exact authority propagation lattice of the original DIFARYX Agent Mode:
 * - VERIFIED dependencies: permitted for full supported claims
 * - BOUNDED dependencies: permitted, but imposes a ceiling of 'bounded' on downstream claims
 * - VALIDATION_BLOCKED: strictly forbidden from supporting authoritative claims
 * - UNAVAILABLE: forbidden from being scheduled
 */

import type { ScientificCapabilityStatus, ClaimLevel } from '../types/canonicalScientificRun.js';

export interface CapabilityAuthorityRule {
  capabilityId: string;
  technique: 'xrd' | 'xps' | 'ftir' | 'raman' | 'system';
  status: ScientificCapabilityStatus;
  description: string;
}

export const CAPABILITY_AUTHORITY_REGISTRY: Record<string, CapabilityAuthorityRule> = {
  plan_raman_peaks: { capabilityId: 'plan_raman_peaks', technique: 'raman', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  validate_raman_source: { capabilityId: 'validate_raman_source', technique: 'raman', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  runRamanProcessing: { capabilityId: 'runRamanProcessing', technique: 'raman', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  inspect_raman_reference_context: { capabilityId: 'inspect_raman_reference_context', technique: 'raman', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  plan_ftir_bands: { capabilityId: 'plan_ftir_bands', technique: 'ftir', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  validate_ftir_source: { capabilityId: 'validate_ftir_source', technique: 'ftir', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  runFtirProcessing: { capabilityId: 'runFtirProcessing', technique: 'ftir', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  inspect_ftir_reference_context: { capabilityId: 'inspect_ftir_reference_context', technique: 'ftir', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  plan_xps_survey: { capabilityId: 'plan_xps_survey', technique: 'xps', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  validate_xps_survey_source: { capabilityId: 'validate_xps_survey_source', technique: 'xps', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  runXpsProcessing: { capabilityId: 'runXpsProcessing', technique: 'xps', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  inspect_xps_reference_windows: { capabilityId: 'inspect_xps_reference_windows', technique: 'xps', status: 'UNAVAILABLE', description: 'Secondary screening is outside the publication snapshot.' },
  validate_xrd_input: {
    capabilityId: 'validate_xrd_input',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'Data completeness, finite-check, and 2theta window validation.',
  },
  preprocess_xrd: {
    capabilityId: 'preprocess_xrd',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'Moving average smoothing and rolling-percentile baseline subtraction.',
  },
  detect_xrd_peaks: {
    capabilityId: 'detect_xrd_peaks',
    technique: 'xrd',
    status: 'BOUNDED',
    description: 'Peak detection using an adaptive noise floor. Overlapping peaks limit interpretation.',
  },
  search_phase_database: {
    capabilityId: 'search_phase_database',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'Position matching against the three simulated COD references with a configurable tolerance.',
  },
  score_phase_candidates: {
    capabilityId: 'score_phase_candidates',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'Weighted candidate figure-of-merit scoring and strong reflection match ratio.',
  },
  findImpurityFlags: {
    capabilityId: 'findImpurityFlags',
    technique: 'xrd',
    status: 'BOUNDED',
    description: 'Secondary candidate matching on residual unexplained peaks (I >= 12).',
  },
  analyze_peak_conflicts: {
    capabilityId: 'analyze_peak_conflicts',
    technique: 'xrd',
    status: 'BOUNDED',
    description: 'Conflict analysis on missing strong peaks, residual peaks, and score ambiguity.',
  },
  local_reference_gating: {
    capabilityId: 'local_reference_gating',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'Approval gating requiring user-approved status and >= 3 valid peaks.',
  },
  claim_boundary_service: {
    capabilityId: 'claim_boundary_service',
    technique: 'xrd',
    status: 'VERIFIED',
    description: 'ClaimBoundaryService formulation of bounded claims and validation gaps.',
  },
  xps_chemical_state_deconvolution: {
    capabilityId: 'xps_chemical_state_deconvolution',
    technique: 'xps',
    status: 'VALIDATION_BLOCKED',
    description: 'Survey vs. high-resolution scope mismatch; blocked from authoritative claims in P0.',
  },
  xrd_rietveld_refinement: {
    capabilityId: 'xrd_rietveld_refinement',
    technique: 'xrd',
    status: 'UNAVAILABLE',
    description: 'Whole-pattern least-squares profile fitting disabled in web client.',
  },
};

export function getCapabilityAuthorityStatus(capabilityId: string): ScientificCapabilityStatus {
  return CAPABILITY_AUTHORITY_REGISTRY[capabilityId]?.status ?? 'UNAVAILABLE';
}

export function canScheduleStage(capabilityId: string): { allowed: boolean; reason?: string } {
  const status = getCapabilityAuthorityStatus(capabilityId);

  if (status === 'UNAVAILABLE') {
    return {
      allowed: false,
      reason: `Capability '${capabilityId}' is UNAVAILABLE in the current client runtime.`,
    };
  }

  if (status === 'VALIDATION_BLOCKED') {
    return {
      allowed: false,
      reason: `Capability '${capabilityId}' is VALIDATION_BLOCKED and cannot be scheduled for authoritative investigation.`,
    };
  }

  return { allowed: true };
}

export function calculatePropagatedClaimCeiling(capabilityIds: string[]): ClaimLevel {
  let hasBounded = false;

  for (const id of capabilityIds) {
    const status = getCapabilityAuthorityStatus(id);

    if (status === 'UNAVAILABLE' || status === 'VALIDATION_BLOCKED') {
      return 'preliminary';
    }

    if (status === 'BOUNDED') {
      hasBounded = true;
    }
  }

  return hasBounded ? 'bounded' : 'validated';
}

export function isAuthoritativeClaimAllowed(capabilityIds: string[]): boolean {
  for (const id of capabilityIds) {
    const status = getCapabilityAuthorityStatus(id);
    if (status === 'VALIDATION_BLOCKED' || status === 'UNAVAILABLE') {
      return false;
    }
  }
  return true;
}
