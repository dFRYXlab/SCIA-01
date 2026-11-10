/**
 * SCIA-01: Migrated Objective Planner.
 * Deterministic rule-based orchestration logic mapping researcher objectives
 * into bounded scientific investigation plans.
 */

import type {
  AgentObjective,
  InvestigationPlanStep,
  SupportedObjectiveType,
} from '../types/canonicalScientificRun.js';
import { canScheduleStage } from './authorityGate.js';

export const PHASE_ID_KEYWORDS = [
  'phase',
  'identify',
  'identification',
  'crystal',
  'crystalline',
  'structure',
  'spinel',
  'ferrite',
  'diffraction',
  'reflection',
  'match',
];

export const UNEXPLAINED_PEAKS_KEYWORDS = [
  'unexplained',
  'impurity',
  'impurities',
  'secondary',
  'residual',
  'extra peak',
  'hematite',
  'fe2o3',
  'unindexed',
  'foreign',
];

export const EXPLICIT_UNSUPPORTED_PATTERNS: RegExp[] = [
  /\byield strength\b/i,
  /\btensile\b/i,
  /\bmechanical\b/i,
  /\bhardness\b/i,
  /\btoxic\b/i,
  /\btoxicity\b/i,
  /\bpermeability\b/i,
  /\bmagnetic moment\b/i,
  /\bdensity functional\b/i,
  /\bdft\b/i,
  /\brietveld\b/i,
  /\bquantitative purity\b/i,
  /\bphase purity\b/i,
  /\bpurity\b/i,
  /100%\s*(?:phase\s*)?pure/i,
  /\bconfirm purity\b/i,
];

function buildPhaseIdentificationPlan(): InvestigationPlanStep[] {
  const steps: InvestigationPlanStep[] = [
    {
      stepId: 'step-validate',
      toolName: 'validate_xrd_input',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Point count and angular range verification',
    },
    {
      stepId: 'step-preprocess',
      toolName: 'preprocess_xrd',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Moving-average smoothed and baseline-corrected trace',
    },
    {
      stepId: 'step-detect',
      toolName: 'detect_xrd_peaks',
      requiredCapability: 'BOUNDED',
      expectedOutput: 'Extracted peak positions and FWHM broad/sharp classification',
    },
    {
      stepId: 'step-search',
      toolName: 'search_phase_database',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Reference candidate phases matched within ±0.2° 2θ',
    },
    {
      stepId: 'step-score',
      toolName: 'score_phase_candidates',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Figure-of-merit score ranking and candidate identification',
    },
    {
      stepId: 'step-boundary',
      toolName: 'claim_boundary_service',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Bounded phase claim and validation gap formulation',
    },
  ];

  for (const step of steps) {
    const check = canScheduleStage(step.toolName);
    if (!check.allowed) {
      throw new Error(`Orchestration error: ${check.reason}`);
    }
  }

  return steps;
}

function buildUnexplainedPeaksPlan(): InvestigationPlanStep[] {
  const steps: InvestigationPlanStep[] = [
    {
      stepId: 'step-validate',
      toolName: 'validate_xrd_input',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Point count and angular range verification',
    },
    {
      stepId: 'step-preprocess',
      toolName: 'preprocess_xrd',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Moving-average smoothed and baseline-corrected trace',
    },
    {
      stepId: 'step-detect',
      toolName: 'detect_xrd_peaks',
      requiredCapability: 'BOUNDED',
      expectedOutput: 'Extracted peak positions and FWHM broad/sharp classification',
    },
    {
      stepId: 'step-conflicts',
      toolName: 'analyze_peak_conflicts',
      requiredCapability: 'BOUNDED',
      expectedOutput: 'Residual unindexed peaks with intensity >= 12 isolated',
    },
    {
      stepId: 'step-impurities',
      toolName: 'findImpurityFlags',
      requiredCapability: 'BOUNDED',
      expectedOutput: 'Candidate secondary phases explaining residual peaks',
    },
    {
      stepId: 'step-boundary',
      toolName: 'claim_boundary_service',
      requiredCapability: 'VERIFIED',
      expectedOutput: 'Bounded impurity claim and validation gap formulation',
    },
  ];

  for (const step of steps) {
    const check = canScheduleStage(step.toolName);
    if (!check.allowed) {
      throw new Error(`Orchestration error: ${check.reason}`);
    }
  }

  return steps;
}

export function classifyObjective(rawInput: string): SupportedObjectiveType {
  const text = rawInput.toLowerCase().trim();

  if (!text) {
    return 'UNSUPPORTED_OBJECTIVE';
  }

  // Explicit check for known out-of-scope domains
  if (EXPLICIT_UNSUPPORTED_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'UNSUPPORTED_OBJECTIVE';
  }

  // Check for unexplained peaks / impurity investigation
  const hasImpuritySignal = UNEXPLAINED_PEAKS_KEYWORDS.some((kw) => text.includes(kw));
  if (hasImpuritySignal) {
    return 'UNEXPLAINED_PEAK_INVESTIGATION';
  }

  // Check for phase identification
  const hasPhaseIdSignal = PHASE_ID_KEYWORDS.some((kw) => text.includes(kw));
  if (hasPhaseIdSignal) {
    return 'PHASE_IDENTIFICATION';
  }

  return 'UNSUPPORTED_OBJECTIVE';
}

export function planObjective(rawInput: string): AgentObjective {
  const interpretedType = classifyObjective(rawInput);

  switch (interpretedType) {
    case 'PHASE_IDENTIFICATION':
      return {
        rawObjective: rawInput,
        interpretedType,
        primaryTechnique: 'xrd',
        investigationPlan: buildPhaseIdentificationPlan(),
      };

    case 'UNEXPLAINED_PEAK_INVESTIGATION':
      return {
        rawObjective: rawInput,
        interpretedType,
        primaryTechnique: 'xrd',
        investigationPlan: buildUnexplainedPeaksPlan(),
      };

    case 'UNSUPPORTED_OBJECTIVE':
    default:
      return {
        rawObjective: rawInput,
        interpretedType: 'UNSUPPORTED_OBJECTIVE',
        primaryTechnique: 'xrd',
        investigationPlan: [],
        rejectionReason:
          'The research objective falls outside supported XRD evidence-grounded capabilities. ' +
          'Supported P0 objectives are: Primary Phase Identification (PHASE_IDENTIFICATION) and ' +
          'Residual Impurity Screening (UNEXPLAINED_PEAK_INVESTIGATION). ' +
          'Quantitative phase purity, whole-pattern Rietveld refinement, and non-diffraction properties are not supported.',
      };
  }
}

export function getSupportedObjectives(): Array<{
  type: SupportedObjectiveType;
  label: string;
  description: string;
  sampleQuery: string;
}> {
  return [
    {
      type: 'PHASE_IDENTIFICATION',
      label: 'Primary Phase Identification',
      description: 'Matches detected diffraction peaks against reference crystal structures to assign candidate phases.',
      sampleQuery: 'Identify the primary crystalline spinel phase from the diffraction pattern.',
    },
    {
      type: 'UNEXPLAINED_PEAK_INVESTIGATION',
      label: 'Unexplained Peak & Impurity Screening',
      description: 'Isolates residual unindexed reflections and evaluates candidate secondary phases.',
      sampleQuery: 'Investigate unexplained residual peaks and check for hematite impurity phases.',
    },
  ];
}
