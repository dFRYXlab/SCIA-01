import { COD_XRD_PHASES, XRD_REFERENCE_SET } from './codXrdReference.js';
import type { ReferencePhase, XrdPoint } from './scientificRunners.js';

export const DEMO_XRD_PARAMETERS = { noiseFloorMultiplier: 1 } as const;

const copperFerrite = COD_XRD_PHASES[0];
export const DEMO_SOURCE_LABEL = `Simulated copper-ferrite XRD from COD ${copperFerrite.source.codId}`;
export const DEMO_DATASET_PROVENANCE = `${DEMO_SOURCE_LABEL}, revision ${copperFerrite.source.revision}, ${XRD_REFERENCE_SET.id}. Gaussian demo broadening and constant background. No measured spectrum.`;

export function createReferenceDemoSpectrum(phase: ReferencePhase = copperFerrite): XrdPoint[] {
  const [start, end] = XRD_REFERENCE_SET.twoThetaRange;
  const step = 0.05;
  const fwhm = 0.28;
  const count = Math.round((end - start) / step) + 1;

  return Array.from({ length: count }, (_, index) => {
    const x = Number((start + index * step).toFixed(2));
    const y = phase.peaks.reduce((intensity, peak) => {
      const offset = (x - peak.twoTheta) / fwhm;
      return intensity + 10 * peak.relativeIntensity * Math.exp(-4 * Math.log(2) * offset ** 2);
    }, 15);

    return { x, y };
  });
}
