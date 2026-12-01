"use strict";

// Small, bounded in-process limiter. Use a shared store when running replicas.
function createOtpGuard({ now = Date.now, maxBuckets = 10000 } = {}) {
  const buckets = new Map();
  function consume(rules) {
    const time = now();
    for (const [key, value] of buckets) if (value.expiresAt <= time) buckets.delete(key);
    const pending = [];
    for (const { key, limit, windowMs } of rules) {
      const entry = buckets.get(key) || { count: 0, expiresAt: time + windowMs };
      if (entry.count >= limit) return false;
      pending.push([key, entry]);
    }
    const newKeys = pending.filter(([key]) => !buckets.has(key)).length;
    if (buckets.size + newKeys > maxBuckets) return false;
    for (const [key, entry] of pending) {
      entry.count += 1;
      buckets.set(key, entry);
    }
    return true;
  }
  const minute = 60 * 1000;
  return {
    allowSend(ip, phone) {
      return consume([
        { key: `send:ip:${ip}`, limit: 5, windowMs: 15 * minute },
        { key: `send:phone:${phone}`, limit: 3, windowMs: 15 * minute },
      ]);
    },
    allowVerify(ip, phone) {
      return consume([
        { key: `verify:ip:${ip}`, limit: 20, windowMs: 15 * minute },
        { key: `verify:phone:${phone}`, limit: 6, windowMs: 15 * minute },
      ]);
    },
  };
}

function normalizePhone(value) {
  if (typeof value !== "string" || !/^[+\d ()-]+$/.test(value)) return null;
  let phone = value.replace(/[ ()-]/g, "");
  if (phone.startsWith("+91")) phone = phone.slice(3);
  return /^\d{10}$/.test(phone) ? phone : null;
}

module.exports = { createOtpGuard, normalizePhone };
