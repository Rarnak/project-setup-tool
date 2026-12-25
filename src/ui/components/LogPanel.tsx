import { useEffect, useRef } from "react";

type Props = { logs: string; running: boolean; placeholder?: string };

export default function LogPanel({
  logs,
  running = false,
  placeholder = "Logs will appear here.",
}: Props) {
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (running) {
      logsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [running]);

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
