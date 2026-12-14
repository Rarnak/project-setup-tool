// Tells the React side what the preload script exposes.
export { };

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
      // listDirectory: (cwd: string) => Promise<{ ok: boolean; output: string }>;
      // electron.d.ts (inside the electronAPI interface)
      runSetup: (folder: string) => Promise<{ ok: boolean; error?: string }>;
      onSetupLog: (onLog: (text: string) => void) => () => void;
    };
  }
}