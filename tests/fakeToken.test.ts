import { makeFakeToken } from "../src/lib/auth/fakeToken";

// Decode a base64url string back to its JSON payload (mirrors what the API's
// fake verifier does server-side).
function decode(token: string): unknown {
  const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
}

describe("makeFakeToken", () => {
  it("encodes uid + phone as base64url with no padding", () => {
    const token = makeFakeToken("+819012345678");
    expect(token).not.toMatch(/[+/=]/); // url-safe, unpadded
    expect(decode(token)).toEqual({
      uid: "fake-+819012345678",
      phone_number: "+819012345678",
    });
  });

  it("is stable for the same phone number", () => {
    expect(makeFakeToken("+8190")).toBe(makeFakeToken("+8190"));
  });
});
