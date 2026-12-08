import Options from '../components/Options'

export default function ProjectSource() {
  return (
    <>
      <h1>Project Source</h1>
      <p>Choose how you want to obtain the project files.</p>
      <Options labels={["Clone", "Copy from USB"]} />
    </>
  )
}
