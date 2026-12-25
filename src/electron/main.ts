import { app, BrowserWindow, dialog, ipcMain, type OpenDialogOptions, Tray, Menu, nativeImage, shell } from "electron";
import path from "node:path";
import fs from "node:fs/promises" // promise based version of nodes file system module
// import { execFile } from "node:child_process"; // required for executing shell commands
import { existsSync } from "node:fs";
import { runPowerShell } from "./services/psRunner.js";
import { isValidHost, setEnvValue, createFromExample } from "./services/envFile.js";
import { setComposeDrive } from "./services/composeFile.js";
import { getLocalIPs } from "./services/network.js";
import { runSevenZip } from "./services/sevenZip.js";

export type Log = (text: string) => void

type IpcResult = { ok: true, message: string } | { ok: false, error: string }
const BACKEND_URL = "https://dev2026.outlines-rnd.com/edutech-nepal/edutech-backend.git"
const FRONTEND_URL = "https://dev2026.outlines-rnd.com/edutech-nepal/school-website.git"
const FRONTEND_BRANCH = "pageRedirectBranch"
const BACKEND_BRANCH = "sagun_docker"
// Wraps a value in single quotes for PowerShell (a literal ' is doubled)
export const psQuote = (s: string) => `'${s.replace(/'/g, "''")}'`; // powershell quote
// retry delay for db migrations
const sleep = (seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000))

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false


function createTray() {
    // The icon must be a real file on disk. Use a .ico on Windows
    const iconPath = app.isPackaged
        ? path.join(process.resourcesPath, "tray.ico")
        : path.join(app.getAppPath(), "build", "icon.ico")

    tray = new Tray(nativeImage.createFromPath(iconPath))
    tray.setToolTip("Project Setup Tool")
    const contextMenu = Menu.buildFromTemplate([
        { label: "Open", click: () => showWindow() },
        { type: "separator" },
        { label: "Quit", click: () => { app.quit() } },
    ])
    tray.setContextMenu(contextMenu)
    tray.on("click", showWindow); // left-click restores the window
}
function showWindow() {
    if (!mainWindow || mainWindow.isDestroyed()) return

    if (mainWindow.isMinimized()) {
        mainWindow.restore()
    }
    mainWindow?.show()
    mainWindow?.focus()
}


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
    const result = await runSevenZip(
        [
            "x", zipPath,          // x = extract with full paths
            `-o${destDir}`,        // output folder
            "-spe",                // eliminate duplicate root folder
            "-y",                  // answer "yes" to prompts
            "-aoa",                // overwrite existing files without asking
            "-bb1",                // print each file name as it is extracted
            "-bsp0",               // no percentage spam; use -bsp1 if you want it
        ],
        (text) => {
            output += text;
            log?.(text);
        },
    );

    return result.ok
        ? { ok: true, message: `Extracted ${path.basename(zipPath)} to ${destDir}` }
        : { ok: false, error: output.trim().split("\n").slice(-3).join("\n") || "Extraction failed." };
}

// run git clone inside cwd.
function gitClone(log: Log, url: string, opts: { cwd: string; branch?: string; target?: string }) {
    const branch = opts.branch ? `-b ${psQuote(opts.branch)} ` : ""; // checks out the given branch
    const target = opts.target ? ` ${psQuote(opts.target)}` : "";   // clones into the target folder
    return runPowerShell(`git clone ${branch}${psQuote(url)}${target}`, log, opts.cwd);
}

ipcMain.handle("project:extractZip", async (event, folder: unknown, zipPath: unknown) => {

    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Select a destination folder first." };
    }

    const log: Log = (text) => event.sender.send("setup:log", text);
    return extractZipFile(zipPath, folder, log);
});

