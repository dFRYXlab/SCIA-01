# Third-party notices

## Inherited software

The selected SCIA-01 runtime, typed contracts, and applicable tests carry forward portions of DIFARYX software. Preserve the original MIT notice in `LICENSES/DIFARYX-MIT.txt` and the attribution in `NOTICE`. The snapshot scope is recorded in `assessment/PRIVATE_PUBLICATION_CLEARANCE.md`.

## Crystallography Open Database

The three input CIFs under `data/cod/` are published by the Crystallography Open Database under its CC0 public-domain dedication. Their original author attribution and headers are retained. The generated TypeScript reference set carries the record IDs, revisions, URLs and input hashes. See the [COD input and calculation record](data/cod/README.md). [COD data policy](https://www.crystallography.net/cod/new.html) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

## External dependencies

`package-lock.json` identifies the exact npm versions, package origins, integrity values and declared licenses. The lockfile retains MIT, Apache-2.0, ISC, BSD-2-Clause and BSD-3-Clause entries. npm installs dependencies externally. No dependency source tree is bundled. Preserve the applicable notices with any separately distributed dependency artifacts.

The optional offline reference regeneration script uses externally installed pymatgen and its scientific Python dependencies. Neither their source nor their wheels are bundled. The script pins the numerical dependencies used for this snapshot. [Pymatgen source and license](https://github.com/materialsproject/pymatgen)
