import { useEffect, useState } from "react";
import type { Status } from "../utils/steps";
import LogPanel from "./LogPanel";

type Props = {
  folder: string;
  allCompleted: boolean;
  statuses: Status[];
  onScrollToBottom: () => void;
};

const BUILD_STEP = 3;
const S3_STEP = 4;

const label = (s: Status) =>
  s === "completed" ? "Completed" : "Not completed";

export default function Summary({
  folder,
  allCompleted,
  statuses,
  onScrollToBottom,
}: Props) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading && status !== null) {
      onScrollToBottom();
    }
  }, [loading, status, onScrollToBottom]);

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

  async function handleOpenWebsite() {
    setOpen(true);

    try {
      const result = await window.electronAPI.openWebsite(folder);

      if (!result.ok) {
        setStatus(`✘ ${result.error}`);
      }
    } catch (error) {
      setStatus(`✘ ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setOpen(false);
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
      {allCompleted && (
        <button onClick={handleOpenWebsite} disabled={open}>
          {open ? "Opening" : "Go to Website"}
        </button>
      )}
      {loading ||
        (status !== null && (
          <LogPanel
            logs={`${status}\n\nMigrations   : ${label(statuses[BUILD_STEP])}\nData Sync    : ${label(statuses[S3_STEP])}`}
            running={loading}
          />
        ))}
    </div>
  );
}
