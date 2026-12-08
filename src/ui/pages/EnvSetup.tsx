export default function EnvSetup() {
  return (
    <>
      <h1>Env Setup</h1>
      <p>Enter the environment configuration for your project.</p>
      <div className="form">
        <label htmlFor="host">Host</label>
        <input id="host" name="host" placeholder="Enter host" />
        <label htmlFor="school">School</label>
        <input id="school" name="school" placeholder="Enter school" />
      </div>
    </>
  )
}
