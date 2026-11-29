# SCIA-01

**Scientific Intelligence and Autonomous Research Workflows**

*Grounded in evidence. Guided by scientific reasoning.*

Developed by **dFRYX LAB**

**Status:** Active Research & Development  
**Project Codename:** SCIA-01

---

## Overview

SCIA-01 is the internal development codename for an experimental scientific intelligence project focused on scientific investigation, computational reasoning, experimental data interpretation, and research workflow automation.

The project explores how artificial intelligence, scientific computational tools, domain-specific knowledge, and structured experimental evidence can work together to support scientific research.

Rather than relying solely on language-model-generated responses, the project emphasizes the integration of scientific computation, evidence-grounded reasoning, transparent investigation processes, and explicit validation requirements.

The official product name has not yet been announced.

## Research Vision

The project aims to develop an intelligent scientific investigation system capable of supporting researchers across multiple stages of the research process.

Its long-term vision includes:

- Understanding scientific objectives and research questions
- Planning structured scientific investigations
- Selecting appropriate analytical methods and computational tools
- Processing and interpreting experimental data
- Integrating evidence across multiple analytical techniques
- Identifying inconsistencies and uncertainties
- Evaluating scientific hypotheses
- Recommending further validation and investigation
- Preserving scientific provenance and research context
- Supporting reproducible scientific workflows

The objective is not simply to generate scientific answers, but to establish an inspectable process through which scientific conclusions can be investigated, evaluated, and challenged.

## Core Architecture

The project is structured around several interconnected scientific intelligence components.

### Scientific Investigation

- Objective interpretation
- Investigation planning
- Task decomposition
- Workflow orchestration
- Scientific decision boundaries

### Computational Execution

- Scientific tool integration
- Deterministic numerical processing
- Domain-specific analytical workflows
- Structured computational outputs

### Evidence Intelligence

- Experimental evidence extraction
- Evidence quality assessment
- Scientific provenance tracking
- Conflict and inconsistency detection
- Scientific claim boundaries

### Scientific Reasoning

- Structured interpretation
- Hypothesis assessment
- Uncertainty identification
- Validation requirements
- Reasoning-provider integration

### Research Automation

- Multi-stage scientific workflows
- Context-aware investigation
- Scientific skill orchestration
- Reproducible execution
- Structured research outputs

These components describe the architectural direction of the project and vary in current implementation maturity.

## Scientific Investigation Workflow

```text
Scientific Objective
        ↓
Investigation Planning
        ↓
Scientific Tool Selection
        ↓
Computational Execution
        ↓
Evidence Extraction
        ↓
Evidence Assessment
        ↓
Scientific Reasoning
        ↓
Validation Requirements
        ↓
Scientific Decision
```

Each stage is intended to preserve the relationship between scientific objectives, computational methods, experimental evidence, reasoning, and resulting conclusions.

## System Architecture

```mermaid
flowchart TD
    A[Scientific Objective] --> B[Investigation Planner]
    B --> C[Agent Orchestrator]

    C --> D[Scientific Tools]
    C --> E[Scientific Knowledge]
    C --> F[Reasoning Provider]

    D --> G[Structured Evidence]
    E --> G

    G --> H[Evidence Assessment]
    H --> I[Scientific Reasoning]
    F --> I

    I --> J[Claim Boundary]
    J --> K[Validation Requirements]
    K --> L[Scientific Output]
```

This diagram represents the intended conceptual architecture, including components under development.

The architecture separates scientific computation from reasoning, evidence management, and scientific decision-making.

## Current Implementation

The current repository contains a standalone experimental implementation of the scientific agent architecture.

The initial computational implementation focuses on X-ray diffraction (XRD) as a bounded scientific investigation use case.

Current capabilities include:

- Experimental diffraction data validation
- Signal preprocessing
- Peak detection
- Reference-based candidate screening
- Unexplained-peak assessment
- Finite-state investigation orchestration
- Structured scientific evidence
- Provenance tracking
- Scientific claim boundaries
- Deterministic reasoning fallback
- Offline command-line execution
- Programmatic scientific investigation interfaces

The current reference library contains three crystallographic structures and is intended for bounded candidate screening rather than unrestricted phase identification.

