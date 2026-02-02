# Deposit Contract

Ethereum 2.0 Deposit Contract implementation in Solidity, based on the official [Eth2.0 specification](https://github.com/ethereum/eth2.0-specs).

## Features

- Standard Eth2.0 Deposit Contract
- CREATE2 deployment support for vanity addresses
- Vanity address mining tool

## Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation) installed
- [Node.js](https://nodejs.org/) (for vanity address mining)
- A funded wallet with native tokens for deployment
- RPC URL for your target chain

## Setup

1. Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd deposite_contract
forge install
npm install
```

2. Copy the environment file and configure it:

```bash
cp .env.example .env
```

3. Edit `.env` with your values:

```
PRIVATE_KEY=your_private_key_here_without_0x_prefix
CUSTOM_RPC_URL=https://your-chain-rpc.com
CHAIN_ID=12345
ETHERSCAN_API_KEY=your_api_key          # Optional
ETHERSCAN_API_URL=https://explorer-api  # Optional
```

## Build

Compile the contracts:

```bash
forge build
```

## Test

Run the test suite:

```bash
forge test
```

## Deploy

### Local Deployment (Anvil)

Start a local node:

```bash
anvil
```

In a new terminal, deploy:

```bash
forge script script/DeployDepositContract.s.sol:DeployDepositContract \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast
```

### Testnet/Mainnet Deployment

Load environment variables and deploy:

```bash
source .env

forge script script/DeployDepositContract.s.sol:DeployDepositContract \
  --rpc-url $CUSTOM_RPC_URL \
  --broadcast \
  --verify
```

### Deployment with Keystore Account

สร้าง keystore account (ทำครั้งเดียว):

```bash
cast wallet import <account_name> --interactive
# ระบบจะถาม private key และ password สำหรับเข้ารหัส
```

Deploy โดยใช้ account:

```bash
forge script script/DeployWithAccount.s.sol:DeployWithAccount \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name> \
  --broadcast
```

หรือพร้อม verification:

```bash
forge script script/DeployWithAccount.s.sol:DeployWithAccount \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name> \
  --broadcast \
  --verify \
  --verifier-url $ETHERSCAN_API_URL \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

### Deployment with Public Bytecode

Deploy โดยใช้ bytecode จากไฟล์ `deposit_contract_byte_code`:

```bash
cast send --rpc-url $CUSTOM_RPC_URL \
  --account <account_name> \
  --create $(cat deposit_contract_byte_code)
```

หรือใช้ private key:

```bash
cast send --rpc-url $CUSTOM_RPC_URL \
  --private-key $PRIVATE_KEY \
  --create $(cat deposit_contract_byte_code)
```

### Deployment with Verification

If your chain has a block explorer with API support:

```bash
source .env

forge script script/DeployDepositContract.s.sol:DeployDepositContract \
  --rpc-url $CUSTOM_RPC_URL \
  --broadcast \
  --verify \
  --verifier-url $ETHERSCAN_API_URL \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

## Vanity Address Deployment (CREATE2)

Deploy the DepositContract to a custom "vanity" address using CREATE2.

### Step 1: Deploy Create2Factory

First, deploy the Create2Factory contract:

```bash
forge create src/Create2Factory.sol:Create2Factory \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name>
```

Save the deployed factory address for the next steps.

### Step 2: Mine Vanity Address

Build the contract and mine for a vanity address:

```bash
forge build --skip script

# Mine for address starting with "999999"
FACTORY_ADDRESS=<your_factory_address> PATTERN=999999 npm run mine

# Mine for address ending with "9999"
FACTORY_ADDRESS=<your_factory_address> PATTERN=9999 npm run mine:suffix
```

Configuration options:

| Variable | Description | Default |
|----------|-------------|---------|
| `FACTORY_ADDRESS` | Deployed Create2Factory address | Required |
| `PATTERN` | Pattern to match | `999999` |
| `PATTERN_TYPE` | `prefix`, `suffix`, `contains`, or `regex` | `prefix` |

When a match is found, the result is saved to `vanity-result.json`.

### Step 3: Deploy with Found Salt

Using the salt from `vanity-result.json`, deploy via the factory:

```bash
# Using cast
cast send <FACTORY_ADDRESS> \
  "deploy(bytes,bytes32)" \
  $(cat out/DepositContract.sol/DepositContract.json | jq -r '.bytecode.object') \
  <SALT_FROM_RESULT> \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name>
```

Or use the Create2Deployer helper:

```bash
# Deploy Create2Deployer pointing to your factory
forge create script/DeployWithCreate2.s.sol:Create2Deployer \
  --constructor-args <FACTORY_ADDRESS> \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name>

# Then call deploy with your salt
cast send <DEPLOYER_ADDRESS> \
  "deploy(bytes32)" \
  <SALT_FROM_RESULT> \
  --rpc-url $CUSTOM_RPC_URL \
  --account <account_name>
```

## Contract Verification (Manual)

If you need to verify after deployment:

```bash
forge verify-contract <DEPLOYED_ADDRESS> src/DepositContract.sol:DepositContract \
  --chain-id $CHAIN_ID \
  --verifier-url $ETHERSCAN_API_URL \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

## Contract Interface

### deposit

```solidity
function deposit(
    bytes calldata pubkey,
    bytes calldata withdrawal_credentials,
    bytes calldata signature,
    bytes32 deposit_data_root
) external payable
```

Submit a validator deposit. Requires minimum 1 ETH.

### get_deposit_root

```solidity
function get_deposit_root() external view returns (bytes32)
```

Returns the current deposit Merkle tree root.

### get_deposit_count

```solidity
function get_deposit_count() external view returns (bytes memory)
```

Returns the current deposit count as little-endian 64-bit bytes.

## Configuration

Key settings in `foundry.toml`:

| Setting | Value |
|---------|-------|
| Solidity Version | 0.6.11 |
| EVM Version | istanbul |
| Optimizer | enabled (200 runs) |

## FIX EIP1559

```bash
forge script script/FixEIP1559.s.sol:FixEIP1559 \
  --rpc-url $CUSTOM_RPC_URL \
  --broadcast \
  --verify \
  --verifier-url $ETHERSCAN_API_URL \
  --etherscan-api-key $ETHERSCAN_API_KEY \
  --legacy
```

## Config salt
```
IMPL_SALT=$(openssl rand -hex 32) DEPLOYMENT_OUTFILE=deployments/artifact.json DEPLOY_CONFIG_PATH=/path/config forge 
``` 

## verify custom chain and exp
```
forge verify-contract \                                                                                                                                                                                                                     Sun 18-01-2026 19:59:16
    0x73Ec94A75dB09a446b719a1f899f6bfA8F984fc0\
    src/Create2Factory.sol:Create2Factory \
    --verifier blockscout \
    --verifier-url https://exp.jfin.lamaexp.com/api \
    --chain-id 3501 \
    --rpc-url https://rpc.jfinchain.com
```
## License

CC0-1.0
