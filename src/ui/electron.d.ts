// Tells the React side what the preload script exposes.
export { };
type IpcResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

type LocalIPResult =
  | { ok: true; ips: string[] }
  | { ok: false; error: string }

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
      // listDirectory: (cwd: string) => Promise<{ ok: boolean; output: string }>;
      runSetup: (folder: string) => Promise<IpcResult>;

      onSetupLog: (onLog: (text: string) => void) => () => void;

      getLocalIPs: () => Promise<LocalIPResult>;

      setHostIp: (folder: string, hostIp: string) => Promise<IpcResult>;

      getDrives: () => Promise<string[]>;

      selectZip: () => Promise<string | null>;

      extractZip: (folder: string, zipPath: string) => Promise<IpcResult>;

      extractEpaath: (drive: string, zipPath: string) => Promise<IpcResult>;

      extractS3Zip: (folder: string, zipPath: string) => Promise<IpcResult>;

      // electron.d.ts
      onEpaathLog: (cb: (text: string) => void) => () => void;

      dockerUp: (folder: string, drive: string) => Promise<IpcResult>;

      onBuildLog: (cb: (text: string) => void) => () => void;

      s3Sync: (folder: string) => Promise<IpcResult>;

      onS3Log: (cb: (text: string) => void) => () => void;

      dockerStatus: (folder: string) => Promise<IpcResult>;

      openWebsite: (folder: string) => Promise<IpcResult>;
    };
  }
}