import { app, BrowserWindow, dialog, ipcMain, type OpenDialogOptions } from "electron";
import path from "node:path";
import fs from "node:fs/promises" // promise based version of nodes file system module
// import { execFile } from "node:child_process"; // required for executing shell commands
import { existsSync } from "node:fs";
import { runPowerShell } from "./services/psRunner.js";
import { isValidHost, setEnvValue, createFromExample } from "./services/envFile.js";
const BACKEND_URL = "https://dev2026.outlines-rnd.com/edutech-nepal/edutech-backend.git"
const FRONTEND_URL = "https://dev2026.outlines-rnd.com/edutech-nepal/school-website.git"
const FRONTEND_BRANCH = "pageRedirectBranch"
const BACKEND_BRANCH = "sagun_docker"

type Log = (text: string) => void

// Wraps a value in single quotes for PowerShell (a literal ' is doubled)
const psQuote = (s: string) => `'${s.replace(/'/g, "''")}'`; // powershell quote
ipcMain.handle("env:setHostIp", async (_event, folder: unknown, hostIp: unknown) => {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, message: "Select a destination folder first" }
    }

    if (typeof hostIp !== "string" || !isValidHost(hostIp.trim())) {
        return { ok: false, message: "Enter a valid IPv4 adress or host name" }
    }
    const backendDir = path.join(folder, "edutech", "edutech-backend")
    const envDirs = [
        backendDir,
        path.join(backendDir, "react-app", "content-writer")
    ]

    try {

        for (const dir of envDirs) {
            const source = path.join(dir, ".env.docker.example")
            const target = path.join(dir, ".env")

            await createFromExample(source, target)
            await setEnvValue(target, "HOST_IP", hostIp.trim())
        }
        return {
            ok: true, 
            message: `HOST_IP set to ${hostIp.trim()} in both .env files`
        }
    } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : String(err) }
    }
})

