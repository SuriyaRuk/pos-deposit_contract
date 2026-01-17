// SPDX-License-Identifier: CC0-1.0
pragma solidity 0.6.11;

import "../src/Create2Factory.sol";
import "../src/DepositContract.sol";

/// @title Deploy Create2Factory
/// @notice Deploy with: forge create src/Create2Factory.sol:Create2Factory --account <account> --rpc-url <rpc>
/// @dev After deployment, save the factory address for vanity mining

/// @title Deploy DepositContract via CREATE2
/// @notice This contract helps deploy DepositContract to a specific address using CREATE2
contract Create2Deployer {
    Create2Factory public factory;

    constructor(address _factory) public {
        factory = Create2Factory(_factory);
    }

    function getDepositContractBytecode() public pure returns (bytes memory) {
        return type(DepositContract).creationCode;
    }

    function getBytecodeHash() public pure returns (bytes32) {
        return keccak256(type(DepositContract).creationCode);
    }

    function computeAddress(bytes32 salt) public view returns (address) {
        return factory.computeAddressFromHash(getBytecodeHash(), salt);
    }

    function deploy(bytes32 salt) public returns (address) {
        return factory.deploy(getDepositContractBytecode(), salt);
    }
}
