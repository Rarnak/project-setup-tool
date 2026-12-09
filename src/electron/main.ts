import { app, BrowserWindow, dialog, ipcMain, type OpenDialogOptions } from "electron";
import path from "node:path";
import fs from "node:fs/promises"
import { execFile } from "node:child_process"; // required for executing shell commands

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
}