import { useState } from "react";
import { steps, type Status } from "./utils/steps";
import Sidebar from "./components/Sidebar";
import Timeline from "./components/Timeline";
import Home from "./pages/Home";
import ProjectSource from "./pages/ProjectSource";
import EnvSetup from "./pages/EnvSetup";
import BuildProject from "./pages/BuildProject";
import OleSetup from "./pages/OleSetup";
import S3Setup from "./pages/S3Setup";
import EpaathMediaSetup from "./pages/EpathMediaSetup";
import icon from "./assets/icon.png";
import "./App.css";
import type { ComponentType } from "react";

// pages receive the folder (path)
const pages: ComponentType<{
  folder: string;
  onStatus: (status: Status) => void;
}>[] = [
  ProjectSource,
  EnvSetup,
  EpaathMediaSetup,
  BuildProject,
  OleSetup,
  S3Setup,
];
const initialStatuses = (): Status[] => steps.map(() => "pending");

export default function App() {
  const [step, setStep] = useState(-1);
  const [folder, setFolder] = useState("");
  const [statuses, setStatuses] = useState(initialStatuses);
  const canContinue = statuses[step] === "completed" || statuses[step] === "failed"

  const isHome = step === -1;
  const isFinished = step === steps.length;
  const allCompleted = statuses.every((status) => status === "completed");
  const isRunning = statuses.includes("running");
  const Page = pages[step];

  async function browse() {
    // opens native dialog box, resolves null if cancelled
    const selected = await window.electronAPI.selectFolder();
    if (selected) setFolder(selected);
  }

  function advance() {
    if (!canContinue) return;

    setStep(step + 1);
  }
  // Update one step's status. The functional form avoids stale state.
  function setStatusAt(index: number, status: Status) {
    setStatuses((prev) => prev.map((s, i) => (i === index ? status : s)));
  }

  function reset() {
    setStep(-1);
    setFolder("");
    setStatuses(initialStatuses());
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <img src={icon} alt="logo" />
          </span>{" "}
          Edutech Learn Installer
        </div>
        <span className="top-caption">Setup wizard</span>
      </header>
      {isHome ? (
        <Home
          folder={folder}
          onFolderChange={setFolder}
          onStart={() => {
            setStatuses(initialStatuses());
            setStep(0);
          }}
          onBrowse={browse}
          icon={icon}
        />
      ) : (
        <div className="wizard">
          <Sidebar
            step={step}
            statuses={statuses}
            onNavigate={setStep}
            disabled={isRunning}
          />
          <section className="workspace">
            <div className="progress-row">
              <Timeline statuses={statuses} />
              <span>
                {isFinished
                  ? "Completed"
                  : `Step ${step + 1} of ${steps.length}`}
              </span>
            </div>
            <div className="panel" key={step}>
              {isFinished ? (
                <div className="complete">
                  {allCompleted && <div className="success-icon">✓</div>}
                  <h1>{allCompleted ? "Setup complete" : "Setup summary"}</h1>
                  <p>
                    {allCompleted
                      ? "All steps have been marked comleted"
                      : "Some steps are unfinished. Select a sidebar tab to continue."}
                  </p>
                </div>
              ) : (
                <Page
                  folder={folder}
                  onStatus={(status) => setStatusAt(step, status)}
                />
              )}
            </div>
            <footer className="actions">
              <button
                className="back"
                onClick={() => setStep(step - 1)}
                disabled={isRunning}
              >
                ← Back
              </button>
              {isFinished ? (
                <button
                  className="primary"
                  onClick={reset}
                  disabled={isRunning}
                >
                  Back to Home
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={advance}
                  disabled={!canContinue}
                >
                  {/* {step === 1 ? "Generate .env & Continue" : "Continue"} → */}
                  Continue →
                </button>
              )}
            </footer>
          </section>
        </div>
      )}
      <footer className="statusbar">
        <span>{!isHome && folder ? folder : "Project Setup"}</span>
      </footer>
    </main>
  );
}
