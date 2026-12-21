import { app } from "electron"
import path from "node:path"
import { spawn } from "node:child_process"

export const SEVEN_ZIP = app.isPackaged
    ? path.join(process.resourcesPath, "7zip", "7zip.exe")
    : path.join(app.getAppPath(), "resources", "7zip", "7zip.exe")

export function runSevenZip(args: string[], onOutput: (text: string) => void): Promise<{ ok: boolean; code: number | null }> {
    return new Promise((resolve) => {
        const child = spawn(SEVEN_ZIP, args, { windowsHide: true });
        child.stdout.on("data", (chunk) => onOutput(chunk.toString()));
        child.stderr.on("data", (chunk) => onOutput(chunk.toString()));
        child.on("error", (err) => { onOutput(`${err.message}\n`); resolve({ ok: false, code: null }); });
        // 7-Zip exit codes: 0 = success, 1 = warning
        // 2 or more = fatal error
        child.on("close", (code) => resolve({ ok: code === 0 || code === 1, code }));
    });
}
