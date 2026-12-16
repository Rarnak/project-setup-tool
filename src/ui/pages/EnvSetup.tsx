import { useState } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function EnvSetup({ folder, onStatus }: Props) {
  const [hostIp, setHostIp] = useState("");
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  async function handleApply() {
    setRunning(true);
    onStatus("pending");
    try {
      const result = await window.electronAPI.setHostIp(folder, hostIp);
      setLogs(result.ok ? `\n✓${result.message} \n` : `\n✗ ${result.error}\n`);
      onStatus(`${result.ok ? "completed" : "failed"}`);
    } catch (err) {
      setLogs(`x ${err instanceof Error ? err.message : String(err)}`);
      onStatus("failed");
    } finally {
      setRunning(false);
    }
  }
  return (
    <>
      <h1>Env Setup</h1>
      <p>Enter the environment configuration for your project.</p>
      <div className="form">
        <label htmlFor="hostip">Host</label>
        <div className="field-row">
          <input
            id="hostip"
            value={hostIp}
            onChange={(e) => setHostIp(e.target.value)}
            placeholder="e.g. 192.168.1.2"
          />
          <button onClick={handleApply} disabled={running || !hostIp.trim()}>
            Generate .env
          </button>
          {/* <label htmlFor="school">School</label>
          <input id="school" name="school" placeholder="Enter school" /> */}
        </div>
      </div>
      <div className="logs">
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
