import { describe, expect, it } from "@jest/globals";
import { parseRecipientQr } from "../qrParser";

const SAMPLE_ADDR = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

describe("parseRecipientQr", () => {
  it("parses plain EVM addresses and @handles", () => {
    expect(parseRecipientQr(SAMPLE_ADDR)).toEqual({
      recipient: SAMPLE_ADDR,
      isHandle: false,
    });
    expect(parseRecipientQr("@Amina_99")).toEqual({
      recipient: "@amina_99",
      isHandle: true,
    });
  });

  it("parses EIP-681 and ascent:// URIs", () => {
    expect(parseRecipientQr(`ethereum:${SAMPLE_ADDR}@52014?value=10`)).toEqual({
      recipient: SAMPLE_ADDR,
      amount: "10",
      isHandle: false,
    });
    expect(
      parseRecipientQr(
        `ethereum:0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e/transfer?address=${SAMPLE_ADDR}&uint256=5000000`
      )
    ).toEqual({
      recipient: SAMPLE_ADDR,
      amount: "5000000",
      isHandle: false,
    });
    expect(parseRecipientQr("ascent://send?to=@amina&amount=25")).toEqual({
      recipient: "@amina",
      amount: "25",
      isHandle: true,
    });
  });

  it("rejects invalid payloads", () => {
    expect(parseRecipientQr("https://example.com")).toBeNull();
    expect(parseRecipientQr("not-an-address")).toBeNull();
  });
});
