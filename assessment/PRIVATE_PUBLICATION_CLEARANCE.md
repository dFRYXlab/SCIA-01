# Private publication provenance

10 November 2026 · Asia/Bangkok

SCIA-01 Path B is a separate source snapshot for the proposed private repository `thenwrps/SCIA-01`. The original `C:\SCIA-01` repository remains the authoritative historical archive. The publication history starts at a new root. It inherits no Git objects or parent commits from that archive.

| Original local ref | Verified tip |
|---|---|
| `main` | `6b945770b74aed00e2f89d9650b1f14b6c141a82` |
| `codex/scia-01-main-license-prep` | `5558176929b558f5608a1169e90a2d2be1eec2c6` |
| `feature/original-agent-runtime-migration` | `f234efe03eae4630d049eca56eaefc3eb64a4178` |

The migration tip is the historical source of the selected blobs. The inherited DIFARYX attribution points to `51ea80d3f55a4062ad33f53414eea4ffa7131dc2`. Attribution does not import either repository's history.

## Snapshot boundary

| Included | Source or scope |
|---|---|
| Migrated XRD FSM | `src/migrated/services/agentOrchestrator.ts`, planning, authority, provenance and claim-boundary services, canonical types and the active execution dispatcher. The migrated numerical runner retains validation, preprocessing, peak detection, position scoring and conflict analysis. |
| Runtime support | Config, logger, provider contracts and the existing deterministic reasoning fallback. The CLI uses the migrated XRD FSM offline. Supplied XRD arrays are accepted through the programmatic API. |
| Traceable reference replacement | `data/cod/` carries three revision- and hash-pinned CC0 CIFs. The generation script and generated reference module record the method. The CLI and XRD recovery tests use a generated, explicitly simulated trace. |
| Tests and build | Applicable original FSM and safety tests, COD and exclusion regressions, root package and lockfile, TypeScript and Vitest configuration, and the credential-free environment template. |
| Licensing | Exact upstream MIT notice for inherited DIFARYX portions, scope and attribution notices for independent proprietary portions, and the applicable dependency and COD notices. |

The snapshot excludes the full historical `legacy/` and `references/` trees, all 13 unresolved screenshot paths, old extraction reports and inventories, and the six archived FTIR correlation entries. The selected active sources have no imports into those historical trees. The canonical run types are carried from their active migrated copy. No copy of the original numerical XRD table, hardcoded CLI or test seeds, or cited compatibility-engine XRD values was retained in active source.

The older `StandaloneOrchestrator` and its hardcoded registry, the separate mock legacy loop, and the numerical XPS, FTIR and Raman screening fixtures and coordinators are excluded. The omitted secondary outputs used fixed demonstration values without adequate numerical provenance for this snapshot. Their evidence and corroboration claims do not appear in the candidate. Multi-technique corroboration is outside its functional scope. Secondary technique requests and the old CLI engine selection fail explicitly. The migrated XRD FSM and deterministic provider fallback remain.

The XRD library now uses tetragonal copper ferrite, hematite and tenorite from the three documented COD inputs. Its reference coverage and demo geometry differ from the original cubic fixture. See [COD method and limitations](../data/cod/README.md). No historical numerical origin or experimental applicability is inferred from the replacement.

## Prior evidence and publication conditions

The original feature previously passed 36 tests. The protected baseline previously passed 10 focused standalone tests. Its unfiltered run picked up archived Web tests with missing dependencies and a case-sensitive worktree path assertion. Those results describe the preserved original repository. The candidate is validated independently.

The materials held in the historical archive are outside this publication scope. Their provenance questions are not findings of unauthorized copying. This private candidate is bounded to the cleared snapshot. Publication still requires separate authorization and the target must be owned by `thenwrps` and private.

## Candidate validation

The offline npm install, dependency consistency check, TypeScript build and all 32 candidate tests passed. Tests cover recovery for each generated reference, provenance, the below-threshold decision boundary and explicit rejection of excluded techniques. The built CLI completed the XRD demo with the pinned COD record and rejected FTIR. The reference generation check reproduced the checked-in table byte-for-byte after line-ending normalization. The source secret scan reported zero leaks. The npm dry-run package contained no historical archive, screenshots or secret configuration.

## Later publication commands

Use `C:\SCIA-01-publishable`. Confirm the approved commit SHA, one root commit, no remote, authenticated owner `thenwrps`, and absence of an existing target under that owner. The repository lookup is expected to return an authenticated 404 when the name is absent. Stop on any unexpected result. Confirm the newly created target is private and has no refs before adding `origin`.

```powershell
Set-Location -LiteralPath 'C:\SCIA-01-publishable'
git rev-parse HEAD
git rev-list --all --count
gh api user --jq '.login'
gh api repos/thenwrps/SCIA-01

gh repo create thenwrps/SCIA-01 --private
gh repo view thenwrps/SCIA-01 --json nameWithOwner,isPrivate
git ls-remote --symref https://github.com/thenwrps/SCIA-01.git

git remote add origin https://github.com/thenwrps/SCIA-01.git
git push --no-follow-tags --set-upstream origin refs/heads/main:refs/heads/main
git ls-remote --symref origin HEAD refs/heads/main
gh repo view thenwrps/SCIA-01 --json nameWithOwner,isPrivate,defaultBranchRef
```

Compare the returned remote SHA to the approved root commit and confirm that `HEAD` points to `main`. Keep the repository disconnected from deployment providers.
