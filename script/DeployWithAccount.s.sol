// SPDX-License-Identifier: CC0-1.0
pragma solidity 0.6.11;

import "forge-std/Script.sol";
import "../src/DepositContract.sol";

/// @title Deploy DepositContract using keystore account
/// @notice Use with: forge script script/DeployWithAccount.s.sol --account <account_name> --rpc-url <rpc_url> --broadcast
contract DeployWithAccount is Script {
    function run() external {
        vm.startBroadcast();

        DepositContract depositContract = new DepositContract();

        vm.stopBroadcast();

        console.log("DepositContract deployed at:", address(depositContract));
    }
}
