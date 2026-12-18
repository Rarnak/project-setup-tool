import { useState } from "react";
import type { Status } from "../utils/steps";

type Props = {
  folder: string;
  allCompleted: boolean;
  statuses: Status[];
};

const BUILD_STEP = 3;
const S3_STEP = 4;

const label = (s: Status) => (s === "completed" ? "Completed" : "Not completed");

export default function Summary({ folder, allCompleted, statuses }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleShowSummary() {
    setLoading(true);
    try {
      const result = await window.electronAPI.dockerStatus(folder);
      setStatus(result.ok ? result.message : `✗ ${result.error}`);
    } catch (error) {
      setStatus(`✗ ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="complete">
      {allCompleted && <div className="success-icon">✓</div>}
      <h1>{allCompleted ? "Setup complete" : "Setup summary"}</h1>
      <p>
        {allCompleted
          ? "All steps have been marked complete."
          : "Some steps are unfinished. Select a sidebar tab to continue."}
      </p>

      <button onClick={handleShowSummary} disabled={loading}>
        {loading ? "Loading..." : "Setup summary"}
      </button>

      {status !== null && (
        <div className="logs">
          <pre>{status}</pre>
          <pre>
            Migrations   : {label(statuses[BUILD_STEP])}
            {"\n"}
            Data Sync    : {label(statuses[S3_STEP])}
          </pre>
        </div>
      )}
    </div>
  );
}