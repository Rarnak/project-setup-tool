import fs from "node:fs/promises"
import path from "node:path"
import { Log, psQuote } from "../main.js"
import { runPowerShell } from "./psRunner.js"

type IpcResult = { ok: true, message: string } | { ok: false, error: string }

export async function extractZipFile(zipPath: unknown, destDir: string, log?: Log): Promise<IpcResult> {
    if (typeof zipPath !== "string" || !path.isAbsolute(zipPath) || path.extname(zipPath).toLowerCase() !== ".zip") {
        return {
            ok: false,
            error: "Select a .zip file."
        }
    }

    try {
        if (!(await fs.stat(zipPath)).isFile()) return { ok: false, error: `Not a file: ${zipPath}.` }
    } catch {
        return {
            ok: false,
            error: `File not found: ${zipPath}.`
        }
    }

    try {
        await fs.mkdir(destDir, { recursive: true })
    } catch (err) {
        return {
            ok: false,
            error: `Count not create ${destDir}. ${err instanceof Error ? err.message : String(err)}`
        }
    }

    let output = "";
    const result = await runPowerShell(
        `& "$env:SystemRoot/System32/tar.exe" -xvf ${psQuote(zipPath)} -C ${psQuote(destDir)}`,
        (text) => {
            output += text; // in order to return the message even in failure
            log?.(text);    
        },
    );

    return result.ok
        ? { ok: true, message: `Extracted ${path.basename(zipPath)} to ${destDir}` }
        : { ok: false, error: output.trim().split("\n").slice(-3).join("\n") || "Extraction failed." };
}