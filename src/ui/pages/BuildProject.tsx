import { useEffect, useState } from "react";
import type { Status } from "../utils/steps";
import LogPanel from "../components/LogPanel";

type Props = {
  folder: string;
  drive: string;
  onStatus: (status: Status) => void;
};

export default function BuildProject({ folder, drive, onStatus }: Props) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(
    () =>
      window.electronAPI.onBuildLog((text) => setLogs((prev) => prev + text)),
    [],
  );

  async function handleBuild() {
    if (!drive || running) return;

    setRunning(true);
    setLogs("");
    onStatus("running");
    try {
      const result = await window.electronAPI.dockerUp(folder, drive);
      setLogs(
        (prev) =>
          prev +
          (result.ok ? `\n✓${result.message}\n` : `\n✗ ${result.error}\n`),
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
      {!drive && (
        <div className="drive-warning">
          <span className="warning-icon">⚠</span>
          <span>
            Please select a drive in <strong>Epaath Media Setup</strong> before
            building the project.
          </span>
        </div>
      )}
      <button
        className="primary start"
        onClick={handleBuild}
        disabled={running || !drive}
      >
        {running ? "Building..." : "Build"}
      </button>
      <div className="note">
        If Build fails,make sure to clear the cache and remove the containers
        and try again.
      </div>
      <LogPanel logs={logs} />
    </>
  );
}
