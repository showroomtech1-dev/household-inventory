import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

/**
 * Our server calls the Ollama address a person types in, so without these checks they could point it at our own network.
 * Outside production, private addresses are allowed: that is where a local Ollama runs.
 */
const PRIVATE = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  PRIVATE.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const)
  PRIVATE.addSubnet(net, bits, "ipv6");

export const isPrivateAddress = (ip: string): boolean => PRIVATE.check(ip, isIP(ip) === 6 ? "ipv6" : "ipv4");

const hostOf = (url: URL) =>
  url.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();

export type AddressCheck = { ok: true; url: string } | { ok: false; message: string };

/** Checks the address as written and returns it as origin + path without trailing slashes. */
export function checkServerAddress(raw: string, production: boolean): AddressCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, message: "Enter a full address, like https://ollama.example.com" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, message: "The address must start with https://" };
  if (url.username || url.password) return { ok: false, message: "Leave the user name and password out of the address" };
  if (production) {
    if (url.protocol !== "https:") return { ok: false, message: "The address must start with https://" };
    const host = hostOf(url);
    if (host === "localhost" || /\.(localhost|local|internal)$/.test(host) || (isIP(host) && isPrivateAddress(host))) return { ok: false, message: "HomeStock can only reach servers on the public internet" };
  }
  // Ollama listens on IPv4 only, while "localhost" can mean IPv6 first.
  else if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return { ok: true, url: `${url.origin}${url.pathname}`.replace(/\/+$/, "") };
}

/** A public name can still point at a private address, so look it up before each call. */
export async function resolvesPublicly(address: string): Promise<boolean> {
  const found = await lookup(hostOf(new URL(address)), { all: true });
  return found.length > 0 && !found.some((a) => isPrivateAddress(a.address));
}
