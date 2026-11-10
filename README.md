# SCIA-01

Independent, offline prototype for bounded XRD candidate matching and unexplained-peak screening. The migrated Agent FSM processes diffraction points and returns observations, candidate evidence, claims, limitations and provenance.

```powershell
npm ci
npm run build
npm test
npm start -- --json
```

The CLI uses a repeatable, simulated copper-ferrite demo from the pinned COD record. Supply your own Cu Kα₁ diffraction arrays through `executeAgentInvestigation` or `executeWorkspaceInvestigation` from `dist/index.js`. Input coordinates are degrees 2θ and intensity. The reference library covers three structures. It supports bounded candidate screening.

The former hardcoded standalone compatibility engine and secondary-technique fixtures are outside this snapshot. The CLI and dispatcher report unsupported requests explicitly. The reasoning provider interface and deterministic fallback remain in the source. The default CLI uses no external provider.

See [publication provenance and scope](assessment/PRIVATE_PUBLICATION_CLEARANCE.md), [COD reference inputs](data/cod/README.md), and [license scope](LICENSE).
