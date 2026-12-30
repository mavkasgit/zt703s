// Finds LLVM clang (wasm32 target) and wasm-ld for building OpenOSC plugins.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

const exe = process.platform === "win32" ? ".exe" : "";

function defaultDirs() {
  const dirs = [];
  const local = process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local");
  dirs.push(join(local, "Programs", "LLVM", "bin"));
  if (process.platform === "win32") {
    dirs.push("C:\\Program Files\\LLVM\\bin", join(process.env.ProgramFiles || "C:\\Program Files", "LLVM", "bin"));
  }
  dirs.push("/usr/bin", "/usr/local/bin", "/opt/homebrew/opt/llvm/bin");
  return dirs;
}

function run(program, args) {
  const { status, stdout, stderr, error } = spawnSync(program, args, { encoding: "utf8" });
  return { ok: !error && status === 0, text: `${stdout ?? ""}${stderr ?? ""}` };
}

function candidates(envName, base) {
  const list = [];
  if (process.env[envName]) list.push(process.env[envName]);
  for (const dir of defaultDirs()) list.push(join(dir, `${base}${exe}`));
  list.push(base);
  for (let v = 30; v >= 15; v -= 1) list.push(`${base}-${v}`);
  return list;
}

export function findToolchain() {
  const clang = candidates("CLANG", "clang").find((program) => / wasm32 /.test(run(program, ["--print-targets"]).text));
  if (!clang) {
    throw new Error(
      "No clang with the wasm32 target found. Install LLVM 22.1.8 (clang + wasm-ld) or set CLANG to its path.",
    );
  }
  const linker = candidates("WASM_LD", "wasm-ld").find((program) => run(program, ["--version"]).ok);
  if (!linker) {
    throw new Error("wasm-ld not found. Install LLVM lld or set WASM_LD to its path.");
  }
  return { clang, linker };
}

export function toolchainEnv(tools = findToolchain()) {
  return { ...process.env, CLANG: tools.clang, WASM_LD: tools.linker };
}

export function hasFile(path) {
  return existsSync(path);
}
