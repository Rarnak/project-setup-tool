import os from "node:os";

export function getLocalIPs(): string[] {
    const interfaces = os.networkInterfaces();
    const ips: string[] = [];

    for (const [name, addresses] of Object.entries(interfaces)) {
        if (!addresses) continue;

        // Skip common virtual network adapters
        if (/docker|vEthernet|virtualbox|vmware|wsl|loopback/i.test(name)) {
            continue;
        }

        for (const address of addresses) {
            if (address.family === "IPv4" && !address.internal) {
                ips.push(address.address);
            }
        }
    }
    // fallback to localhost if no suitable IP is found
    return ips.length > 0 ? ips:["127.0.0.1"];
}