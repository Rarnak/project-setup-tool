import { useEffect, useRef } from "react";

type Props = { logs: string; placeholder?: string };

export default function LogPanel({ logs, placeholder = "Logs will appear here." }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!logs) return;
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [logs]);

  return (
    <div className="logs">
      <pre>{logs || placeholder}</pre>
      <div ref={endRef} />
    </div>
  );
}