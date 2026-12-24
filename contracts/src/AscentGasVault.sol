// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AscentGasVault
 * @notice Native ETN gas drip vault for Ascent's gasless stablecoin UX.
 * @dev Holds ONLY native ETN funded by Ascent. Never custodies or touches user ERC-20 tokens.
 *      Relayer wallets can only call sponsorGas / sponsorGasBatch up to maxGasPerDrip per unique intentId.
 */
contract AscentGasVault is Ownable2Step, Pausable, ReentrancyGuard {
    mapping(address => bool) public relayers;
    mapping(bytes32 => bool) public processedIntents;
    uint256 public maxGasPerDrip;

    event GasSponsored(
        address indexed recipient,
        uint256 amount,
        bytes32 indexed intentId,
        address indexed relayer
    );
    event RelayerUpdated(address indexed relayer, bool authorized);
    event MaxGasPerDripUpdated(uint256 previousMax, uint256 newMax);
    event VaultFunded(address indexed sender, uint256 amount);
    event VaultWithdrawn(address indexed to, uint256 amount);

    error UnauthorizedRelayer();
    error InvalidAddress();
    error InvalidAmount();
    error ExceedsMaxGasPerDrip(uint256 requested, uint256 maxAllowed);
    error IntentAlreadyProcessed(bytes32 intentId);
    error InsufficientVaultBalance(uint256 requested, uint256 available);
    error TransferFailed();
    error LengthMismatch();
    error EmptyBatch();

    modifier onlyRelayer() {
        if (!relayers[msg.sender]) revert UnauthorizedRelayer();
        _;
    }

    constructor(
        address initialOwner,
        address initialRelayer,
        uint256 initialMaxGasPerDrip
    ) Ownable(initialOwner) {
        if (initialOwner == address(0)) revert InvalidAddress();
        if (initialMaxGasPerDrip == 0) revert InvalidAmount();

        maxGasPerDrip = initialMaxGasPerDrip;
        emit MaxGasPerDripUpdated(0, initialMaxGasPerDrip);

        if (initialRelayer != address(0)) {
            relayers[initialRelayer] = true;
            emit RelayerUpdated(initialRelayer, true);
        }
    }

    receive() external payable {
        emit VaultFunded(msg.sender, msg.value);
    }

    /**
     * @notice Drip exact native ETN gas to a single user wallet for an intent.
     */
    function sponsorGas(
        address payable recipient,
        uint256 gasAmount,
        bytes32 intentId
    ) external onlyRelayer whenNotPaused nonReentrant {
        _dripGas(recipient, gasAmount, intentId);
    }

    /**
     * @notice Drip native ETN gas to multiple user wallets in a single transaction.
     */
    function sponsorGasBatch(
        address payable[] calldata recipients,
        uint256[] calldata gasAmounts,
        bytes32[] calldata intentIds
    ) external onlyRelayer whenNotPaused nonReentrant {
        uint256 len = recipients.length;
        if (len == 0) revert EmptyBatch();
        if (len != gasAmounts.length || len != intentIds.length) {
            revert LengthMismatch();
        }

        for (uint256 i = 0; i < len; ++i) {
            _dripGas(recipients[i], gasAmounts[i], intentIds[i]);
        }
    }

    function setRelayer(address relayer, bool authorized) external onlyOwner {
        if (relayer == address(0)) revert InvalidAddress();
        relayers[relayer] = authorized;
        emit RelayerUpdated(relayer, authorized);
    }

    function setMaxGasPerDrip(uint256 newMaxGasPerDrip) external onlyOwner {
        if (newMaxGasPerDrip == 0) revert InvalidAmount();
        uint256 previous = maxGasPerDrip;
        maxGasPerDrip = newMaxGasPerDrip;
        emit MaxGasPerDripUpdated(previous, newMaxGasPerDrip);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function withdraw(address payable to, uint256 amount) external onlyOwner nonReentrant {
        if (to == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        uint256 available = address(this).balance;
        if (amount > available) {
            revert InsufficientVaultBalance(amount, available);
        }

        (bool sent, ) = to.call{value: amount}("");
        if (!sent) revert TransferFailed();

        emit VaultWithdrawn(to, amount);
    }

    function _dripGas(
        address payable recipient,
        uint256 gasAmount,
        bytes32 intentId
    ) internal {
        if (recipient == address(0)) revert InvalidAddress();
        if (gasAmount == 0) revert InvalidAmount();
        if (gasAmount > maxGasPerDrip) {
            revert ExceedsMaxGasPerDrip(gasAmount, maxGasPerDrip);
        }
        if (processedIntents[intentId]) {
            revert IntentAlreadyProcessed(intentId);
        }
        uint256 available = address(this).balance;
        if (gasAmount > available) {
            revert InsufficientVaultBalance(gasAmount, available);
        }

        processedIntents[intentId] = true;

        (bool sent, ) = recipient.call{value: gasAmount}("");
        if (!sent) revert TransferFailed();

        emit GasSponsored(recipient, gasAmount, intentId, msg.sender);
    }
}
