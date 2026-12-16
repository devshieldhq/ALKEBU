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

export type FiberLspRegistrationProof = {
  root_signer_pubkey: string;
  request_id: string;
  signed_at: string;
  signature: string;
};

/**
 * Submit a client-signed Hosted LSP registration proof.
 * The operator credential is read only on the API server and is never returned.
 * The tenant token is returned to the authenticated wallet owner, not persisted here.
 */
export async function registerFiberLspTenant(proof: FiberLspRegistrationProof) {
  const endpoint = process.env.FIBER_LSP_RPC_URL;
  const operatorToken = process.env.FIBER_LSP_OPERATOR_TOKEN;
  if (!endpoint || !operatorToken) {
    throw new Error("Hosted Fiber LSP registration is not configured.");
  }

  const url = new URL(endpoint);
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(localHost && url.protocol === "http:")) {
    throw new Error("Hosted Fiber LSP RPC must use HTTPS outside localhost.");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${operatorToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "lsp_register_tenant",
      params: [proof],
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) throw new Error(`Hosted Fiber LSP returned HTTP ${response.status}.`);
  const payload = await response.json() as {
    result?: {
      tenant?: {
        tenant_id?: string;
        root_signer_pubkey?: string | null;
        invoice_pubkey?: string;
      };
      access_token?: string;
      expires_at_ms?: string | number;
    };
    error?: { code?: number; message?: string };
  };
  if (payload.error) {
    throw new Error(`Hosted Fiber LSP registration rejected (${payload.error.code ?? "RPC"}): ${payload.error.message ?? "unknown error"}`);
  }

  const result = payload.result;
  if (
    !result?.tenant?.tenant_id ||
    !result.tenant.root_signer_pubkey ||
    !result.tenant.invoice_pubkey ||
    !result.access_token ||
    !result.expires_at_ms
  ) {
    throw new Error("Hosted Fiber LSP returned an incomplete registration result.");
  }
  return result;
}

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
