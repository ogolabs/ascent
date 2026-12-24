// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {AscentGasVault} from "../src/AscentGasVault.sol";
import {TestERC20} from "../src/TestERC20.sol";

contract AscentGasVaultTest is Test {
    AscentGasVault internal vault;
    TestERC20 internal tUsdc;

    address internal owner = makeAddr("owner");
    address internal relayer = makeAddr("relayer");
    address internal unauthorized = makeAddr("unauthorized");
    address payable internal userA = payable(makeAddr("userA"));
    address payable internal userB = payable(makeAddr("userB"));
    address payable internal treasury = payable(makeAddr("treasury"));

    uint256 internal constant MAX_DRIP = 0.05 ether;

    function setUp() public {
        vm.deal(owner, 100 ether);
        vm.prank(owner);
        vault = new AscentGasVault(owner, relayer, MAX_DRIP);

        vm.prank(owner);
        tUsdc = new TestERC20("Test USD Coin", "tUSDC", 6, owner);

        // Fund vault with 10 ETN
        vm.prank(owner);
        (bool ok, ) = address(vault).call{value: 10 ether}("");
        assertTrue(ok);
    }

    function test_ReceiveFundsVault() public view {
        assertEq(address(vault).balance, 10 ether);
    }

    function test_SponsorGasToZeroEtnWallet() public {
        assertEq(userA.balance, 0);
        bytes32 intentId = keccak256("intent-1");

        vm.expectEmit(true, true, true, true);
        emit AscentGasVault.GasSponsored(userA, 0.01 ether, intentId, relayer);

        vm.prank(relayer);
        vault.sponsorGas(userA, 0.01 ether, intentId);

        assertEq(userA.balance, 0.01 ether);
        assertTrue(vault.processedIntents(intentId));
    }

    function test_SponsorGasBatch() public {
        address payable[] memory recipients = new address payable[](2);
        recipients[0] = userA;
        recipients[1] = userB;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 0.01 ether;
        amounts[1] = 0.02 ether;

        bytes32[] memory intents = new bytes32[](2);
        intents[0] = keccak256("batch-1");
        intents[1] = keccak256("batch-2");

        vm.prank(relayer);
        vault.sponsorGasBatch(recipients, amounts, intents);

        assertEq(userA.balance, 0.01 ether);
        assertEq(userB.balance, 0.02 ether);
        assertTrue(vault.processedIntents(intents[0]));
        assertTrue(vault.processedIntents(intents[1]));
    }

    function test_RevertWhenDuplicateIntent() public {
        bytes32 intentId = keccak256("dup-intent");

        vm.prank(relayer);
        vault.sponsorGas(userA, 0.01 ether, intentId);

        vm.expectRevert(
            abi.encodeWithSelector(
                AscentGasVault.IntentAlreadyProcessed.selector,
                intentId
            )
        );
        vm.prank(relayer);
        vault.sponsorGas(userA, 0.01 ether, intentId);
    }

    function test_RevertWhenExceedsMaxGasPerDrip() public {
        uint256 tooMuch = MAX_DRIP + 1;
        vm.expectRevert(
            abi.encodeWithSelector(
                AscentGasVault.ExceedsMaxGasPerDrip.selector,
                tooMuch,
                MAX_DRIP
            )
        );
        vm.prank(relayer);
        vault.sponsorGas(userA, tooMuch, keccak256("too-big"));
    }

    function test_RevertWhenZeroRecipientOrAmount() public {
        vm.expectRevert(AscentGasVault.InvalidAddress.selector);
        vm.prank(relayer);
        vault.sponsorGas(payable(address(0)), 0.01 ether, keccak256("zero-addr"));

        vm.expectRevert(AscentGasVault.InvalidAmount.selector);
        vm.prank(relayer);
        vault.sponsorGas(userA, 0, keccak256("zero-amt"));
    }

    function test_RevertWhenUnauthorizedRelayer() public {
        vm.expectRevert(AscentGasVault.UnauthorizedRelayer.selector);
        vm.prank(unauthorized);
        vault.sponsorGas(userA, 0.01 ether, keccak256("unauth"));
    }

    function test_RevertWhenInsufficientVaultBalance() public {
        vm.prank(owner);
        vault.setMaxGasPerDrip(50 ether);

        vm.expectRevert(
            abi.encodeWithSelector(
                AscentGasVault.InsufficientVaultBalance.selector,
                20 ether,
                10 ether
            )
        );
        vm.prank(relayer);
        vault.sponsorGas(userA, 20 ether, keccak256("low-bal"));
    }

    function test_PauseAndUnpause() public {
        vm.prank(owner);
        vault.pause();

        vm.expectRevert();
        vm.prank(relayer);
        vault.sponsorGas(userA, 0.01 ether, keccak256("paused"));

        vm.prank(owner);
        vault.unpause();

        vm.prank(relayer);
        vault.sponsorGas(userA, 0.01 ether, keccak256("unpaused"));
        assertEq(userA.balance, 0.01 ether);
    }

    function test_SetRelayerAndRevoke() public {
        address newRelayer = makeAddr("newRelayer");

        vm.prank(owner);
        vault.setRelayer(newRelayer, true);
        assertTrue(vault.relayers(newRelayer));

        vm.prank(newRelayer);
        vault.sponsorGas(userA, 0.01 ether, keccak256("new-relayer-ok"));
        assertEq(userA.balance, 0.01 ether);

        vm.prank(owner);
        vault.setRelayer(newRelayer, false);
        assertFalse(vault.relayers(newRelayer));
    }

    function test_TwoStepOwnershipTransfer() public {
        address nextOwner = makeAddr("nextOwner");

        vm.prank(owner);
        vault.transferOwnership(nextOwner);
        assertEq(vault.owner(), owner);
        assertEq(vault.pendingOwner(), nextOwner);

        vm.prank(nextOwner);
        vault.acceptOwnership();
        assertEq(vault.owner(), nextOwner);
    }

    function test_OwnerWithdraw() public {
        vm.prank(owner);
        vault.withdraw(treasury, 3 ether);
        assertEq(treasury.balance, 3 ether);
        assertEq(address(vault).balance, 7 ether);
    }

    function test_TestERC20SixDecimalsMintAndTransfer() public {
        assertEq(tUsdc.decimals(), 6);

        vm.prank(owner);
        tUsdc.mint(userA, 100_000_000); // $100.00 USDC
        assertEq(tUsdc.balanceOf(userA), 100_000_000);

        vm.prank(userA);
        assertTrue(tUsdc.transfer(userB, 25_000_000));
        assertEq(tUsdc.balanceOf(userA), 75_000_000);
        assertEq(tUsdc.balanceOf(userB), 25_000_000);
    }
}
