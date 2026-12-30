// Builds plugins/shunt into dist/SHUNT.OPL.
import { join } from "node:path";
import { ROOT, buildPlugin } from "./sdk.mjs";

const { out, output } = buildPlugin("plugins/shunt", join(ROOT, "dist", "SHUNT.OPL"));
if (output) console.log(output);
console.log(`Built: ${out}`);
