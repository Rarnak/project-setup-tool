import { spawn } from "node:child_process";

// run a powershell cmd and strem the output to onOutput as it arrives
// cwd = the folder in which the script runs
export function runPowerShell(
    script: string,
    onOutput: (text: string) => void,
    cwd?: string
): Promise<{ ok: boolean, code: number | null }> {
    // powershell exit git's exit code, i.e. a failed clone counts as a failure
    const wrapped = `$ProgressPreference = 'SilentlyContinue'\n${script}\nif ($LASTEXITCODE) { exit $LASTEXITCODE }`;

    // using base64 to avoid quoting problems with spaces/quotes in paths
    const encoded = Buffer.from(wrapped, "utf16le").toString("base64")

    return new Promise((resolve) => {
        const child = spawn(
            "powershell.exe",
            [
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-OutputFormat",
                "Text",
                "-EncodedCommand",
                encoded
            ],
            { windowsHide: true, cwd },
        )

        // git prints progress to stderr, forward both streams
        child.stdout.on("data",(d) => onOutput(d.toString())) // chunk, toString is required as Buffer(raw bytes)
        child.stderr.on("data", (d) => onOutput(d.toString())) // output
        child.on("error",(err) => { onOutput(`${err.message}\n`); resolve({ok:false, code: null})})
        child.on("close", (code) => resolve({ok: code === 0, code}))
        // git prints its progress to stderr, so forward both streams
        child.stdout.on("data", (d) => onOutput(d.toString()));
        child.stderr.on("data", (d) => onOutput(d.toString()));
        child.on("error", (err) => { onOutput(`${err.message}\n`); resolve({ ok: false, code: null }); });
        child.on("close", (code) => resolve({ ok: code === 0, code }));
    })

}