import Options from '../components/Options'

export default function OleSetup() {
  return (
    <>
      <h1>OLE Setup</h1>
      <p>Choose a source for the OLE files.</p>
      <Options labels={["Download", "Copy from USB"]} />
    </>
  )
}
