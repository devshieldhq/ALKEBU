import { randomBytes } from "node:crypto";
import { FiberSDK } from "@ckb-ccc/fiber";

const FIBER_TESTNET_CURRENCY = "Fibt" as const;
const FIBER_TESTNET_PREFIX = "fibt";

let client: FiberSDK | undefined;

function getFiberClient(): FiberSDK {
  if (process.env.FIBER_NETWORK !== "testnet") {
    throw new Error("ALKEBU Fiber payments are locked to testnet for this MVP.");
  }
  const endpoint = process.env.FIBER_NODE_URL;
  if (!endpoint) throw new Error("FIBER_NODE_URL is not configured.");
  const url = new URL(endpoint);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("FIBER_NODE_URL must use HTTP or HTTPS.");
  }
  if (!client) client = new FiberSDK({ endpoint: url.toString(), timeout: 10_000 });
  return client;
}

export type FiberInvoiceResult = {
  invoiceAddress: string;
  paymentHash: string;
  amountShannons: string;
  currency: typeof FIBER_TESTNET_CURRENCY;
};

export async function createFiberInvoice(input: {
  amountShannons: bigint;
  description: string;
  expirySeconds?: number;
}): Promise<FiberInvoiceResult> {
  if (input.amountShannons <= 0n) throw new Error("Invoice amount must be greater than zero.");
  if (!input.description.trim() || input.description.length > 639) {
    throw new Error("Invoice description must contain 1 to 639 characters.");
  }
  const expirySeconds = input.expirySeconds ?? 900;
  if (!Number.isSafeInteger(expirySeconds) || expirySeconds < 60 || expirySeconds > 86_400) {
    throw new Error("Invoice expiry must be between 60 and 86400 seconds.");
  }

  const amountHex = "0x" + input.amountShannons.toString(16);
  const expiryHex = "0x" + expirySeconds.toString(16);
  const paymentPreimage = "0x" + randomBytes(32).toString("hex");
  const created = await getFiberClient().newInvoice({
    amount: amountHex,
    currency: FIBER_TESTNET_CURRENCY,
    description: input.description,
    expiry: expiryHex,
    paymentPreimage,
  });

  const invoiceAddress = created.invoiceAddress;
  const paymentHash = created.invoice.data.paymentHash;
  if (!invoiceAddress.startsWith(FIBER_TESTNET_PREFIX) || !paymentHash) {
    throw new Error("Fiber returned an invalid testnet invoice.");
  }

  return {
    invoiceAddress,
    paymentHash,
    amountShannons: input.amountShannons.toString(),
    currency: FIBER_TESTNET_CURRENCY,
  };
}

export async function getFiberInvoice(paymentHash: string) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(paymentHash)) {
    throw new Error("Invalid Fiber payment hash.");
  }
  const invoice = await getFiberClient().getInvoice({ paymentHash });
  return {
    paymentHash,
    status: invoice.status,
    invoiceAddress: invoice.invoiceAddress,
    invoice: invoice.invoice,
  };
}

export async function checkFiberNode() {
  const info = await getFiberClient().getNodeInfo();
  return {
    version: info.version,
    pubkey: info.pubkey,
    peersCount: info.peersCount,
  };
}
