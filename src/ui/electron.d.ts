// Tells the React side what the preload script exposes.
export { };

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
      // listDirectory: (cwd: string) => Promise<{ ok: boolean; output: string }>;
      runSetup: (folder: string) => Promise<{ ok: boolean; error?: string }>;

      onSetupLog: (onLog: (text: string) => void) => () => void;

      setHostIp: (folder: string, hostIp: string) => Promise<{ ok: boolean; message: string }>;

      getDrives: () => Promise<string[]>;

      selectZip: () => Promise<string | null>;

      extractEpaath: (drive: string, zipPath: string) => Promise<{ ok: boolean; message: string; }>;

      dockerUp: (folder: string) => Promise<{ ok: boolean; error?: string }>;

      onBuildLog: (cb: (text: string) => void) => () => void;
    };
  }
}