ipcMain.handle("setup:run", async (event, folder: unknown) => {
    // every log is pushed to the line that clicked clone button
    const log: Log = (text) => event.sender.send("setup:log", text)

    // check if the app is running on another platform
    if (process.platform !== "win32") {
        return { ok: false, error: "Windows OS Required." }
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

    const edutechDir = path.join(folder, "edutech")
    const backendDir = path.join(edutechDir, "edutech-backend")
    const mediaDir = path.join(edutechDir, "edutech-media")
    const frontendDir = path.join(backendDir, "school-website")

    log(`Destination : ${folder}`)

    // create edutech folder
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

    return { ok: true, message: "Project setup completed successfully" }
})

ipcMain.handle("env:getLocalIPs", () => {
    try {
        const ips = getLocalIPs()

        return { ok: true, ips }
    } catch (err) {
        return {
            ok: false,
            error: err instanceof Error ? err.message : "Failed to detect local IP addresses."
        }
    }
})

ipcMain.handle("env:setHostIp", async (_event, folder: unknown, hostIp: unknown) => {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Select a destination folder first" }
    }

    if (typeof hostIp !== "string" || !isValidHost(hostIp.trim())) {
        return { ok: false, error: "Enter a valid IPv4 adress or host name" }
    }
    const backendDir = path.join(folder, "edutech", "edutech-backend")
    const envFiles = [
        {
            dir: backendDir,
            source: ".env.docker.example",
            target: ".env"
        },
        {
            dir: path.join(backendDir, "react-app", "content-writer"),
            source: ".env.docker.example",
            target: ".env"
        },
        {
            dir: path.join(backendDir, "school-website", "edutech-website"),
            source: "env.local.sample",
            target: ".env.local"
        }
    ]

    try {

        for (const file of envFiles) {
            const source = path.join(file.dir, file.source)
            const target = path.join(file.dir, file.target)

            if (!existsSync(file.dir)) {
                return { ok: false, error: `Folder not found: ${file.dir}` }
            }

            if (!existsSync(target)) {
                if (!existsSync(source)) {
                    return {
                        ok: false,
                        error: `Neither .env nor .env.docker.example found in ${file.dir}. Check that the project was extracted/cloned correctly.`
                    }
                }
                await createFromExample(source, target)
            }

            if (!(await fs.stat(target)).isFile()) {
                return {
                    ok: false,
                    error: `Expected a file but found a directory: ${target}`
                }
            }

            await setEnvValue(target, "HOST_IP", hostIp.trim())
        }
        return {
            ok: true,
            message: `HOST_IP set to ${hostIp.trim()} in both .env files`
        }
    } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
})


// Get accesible windows drives and list them in ui
ipcMain.handle("drive:list", async () => {
    // available drives
    const drives: string[] = []
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
        const drive = `${letter}:\\`

        try {
            // check whether the drive exists and is accessible
            await fs.access(drive)

            drives.push(drive)
        } catch {
            // ignore unavailable drivers
        }
    }
    return drives
})

// open windows file picker to select the zip file
ipcMain.handle("dialog:selectZip", async (event) => {

    // idenfity the electron window 
    const win = BrowserWindow.fromWebContents(event.sender)

    // file selection dialog configuration
    const options: OpenDialogOptions = {
        title: "Select a .zip file",

        // Allow selecting a single file
        properties: ["openFile"],
        // show zip files in the file picker
        filters: [{
            name: "ZIP files",
            extensions: ["zip"]
        }]
    }
    // attach dialog to the current window when available
    const result = win
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
    // dialog is closed without file selection
    if (result.canceled) return null
    // return the first selected files absolute path
    return result.filePaths[0] ?? null
})

// receive the selected drive and zip file path from ui
ipcMain.handle("epaath:extract", async (event, drive: unknown, zipPath: unknown) => {
    if (typeof drive !== "string" || !/^[A-Z]:\\$/i.test(drive)) {
        return {
            ok: false, error: "Invalid drive selected"
        }
    }

    // ensuring the file path is absolute and extension is .zip
    if (
        typeof zipPath !== "string" ||
        !path.isAbsolute(zipPath) ||
        path.extname(zipPath).toLowerCase() !== ".zip"
    ) {
        return {
            ok: false,
            error: "Invalid zip file path"
        }
    }

    try {
        // accesibility check before extraction
        await fs.access(drive)

        // if (existsSync(destination)) {
        //     return {
        //         ok: false,
        //         error: `${destination} already exists`
        //     }
        // }
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error
                ? error.message
                : String(error)
        }
    }

    const log: Log = (text) => event.sender.send("epaath:log", text);

    const destination = path.join(drive, "epaath")

    return extractZipFile(zipPath, destination, log);
})

ipcMain.handle("s3:extractZip", async (event, folder: unknown, zipPath: unknown) => {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Select a destination folder first." };
    }

    // "C:\project\" -> "C:\"
    const driveRoot = path.parse(folder).root;

    const log: Log = (text) => event.sender.send("s3:log", text);

    const destination = path.join(driveRoot, "edutech-media")
    return extractZipFile(zipPath, destination, log);
});

