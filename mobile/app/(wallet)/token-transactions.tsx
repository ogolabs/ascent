import React from "react";
import TransactionHistoryList from "@/components/TransactionHistoryList";

export default function TokenTransactions() {
  return (
    <TransactionHistoryList title="Stablecoin History" mode="erc20" />
  );
}
