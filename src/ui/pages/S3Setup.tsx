import Options from '../components/Options'

export default function S3Setup() {
  return (
    <>
      <h1>S3 Setup</h1>
      <p>Choose a source for the S3 files.</p>
      <Options labels={["Download", "Copy from USB"]} />
    </>
  )
}
