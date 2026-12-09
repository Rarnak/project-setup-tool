import { useState } from "react";

export default function ProjectSource({ folder }: { folder: string }) {
  const [logs, setLogs] = useState("");
  const [running, setRunning] = useState(false);

  async function handleClone() {
    setRunning(true);
    setLogs(`$ ls  (in ${folder || "<no folder>"})\n`);
    const result = await window.electronAPI.listDirectory(folder);

    setLogs((prev) => prev + result.output);
    setRunning(false);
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

      <div className="logs">
        <pre>{logs || "Logs will appear here."}</pre>
      </div>
    </>
  );
}
