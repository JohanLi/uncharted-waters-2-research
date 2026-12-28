import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { repoRoot, writeJson } from "../../scripts/shared.js";
import { writeGeneralMessageCallSites } from "./general-messages.js";
import { analyzeStoryScriptVmExecutable } from "./main-exe.js";
import { writeReadableFormats } from "./readable-formats.js";
import { disassembleStoryScript } from "./snr.js";

export async function run(): Promise<void> {
  const output = join(repoRoot, "dialog-system/scripts/output");
  await mkdir(output, { recursive: true });
  const storyScripts = await Promise.all(
    Array.from({ length: 7 }, async (_, storyScriptId) =>
      disassembleStoryScript(
        storyScriptId,
        await readFile(join(repoRoot, `raw/SNR${storyScriptId}.DAT`)),
        await readFile(join(repoRoot, `raw/SNR${storyScriptId}.MES`)),
      ),
    ),
  );
  await writeJson(join(output, "story-scripts.json"), storyScripts);
  await writeJson(
    join(output, "main-exe-vm.json"),
    analyzeStoryScriptVmExecutable(
      await readFile(join(repoRoot, "raw/MAIN.EXE")),
    ),
  );
  await writeGeneralMessageCallSites(output);
  await writeReadableFormats(output, storyScripts);
}
if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
