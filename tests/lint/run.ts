import { execFile } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");

// Plain text: VS Code asks the tools for colors, which cut the messages
const { FORCE_COLOR: _color, ...inherited } = process.env;
const env = { ...inherited, NO_COLOR: "1" };

/** Run a command at the root of the project: what it says, and if it accepts the code. */
export function run(
  command: string,
  ...args: string[]
): Promise<{ passed: boolean; output: string }> {
  return new Promise((done) => {
    execFile(
      command,
      args,
      { cwd: root, env, maxBuffer: 2 ** 26 },
      (error, stdout, stderr) => {
        done({ passed: error === null, output: `${stdout}${stderr}` });
      }
    );
  });
}
