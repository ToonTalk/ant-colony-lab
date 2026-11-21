// Gather the colony's shared variables into one object.
//   node gather-state.mjs <in.src.html> <out.src.html>
// Scope-aware: only references that resolve to the page's top-level variables are rewritten, so a local
// variable or a property that happens to share a name is left alone. Nothing else in the file is touched.
import fs from "node:fs";
import * as acorn from "acorn";
import * as eslintScope from "eslint-scope";
import estraverse from "estraverse";

const [, , inFile, outFile] = process.argv;
const OBJ = "colony";
// What one colony is. This is the list the Science lab already saved and restored around each run.
const STATE = ["W", "H", "gw", "gh", "trail", "trail2", "nest", "ants", "crumbs", "bodies", "spiders", "ripples", "licks",
  "pantry", "starveT", "starvingFor", "starved", "colonyDead", "hatchT", "wantBorn", "wantGone", "sliderT", "spreadT", "famineFrom",
  "lifeLog", "delivered", "spiderEaten", "youEaten", "simTime", "events", "speedMul", "sizeMul", "appetite", "R", "tally", "rules"];

const html = fs.readFileSync(inFile, "utf8");
const open = html.indexOf("<script>"), close = html.lastIndexOf("</script>");
if (open < 0 || close < 0 || html.indexOf("<script>", open + 1) >= 0) throw new Error("expected exactly one <script> block");
const jsStart = open + "<script>".length;
const PLACE = "%%EXTRAS%%", STAND_IN = "__EXTRAS__";          // the build fills this in; give the parser something legal meanwhile
if (STAND_IN.length !== PLACE.length) throw new Error("stand-in must keep offsets");
const js = html.slice(jsStart, close).replace(PLACE, STAND_IN);

const ast = acorn.parse(js, { ecmaVersion: "latest", sourceType: "script", ranges: true });
estraverse.traverse(ast, { enter(node, parent) { node.parent = parent; }, fallback: "iteration" });
const manager = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "script" });
const globalScope = manager.globalScope;

// refuse to run if the object's name is already used anywhere
for (const scope of manager.scopes) for (const v of scope.variables) if (v.name === OBJ) throw new Error(`"${OBJ}" is already a variable in this file`);
for (const ref of globalScope.through) if (ref.identifier.name === OBJ) throw new Error(`"${OBJ}" is already referenced in this file`);

const edits = [];                                             // { start, end, text }
const counts = {};
const stateVars = new Map();
for (const name of STATE) {
  const v = globalScope.set.get(name);
  if (!v) throw new Error(`"${name}" is not a top-level variable`);
  if (v.defs.length !== 1 || v.defs[0].type !== "Variable" || v.defs[0].parent.parent.type !== "Program")
    throw new Error(`"${name}" is not declared exactly once with let/const at the top level`);
  stateVars.set(name, v);
  counts[name] = 0;
}

// 1. every use of a state variable
for (const [name, v] of stateVars) {
  for (const ref of v.references) {
    const id = ref.identifier, p = id.parent;
    if (p.type === "VariableDeclarator" && p.id === id) continue;                    // its declaration: handled below
    if (p.type === "Property" && p.shorthand && p.value === id) {
      edits.push({ start: p.start, end: p.end, text: `${name}: ${OBJ}.${name}` });   // { W } becomes { W: colony.W }, in literals and patterns
    } else if (p.type === "AssignmentPattern" && p.left === id && p.parent.type === "Property" && p.parent.shorthand) {
      throw new Error(`shorthand with a default for "${name}" is not handled`);
    } else {
      edits.push({ start: id.start, end: id.end, text: `${OBJ}.${name}` });
    }
    counts[name]++;
  }
}

// 2. their declarations: "let a = 1, b = 2;" where a is state becomes "colony.a = 1; let b = 2;"
let firstDecl = Infinity;
for (const stmt of ast.body) {
  if (stmt.type !== "VariableDeclaration") continue;
  const isState = d => d.id.type === "Identifier" && stateVars.has(d.id.name);
  if (!stmt.declarations.some(isState)) continue;
  for (const d of stmt.declarations) if (d.id.type !== "Identifier") throw new Error("destructuring next to a state declaration is not handled");
  firstDecl = Math.min(firstDecl, stmt.start);
  const ds = stmt.declarations, kind = stmt.kind;
  if (isState(ds[0])) edits.push({ start: stmt.start, end: ds[0].start, text: "" });  // drop the leading "let "
  ds.forEach((d, i) => {
    if (isState(d)) {
      edits.push({ start: d.id.start, end: d.id.end, text: `${OBJ}.${d.id.name}` });
      if (!d.init) edits.push({ start: d.id.end, end: d.id.end, text: " = undefined" });
    }
    const next = ds[i + 1];
    if (!next) return;
    if (isState(d) || isState(next)) {
      const gap = js.slice(d.end, next.start), comma = gap.indexOf(",");
      if (comma < 0 || gap.slice(0, comma).trim() !== "") throw new Error("could not find the comma between declarations");
      edits.push({ start: d.end + comma, end: d.end + comma + 1, text: ";" });
      if (!isState(next)) edits.push({ start: next.start, end: next.start, text: kind + " " });
    }
  });
}

// 3. the object itself, just ahead of the first thing that fills it
const lineStart = js.lastIndexOf("\n", firstDecl - 1) + 1;
edits.push({ start: lineStart, end: lineStart, text:
  `// One colony: its ground, ants, food, scent, pantry and tallies. The Science lab runs many colonies by\n` +
  `// swapping what this holds, and a different engine can stand in here as long as it fills the same fields.\n` +
  `let ${OBJ} = {};\n` });

// apply, last first; edits must not overlap
edits.sort((a, b) => b.start - a.start || b.end - a.end);
for (let i = 1; i < edits.length; i++) if (edits[i].end > edits[i - 1].start) throw new Error(`overlapping edits at ${edits[i].start}`);
let out = js;
for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);

// the result must still parse, and must hold no bare use of a state name at the top level
const check = acorn.parse(out, { ecmaVersion: "latest", sourceType: "script", ranges: true });
const m2 = eslintScope.analyze(check, { ecmaVersion: 2022, sourceType: "script" });
for (const name of STATE) {
  if (m2.globalScope.set.has(name)) throw new Error(`"${name}" is still declared at the top level`);
  if (m2.globalScope.through.some(r => r.identifier.name === name)) throw new Error(`a bare "${name}" is left over`);
}

fs.writeFileSync(outFile, html.slice(0, jsStart) + out.replace(STAND_IN, PLACE) + html.slice(close));
const total = Object.values(counts).reduce((a, b) => a + b, 0);
console.log(`${STATE.length} variables gathered into "${OBJ}", ${total} uses rewritten`);
console.log(Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", "));
