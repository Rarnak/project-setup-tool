import fs from "node:fs/promises"

// file to replace the drive mentioned in docker-compose.yaml

export async function setComposeDrive(filePath: string, letter: string): Promise<number> {
    const content = await fs.readFile(filePath, "utf8")

    let count = 0

    const updated = content.replace(
        /^([ \t]*-[ \t]*)[a-zA-Z](:[\\/])/gm,
        (_match, prefix: string, rest: string) => {
            count++
            // function form, so nothing in the replacement is read as a pattern
            return `${prefix}${letter.toLowerCase()}${rest}}`
        }
    )

    if(updated !== content)await fs.writeFile(filePath, updated, "utf8")
    return count
}