import { useEffect, useState, useRef } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function BuildProject({ folder, onStatus }: Props) {
  const [drives, setDrives] = useState<string[]>([]);
  const [drive, setDrive] = useState("");
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);
  const logsRef = useRef<HTMLDivElement>(null);

  // fetch available drives when the component is mounted
  useEffect(() => {
    async function loadDrives() {
      try {
        const availableDrives = await window.electronAPI.getDrives();
        setDrives(availableDrives);

        if (availableDrives.length === 0) {
          setLogs("No available drives found.");
        }
      } catch (error) {
        setLogs(error instanceof Error ? error.message : String(error));
      }
    }

    loadDrives();
  }, []);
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
      <div className="form">
        {/* Drive selection dropdown */}
        <label htmlFor="drive">Select Drive</label>
        <div className="field-row">
          <select
            id="drive"
            value={drive}
            disabled={running}
            onChange={(e) => {
              setDrive(e.target.value);

              setLogs("");

              onStatus("pending");
            }}
          >
            <option value="">Select a drive</option>
            {drives.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        className="primary start"
        onClick={handleBuild}
        disabled={running}
      >
        {running ? "Building..." : "Build"}
      </button>
      <div className="note">
        <strong>💡 Tip:</strong> If the build fails, try clearing the Docker
        build cache and building again.
      </div>
      <div className="logs" ref={logsRef}>
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
