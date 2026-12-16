import { useEffect, useState } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function BuildProject({ folder, onStatus }: Props) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  // Stream build output into the log panel; the returned function unsubscribes
  useEffect(() => window.electronAPI.onBuildLog((text) => setLogs((prev) => prev + text)), []);

  async function handleBuild() {
    setRunning(true);
    setLogs("");
    onStatus("pending");
    try {
      const result = await window.electronAPI.dockerUp(folder);
      setLogs((prev) => prev + (result.ok ? "\n✓ Containers started\n" : `\n✗ ${result.error}\n`));
      onStatus(result.ok ? "completed" : "failed");
    } catch (err) {
      setLogs((prev) => prev + `\nError: ${err instanceof Error ? err.message : String(err)}\n`);
      onStatus("failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <h1>Build Project</h1>
      <p>Build and start the Docker containers.</p>
      <button className="primary start" onClick={handleBuild} disabled={running}>
        {running ? "Building..." : "Build & Start"}
      </button>
      <div className="logs"><pre>{logs || "Logs will appear here."}</pre></div>
    </>
  );
}