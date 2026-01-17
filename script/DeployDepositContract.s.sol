// SPDX-License-Identifier: CC0-1.0
pragma solidity 0.6.11;

import "forge-std/Script.sol";
import "../src/DepositContract.sol";

contract DeployDepositContract is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        DepositContract depositContract = new DepositContract();

        vm.stopBroadcast();

        console.log("DepositContract deployed at:", address(depositContract));
    }
}
