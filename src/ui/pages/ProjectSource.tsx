import { useEffect, useState } from "react";

export default function ProjectSource({ folder }: { folder: string }) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  // Subscribe once; the returned function unsubscribes when the page unmounts
  useEffect(
    () =>
      window.electronAPI.onSetupLog((text) => setLogs((prev) => prev + text)),
    [],
  );
  async function handleClone() {
    setRunning(true);
    setLogs("");
    try {
      const result = await window.electronAPI.runSetup(folder);
      setLogs(
        (prev) => prev + (result.ok ? "\n✓ Done\n" : `\n✗ ${result.error}\n`),
      );
    } catch (err) {
      setLogs(
        (prev) =>
          prev +
          `\nError: ${err instanceof Error ? err.message : String(err)}\n`,
      );
    } finally {
      setRunning(false);
    }
  }
  return (
    <>
      <h1>Project Source</h1>
      <p>Choose how you want to obtain the project files.</p>

      <div className="options">
        <button className="option" onClick={handleClone} disabled={running}>
          Clone
        </button>
        {/* No functionality yet, so it's disabled to avoid a dead click */}
        <button className="option" disabled>
          Copy from USB
        </button>
      </div>

      <div className="logs">
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
