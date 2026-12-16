import { useEffect, useState } from "react";
import type { Status } from "../utils/steps";

type Props = {
  folder: string;
  onStatus: (status: Status) => void;
};

export default function EpaathMediaSetup({ onStatus }: Props) {
  const [drives, setDrives] = useState<string[]>([]);
  const [drive, setDrive] = useState("");
  const [zipPath, setZipPath] = useState("");
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState("");

  // fetch available drives when component is mounted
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

  async function handleBrowse() {
    try {
      const selected = await window.electronAPI.selectZip();

      // Keep the previous selection if the user cancels
      if (selected) {
        setZipPath(selected);

        // Clear previous extraction results
        setLogs("");

        // A newly selected ZIP file needs to be extracted
        onStatus("pending");
      }
    } catch (error) {
      setLogs(error instanceof Error ? error.message : String(error));
    }
  }
  // extract when button is clicked
  async function handleExtract() {
    if (!drive || !zipPath || running) return;

    setRunning(true);

    setLogs("Extracting Epaath files...");

    onStatus("pending");

    try {
      // Wait for PowerShell to finish extracting the files
      const result = await window.electronAPI.extractEpaath(drive, zipPath);

      setLogs(result.ok ? `\n✓${result.message} \n` : `\n✗ ${result.error}\n`);

      onStatus(result.ok ? "completed" : "failed");
    } catch (error) {
      // Handle unexpected IPC or application errors
      setLogs(error instanceof Error ? error.message : String(error));

      onStatus("failed");
    } finally {
      // Always re-enable the controls, even if extraction fails
      setRunning(false);
    }
  }

  return (
    <>
      <h1>Epaath Media Setup</h1>

      <p>Extract Epaath media resources to the selected drive.</p>

      <div className="form">
        {/* Drive selection dropdown */}
        <label htmlFor="drive">Select Drive</label>

        <div className="field-row">
          <select
            id="drive"
            value={drive}
            disabled={running}
            onChange={(e) => {
              // Save the newly selected drive
              setDrive(e.target.value);

              // Remove previous extraction messages
              setLogs("");

              // Changing the destination resets completion
              onStatus("pending");
            }}
          >
            <option value="">Select a drive</option>

            {/* Generate an option for each available drive */}
            {drives.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* ZIP file selection */}
        <label htmlFor="zip">Epaath ZIP File</label>

        <div className="field-row">
          {/* Read-only because the file is selected via Browse */}
          <input
            id="zip"
            value={zipPath}
            placeholder="Select epaath.zip"
            readOnly
          />

          {/* Require drive selection before browsing */}
          <button onClick={handleBrowse} disabled={running || !drive}>
            Browse
          </button>
        </div>

        {/* Display the destination only after selecting a drive */}
        {drive && (
          <p>
            Destination: <strong>{drive}epaath</strong>
          </p>
        )}

        {/* Enable extraction only when both inputs are available */}
        <button
          className="primary"
          onClick={handleExtract}
          disabled={running || !drive || !zipPath}
        >
          {running ? "Extracting..." : "Extract Epaath"}
        </button>
      </div>

      {/* Display extraction results using your existing logs styling */}
      <div className="logs">
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
