#!/usr/bin/env node
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const target = process.argv[2];
if (!target) {
  console.error("Usage: node scripts/fiber/generate-biscuit-keypair.mjs <private-key-file>");
  process.exit(2);
}
const file = resolve(target);
if (existsSync(file)) {
  console.error("Refusing to overwrite an existing Biscuit private key.");
  process.exit(2);
}

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const publicJwk = publicKey.export({ format: "jwk" });
const privateJwk = privateKey.export({ format: "jwk" });
if (!publicJwk.x || !privateJwk.d) throw new Error("Unable to export Ed25519 key material.");

const biscuitPublicKey = "ed25519/" + Buffer.from(publicJwk.x, "base64url").toString("hex");
const biscuitPrivateKey = "ed25519-private/" + Buffer.from(privateJwk.d, "base64url").toString("hex");

mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, biscuitPrivateKey + "\n", { flag: "wx", mode: 0o600 });
console.log("Biscuit private key saved locally:", file);
console.log("Biscuit public key (safe to place in config.yml):");
console.log(biscuitPublicKey);
console.log("");
console.log("On Windows, restrict the file ACL before starting Fiber:");
console.log('icacls "' + file + '" /inheritance:r /grant:r "%USERNAME%:R"');
console.log("Do not commit, upload, or paste the private key or operator tokens.");
