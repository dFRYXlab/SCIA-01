import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { COD_XRD_PHASES, XRD_REFERENCE_SET } from '../migrated/tools/codXrdReference.js';
import { createReferenceDemoSpectrum, DEMO_XRD_PARAMETERS } from '../migrated/tools/xrdDemoSpectrum.js';
import { runXrdPhaseIdentificationAgent } from '../migrated/tools/scientificRunners.js';
import { executeAgentInvestigation } from '../migrated/services/agentOrchestrator.js';
import { executeWorkspaceInvestigation } from '../migrated/services/agentExecutionDispatch.js';
import { loadAgentConfig, ConfigError } from '../config.js';

describe('Publication reference and capability boundary', () => {
  it('pins COD inputs and checks Bragg geometry and intensity normalization', () => {
    expect(COD_XRD_PHASES.map((phase) => phase.source.codId)).toEqual(['9011012', '1011240', '1011148']);
    for (const phase of COD_XRD_PHASES) {
      const input = new URL(`../../data/cod/${phase.source.codId}.cif`, import.meta.url);
      expect(createHash('sha256').update(readFileSync(input)).digest('hex')).toBe(phase.source.cifSha256);
      expect(Math.max(...phase.peaks.map((peak) => peak.relativeIntensity))).toBe(100);
      for (const peak of phase.peaks) {
        const theta = peak.twoTheta * Math.PI / 360;
        expect(2 * peak.dSpacing * Math.sin(theta)).toBeCloseTo(XRD_REFERENCE_SET.wavelengthAngstrom, 4);
        expect(peak.twoTheta).toBeGreaterThanOrEqual(XRD_REFERENCE_SET.twoThetaRange[0]);
        expect(peak.twoTheta).toBeLessThanOrEqual(XRD_REFERENCE_SET.twoThetaRange[1]);
      }
    }
  });

  it.each(COD_XRD_PHASES)('recovers the simulated $name candidate through the numerical runner', (phase) => {
    const result = runXrdPhaseIdentificationAgent({
      datasetId: 'synthetic-recovery',
      sampleName: 'Synthetic recovery',
      dataPoints: createReferenceDemoSpectrum(phase),
    }, DEMO_XRD_PARAMETERS);
    expect(result.validation.ok).toBe(true);
    expect(result.candidates[0]?.phase.source.codId).toBe(phase.source.codId);
    expect(result.candidates[0]?.matchedReflectionCount).toBeGreaterThanOrEqual(3);
    expect(result.candidates[0]?.score).toBeGreaterThanOrEqual(0.65);
  });

  it('keeps a below-threshold default match from qualifying as sufficient evidence', async () => {
    const session = await executeAgentInvestigation('Identify the primary crystalline phase', {
      datasetId: 'default-detection-limit',
      sampleName: 'Synthetic copper ferrite',
      sourceLabel: 'Generated spectrum',
      dataPoints: createReferenceDemoSpectrum(),
    });
    expect(session.evidence.find((item) => item.evidenceType === 'candidate_match')?.sourceReferenceId).toBe('COD:9011012');
    expect(session.decision.isSufficientEvidence).toBe(false);
    expect(session.provenance.datasetProvenance).toBe('Generated spectrum');
  });

  it('produces a repeatable benchmark array', () => {
    expect(createReferenceDemoSpectrum()).toEqual(createReferenceDemoSpectrum());
  });

  it('retains configuration validation', () => {
    expect(loadAgentConfig({ mode: 'deterministic' }).mode).toBe('deterministic');
    expect(() => loadAgentConfig({ mode: 'invalid' as never })).toThrow(ConfigError);
  });

  it.each(['XPS', 'FTIR', 'Raman'] as const)('rejects excluded %s dispatch explicitly', async (technique) => {
    await expect(executeWorkspaceInvestigation({
      technique,
      objective: 'Inspect sample',
      source: {
        projectId: 'p',
        datasetId: 'd',
        sourceLabel: 'Test source',
        sampleIdentity: 's',
        technique,
        fidelity: 'FULL_RESOLUTION',
        xLabel: 'x',
        yLabel: 'intensity',
        dataPoints: [],
      },
    })).rejects.toThrow(`${technique} is unavailable`);
  });
});
