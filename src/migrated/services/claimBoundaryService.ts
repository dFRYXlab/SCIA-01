/**
 * SCIA-01: Migrated Claim Boundary Service
 * Preserves the exact deterministic claim hedging, boundary artifacts, and vocabulary sanitation
 * from the original DIFARYX Agent Mode architecture.
 */

export interface ClaimBoundarySignals {
  evidenceStrength: 'strong' | 'moderate' | 'weak' | 'inconclusive';
  contradictions: string[];
  missingValidation: string[];
  confidence: number;
}

export interface ClaimBoundaryArtifact {
  provider: string;
  signals: ClaimBoundarySignals;
  renderedClaimBoundary: string[];
}

export interface ClaimBoundaryInput {
  technique: string;
  provider: string;
  confidence: number;
  contradictions?: string[];
  missingValidation?: string[];
}

export function sanitizeScientificWording(text: string): string {
  if (!text) return text;
  return text
    .replace(/\bconfirmed\b/gi, 'evidence-supported')
    .replace(/\bproven\b/gi, 'indicated')
    .replace(/\bverified\b/gi, 'reference-supported')
    .replace(/\bidentified\b/gi, 'assigned candidate')
    .replace(/\bpure phase\b/gi, 'candidate phase assignment')
    .replace(/\bdefinitive composition\b/gi, 'suggested stoichiometry')
    .replace(/\bdefinitely is\b/gi, 'appears compatible with')
    .replace(/\bguarantees\b/gi, 'suggests')
    .replace(/\bunquestionably demonstrates\b/gi, 'strongly supports')
    .replace(/\bproves\b/gi, 'supports');
}

export function formatTechniqueLimitation(technique: string): string {
  const normTech = (technique || '').toUpperCase().trim();
  switch (normTech) {
    case 'XRD':
      return 'Crystallographic matching supports phase indication but does not independently confirm bulk phase purity.';
    case 'XPS':
      return 'XPS is surface-sensitive (~5 nm) and cannot independently determine bulk chemical composition.';
    case 'FTIR':
      return 'FTIR provides functional group/bonding context but cannot independently determine crystal structure.';
    case 'Raman':
      return 'Raman probes local vibrational modes/symmetry and requires crystallographic validation to assign phase purity.';
    default:
      return `${technique} provides localized evidence and requires complementary validation.`;
  }
}

export function formatEvidenceStrength(strength: 'strong' | 'moderate' | 'weak' | 'inconclusive'): string {
  switch (strength) {
    case 'strong':
      return 'Evidence strongly supports';
    case 'moderate':
      return 'Evidence moderately supports';
    case 'weak':
      return 'Evidence weakly supports';
    case 'inconclusive':
    default:
      return 'Evidence remains inconclusive for';
  }
}

export function strengthFromConfidence(
  confidence: number,
  hasContradictions: boolean,
): 'strong' | 'moderate' | 'weak' | 'inconclusive' {
  if (confidence <= 0) return 'inconclusive';
  if (hasContradictions && confidence < 0.5) return 'inconclusive';
  if (confidence >= 0.8) return 'strong';
  if (confidence >= 0.5) return 'moderate';
  return 'weak';
}

export function buildClaimBoundaryArtifact(input: ClaimBoundaryInput): ClaimBoundaryArtifact {
  const contradictions = (input.contradictions ?? []).map((c) => (c || '').trim()).filter(Boolean);
  const missingValidation = Array.from(
    new Set((input.missingValidation ?? []).map((m) => (m || '').trim()).filter(Boolean)),
  );
  const confidence = Math.max(0, Math.min(1, Number.isFinite(input.confidence) ? input.confidence : 0));
  const evidenceStrength = strengthFromConfidence(confidence, contradictions.length > 0);

  const signals: ClaimBoundarySignals = {
    evidenceStrength,
    contradictions,
    missingValidation,
    confidence,
  };

  const rendered: string[] = [
    `${formatEvidenceStrength(evidenceStrength)} the candidate interpretation (confidence ${(confidence * 100).toFixed(0)}%).`,
    formatTechniqueLimitation(input.technique),
  ];
  if (contradictions.length > 0) {
    rendered.push('Contradicting signals to resolve:', ...contradictions.map(sanitizeScientificWording));
  }
  if (missingValidation.length > 0) {
    rendered.push('Validation still required:', ...missingValidation.map(sanitizeScientificWording));
  }

  return {
    provider: input.provider,
    signals,
    renderedClaimBoundary: rendered.map(sanitizeScientificWording),
  };
}

export class ClaimBoundaryService {
  build(input: ClaimBoundaryInput): ClaimBoundaryArtifact {
    return buildClaimBoundaryArtifact(input);
  }
}
