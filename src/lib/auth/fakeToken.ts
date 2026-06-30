// Fake bearer token for dev/CI/E2E. Mirrors the backend's make_fake_token:
// base64url(JSON{uid, phone_number}) with no padding. No GCP needed.
//
// React Native has no global `btoa`, so we base64-encode the UTF-8 bytes by
// hand (the payload is ASCII-safe JSON).
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64(bytes: number[]): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    out += B64[b0 >> 2];
    out += B64[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    out += b1 === undefined ? "=" : B64[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    out += b2 === undefined ? "=" : B64[b2 & 63];
  }
  return out;
}

export function makeFakeToken(phoneNumber: string): string {
  const payload = JSON.stringify({
    uid: `fake-${phoneNumber}`,
    phone_number: phoneNumber,
  });
  // ASCII JSON → byte array.
  const bytes = Array.from(payload, (c) => c.charCodeAt(0));
  return base64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
