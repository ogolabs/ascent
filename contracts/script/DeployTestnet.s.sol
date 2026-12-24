// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {AscentGasVault} from "../src/AscentGasVault.sol";
import {TestERC20} from "../src/TestERC20.sol";

/**
 * @notice Electroneum Testnet (5201420) deployment script.
 * @dev Strictly reverts if invoked on any chain other than 5201420.
 */
contract DeployTestnet is Script {
    uint256 internal constant ELECTRONEUM_TESTNET_CHAIN_ID = 5201420;

    function run() external {
        require(
            block.chainid == ELECTRONEUM_TESTNET_CHAIN_ID,
            "DeployTestnet: Electroneum Testnet (5201420) only"
        );

        address owner = vm.envAddress("OWNER_ADDRESS");
        address relayer = vm.envAddress("RELAYER_ADDRESS");
        uint256 maxGasPerDrip = vm.envOr("MAX_GAS_PER_DRIP_WEI", uint256(0.05 ether));

        vm.startBroadcast();

        AscentGasVault vault = new AscentGasVault(owner, relayer, maxGasPerDrip);
        TestERC20 tUsdc = new TestERC20("Test USD Coin", "tUSDC", 6, owner);
        TestERC20 tUsdt = new TestERC20("Test Tether USD", "tUSDT", 6, owner);

        vm.stopBroadcast();

        console.log("AscentGasVault:", address(vault));
        console.log("tUSDC:", address(tUsdc));
        console.log("tUSDT:", address(tUsdt));
    }
}
