import { useEffect, useState, useRef } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function ProjectSource({ folder, onStatus }: Props) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [logs]);

  // Subscribe once; the returned function unsubscribes when the page unmounts
  useEffect(
    () =>
      window.electronAPI.onSetupLog((text) => setLogs((prev) => prev + text)),
    [],
  );
  async function handleClone() {
    setRunning(true);
    setLogs("");
    onStatus("pending");
    try {
      const result = await window.electronAPI.runSetup(folder);
      setLogs(
        (prev) => prev + (result.ok ? "\n✓ Done\n" : `\n✗ ${result.error}\n`),
      );
      onStatus(result.ok ? "completed" : "failed");
    } catch (err) {
      setLogs(
        (prev) =>
          prev +
          `\nError: ${err instanceof Error ? err.message : String(err)}\n`,
      );
      onStatus("failed"); // an IPC error counts as a failure too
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

      <div className="logs" ref={logsRef}>
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
