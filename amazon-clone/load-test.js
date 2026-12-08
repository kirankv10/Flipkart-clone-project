// k6 load test — Flipkart backend on AWS
// Targets (agreed 2026-11-29 plan): 200 req/s sustained, p95 < 200 ms,
// p99 < 500 ms, error rate < 1%. Test: 50 concurrent users, 10 minutes,
// us-west-2. Endpoints below are the REAL endpoints of this backend:
//   read:  GET  /api/products?page=0&size=20   (catalog browse)
//   write: POST /api/cart?userId=...           (add to cart)
// No load-test numbers exist yet — this script MEASURES them in Phase 5.
// Run:  BASE_URL=https://<your-ec2-public-url> k6 run load-test.js
// Local: BASE_URL=http://localhost:8081 k6 run load-test.js
// Install k6: https://k6.io/docs/get-started/installation/ (or `brew install k6`)
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8081";

// Seeded product ids from data.sql are 1..14 (auto-increment, in order).
// Reads hit the paginated catalog and single-product endpoints; writes
// add a random seeded product to a random test user's cart.
function randomProductId() {
  return 1 + Math.floor(Math.random() * 14);
}

function randomUserId() {
  return 1 + Math.floor(Math.random() * 20);
}

export const options = {
  stages: [
    { duration: "1m", target: 50 }, // ramp to 50 concurrent users
    { duration: "8m", target: 50 }, // sustain 50 users
    { duration: "1m", target: 0 }, // ramp down
  ],
  thresholds: {
    http_req_duration: ["p(95)<200", "p(99)<500"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  // ~80% reads, ~20% writes — matches a browse-heavy storefront.
  if (Math.random() < 0.8) {
    if (Math.random() < 0.7) {
      const res = http.get(`${BASE_URL}/api/products?page=0&size=20`);
      check(res, {
        "catalog: status 200": (r) => r.status === 200,
        "catalog: p95 under 200ms": (r) => r.timings.duration < 200,
      });
    } else {
      const res = http.get(`${BASE_URL}/api/products/${randomProductId()}`);
      check(res, {
        "product: status 200": (r) => r.status === 200,
        "product: p95 under 200ms": (r) => r.timings.duration < 200,
      });
    }
  } else {
    const payload = JSON.stringify({
      userId: randomUserId(),
      productId: randomProductId(),
      quantity: 1,
    });
    const res = http.post(`${BASE_URL}/api/cart`, payload, {
      headers: { "Content-Type": "application/json" },
    });
    check(res, {
      "cart: status 201": (r) => r.status === 201,
    });
  }
  sleep(0.1);
}
