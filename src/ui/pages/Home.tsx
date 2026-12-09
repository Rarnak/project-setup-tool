type Props = {
  folder: string;
  onFolderChange: (value: string) => void;
  onStart: () => void;
  onBrowse: () => void;
  icon: string;
};

export default function Home({
  folder,
  onFolderChange,
  onStart,
  onBrowse,
  icon,
}: Props) {
  return (
    <section className="home">
      <div className="home-card">
        <span className="home-icon" aria-hidden="true">
          <img src={icon} alt="icon" />
        </span>
        <h1>Set up a new project</h1>
        <p>Choose a destination folder to get started.</p>
        <label htmlFor="folder">Destination folder</label>
        <div className="field-row">
          <input
            id="folder"
            value={folder}
            onChange={(e) => onFolderChange(e.target.value)}
            placeholder="Enter destination path"
          />
          <button onClick={onBrowse}>Browse</button>
        </div>
        <button className="primary start" onClick={onStart}>
          Setup New Project →
        </button>
        <small>UI preview · No files will be modified</small>
      </div>
    </section>
  );
}
