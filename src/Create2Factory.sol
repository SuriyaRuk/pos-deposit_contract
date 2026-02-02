// SPDX-License-Identifier: CC0-1.0
pragma solidity 0.6.11;

contract Create2Factory {
    event ContractDeployed(address indexed deployedAddress, bytes32 salt);

    function deploy(bytes memory bytecode, bytes32 salt) external returns (address deployed) {
        assembly {
            deployed := create2(0, add(bytecode, 0x20), mload(bytecode), salt)
        }
        require(deployed != address(0), "Create2Factory: deployment failed");
        emit ContractDeployed(deployed, salt);
    }

    function computeAddress(bytes memory bytecode, bytes32 salt) external view returns (address) {
        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(bytecode))
        );
        return address(bytes20(hash << 96));
    }

    function computeAddressFromHash(bytes32 bytecodeHash, bytes32 salt) external view returns (address) {
        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, bytecodeHash)
        );
        return address(bytes20(hash << 96));
    }
}
