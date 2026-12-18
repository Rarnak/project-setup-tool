import { useEffect, useState, useRef } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function ProjectSource({ folder, onStatus }: Props) {
  const [showUsb, setShowUsb] = useState(false);
  const [zipPath, setZipPath] = useState("");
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

  async function handleBrowseZip() {
    const selected = await window.electronAPI.selectZip();
    if (selected) setZipPath(selected); // null = dialog cancelled
  }

  async function handleExtract() {
    if (!zipPath || running) return;
    setRunning(true);
    setLogs(`Extracting to ${folder} ...\n`);
    onStatus("running");
    try {
      const result = await window.electronAPI.extractZip(folder, zipPath);
      setLogs(
        (prev) => prev + (result.ok ? "\n✓ Done\n" : `\n✗ ${result.error}\n`),
      );
      onStatus(result.ok ? "completed" : "failed");
    } catch (error) {
      setLogs(
        (prev) =>
          prev +
          `✗ ${error instanceof Error ? error.message : String(error)}\n`,
      );
      onStatus("failed");
    } finally {
      setRunning(false);
    }
  }

  async function handleClone() {
    setRunning(true);
    setLogs("");
    onStatus("running");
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
        <button
          className="option"
          onClick={() => {
            setShowUsb(false);
            handleClone();
          }}
          disabled={running}
        >
          {running? "Cloning" : "Clone"}
        </button>
        <button
          className={`option ${showUsb ? "selected" : ""}`}
          onClick={() => setShowUsb(true)}
          disabled={running}
        >
          Copy from USB
        </button>
      </div>
      {showUsb && (
        <div className="form usb-form">
          <div className="form-group">
            <label htmlFor="usbzip">ZIP file</label>
            <div className="field-row">
              <input
                id="usbzip"
                value={zipPath}
                readOnly
                placeholder="Select the project .zip"
              />
              <button onClick={handleBrowseZip} disabled={running}>
                Browse
              </button>
            </div>
          </div>
          <button
            className="primary"
            onClick={handleExtract}
            disabled={running || !zipPath || !folder}
          >
            {running ? "Extracting..." : "Extract"}
          </button>
        </div>
      )}
      <div className="logs" ref={logsRef}>
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
