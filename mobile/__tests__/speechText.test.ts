import { describe, expect, it } from "@jest/globals";
import { formatTextForSpeech } from "../utils/speechText";

describe("formatTextForSpeech", () => {
  it("strips markdown formatting and inline code", () => {
    expect(formatTextForSpeech("**Ready** to send `5 tUSDC`!")).toBe(
      "Ready to send 5 tUSDC!"
    );
    expect(formatTextForSpeech("## Balance\nYou have __10 dollars__.")).toBe(
      "Balance You have 10 dollars."
    );
  });

  it("removes parenthetical hex addresses and replaces standalone ones", () => {
    expect(
      formatTextForSpeech(
        "Found @alex (0x71c7656ec7ab88b098defb751b7401b5f6d8976f) on Ascent."
      )
    ).toBe("Found alex on Ascent.");

    expect(
      formatTextForSpeech("Sending to 0x71c7...976f with $0.00 gas.")
    ).toBe("Sending to that wallet address with zero dollars gas.");
  });

  it("converts arrows, @handles, and $0.00 into natural spoken words", () => {
    expect(
      formatTextForSpeech("Electroneum → Base for @amina_yusuf with $0.00 fee.")
    ).toBe("Electroneum to Base for amina_yusuf with zero dollars fee.");
  });
});
