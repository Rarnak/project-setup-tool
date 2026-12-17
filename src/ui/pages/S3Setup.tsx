import { useEffect, useState, useRef } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function S3Setup({ folder, onStatus }: Props) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [logs]);
  useEffect(
    () => window.electronAPI.onS3Log((text) => setLogs((prev) => prev + text)),
    [],
  );

  async function handleSync() {
    if (!running) return;

    setRunning(true);
    setLogs("logs");
    onStatus("running");
    try {
      const result = await window.electronAPI.s3Sync(folder);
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
      <h1>S3 Setup</h1>
      <p>Choose a source for the S3 files.</p>
      <div className="options">
        <button className="option" onClick={handleSync} disabled={running}>
          {running? "Downloading..." : "Download"}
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
