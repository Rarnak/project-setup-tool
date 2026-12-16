import { useEffect, useState, useRef } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function BuildProject({ folder, onStatus }: Props) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [logs]);
  // Stream build output into the log panel; the returned function unsubscribes
  useEffect(
    () =>
      window.electronAPI.onBuildLog((text) => setLogs((prev) => prev + text)),
    [],
  );

  async function handleBuild() {
    setRunning(true);
    setLogs("");
    onStatus("running");
    try {
      const result = await window.electronAPI.dockerUp(folder);
      setLogs(
        (prev) =>
          prev +
          (result.ok ? "\n✓ Containers started\n" : `\n✗ ${result.error}\n`),
      );
      onStatus(result.ok ? "completed" : "failed");
    } catch (err) {
      setLogs(
        (prev) =>
          prev +
          `\nError: ${err instanceof Error ? err.message : String(err)}\n`,
      );
      onStatus("failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <h1>Build Project</h1>
      <p>Build and start the Docker containers.</p>
      <button
        className="primary start"
        onClick={handleBuild}
        disabled={running}
      >
        {running ? "Building..." : "Build & Start"}
      </button>
      <div className="logs" ref={logsRef}>
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
