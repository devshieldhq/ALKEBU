#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const [privateKeyPath, permission, outputPath] = process.argv.slice(2);
if (!privateKeyPath || !["read", "write"].includes(permission) || !outputPath) {
  console.error("Usage: node --experimental-wasm-modules scripts/fiber/create-lsp-operator-token.mjs <private-key-file> <read|write> <output-token-file>");
  process.exit(2);
}
const input = resolve(privateKeyPath);
const output = resolve(outputPath);
if (!existsSync(input)) throw new Error("Private key file not found.");
if (existsSync(output)) throw new Error("Refusing to overwrite an existing token file.");

const privateKeyText = readFileSync(input, "utf8").trim();
if (!/^ed25519-private\/[0-9a-f]{64}$/i.test(privateKeyText)) {
  throw new Error("Private key file is not in Biscuit Ed25519 format.");
}
const { biscuit, PrivateKey } = await import("@biscuit-auth/biscuit-wasm");
const builder = permission === "write"
  ? biscuit`write("lsp");`
  : biscuit`read("lsp");`;
const signedToken = builder.build(PrivateKey.fromString(privateKeyText));
const tokenText = signedToken.toBase64();

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, tokenText + "\n", { flag: "wx", mode: 0o600 });
console.log(permission + '-only LSP operator token saved locally:', output);
console.log("Token contents were not printed. Restrict this file to the Fiber operator account.");
