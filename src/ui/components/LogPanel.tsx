import { useEffect, useRef } from "react";

type Props = { logs: string; placeholder?: string };

export default function LogPanel({
  logs,
  placeholder = "Logs will appear here.",
}: Props) {
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = logsRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="logs" ref={logsRef}>
      <pre>{logs || placeholder}</pre>
    </div>
  );
}
