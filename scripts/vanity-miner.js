const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const os = require("os");

// Configuration
const FACTORY_ADDRESS = process.env.FACTORY_ADDRESS || "0x0000000000000000000000000000000000000000";
const NUM_WORKERS = parseInt(process.env.WORKERS) || os.cpus().length;

// Pattern to match: customize this
// Pattern format: use '9' for required 9, 'x' for any character
// Example: "999999" means address must start with 999999
// Example: "9999$" means address must end with 9999
const PATTERN = process.env.PATTERN || "999999";
const PATTERN_TYPE = process.env.PATTERN_TYPE || "prefix"; // "prefix", "suffix", "contains", "regex"

// Get bytecode from compiled contract
function getBytecode() {
  const artifactPath = path.join(
    __dirname,
    "../out/DepositContract.sol/DepositContract.json"
  );

  if (!fs.existsSync(artifactPath)) {
    console.error("Contract artifact not found. Run 'forge build --skip script' first.");
    process.exit(1);
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  return artifact.bytecode.object;
}

// Compute CREATE2 address
function computeCreate2Address(factoryAddress, salt, bytecode) {
  const bytecodeHash = ethers.keccak256(bytecode);
  const data = ethers.concat([
    "0xff",
    factoryAddress,
    salt,
    bytecodeHash
  ]);
  const hash = ethers.keccak256(data);
  return "0x" + hash.slice(-40);
}

// Check if address matches pattern
function matchesPattern(address, pattern, patternType) {
  const addr = address.toLowerCase().slice(2); // Remove 0x prefix
  const pat = pattern.toLowerCase();

  switch (patternType) {
    case "prefix":
      return addr.startsWith(pat);
    case "suffix":
      return addr.endsWith(pat);
    case "contains":
      return addr.includes(pat);
    case "regex":
      return new RegExp(pat).test(addr);
    default:
      return addr.startsWith(pat);
  }
}

// Count matching characters for progress display
function countMatching(address, pattern, patternType) {
  const addr = address.toLowerCase().slice(2);
  const pat = pattern.toLowerCase();

  if (patternType === "prefix") {
    let count = 0;
    for (let i = 0; i < pat.length && i < addr.length; i++) {
      if (addr[i] === pat[i]) count++;
      else break;
    }
    return count;
  }
  return 0;
}

// Generate random salt
function randomSalt() {
  return ethers.hexlify(ethers.randomBytes(32));
}

// Main mining function
async function mine() {
  console.log("=".repeat(60));
  console.log("Vanity Address Miner for CREATE2");
  console.log("=".repeat(60));

  const bytecode = getBytecode();
  console.log(`Bytecode length: ${bytecode.length} characters`);
  console.log(`Factory address: ${FACTORY_ADDRESS}`);
  console.log(`Pattern: ${PATTERN}`);
  console.log(`Pattern type: ${PATTERN_TYPE}`);
  console.log("=".repeat(60));

  if (FACTORY_ADDRESS === "0x0000000000000000000000000000000000000000") {
    console.log("\nWARNING: Using zero address as factory.");
    console.log("Set FACTORY_ADDRESS env var to your deployed Create2Factory address.\n");
  }

  let attempts = 0n;
  let bestMatch = 0;
  const startTime = Date.now();

  console.log("\nMining started... Press Ctrl+C to stop.\n");

  while (true) {
    const salt = randomSalt();
    const address = computeCreate2Address(FACTORY_ADDRESS, salt, bytecode);
    attempts++;

    // Check for match
    if (matchesPattern(address, PATTERN, PATTERN_TYPE)) {
      console.log("\n" + "=".repeat(60));
      console.log("FOUND MATCHING ADDRESS!");
      console.log("=".repeat(60));
      console.log(`Address: ${address}`);
      console.log(`Salt: ${salt}`);
      console.log(`Attempts: ${attempts.toString()}`);
      console.log("=".repeat(60));

      // Save result to file
      const result = {
        address,
        salt,
        factoryAddress: FACTORY_ADDRESS,
        pattern: PATTERN,
        patternType: PATTERN_TYPE,
        attempts: attempts.toString(),
        timestamp: new Date().toISOString()
      };

      fs.writeFileSync(
        path.join(__dirname, "../vanity-result.json"),
        JSON.stringify(result, null, 2)
      );
      console.log("\nResult saved to vanity-result.json");

      return result;
    }

    // Progress update
    const currentMatch = countMatching(address, PATTERN, PATTERN_TYPE);
    if (currentMatch > bestMatch) {
      bestMatch = currentMatch;
      console.log(`New best: ${address} (${bestMatch}/${PATTERN.length} chars)`);
    }

    // Stats every 100k attempts
    if (attempts % 100000n === 0n) {
      const elapsed = (Date.now() - startTime) / 1000;
      const rate = Number(attempts) / elapsed;
      console.log(
        `Attempts: ${attempts.toString()} | ` +
        `Rate: ${rate.toFixed(0)}/s | ` +
        `Best: ${bestMatch}/${PATTERN.length} | ` +
        `Time: ${elapsed.toFixed(0)}s`
      );
    }
  }
}

// Run
mine().catch(console.error);
