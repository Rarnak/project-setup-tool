// Tells the React side what the preload script exposes.
export {};

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
      listDirectory: (cwd: string) => Promise<{ ok: boolean; output: string }>;
    };
  }
}