import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
// export type lsResult = { ok: boolean, output: string }

contextBridge.exposeInMainWorld("electronAPI", {
    // invoke() returns a Promise that resolves with the handler's return value in main
    selectFolder: (): Promise<string | null> => ipcRenderer.invoke("dialog:selectFolder"),

    // listDirectory: (cwd: string) : Promise<lsResult> => ipcRenderer.invoke("shell:ls",cwd)
    runSetup: (folder: string) => ipcRenderer.invoke("setup:run", folder),

    onSetupLog: (onLog: (text: string) => void) => {
        const listener = (_e: IpcRendererEvent, text: string) => onLog(text);
        ipcRenderer.on("setup:log", listener);
        return () => ipcRenderer.removeListener("setup:log", listener); // unsubscribe
    },

    getLocalIPs: () => ipcRenderer.invoke("env:getLocalIPs"),

    setHostIp: (folder: string, hostIp: string) => ipcRenderer.invoke("env:setHostIp", folder, hostIp),

    getDrives: (): Promise<string[]> =>
        ipcRenderer.invoke("drive:list"),

    extractZip: (folder: string, zipPath: string) =>
        ipcRenderer.invoke("project:extractZip", folder, zipPath),

    selectZip: (): Promise<string | null> =>
        ipcRenderer.invoke("dialog:selectZip"),

    extractEpaath: (drive: string, zipPath: string) =>
        ipcRenderer.invoke("epaath:extract", drive, zipPath),

    onEpaathLog: (cb: (text: string) => void) => {
        const listener = (_e: IpcRendererEvent, text: string) => cb(text);
        ipcRenderer.on("epaath:log", listener);
        return () => ipcRenderer.removeListener("epaath:log", listener);
    },
    extractS3Zip: (folder: string, zipPath: string) =>
        ipcRenderer.invoke("s3:extractZip", folder, zipPath),

    dockerUp: (folder: string, drive: string) => ipcRenderer.invoke("docker:up", folder, drive),

    onBuildLog: (cb: (text: string) => void) => {
        const listener = (_e: IpcRendererEvent, text: string) => cb(text);
        ipcRenderer.on("build:log", listener);
        return () => ipcRenderer.removeListener("build:log", listener);
    },

    s3Sync: (folder: string) => ipcRenderer.invoke("s3:sync", folder),

    onS3Log: (cb: (text: string) => void) => {
        const listener = (_e: IpcRendererEvent, text: string) => cb(text);
        ipcRenderer.on("s3:log", listener);
        return () => ipcRenderer.removeListener("s3:log", listener);
    },

    dockerStatus: (folder: string) => ipcRenderer.invoke("docker:status", folder),

    openWebsite: (folder: string) => ipcRenderer.invoke("website:open", folder),
})