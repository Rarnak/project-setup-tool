import { useEffect, useRef } from "react";

type Props = { logs: string; placeholder?: string };

export default function LogPanel({
  logs,
  placeholder = "Logs will appear here.",
}: Props) {
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = logsRef.current
    if(!container || !logs) return

    // scroll inside the log box
    container.scrollTop = container.scrollHeight

    //scroll the page area 
    const workspace = container.closest(".workspace")
    if(workspace){
      workspace.scrollTop = workspace.scrollHeight
    }
    
  }, [logs]);

  useEffect(() => {
    const container = logsRef.current;
    if (!container || !logs) return;

    // scroll inside the log box
    container.scrollTop = container.scrollHeight;

    // scroll the page area that holds it
    const workspace = container.closest(".workspace");
    if (workspace) {
      workspace.scrollTop = workspace.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="logs" ref={logsRef}>
      <pre>{logs || placeholder}</pre>
    </div>
  );
}
