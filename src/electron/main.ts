import { app, BrowserWindow } from "electron";
import path from "node:path";

app.on('ready', ()=>{
    const mainWindow = new BrowserWindow({
        width:800,
        height:600,
        resizable:false,
    });
    mainWindow.loadFile(path.join(app.getAppPath(),'dist-react','index.html'))
})