// run git clone inside cwd.
function gitClone(log: Log, url: string, opts: { cwd: string; branch?: string; target?: string }) {
    const branch = opts.branch ? `-b ${psQuote(opts.branch)} ` : ""; // checks out the given branch
    const target = opts.target ? ` ${psQuote(opts.target)}` : "";   // clones into the target folder
    return runPowerShell(`git clone ${branch}${psQuote(url)}${target}`, log, opts.cwd);
}
ipcMain.handle("setup:run", async (event, folder: unknown) => {
    // every log is pushed to the line that clicked clone button
    const log: Log = (text) => event.sender.send("setup:log", text)

    // check if the app is running on another platform
    if (process.platform !== "win32") {
        return { ok: false, error: "Setup only runs on Windows." }
    }

    // validating the folder that comes from the renderer
    // check if it is string or if the string is absolute path and not relative path
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Setup a destination folder first." }
    }
    try {
        if (!(await fs.stat(folder)).isDirectory()) {
            return { ok: false, error: `Not a directory: ${folder}` }
        }
    } catch {
        return { ok: false, error: `Folder does not exist :${folder}` }
    }

    // pick drive: D if it exists, otherwise C:
    // const drive = existsSync("D:\\") ? "D:\\" : "C:\\" // check if the D: drive exists
    const edutechDir = path.join(folder, "edutech")
    const backendDir = path.join(edutechDir, "edutech-backend")
    const mediaDir = path.join(edutechDir, "edutech-media")
    const frontendDir = path.join(backendDir, "school-website")

    log(`Destination : ${folder}`)

    // ---- 1. Create the edutech folder (no error if it already exists) ----
    try {
        await fs.mkdir(edutechDir, { recursive: true });
    } catch (err) {
        return { ok: false, error: `Could not create edutech folder: ${err instanceof Error ? err.message : err}` };
    }

    // clone the backend repo if the folder is missing
    log("\n== Backend ==\n")
    if (existsSync(backendDir)) {
        log(`edutech-backend already exists, skipping clone.\n`)
    } else {
        log(`edutech-backend not found, cloning...\n`)
        const result = await gitClone(log, BACKEND_URL, { cwd: edutechDir, branch: BACKEND_BRANCH, target: backendDir })
        // target ensures the backend repo is cloned into the backendDir
        if (!result.ok) return { ok: false, error: "Backend clone failed." }
    }

    // create a media folder if it does not exist
    log("\n== Media ==\n")
    if (existsSync(mediaDir)) {
        log(`edutech-media folder already exists, skipping\n`)
    } else {
        try {
            await fs.mkdir(mediaDir);
            log(`Created ${mediaDir}\n`)
        } catch (err) {
            return { ok: false, error: `Count not create edutech_media: ${err instanceof Error ? err.message : err}` }
        }
    }

    // clone the frontend repo instead the folder we selected
    log("\n== Frontend ==\n")
    // name dependency issue might occur here is the repo name is changed from "school-website" to anything else
    // check whether the folder exists
    await fs.mkdir(frontendDir, { recursive: true })

    // check if the folder is empty
    const entries = await fs.readdir(frontendDir)

    if (entries.length === 0) {
        log(`cloning branch ${FRONTEND_BRANCH} into ${frontendDir}`)
        const result = await gitClone(log, FRONTEND_URL, { cwd: backendDir, branch: FRONTEND_BRANCH, target: frontendDir })
        if (!result.ok) return { ok: false, error: "Frontend clone failed." };
    }

    // if (existsSync(frontendDir)) {
    //     log(`school-website already exists, skipping clone.\n`)
    // } else {
    //     log(`Cloning branch ${FRONTEND_BRANCH} into ${folder}...\n`)
    //     const result = await gitClone(log, FRONTEND_URL, { cwd: folder, branch: FRONTEND_BRANCH });
    //     if (!result.ok) return { ok: false, error: "Frontend clone failed." };
    // }

    return { ok: true }
})

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        resizable: false,
        webPreferences: {
            // preload runs before the main and rendered process and bridge them
            preload: path.join(app.getAppPath(), "dist-electron", "preload.cjs")
        },
    })
    mainWindow.loadFile(path.join(app.getAppPath(), "dist-react", "index.html"))

    // IPC Folder Picker
    ipcMain.handle("dialog:selectFolder", async (event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        const options: OpenDialogOptions = {
            properties: ["createDirectory", "openDirectory"]
            // specify the dialog to pick directories and not files
        }
        const result = win ?
            await dialog.showOpenDialog(win, options)
            : await dialog.showOpenDialog(options)
        // if user cancels then returns null
        if (result.canceled) return null
        return result.filePaths[0]
    })

    // ipc runs ls for the directory
    // ipcMain.handle("shell:ls", async (_event, cwd: unknown) => {
    //     // validate the data coming from renderer first
    //     if (typeof cwd != "string" || cwd.trim() === "") {
    //         return { ok: false, output: "No folder selected." }
    //     }
    //     try {
    //         const stat = await fs.stat(cwd)
    //         if (!stat.isDirectory()) {
    //             return { ok: false, output: `Not a directory:${cwd}` }
    //         }
    //     } catch {
    //         return { ok: false, output: `Folder does not exist: ${cwd}` }
    //     }

    //     const [file, args] = process.platform === "win32" ?
    //         ["cmd.exe", ["/c", "dir"]] :
    //         ["ls", ["-1sh"]]

    //     // execFile does not spawn a shell and tags args as array
    //     return new Promise<{ ok: boolean, output: string }>((resolve) => {
    //         execFile(file, args, { cwd, windowsHide: true }, (error, stdout, stderr) => {
    //             if (error) {
    //                 resolve({ ok: false, output: stderr || error.message })
    //             } else {
    //                 resolve({ ok: true, output: stdout })
    //             }
    //         })
    //     })
    // })
}

app.on("ready", createWindow)