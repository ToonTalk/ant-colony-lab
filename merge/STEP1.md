# Ant playground merge, step 1: the colony behind one object

21 November 2026. Branch `harvester-engine`, in a separate clone. `main` is unchanged.

## What changed

- **`src/index.src.html`**: the 36 shared variables that make up a colony (the same list `labSnapshot` already saved) now live in one object, `colony`. 523 uses were rewritten, for example `pantry` became `colony.pantry`.
- **`labSnapshot` / `labRestore`**: shortened to copy and restore that object. Same behaviour.
- **`tests/run.mjs`**: one line. The checks reach the colony's variables through `with (colony)`. No assertion was changed.

No behaviour was changed on purpose, and none was found to have changed.

## How it was checked

| Check | Result |
|---|---|
| Rebuild of the untouched source against your `index.html` | Identical, apart from Windows line endings |
| Your own checks, before | PASS 21/21 |
| Your own checks, after | PASS 21/21 |
| 18 seeded Science-lab runs (6 settings, 3 seeds, 4 colony-minutes each), original against rewritten | Identical measurements |
| Seeded colony with a crumb, a scatter, a spider, the Ants slider and a famine, 6 checkpoints | Identical fingerprints: `2e7e7f6a 397af529 2ef7b48b 6aeec96b d25ede93 c2b9299c` |
| What Aunt Hillary is told (`sense()`) at the end of that run | Identical text, 1188 characters |
| Lab speed | 196 ms per colony-minute before, 179 ms after (no slowdown) |

One thing to know: the live colony on the opening page is not repeatable from one page load to the next, in the original too, because real frames run before the tests pause it. That is why one check's note read "37 crumbs" before and "28 crumbs" after. The seeded comparisons above are the evidence.

## How the rewrite was done

`merge/gather-state.mjs` parses the page's script and rewrites only names that resolve to the top-level variables, so a local variable or property with the same name is left alone. It refuses to run if `colony` is already in use, and it re-parses its output to confirm no bare name is left. It needs `npm install acorn eslint-scope estraverse`.

`merge/compare.mjs` is the before-and-after comparison. It expects the original build saved as `baseline.html` beside `index.html`.

## Who reads what (the contract for a second engine)

- **Drawing** reads 19 of the 36 fields.
- **Aunt Hillary** reads 18.
- **The Science lab** saves and restores all 36.

A second engine has to fill the fields drawing and Aunt Hillary read, and offer the same tools (crumb, scatter, spider, lick). That is step 2.

## Not done yet

- The colony's starting values are still set by statements spread through the script. A `makeColony()` that builds a fresh one in one place comes with step 2, when the lab can switch objects instead of copying fields.
- `colony.colonyDead` reads awkwardly. Renaming was left out to keep this step mechanical.
