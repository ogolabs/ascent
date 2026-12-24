import React from "react";
import TransactionHistoryList from "@/components/TransactionHistoryList";

export default function TokenTransactions() {
  return (
    <TransactionHistoryList title="Transaction History" mode="erc20" />
  );
}
