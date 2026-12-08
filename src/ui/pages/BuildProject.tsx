import { useState } from 'react'

export default function BuildProject() {
  const [selected, setSelected] = useState(false)
  return (
    <>
      <h1>Build Project</h1>
      <p>Build the project using its configured environment.</p>
      <div className="options">
        <button className={`option ${selected ? 'selected' : ''}`} aria-pressed={selected} onClick={() => setSelected(true)}>Build</button>
      </div>
      <div className="logs">
        <span>Logs (optional)</span>
        <pre>{selected ? 'Build selected — UI preview only.' : 'Build output will appear here.'}</pre>
      </div>
    </>
  )
}
