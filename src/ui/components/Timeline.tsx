import { steps, type Status } from "../utils/steps";

export default function Timeline({ statuses }: { statuses: Status[] }) {
  return (
    <ol className="horizontal-timeline" aria-label="Setup progress">
      {steps.map((name, i) => (
        <li key={name} className={statuses[i]}>
          <span className="dot" aria-hidden="true" />
          <span className="sr-only">
            {name} — {statuses[i]}
          </span>
        </li>
      ))}
    </ol>
  );
}
