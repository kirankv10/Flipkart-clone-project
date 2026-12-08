# Amazon Clone — Spring Boot e-commerce with US products

An Amazon-style online store: product catalog, categories, shopping cart,
and orders — built with **Spring Boot 3, Java 17, MySQL**, containerized
with Docker. US products, USD prices, amazon.com-style storefront.

This is a sibling of the Flipkart clone in `../flipkart-aws-project/`:
the **same verified backend code**, re-skinned as Amazon with a US
catalog. It is real, working code: every endpoint below runs against a
real database — nothing here is faked.

> **No load-test numbers exist yet.** The agreed targets (200 req/s, p95
> < 200 ms, error < 1%) are *targets*, not measurements. They are measured
> in Phase 5 and recorded in `LOAD_TEST_RESULTS.md` — only then do they go
> on a resume.

## What changed vs the Flipkart clone

Only resources, config and branding changed. **No Java code changed** —
same endpoints, same transactional checkout, same tests. The Java package
is still `com.kiran.flipkart` deliberately, so the verified code stays
untouched.

| File | Change |
| --- | --- |
| `src/main/resources/data.sql` | 14 US products (iPhone 15, MacBook Air M3, Sony XM5, Nike Pegasus, KitchenAid, …), prices in USD |
| `src/main/resources/static/` | New Amazon-style storefront (`index.html`, `styles.css`, `app.js`) |
| `docker-compose.yml` | Ports 8081 (app) / 3307 (MySQL), containers `amazon-app` / `amazon-db`, database `amazon` |
| `src/main/resources/application.properties` | Default database `amazon` |
| `pom.xml` | Artifact renamed to `amazon-clone-backend` |
| `load-test.js` | Base URL `http://localhost:8081` |
| `.env.example` | `DB_USERNAME=amazon`, `PORT=8081` |
| `.github/workflows/` | Omitted in this variant — CI/CD is not wired up (same as the Flipkart variant, whose workflow sits unrun in its subfolder) |

## The storefront

Open `http://localhost:8081/` once the app is running. Dark `#131921`
header with the amazon logo and smile, "Deliver to Seattle 98105",
search with category picker, Account & Lists, Returns & Orders, cart
with count; `#232f3e` sub-navigation; Holiday Deals hero banner.
Product cards show orange star ratings, USD prices, FREE delivery and
real stock. Product page, cart with subtotal, "Proceed to checkout",
orders page, order-success screen — all calling the live `/api` on the
same origin.

**What it does (all real `/api` calls):** lists the 14 seeded products;
search by name; filter by category; product detail with quantity;
add to cart (backend merges duplicates, checks stock); cart with
subtotal and FREE delivery; place order (stock decrements and cart
clears in one transaction); orders list. If the backend is not
reachable, the page says so plainly instead of showing an empty grid.

**What it deliberately does not fake.** No real login — demo mode,
signed in as Demo User (user id 1). No product photos — the seed data
has `image_url` NULL for all 14 products, so each card shows a
category-coloured tile with an inline SVG instead of a wrong photo.
No Prime, MRP, discount % or "Best Seller" badges — that data does not
exist in the API and was not invented. No real payment — checkout places
a real order in the backend and takes no money.

## Run it locally

```bash
cd amazon-clone
docker compose up -d --build
```

Then open `http://localhost:8081/`. It runs on 8081 (app) and 3307
(MySQL) so it can run next to the Flipkart clone (8080/3306) on the
same laptop.

**How to check it works.** Search "iPhone" → 1 result; open the
iPhone 15 → Add to Cart → cart badge goes to 1; cart shows Subtotal
$799.00, delivery FREE; Proceed to checkout → success screen with an
order id; reopen the iPhone 15 → stock shows 39 (was 40). Your Orders
shows the order. `curl http://localhost:8081/health` returns
`{"status":"UP"}`.

**API.** Same as the Flipkart clone — see
`../flipkart-aws-project/README.md` for the full endpoint list,
architecture, and interview notes: `GET /api/products`,
`GET /api/categories`, `GET/POST /api/cart`, `DELETE /api/cart/{id}`,
`POST/GET /api/orders`, `GET /health`.

## Verification done here (Dec 8, 2026)

`node --check` passes on `app.js`; all 3 static files serve HTTP 200
with the correct sizes and title; no leftover Flipkart/INR references
in the storefront. A full live run was NOT possible in this workspace:
the runtime blocks the JVM's direct MySQL connection (Muse Settings →
Permissions → Direct network protocols → databases: Deny), so the app
cannot start here. The backend code is the same code verified running
on the laptop on Nov 30 (Flipkart variant), and the UI is checked
end-to-end on the laptop with the list above.

## Still pending (not part of this variant)

The AWS deploy (RDS, ECR, EC2, CloudWatch), the $5 billing alarm, and
the load test with measured numbers — a new test date is still to be
picked. The deploy order is the same as the Flipkart clone's.

## Project layout

```
amazon-clone/
├── pom.xml                                  Spring Boot 3.3.5, Java 17
├── Dockerfile                               multi-stage Maven → slim JRE 17
├── docker-compose.yml                       app (8081) + MySQL 8.0 (3307)
├── load-test.js                             k6: 50 VU, 10 min, real endpoints
├── .env.example                             placeholder env vars (copy to .env)
└── src/
    ├── main/java/com/kiran/flipkart/         unchanged from the Flipkart clone
    │   ├── FlipkartApplication.java
    │   ├── model/        Product, Category, CartItem, Order, OrderItem, User
    │   ├── repository/   Spring Data JPA repositories
    │   ├── service/      OrderService (transactional checkout)
    │   ├── controller/   Product/Category/Cart/Order/Health + exception handler
    │   └── health/       DatabaseHealthIndicator (SELECT 1)
    ├── main/resources/
    │   ├── application.properties           default database: amazon
    │   ├── data.sql                         14 US products, 4 categories (USD)
    │   └── static/       Amazon-style storefront (index.html, styles.css, app.js) — served at /
    └── test/java/com/kiran/flipkart/
        ├── FlipkartApplicationTests.java     context-load test
        └── ProductControllerTest.java        MockMvc smoke tests (H2)
```
