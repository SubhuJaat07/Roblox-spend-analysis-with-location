const test = require("node:test");
const assert = require("node:assert/strict");
const { createOtpGuard, normalizePhone } = require("../otp-guard");

test("limits sends by phone and resets after the window", () => {
  let time = 0;
  const guard = createOtpGuard({ now: () => time });
  for (let i = 0; i < 3; i++) assert.equal(guard.allowSend("ip", "9999999999"), true);
  assert.equal(guard.allowSend("other-ip", "9999999999"), false);
  time = 15 * 60 * 1000;
  assert.equal(guard.allowSend("ip", "9999999999"), true);
});

test("limits verification attempts and rejects malformed phone numbers", () => {
  const guard = createOtpGuard();
  for (let i = 0; i < 6; i++) assert.equal(guard.allowVerify("ip", "9999999999"), true);
  assert.equal(guard.allowVerify("another-ip", "9999999999"), false);
  assert.equal(normalizePhone("+91 99999-99999"), "9999999999");
  assert.equal(normalizePhone("9999999999&extra=1"), null);
  assert.equal(normalizePhone("123"), null);
});