ipcMain.handle("docker:up", async (event, folder: unknown, drive: unknown) => {
    const log: Log = (text) => event.sender.send("build:log", text)

    if (process.platform !== "win32") {
        return { ok: false, error: "Windows OS Required." }
    }

    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return {
            ok: false,
            error: "Select a destination folder first."
        }
    }

    if (typeof drive !== "string" || !/^[A-Z]:\\$/i.test(drive)) {
        return { ok: false, message: "Invalid drive selected" };
    }

    const rootDir = path.join(folder, "edutech", "edutech-backend")

    const run = (command: string) => runPowerShell(command, log, rootDir)

    // check docker
    log("\n== CHECKING DOCKER ==\n");
    log("[INFO] Checking Docker availability...\n");
    // empty call back to discard the output
    const info = await runPowerShell("docker info *> $null", () => { }, rootDir)
    if (!info.ok) {
        const message =
            "Docker is unavailable. Please start Docker Desktop and try again.\n" +
            "If not installed, download Docker Desktop from:\n" +
            "https://www.docker.com/products/docker-desktop/";
        log(`[ERROR] ${message}\n`);
        return { ok: false, error: message };
    }
    log("[SUCCESS] Docker is running.\n");

    // set the drive for docker compose
    log("\n== SETTING MEDIA DRIVE ==\n");
    try {
        // drive is "D:\" here, so [0] is the letter
        const changed = await setComposeDrive(path.join(rootDir, "docker-compose.yml"), drive[0]);
        log(`[INFO] Drive set to ${drive[0].toUpperCase()}: on ${changed} volume line(s).\n`);
    } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        log(`[ERROR] Could not update docker-compose.yml: ${reason}\n`);
        return { ok: false, message: "Could not update docker-compose.yml." };
    }

    // start docker compose
    log("\n== BUILDING AND STARTING CONTAINERS ==\n");
    log("[INFO] Running: docker compose up -d --build\n");
    log("[INFO] This may take several minutes...\n");
    if (!(await run("docker compose up -d --build")).ok) {
        return { ok: false, error: "Docker Compose failed." };
    }
    log("[SUCCESS] Docker Compose started successfully.\n");

    // wait for postgresql
    log("\n== WAITING FOR POSTGRESQL DATABASE ==\n");
    const maxRetries = 60;
    const retryDelay = 5; // seconds
    let dbReady = false;
    log("[INFO] Waiting for PostgreSQL to become ready...\n");
    for (let i = 1; i <= maxRetries; i++) {
        log(`[INFO] PostgreSQL readiness check: Attempt ${i} of ${maxRetries}\n`);

        if ((await run("docker compose exec -T local-db pg_isready -h 127.0.0.1")).ok) {
            dbReady = true
            log("[SUCCESS] PostgreSQL is accepting connections!\n");
            break
        }

        if (i < maxRetries) {
            log(`[WARNING] PostgreSQL is not ready. Retrying in ${retryDelay} seconds...\n`)
            await sleep(retryDelay)
        }
    }
    if (!dbReady) {
        log(`[ERROR] PostgreSQL did not become ready after ${maxRetries} attempts.\n`);
        return { ok: false, error: `PostgreSQL did not become ready after ${maxRetries} attempts.` };
    }

    // run db migrations
    log("\n== RUNNING LARAVEL DATABASE MIGRATIONS ==\n");
    log("[INFO] Executing: php artisan migrate --force\n");
    if (!(await run("docker compose exec -T app php artisan migrate --force")).ok) {
        return { ok: false, error: "Database migration failed." }
    }
    log("[SUCCESS] Database migrations completed successfully!\n");
    // show container status
    log("\n== DOCKER CONTAINER STATUS ==\n");
    log("[INFO] Listing project containers...\n");

    await run("docker compose ps")

    return { ok: true, message: "Build project completed." }
})

