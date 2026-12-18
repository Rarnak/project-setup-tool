import fs from "node:fs/promises"
import { constants } from "node:fs";
import { isIPv4 } from "node:net"

export type EnvUpdate = { status: "updated" | "added" | "unchanged"; message: string }

const HOSTNAME = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\.(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?))*\.?$/;

export function isValidHost(value: string): boolean {
    if (isIPv4(value)) return true

    if (/^[0-9.]+$/.test(value)) return false;

    return HOSTNAME.test(value);

}

export async function setEnvValue(filePath: string, key: string, value: string): Promise<EnvUpdate> {
    const content = await fs.readFile(filePath, "utf8")
    const line = new RegExp(`^${key}=[^\\r\\n]*`, "m")

    if (line.test(content)) {
        const current = content.match(line)![0].slice(key.length + 1).trim() // get HOST IP VALUE
        if (current === value) {
            return { status: "unchanged", message: `${key} is already ${value}` }
        }
        await fs.writeFile(filePath, content.replace(line, () => `${key}=${value}`), "utf8")
        return { status: "updated", message: `${key} updated:${current} -> ${value}` }
    }

    await fs.writeFile(filePath, `${key}=${value}\r\n${content}`, "utf8")
    return { status: "added", message: `${key} not found, added ${key}=${value}` }
}

export async function createFromExample(source: string, target: string): Promise<boolean> {
    try {
        await fs.copyFile(source, target, constants.COPYFILE_EXCL);
        return true
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "EEXIST") return false
        throw err
    }
}