XRD represents the initial implementation scope, not the long-term boundary of the project.

## Multi-Technique Research Direction

The project is intended to evolve toward a broader scientific investigation architecture capable of working across different analytical methods and scientific domains.

Potential research directions include:

| Technique | Research Direction |
| --- | --- |
| XRD | Crystallographic investigation and phase evidence |
| XPS | Surface chemistry and chemical-state evidence |
| FTIR | Molecular bonding and functional-group evidence |
| Raman | Vibrational and structural characterization |
| SEM | Morphological and microstructural investigation |
| TEM | Nanoscale structural and crystallographic investigation |

Additional analytical techniques, scientific tools, and computational capabilities may be incorporated as the project evolves.

These research directions do not represent currently implemented or validated capabilities.

## Scientific Design Principles

### Evidence-Grounded Reasoning

Scientific reasoning must remain connected to the evidence supporting it.

### Computational Integrity

Numerical results should originate from appropriate scientific computational methods rather than language-model estimation.

### Scientific Transparency

Investigation steps, processing methods, evidence sources, and scientific decisions should remain inspectable.

### Bounded Conclusions

Scientific conclusions must remain within the limitations of available evidence and analytical methods.

### Uncertainty Awareness

Missing information, conflicting evidence, and incomplete validation should remain visible throughout the investigation.

### Scientific Reproducibility

Scientific investigations should preserve sufficient context to support independent review and reproduction.

### Human Oversight

Researchers retain responsibility for scientific interpretation, experimental validation, and final conclusions.

## Technology Stack

- TypeScript
- Node.js
- Finite-state machine architecture
- Scientific computational modules
- Structured scientific evidence models
- Scientific provenance services
- Reasoning-provider interfaces
- Vitest

## Local Development

Install dependencies:

```bash
npm ci
```

Build the project:

```bash
npm run build
```

Run tests:

```bash
npm test
```

Execute the standalone demonstration:

```bash
npm start -- --json
```

The default demonstration operates offline without requiring an external language-model provider.

## Programmatic Integration

The current implementation exposes scientific investigation interfaces through the built package.

Available entry points include:

- `executeAgentInvestigation`
- `executeWorkspaceInvestigation`

The current computational implementation accepts XRD diffraction arrays within the documented analytical and reference-data constraints.

See [Scientific Reference Inputs](data/cod/README.md) for reference provenance, calculation methods, and scientific limitations.

## Research and Development Roadmap

- Multi-technique scientific investigation
- Expanded scientific computational tools
- Domain-specific scientific skills
- Scientific reasoning architecture
- Cross-technique evidence assessment
- Scientific literature integration
- Scientific knowledge retrieval
- Model-assisted investigation
- Automated validation planning
- Scientific workflow interoperability
- Reproducible scientific execution
- Research context and memory management

The roadmap describes intended research and development directions rather than currently available functionality.

## Project Status

**Active Research & Development — Experimental Prototype**

The project remains under active research and development.

The current repository represents a bounded experimental implementation of the scientific investigation architecture.

It is not a production-ready scientific agent, a commercially released product, or a substitute for validated scientific analysis methods.

Further development, scientific validation, architectural refinement, and operational verification are required.

See [Publication Provenance and Scope](assessment/PRIVATE_PUBLICATION_CLEARANCE.md) for the documented implementation boundaries.

## Scientific Responsibility

The project is intended to support scientific investigation and research workflow development.

Computational results, scientific interpretations, reference assignments, hypotheses, and experimental recommendations must be independently reviewed and validated by qualified researchers.

The system must not be treated as independent confirmation of scientific findings.

## Intellectual Property and Licensing

Independently authored contributions are proprietary and all rights reserved.

Inherited software components remain subject to their original MIT License. Third-party dependencies, scientific reference data, and other materials remain subject to their respective licensing terms.

See:

- [License](LICENSE)
- [Attribution Notice](NOTICE)
- [Third-Party Notices](THIRD_PARTY_NOTICES.md)

---

**Project Codename: SCIA-01**

Scientific Intelligence · Computational Research · Scientific Agents

An independent research and development initiative by **dFRYX LAB**

[Website](https://dfryxlab.xyz) · [GitHub](https://github.com/dFRYXlab)
