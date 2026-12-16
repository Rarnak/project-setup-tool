import { steps, type Status } from "../utils/steps";

type Props = { step: number; statuses: Status[]; onNavigate: (step: number) => void, disabled: boolean }

export default function Sidebar({ step, statuses, onNavigate, disabled }: Props) {
  return (
    <aside className="sidebar">
      <div className="eyebrow">SETUP STEPS</div>
      <nav aria-label="Setup steps">
        <ol className="step-tabs">
          {steps.map((name, i) => (
            <li key={name} className={`${statuses[i]} ${step === i ? 'active' : ''}`}>
              <button aria-current={step === i ? 'step' : undefined} onClick={() => onNavigate(i)} disabled={disabled}>
                <span className="tab">{name}</span>
                <span className="sr-only"> — {statuses[i]}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <button className="home-link" onClick={() => onNavigate(-1)} disabled={disabled}>← Home</button>
    </aside>
  )
}

