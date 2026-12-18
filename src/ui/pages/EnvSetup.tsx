import { useState } from "react";
import type { Status } from "../utils/steps";

type Props = { folder: string; onStatus: (status: Status) => void };

export default function EnvSetup({ folder, onStatus }: Props) {
  const [detecting, setDetecting] = useState(false);
  const [detectedIPs, setDetectedIPs] = useState<string[]>([]);
  const [hostIp, setHostIp] = useState("");
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  async function handleDetectIP() {
    setDetecting(true);
    setDetectedIPs([]);
    setLogs("Detecting local IP addresses...");

    try {
      // Request available IP addresses from Electron
      const result = await window.electronAPI.getLocalIPs();

      if (!result.ok) {
        setLogs(`✗ ${result.error}`);
        return;
      }

      const ips = result.ips;

      // Check whether the localhost fallback was returned
      if (ips.length === 1 && ips[0] === "127.0.0.1") {
        setHostIp("127.0.0.1");
        setLogs(
          "⚠ No suitable network IP detected.\n" +
            "Using localhost (127.0.0.1).\n" +
            "Access is limited to this machine.",
        );
        return;
      }

      // Automatically populate the input if only one IP is available
      if (ips.length === 1) {
        setHostIp(ips[0]);
        setLogs(`✓ Detected local IP: ${ips[0]}`);
        return;
      }

      // Display a dropdown when multiple IP addresses are available
      setDetectedIPs(ips);
      setHostIp("");
      setLogs("Multiple IP addresses detected. Please select one.");
    } catch (err) {
      // Handle unexpected IPC communication errors
      setLogs(`✗ ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      // Re-enable the detection button regardless of the outcome
      setDetecting(false);
    }
  }

  async function handleApply() {
    setRunning(true);
    onStatus("running");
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
            disabled={running || detecting}
          />
          <button onClick={handleDetectIP} disabled={running || detecting}>
            {detecting ? "Detecting" : "Auto Detect"}
          </button>
          <button
            onClick={handleApply}
            disabled={running || detecting || !hostIp.trim()}
          >
            Set Host IP
          </button>
          {/* <label htmlFor="school">School</label>
          <input id="school" name="school" placeholder="Enter school" /> */}
        </div>
        {/* Only show the dropdown when multiple IPs are detected */}
        {detectedIPs.length > 1 && (
          <select
            aria-label="Detected IP addresses"
            value={detectedIPs.includes(hostIp) ? hostIp : ""}
            disabled={running || detecting}
            onChange={(e) => {
              setHostIp(e.target.value);
              setLogs(`✓ Selected IP: ${e.target.value}`);
            }}
          >
            <option value="" disabled>
              Select an IP address
            </option>

            {detectedIPs.map((ip) => (
              <option key={ip} value={ip}>
                {ip}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="logs">
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
