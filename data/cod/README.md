# COD inputs and XRD calculation

| Structure | COD record and revision | Original structure attribution | SHA-256 of exact CIF bytes |
|---|---|---|---|
| Tetragonal copper ferrite, CuFe₂O₄ | [9011012](https://www.crystallography.net/cod/9011012.html), 291792 | E. Prince and R. G. Treuting, 1956, `Acta Crystallographica` 9, 1025–1028. The entry describes a cell extrapolated from a tetrahedral description. | `6eebb72a59aa2715c57d5eeae9d2bba869038469f26b855065a7a62f08fde9b1` |
| Hematite, Fe₂O₃ | [1011240](https://www.crystallography.net/cod/1011240.html), 303120 | L. Pauling and S. B. Hendricks, 1925, `Journal of the American Chemical Society` 47, 781–790. The CIF uses the rhombohedral setting. | `cc02afc62ed4c48cbdf4b896f6c579643c591243492de408c7f63e0ff8a139f6` |
| Tenorite, CuO | [1011148](https://www.crystallography.net/cod/1011148.html), 201954 | G. Tunell, E. Posnjak and C. J. Ksanda, 1935, `Zeitschrift für Kristallographie` 90, 120–142. | `fcc890133cd4205b8f62f39d1328f0862bb5764818d382c4d03f44f8a2d06b1b` |

The three exact CIFs came from the COD PSDI mirror at `https://cod.psdi.ac.uk/<COD-id>.cif`. The input headers preserve their public-domain dedication and original citations. Cite the original authors and COD record IDs when reusing the calculated patterns. [COD data and citation policy](https://www.crystallography.net/cod/new.html) · [COD mirror](https://cod.psdi.ac.uk/)

## Reproduction

With Python 3.11, install the pinned generation tools in a separate environment and run:

```powershell
py -3.11 -m venv .venv
.venv/Scripts/python.exe -m pip install pymatgen==2026.10.24 pymatgen-core==2026.10.31 numpy==2.4.6 scipy==1.17.1
.venv/Scripts/python.exe scripts/generate_cod_xrd_reference.py --check
```

The command without `--check` regenerates `src/migrated/tools/codXrdReference.ts`. The script verifies each input hash and the fractional elemental composition of the expanded structure. It uses the cell in each CIF without primitive reduction or additional symmetry refinement. Pymatgen computes kinematic powder reflections from lattice geometry, occupancies and atomic scattering factors. It applies multiplicity and Lorentz–polarization weighting. The calculation uses Cu Kα₁ at 1.54056 Å over 10–80° 2θ, scales each phase’s strongest peak to 100, and keeps peaks at or above 1 on that relative scale. Coincident reflections retain their hkl labels. [Pymatgen XRD calculation](https://pymatgen.org/pymatgen.analysis.diffraction.html)

The three patterns are ideal simulations. They carry no instrument calibration, instrument profile, sample broadening, preferred orientation, measured intensities or experimental uncertainty. The demo uses these same calculated peaks with Gaussian profiles of 0.28° 2θ FWHM, a 0.05° grid and a constant baseline of 15 in arbitrary intensity units. The CLI and recovery tests set the existing noise-floor multiplier to 1 for this noiseless fixture. This is a demo parameter override. Caller-supplied arrays retain the original default multiplier of 2.5 and the original candidate acceptance threshold. The recovery tests exercise internal numerical consistency on generated input. Use caller-supplied patterns acquired at the stated wavelength for bounded position matching. The three-phase reference scope cannot establish phase purity, composition or general instrument applicability.

COD 5910028 was examined and excluded because its expanded elemental composition disagrees with its stated CuFe₂O₄ formula. The included tetragonal structure is a different model from the former cubic fixture. No experimental equivalence is claimed.
