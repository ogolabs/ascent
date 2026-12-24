import { describe, expect, it } from "@jest/globals";
import {
  DEFAULT_FEE_CONFIG,
  computeMaxSendableInput,
  computeStablecoinFee,
  scaleCapForDecimals,
} from "../feeCalculator";

describe("computeStablecoinFee", () => {
  it("calculates 10% Fee-on-Top for $5 and $10", () => {
    const five = computeStablecoinFee({
      amountInput: "5",
      tokenDecimals: 6,
      feeConfig: DEFAULT_FEE_CONFIG,
      feeInclusive: false,
    });
    expect(five.serviceFeeFormatted).toBe("0.50");
    expect(five.recipientReceivesFormatted).toBe("5.00");
    expect(five.totalUserDebitFormatted).toBe("5.50");
    expect(five.isCapped).toBe(false);

    const ten = computeStablecoinFee({
      amountInput: "10",
      tokenDecimals: 6,
      feeConfig: DEFAULT_FEE_CONFIG,
      feeInclusive: false,
    });
    expect(ten.serviceFeeFormatted).toBe("1.00");
    expect(ten.totalUserDebitFormatted).toBe("11.00");
  });

  it("enforces $1.50 cap at $15, $50, and $1000", () => {
    for (const amt of ["15", "50", "1000"]) {
      const res = computeStablecoinFee({
        amountInput: amt,
        tokenDecimals: 6,
        feeConfig: DEFAULT_FEE_CONFIG,
        feeInclusive: false,
      });
      expect(res.serviceFeeFormatted).toBe("1.50");
      expect(res.isCapped).toBe(true);
    }
  });

  it("handles Fee-Inclusive mode accurately", () => {
    const twenty = computeStablecoinFee({
      amountInput: "20",
      tokenDecimals: 6,
      feeConfig: DEFAULT_FEE_CONFIG,
      feeInclusive: true,
    });
    expect(twenty.serviceFeeFormatted).toBe("1.50");
    expect(twenty.recipientReceivesFormatted).toBe("18.50");
    expect(twenty.totalUserDebitFormatted).toBe("20.00");
  });

  it("scales cap for 18-decimal tokens accurately", () => {
    expect(scaleCapForDecimals(1_500_000n, 6, 18)).toBe(
      1_500_000_000_000_000_000n
    );
    const eighteen = computeStablecoinFee({
      amountInput: "50",
      tokenDecimals: 18,
      feeConfig: DEFAULT_FEE_CONFIG,
      feeInclusive: false,
    });
    expect(eighteen.serviceFeeFormatted).toBe("1.50");
    expect(eighteen.totalUserDebitFormatted).toBe("51.50");
  });

  it("rejects zero/invalid amounts and dust balances", () => {
    expect(() =>
      computeStablecoinFee({
        amountInput: "0",
        tokenDecimals: 6,
        feeConfig: DEFAULT_FEE_CONFIG,
        feeInclusive: false,
      })
    ).toThrow();
    expect(() =>
      computeStablecoinFee({
        amountInput: "abc",
        tokenDecimals: 6,
        feeConfig: DEFAULT_FEE_CONFIG,
        feeInclusive: false,
      })
    ).toThrow();
    expect(computeMaxSendableInput("12.345")).toBe("12.345");
    expect(computeMaxSendableInput("invalid")).toBe("0");
  });
});
