import { useState } from 'react'

export default function Options({ labels }: { labels: string[] }) {
  const [selected, setSelected] = useState('')
  return (
    <div className="options">
      {labels.map(label => (
        <button key={label} type="button"
          className={`option ${selected === label ? 'selected' : ''}`}
          aria-pressed={selected === label} onClick={() => setSelected(label)}>
          {label}
        </button>
      ))}
    </div>
  )
}