ipcMain.handle("s3:sync", async (event, folder: unknown) => {
    const log: Log = (text) => event.sender.send("s3:log", text)

    if (process.platform !== "win32") {
        return { ok: false, error: "Windows OS Required." }
    }

    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return {
            ok: false,
            error: "Select a destination folder first"
        }
    }

    const rootDir = path.join(folder, "edutech", "edutech-backend")

    const run = (command: string) => runPowerShell(command, log, rootDir)

    // run all sync script
    log("\n== RUNNING DATA SYNCHRONIZATION ==\n");
    log("[INFO] Executing run-all-sync.sh inside Laravel container...\n");
    const sync = await run('docker compose exec -T app bash -lc "bash ./run-all-sync.sh"')
    if (sync == null) {
        return { ok: false, error: "Could not run the sync" }
    }
    if (sync.ok) {
        log("[SUCCESS] All synchronization tasks completed successfully!\n");
    } else {
        // Some files failed to download. Not treated as an error, but the user is told.
        log(`[WARNING] Sync finished with warnings (exit code ${sync.code}). Some files may not have downloaded.\n`);
    }
    return { ok: true, message: "Data synchronisation finished." }
})

ipcMain.handle("docker:status", async (_event, folder: unknown) => {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Select a destination folder first." }
    }

    const rootDir = path.join(folder, "edutech", "edutech-backend")
    const frontendDir = path.join(rootDir, "school-website")

    let ps = ""
    const result = await runPowerShell("docker compose ps", (t) => { ps += t }, rootDir)

    if (!result.ok) {
        return {
            ok: false,
            error: ps.trim() || "Could not retrieve Docker Status"
        }
    }

    let hostIp = "(not found)"
    try {
        const env = await fs.readFile(path.join(rootDir, ".env"), "utf8")
        hostIp = env.match(/^HOST_IP=(.*)$/m)?.[1].trim() || hostIp;
    } catch (err) {
        // ENOENT = file missing; anything else (e.g. EACCES) is shown as its own message
        const code = (err as NodeJS.ErrnoException).code;
        hostIp = code === "ENOENT"
            ? "(.env not found)"
            : `(could not read .env: ${err instanceof Error ? err.message : String(err)})`;
    }
    const message = [
        "== DOCKER CONTAINER STATUS ==",
        ps.trim() || "No containers found.",
        "",
        "== EDUTECH SETUP SUMMARY ==",
        `Project Root : ${rootDir}`,
        `Git Branch   : ${FRONTEND_BRANCH}`,
        `Host IP      : ${hostIp}`,
        `Frontend     : ${frontendDir}`,
        "",
        // "Useful Docker commands:",
        // "  docker compose ps",
        // "  docker compose logs -f",
        // "  docker compose logs -f app",
        // "  docker compose exec app bash",
        // "  docker compose restart",
        // "  docker compose down",
    ].join("\n");

    return { ok: true, message };
})

ipcMain.handle("website:open", async (_event, folder: unknown) => {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) {
        return { ok: false, error: "Invalid project folder." }
    }
    const envPath = path.join(folder, "edutech", "edutech-backend", ".env")

    try {
        const env = await fs.readFile(envPath, "utf8")
        const hostIp = env.match(/^HOST_IP=(.*)$/m)?.[1].trim()

        if (!hostIp || !isValidHost(hostIp)) {
            return { ok: false, error: "Invalid or missing HOST_IP." }
        }

        const url = `http://${hostIp}:3000`

        await shell.openExternal(url)

        return { ok: true, message: `Opened ${url}` }
    } catch (err) {
        return {
            ok: false,
            error: err instanceof Error ? err.message : String(err)
        }
    }
})

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 800,
        height: 700,
        resizable: false,
        webPreferences: {
            // preload runs before the main and rendered process and bridge them
            preload: path.join(app.getAppPath(), "dist-electron", "preload.cjs")
        },
    })
    mainWindow.loadFile(path.join(app.getAppPath(), "dist-react", "index.html"))

    mainWindow.on("minimize", () => {
        mainWindow?.hide()
    })

    mainWindow.on("close", (e) => {
        if (!isQuitting) {    // the X button: hide instead of closing
            e.preventDefault();
            mainWindow?.hide();
        }
    });

    // IPC Folder Picker
    ipcMain.handle("dialog:selectFolder", async (event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        Menu.setApplicationMenu(null)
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
}

const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
    app.quit()
} else {
    app.on("second-instance", () => {
        showWindow()
    })
    app.on("before-quit", () => { isQuitting = true; });

    app.whenReady().then(() => { createWindow(); createTray(); })
}
