// Deploy DaoProposalGuard to GenLayer Studionet (free test network).
// Usage: npm install && node scripts/deploy.mjs
import { readFileSync } from "node:fs";
import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

const code = readFileSync(new URL("../contracts/dao_proposal_guard.py", import.meta.url));
const account = createAccount();
console.log("Deployer address:", account.address);
const client = createClient({ chain: studionet, account });
const rpcUrl = studionet.rpcUrls?.default?.http?.[0];
const fund = await fetch(rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "sim_fundAccount", params: [account.address, 100000000000000000000] }) });
console.log("sim_fundAccount:", fund.status, await fund.text());
console.log("Balance:", (await client.getBalance({ address: account.address })).toString());
const estimate = await client.estimateTransactionFees({ leaderTimeunitsAllocation: 125n, validatorTimeunitsAllocation: 250n, executionBudgetPerRound: 100000000000000n, totalMessageFees: 0n, appealRounds: 1n, rotations: [1n, 1n] });
console.log("Fee estimate:", JSON.stringify(estimate, (k, v) => (typeof v === "bigint" ? v.toString() : v)));
const hash = await client.deployContract({ code, args: [], fees: { distribution: estimate.distribution, feeValue: estimate.feeValue } });
console.log("Deploy tx hash:", hash);
console.log("Explorer tx: https://explorer-studio.genlayer.com/tx/" + hash);
const receipt = await client.waitForTransactionReceipt({ hash });
console.log("Receipt:", JSON.stringify(receipt, (k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
const address = receipt?.data?.contract_address || receipt?.data?.contractAddress || receipt?.txDataDecoded?.contractAddress || receipt?.contractAddress;
if (address) {
  console.log("CONTRACT_ADDRESS=" + address);
  console.log("Explorer contract: https://explorer-studio.genlayer.com/address/" + address);
}
