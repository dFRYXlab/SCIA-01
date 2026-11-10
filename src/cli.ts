#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { executeAgentInvestigation } from './migrated/services/agentOrchestrator.js';
import { createReferenceDemoSpectrum, DEMO_SOURCE_LABEL, DEMO_DATASET_PROVENANCE, DEMO_XRD_PARAMETERS } from './migrated/tools/xrdDemoSpectrum.js';

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      engine: { type: 'string', default: 'migrated' },
      technique: { type: 'string', default: 'XRD' },
      objective: { type: 'string', default: 'Identify the leading crystalline phase from the diffraction pattern.' },
      sample: { type: 'string', default: 'cod-copper-ferrite-demo' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help) {
    console.log('scia-agent [--engine migrated] [--technique XRD] [--objective <text>] [--sample <id>] [--json]');
    console.log('Runs the offline XRD FSM on a simulated COD-derived demo. For supplied XRD arrays, use the programmatic API.');
    return;
  }
  if (values.engine !== 'migrated') {
    throw new Error('The standalone compatibility engine is unavailable in this publication candidate.');
  }
  if (values.technique.toUpperCase() !== 'XRD') {
    throw new Error(`${values.technique} is unavailable in this publication candidate. Use XRD.`);
  }

  const session = await executeAgentInvestigation(values.objective, {
    datasetId: `demo-${values.sample}`,
    sampleName: values.sample,
    sourceLabel: DEMO_SOURCE_LABEL,
    dataPoints: createReferenceDemoSpectrum(),
  }, {
    datasetProvenance: DEMO_DATASET_PROVENANCE,
    params: DEMO_XRD_PARAMETERS,
    callbacks: values.json ? undefined : {
      onStateChange: (state, detail) => console.log(`[${state}] ${detail ?? ''}`),
    },
  });

  if (values.json) {
    console.log(JSON.stringify(session, null, 2));
  } else {
    console.log(DEMO_SOURCE_LABEL);
    console.log(session.decision.verdict);
    for (const gap of session.validationGaps) console.log(`Limitation: ${gap.reason}`);
    console.log(`Next action: ${session.nextRecommendedAction.description}`);
  }
  if (session.executionState === 'FAILED') process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
