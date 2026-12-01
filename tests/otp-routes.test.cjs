const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const otpGuard = require("../otp-guard");

function setup(configured = true, verifySuccess = true) {
  const routes = {};
  const calls = [];
  const app = { use() {}, set() {}, get(p, fn) { routes[p] = fn; }, post(p, fn) { routes[p] = fn; }, listen() {} };
  const express = () => app;
  express.json = () => () => {};
  express.static = () => () => {};
  const fetch = async (url, options) => {
    calls.push({ url, options });
    const isSend = url.includes("/send?");
    return { ok: true, json: async () => isSend
      ? { responseCode: 200, data: { verificationId: "example" } }
      : { responseCode: 200, data: { verificationStatus: verifySuccess ? "VERIFIED" : "INVALID" } } };
  };
  const env = configured ? { MC_CUSTOMER_ID: "test-customer", MC_AUTH_TOKEN: "test-secret" } : {};
  const context = {
    require(name) {
      if (name === "express") return express;
      if (name === "node-fetch") return fetch;
      if (name === "./otp-guard") return otpGuard;
      throw new Error(`Unexpected import: ${name}`);
    }, process: { env }, console, URLSearchParams, Map, Date,
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../server.js"), "utf8"), context);
  async function request(path, body) {
    const res = { code: 200, status(c) { this.code = c; return this; }, json(data) { this.body = data; return this; } };
    await routes[path]({ body, ip: "127.0.0.1", socket: {} }, res);
    return res;
  }
  return { request, calls };
}

test("missing SMS credentials fail closed without contacting provider", async () => {
  const app = setup(false);
  assert.equal((await app.request("/send-otp", { mobile: "9999999999" })).code, 503);
  assert.equal(app.calls.length, 0);
});

test("sends and verifies once with configured credentials", async () => {
  const app = setup();
  const body = { mobile: "+91 99999-99999", username: "test" };
  assert.equal((await app.request("/send-otp", body)).body.success, true);
  assert.equal((await app.request("/verify-otp", { mobile: body.mobile, otp: "123456" })).body.success, true);
  assert.equal((await app.request("/verify-otp", { mobile: body.mobile, otp: "123456" })).code, 400);
  assert.equal(app.calls.length, 2);
});

test("limits send volume and verification attempts", async () => {
  const app = setup(true, false);
  for (let i = 0; i < 3; i++) assert.equal((await app.request("/send-otp", { mobile: "9999999999" })).code, 200);
  assert.equal((await app.request("/send-otp", { mobile: "9999999999" })).code, 429);
  for (let i = 0; i < 5; i++) assert.equal((await app.request("/verify-otp", { mobile: "9999999999", otp: "123456" })).code, 400);
  assert.equal((await app.request("/verify-otp", { mobile: "9999999999", otp: "123456" })).code, 429);
  assert.equal(app.calls.length, 8);
});
