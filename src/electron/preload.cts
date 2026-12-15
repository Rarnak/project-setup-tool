import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
// export type lsResult = { ok: boolean, output: string }

// Expose ONLY specific, narrow functions to the renderer.
// Never expose `ipcRenderer` itself, or any page could send arbitrary messages to main.
// Docs: https://www.electronjs.org/docs/latest/api/context-bridge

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

    setHostIp: (folder: string, hostIp: string) => ipcRenderer.invoke("env:setHostIp", folder, hostIp),

    getDrives: (): Promise<string[]> =>
        ipcRenderer.invoke("drive:list"),

    selectZip: (): Promise<string | null> =>
        ipcRenderer.invoke("dialog:selectZip"),

    extractEpaath: (drive: string, zipPath: string) =>
        ipcRenderer.invoke("epaath:extract", drive, zipPath),
})