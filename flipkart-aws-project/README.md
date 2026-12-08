# Flipkart Backend — Spring Boot REST API on AWS

A Flipkart-style e-commerce backend: product catalog, categories, shopping
cart, and orders — built with **Spring Boot 3, Java 17, MySQL**, containerized
with Docker, and deployed to AWS (EC2 + RDS) by GitHub Actions.

This is a clean rebuild of the Flipkart clone backend (React front end, Java
back end, MySQL) as a standalone, deployable service. It is real, working
code: every endpoint below runs against a real database, and the load test
measures real numbers — nothing here is faked.

> **No load-test numbers exist yet.** The agreed targets (200 req/s, p95
> < 200 ms, error < 1%) are *targets*, not measurements. They are measured
> in Phase 5 (Sat Dec 5–6) and recorded in `LOAD_TEST_RESULTS.md` — only
> then do they go on a resume.

## Project stages

Nothing in this project is ever deleted — updates are recorded here, stage
by stage. Stage 1 is the project exactly as it was built and verified
locally; Stage 2 is what is being published to GitHub now; Stage 3 adds a
working Flipkart-like storefront on top of the Stage 2 backend.

### Stage 1 — the project as built (Nov 30, 2026, local)

A clean rebuild of the Flipkart clone backend (React front end, Java back
end, MySQL) as a standalone, deployable service. Spring Boot 3.3.5,
Java 17, Maven, package `com.kiran.flipkart`, artifact `flipkart-backend`
0.1.0. 33 files, 1,968 lines of code, config and tests (not counting the
`target/` build output).

**Stack (`pom.xml`).** `spring-boot-starter-web` (REST API),
`spring-boot-starter-data-jpa` (Hibernate), `spring-boot-starter-validation`
(`price >= 0`, `quantity >= 1`), `spring-boot-starter-actuator` (health),
`mysql-connector-j` (runtime), `spring-boot-starter-test` + H2 (tests),
`spring-boot-maven-plugin` (executable jar).

**Data model — 6 entities (`model/`).**
- `Product` (`products`): id, name (unique, ≤ 200), description (≤ 2000),
  price (BigDecimal, ≥ 0, precision 12 scale 2), stockQuantity (≥ 0),
  category (≤ 100), imageUrl (≤ 500), rating, createdAt; indexes on
  `category` and `name`.
- `Category` (`categories`): id, name (unique, ≤ 100), description (≤ 500).
- `CartItem` (`cart_items`): id, userId, productId, quantity (≥ 1);
  indexes on `user_id` and `(user_id, product_id)`; at most one row per
  (user, product).
- `Order` (`orders`): id, userId, totalAmount (≥ 0), status enum
  `PLACED / SHIPPED / DELIVERED / CANCELLED` (default `PLACED`), createdAt,
  items (`@OneToMany`, cascade all, orphan removal); index on `user_id`.
- `OrderItem` (`order_items`): id, order (`@ManyToOne`, hidden from JSON),
  productId, quantity (≥ 1), `priceAtPurchase` — a snapshot of the price at
  order time, so later price changes never rewrite order history.
- `User` (`users`): id, name (≤ 100), email (unique, valid, ≤ 200),
  `passwordHash` (≤ 255, never a plain-text password); index on `email`.

**Repositories — 5 Spring Data JPA interfaces (`repository/`).**
`ProductRepository.findByCategory(pageable)`;
`CartItemRepository.findByUserId`, `findByUserIdAndProductId`,
`deleteByUserId`; `OrderRepository.findByUserIdOrderByCreatedAtDesc`;
`CategoryRepository.findByName`; `UserRepository.findByEmail`.

**API — 6 controllers + health (`controller/`, `health/`).**
- Products `GET /api/products` — paginated (page default 0, size default
  20, clamped 1–100), optional `?category=` filter; `GET /api/products/{id}`
  (404 if missing); `POST` → 201, client-supplied id ignored, `@Valid`;
  `PUT /{id}` — full replace (404 if missing); `DELETE /{id}` → 204
  (404 if missing).
- Categories `GET /api/categories` — all categories.
- Cart `GET /api/cart?userId=`; `POST` → 201 — adds the product, or
  increases quantity if it is already in the cart; 404 if the product does
  not exist, 400 if quantity exceeds stock; `DELETE /api/cart/{id}?userId=`
  → 204 — 404 if missing, 400 if the item belongs to another user.
- Orders `POST /api/orders?userId=` → 201 (via `OrderService`);
  `GET /api/orders?userId=` — newest first.
- Health `GET /health` → 200 `{"status":"UP"}` or 503; also
  `GET /actuator/health`. `DatabaseHealthIndicator` runs `SELECT 1` through
  `JdbcTemplate` on every check — UP only when the database answers `1`.
- Errors (`GlobalExceptionHandler`): missing resource → 404, bad input or
  business-rule failure (empty cart, insufficient stock) → 400, validation
  failure → 400 with the first field error.

**Checkout (`OrderService.placeOrder`, `@Transactional`).** Empty cart →
400. For each cart line: product missing → 404, stock short → 400. Stock is
decremented, the line total is `price × quantity`, an `OrderItem` is saved
with the price snapshot, the order total is summed, the order is saved and
the cart is cleared — all in one transaction, so any failure rolls
everything back: no partial orders, no negative stock.

**Configuration (`application.properties`).** `server.port=${PORT:8080}`.
Datasource: `SPRING_DATASOURCE_*` first, `DB_*` as fallback, defaulting to
local MySQL `jdbc:mysql://localhost:3306/flipkart?...`. `ddl-auto=update`
(schema from entities), `defer-datasource-initialization=true` so
`data.sql` runs after Hibernate creates the tables, `sql.init.mode=always`.
Actuator exposes only `health`, details never shown. No secret is
hard-coded; `.env` is gitignored.

**Seed data (`data.sql`, 27 lines).** 4 categories — electronics, fashion,
home & kitchen, books — and 14 products with INR prices, inserted with
`INSERT IGNORE` (idempotent: unique constraints on category and product
name mean re-running never duplicates): electronics — boAt BassHeads 100
₹399 (120), Samsung Galaxy M34 5G ₹16999 (45), HP 15s Ryzen 5 ₹42990 (20),
Mi 43-inch 4K TV ₹24999 (15); fashion — Levi's 511 Jeans ₹2799 (80), Nike
Revolution 7 ₹3495 (60), Allen Solly Polo ₹1299 (150), Biba Kurta ₹1499
(70); home & kitchen — Prestige Induction Cooktop ₹2895 (40), Milton Flask
1L ₹799 (200), Wakefit Pillow set ₹999 (90); books — Atomic Habits ₹599
(110), Psychology of Money ₹349 (130), Wings of Fire ₹299 (95).

**Docker.** Multi-stage `Dockerfile`: stage 1 (`maven:3.9-eclipse-temurin-17`)
downloads dependencies first (cached unless `pom.xml` changes), then builds
the jar with tests skipped; stage 2 (`eclipse-temurin:17-jre`) copies the
jar, sets `PORT=8080`, exposes 8080, runs `java -jar app.jar`.
`docker-compose.yml`: `db` (MySQL 8.0, `flipkart-db`, database `flipkart`,
user `flipkart`, `mysqladmin ping` healthcheck, named volume
`flipkart-db-data`, host port 3306) and `app` (`flipkart-app`, built from
`.`, `SPRING_DATASOURCE_*` pointing at `db:3306`, host port 8080, starts
only once `db` is healthy). `.env.example` holds local-only defaults
(`DB_USERNAME=flipkart`, `DB_PASSWORD=changeme-local-only`, `PORT=8080`);
on AWS the values come from GitHub repository secrets.

**CI/CD (`.github/workflows/deploy.yml`, "Deploy to EC2").** Triggers on
push to `main`, region `us-west-2`. Steps: checkout → set up JDK 17
(Temurin) → `mvn -B test` → configure AWS credentials → log in to ECR →
build the Docker image and push it tagged `:<commit-sha>` and `:latest` →
SSH to EC2 (appleboy/ssh-action): re-login to ECR on the host, pull
`:latest`, stop/remove the old `flipkart-app` container, start the new one
(`--restart unless-stopped`, `-p 8080:8080`, `DB_*` from secrets),
`sleep 10`, then `curl -f http://localhost:8080/health` — a bad deploy
fails the workflow instead of serving 503s. Needs 9 repository secrets:
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `ECR_REPOSITORY`, `EC2_HOST`,
`EC2_USER`, `EC2_SSH_KEY`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`. Rollback:
re-run the workflow on the previous commit, or `docker run
... :<previous-sha>` on the host.

**Load test (`load-test.js`, k6).** 50 concurrent users, 10 minutes (1 min
ramp-up, 8 min sustain, 1 min ramp-down). ~80% reads
(`GET /api/products?page=0&size=20`, `GET /api/products/{id}`) and ~20%
writes (`POST /api/cart`, random seeded product 1–14, random user 1–20).
Thresholds: p95 < 200 ms, p99 < 500 ms, error rate < 1%. Targets (agreed
Nov 29): 200 req/s sustained, p95 < 200 ms, p99 < 500 ms, error < 1%
(stretch: 500 req/s at p95 < 300 ms). **No numbers measured yet** — the
script measures them in Phase 5.

**Tests — 12, all passing (`mvn test`, 0 failures).** `FlipkartApplicationTests`
(1): context loads. `ProductControllerTest` (11, MockMvc against in-memory
H2 in MySQL mode, `data.sql` disabled, each test seeds its own data,
`@Transactional` rollback): list returns the 2 seeded products paginated;
category filter `books` returns 1; get one returns name + price 399.00;
missing product → 404; negative price → 400; valid create → 201 with id;
`/health` → 200 `UP`; order from empty cart → 400; order of 2 earphones →
201, total 798.00, status `PLACED`, cart empty, stock 10 → 8; order of 999
→ 400 with stock untouched at 10; delete missing cart item → 404.
Executable jar built (~50 MB).

**Verified locally (Nov 30).** `docker compose up --build` — MySQL
container `flipkart-db` became healthy and created the `flipkart`
database/user; Spring Boot started in 13.335 s with Tomcat on port 8080
and a successful Hikari/MySQL connection. First run hit host port 8080
already in use (fix offered: free it or map `8081:8080`; not confirmed
which was applied). Branch fix (Dec 1): this copy renamed from `master` to
`main` so the workflow triggers on push.

**Deliberate simplifications.** No Spring Security and no login flow — the
API trusts the `userId` the client passes. `User` stores only a password
hash. Fine for an internship project, not a production auth model.

**Not done in Stage 1.** No AWS resources were created (no RDS, EC2 or
ECR), no billing alarm, no GitHub repo, and no load-test numbers — the
Dec 5–6 test window closed without measured results.

### Stage 2 — publish to GitHub (Dec 8, 2026, now)

**What changes.** The whole Stage 1 project is added to the existing GitHub
repository `kirankv10/Flipkart-clone-project` as a new subfolder
`flipkart-aws-project/`. Nothing in the repo is deleted or replaced: the old
React Flipkart clone stays exactly as it is at the repo root (`index.html`,
`script.js`, `css/`, `img/`, `README.md`, `about.html`, `contact.html`,
`home.html`, `logo.png`, `package-lock.json`, `.gitattributes` — head
`c1fe913`, "Rename project folder to flipkart-clone", Jan 30, 2026). The 33
backend files below are pure additions under the new folder; no existing
file is touched.

**Files pushed (33).** `.env.example`, `.github/workflows/deploy.yml`,
`.gitignore`, `Dockerfile`, `README.md` (this file), `docker-compose.yml`,
`load-test.js`, `pom.xml`,
`src/main/java/com/kiran/flipkart/FlipkartApplication.java`,
`src/main/java/com/kiran/flipkart/controller/` (Cart, Category,
GlobalExceptionHandler, Health, Order, Product),
`src/main/java/com/kiran/flipkart/health/DatabaseHealthIndicator.java`,
`src/main/java/com/kiran/flipkart/model/` (CartItem, Category, Order,
OrderItem, Product, User),
`src/main/java/com/kiran/flipkart/repository/` (CartItem, Category, Order,
Product, User),
`src/main/java/com/kiran/flipkart/service/OrderService.java`,
`src/main/resources/application.properties`, `src/main/resources/data.sql`,
`src/test/java/com/kiran/flipkart/` (FlipkartApplicationTests,
ProductControllerTest), `src/test/resources/application.properties`.
Not pushed: `target/` (build output, gitignored) and `.env` (never created
here; gitignored if it ever exists).

**How it is pushed.** With the Muse GitHub App (connected as `kirankv10`)
as a snapshot commit on branch `main`, on top of `c1fe913`. A snapshot
carries the file contents, not the local git history — the local commits
(`b845b22` initial build, Nov 30, plus the README-stages updates of Dec 8)
live in the workspace copy; GitHub gets one snapshot commit with all 33
files.

**What this enables.** The backend code is now versioned on GitHub, and the
repo holds two projects side by side: the original React clone at the root
and this Spring Boot backend in `flipkart-aws-project/`.

**Known limitation — read before expecting CI/CD.** The deploy workflow
sits at `flipkart-aws-project/.github/workflows/deploy.yml`, but GitHub
Actions only runs workflows in the repo-root `.github/workflows/`, so it
will NOT run from the subfolder. It also assumes repo-root layout
(`mvn test`, `docker build .`). Wiring CI/CD up needs a follow-up: move the
workflow to the repo root and run its build steps inside
`flipkart-aws-project/` (or keep it as documentation until then). Once it
is wired up, its first run will fail at the AWS-credentials step until the
9 repository secrets are set — expected, not a push problem.

**Still pending (not part of Stage 2).** The AWS deploy (RDS `db.t3.micro`,
ECR, EC2 `t2.micro`, CloudWatch), the $5 billing alarm, and the load test
with measured numbers — a new test date is still to be picked. Measured
numbers go in `LOAD_TEST_RESULTS.md` when they exist, and only then do they
go on a resume.

### Stage 3 — Flipkart-like storefront UI, wired to the real backend (Dec 8, 2026)

**What changes.** A working replica of the Flipkart website, served by the
backend itself — open `http://localhost:8080/` once the app is running and
the store opens in the browser. Blue `#2874f0` header with Flipkart logo,
search bar, Login and Cart; category strip (Electronics, Fashion, Home
& Kitchen, Books); promo banner; deals grid; product detail page; cart
page with price details; orders page; order-success screen. It looks like
flipkart.com and it works against the live API — no mock data anywhere.

**Files added (3).** `src/main/resources/static/index.html`,
`src/main/resources/static/styles.css`,
`src/main/resources/static/app.js`. Spring Boot serves `classpath:/static/`
at the root, so the same jar serves the UI and the API on port 8080.

**What it does (all real `/api` calls, same origin, no CORS involved).**
- Lists the 14 seeded products (`GET /api/products?size=100`), with real
  price (INR), rating, and stock. "Only X left" shows when stock is 20 or
  less; out-of-stock items cannot be added.
- Search filters products by name/description as you type; category buttons
  filter through `GET /api/products?category=...`.
- Product detail (click any card): description, price, stock, quantity
  stepper, Add to Cart / Buy Now.
- Cart (`GET /api/cart?userId=1`): line items with real product names and
  prices, remove button (`DELETE /api/cart/{id}`), price details with
  delivery FREE, total amount.
- Place Order (`POST /api/orders?userId=1`): shows the real order id,
  status and `totalAmount`; the backend decrements stock and clears the
  cart in one transaction, and the UI reloads products so the reduced stock
  is visible immediately.
- My Orders (`GET /api/orders?userId=1`): past orders with items and totals.
- If the backend is not reachable, the page says so plainly instead of
  showing an empty grid.

**What it deliberately does not fake.** No real login — the Login button
says demo mode, signed in as Demo User (user id 1); there is no auth
backend. No product photos — the seed data has `image_url` NULL for all
14 products, so each card shows a category-coloured tile with an inline
SVG (phone, clothing, home, book) instead of a wrong photo. No MRP,
discount % or "assured" badges — that data does not exist in the API and
was not invented.

**The old Stage 1 React clone is untouched.** The user allowed changing
the Stage 1 files, but per the never-delete rule the original clone stays
exactly as it is at the repo root; the new storefront lives with the
backend instead, so one `docker compose up` runs UI + API + MySQL together.

**How the jar was updated.** No Java code changed, so no recompile was
needed: the 3 files were added to the prebuilt jar at
`BOOT-INF/classes/static/` (sizes 4,363 / 9,201 / 13,975 bytes; archive
integrity verified with `unzip -t`). An offline Maven rebuild was not
possible in this workspace (the Spring Boot parent POM is not in the local
`~/.m2`, and online Maven is blocked by the proxy SSL error), but
`docker compose up --build` rebuilds the jar from source on the laptop
anyway (the Dockerfile runs `mvn package`), so the UI ships automatically
there.

**Verification done here (Dec 8).** `node --check` passes on `app.js`;
all 3 files serve HTTP 200 from a static server with the correct sizes
and title. A full live run was NOT possible in this workspace: the runtime
blocks the JVM's direct MySQL connection (Muse Settings → Permissions →
Direct network protocols → databases: Deny), so the app cannot start here.
The backend itself was verified running on the laptop on Nov 30, and the
UI is checked end-to-end on the laptop with the list below.

**How to check it (laptop).** `docker compose up -d --build`, then open
`http://localhost:8080/`. Click through: search "Samsung" → 1 result; open
the Samsung M34 → Add to Cart → cart badge goes to 1; cart page shows
₹16,999, delivery FREE, total ₹16,999; Place Order → success screen with
order id; reopen the Samsung product → stock shows 44 (was 45). My Orders
shows the order. `curl http://localhost:8080/health` still returns
`{"status":"UP"}`.

## Architecture

```
                ┌────────────────────────────┐
  Client        │  EC2 t2.micro (us-west-2)  │       ┌──────────────────┐
  (browser /    │  ┌──────────────────────┐  │       │  RDS MySQL       │
   k6 / curl) ──▶│  │ Docker container     │  │──────▶│  db.t3.micro     │
                │  │ flipkart-backend     │  │ 3306  │  (private subnet)│
                │  │ Spring Boot :8080    │  │       │  flipkart DB     │
                │  └──────────────────────┘  │       └──────────────────┘
                └────────────────────────────┘
                              ▲
  GitHub push to main ──▶ GitHub Actions: mvn test → docker build
                          → push to ECR → SSH to EC2 → restart container

  CloudWatch: logs from the container + alarms (high CPU, HTTP 5xx).
  Only the EC2 security group can reach RDS port 3306; RDS has no public IP.
```

## What it does

| Area | Endpoints |
|---|---|
| Products | `GET /api/products` (paginated, `?category=` filter), `GET /api/products/{id}`, `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}` |
| Categories | `GET /api/categories` |
| Cart | `GET /api/cart?userId=`, `POST /api/cart`, `DELETE /api/cart/{id}?userId=` |
| Orders | `POST /api/orders?userId=` (from cart, decrements stock), `GET /api/orders?userId=` |
| Health | `GET /health` (200 only when the DB answers `SELECT 1`), `GET /actuator/health` |

Rules enforced by the API: `price >= 0`, `quantity >= 1` (400 on bad input);
404 for a missing product/cart item; placing an order with insufficient stock
returns 400 and changes nothing (the whole checkout is one transaction —
stock check, stock decrement, order save, cart clear — so no partial orders
and no negative stock). `priceAtPurchase` snapshots the price at order time,
so later price changes never rewrite order history.

Seed data: 14 realistic products across 4 categories (electronics, fashion,
home & kitchen, books) with INR prices — see `src/main/resources/data.sql`.

**Auth note (deliberate simplification):** there is no Spring Security and
no login flow. The API trusts the `userId` the client passes, and `User`
stores only a `passwordHash` — never a plain-text password. That is fine for
an internship project, but it is not a production auth model; say so in an
interview if asked.

## Run it locally

### Option A — Docker Compose (recommended, mirrors AWS)

```bash
cp .env.example .env   # then set a local-only DB_PASSWORD in .env
docker compose up --build
```

Wait for `flipkart-app` to print `Started FlipkartApplication`, then:

```bash
curl http://localhost:8080/health
curl "http://localhost:8080/api/products?page=0&size=5"
```

### Option B — Maven (needs a local MySQL on port 3306)

```bash
# create the database first:  CREATE DATABASE flipkart;
mvn spring-boot:run
```

### Tests (no MySQL needed — H2 in-memory)

```bash
mvn test
```

## API examples

```bash
# List products, page 0, 20 per page (default)
curl "http://localhost:8080/api/products"

# Filter by category (URL-encode the '&' in "home & kitchen")
curl "http://localhost:8080/api/products?category=electronics"
curl "http://localhost:8080/api/products?category=home%20%26%20kitchen"

# One product
curl http://localhost:8080/api/products/1

# Create a product
curl -X POST http://localhost:8080/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Echo Dot (5th Gen)","description":"Smart speaker with Alexa","price":5499,"stockQuantity":25,"category":"electronics","rating":4.5}'

# Update a product (full replace of the fields shown)
curl -X PUT http://localhost:8080/api/products/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"boAt BassHeads 100 Wired Earphones","description":"In-ear wired earphones with mic","price":349,"stockQuantity":120,"category":"electronics","rating":4.3}'

# Delete a product
curl -X DELETE http://localhost:8080/api/products/1

# Categories
curl http://localhost:8080/api/categories

# Cart: add 2 x product 1 for user 7 (201), then view the cart
curl -X POST http://localhost:8080/api/cart \
  -H "Content-Type: application/json" \
  -d '{"userId":7,"productId":1,"quantity":2}'
curl "http://localhost:8080/api/cart?userId=7"

# Remove a cart item
curl -X DELETE "http://localhost:8080/api/cart/1?userId=7"

# Place the order (201; 400 if the cart is empty or stock is short)
curl -X POST "http://localhost:8080/api/orders?userId=7"

# Order history
curl "http://localhost:8080/api/orders?userId=7"

# Health (200 {"status":"UP"} only when MySQL answers SELECT 1)
curl http://localhost:8080/health
```

## Environment variables

| Variable | Local default | What it is |
|---|---|---|
| `PORT` | `8080` | HTTP port the app listens on |
| `SPRING_DATASOURCE_URL` (or `DB_URL`) | `jdbc:mysql://localhost:3306/flipkart?...` | JDBC URL — RDS endpoint on AWS |
| `SPRING_DATASOURCE_USERNAME` (or `DB_USERNAME`) | `root` | DB username |
| `SPRING_DATASOURCE_PASSWORD` (or `DB_PASSWORD`) | *(empty)* | DB password — never commit one |

`application.properties` reads `SPRING_DATASOURCE_*` first and falls back to
`DB_*`, so the compose file and the GitHub workflow (which pass `DB_*`) work
unchanged. Locally, copy `.env.example` to `.env`; on AWS the values come
from GitHub repository secrets.

## Deploy to AWS (sprint order)

1. **Billing alarm FIRST.** In the AWS console, create a $5 billing alarm
   before creating anything else. The lean path below is ~$0 on free tier.
2. **RDS (Phase 2).** MySQL 8.0, `db.t3.micro`, database `flipkart`, in
   private subnets. The security group must allow port 3306 **only from the
   EC2 security group** — RDS gets no public IP.
3. **ECR (Phase 2).** Create a repository (e.g. `flipkart-backend`, 500 MB
   free). The workflow pushes `:latest` and `:<commit-sha>` images.
4. **EC2 (Phase 3).** One `t2.micro` (free tier), Amazon Linux, Docker +
   AWS CLI installed, security group opens 8080 to the world and 22 to your
   IP only. Pull the image, run the container with `-e DB_URL / DB_USERNAME /
   DB_PASSWORD / PORT=8080`, confirm `curl http://localhost:8080/health`.
5. **CloudWatch (Phase 3).** Container logs to CloudWatch; two alarms: high
   CPU (> 80% for 5 min) and HTTP 5xx errors.
6. **CI/CD (Phase 4).** Add the 9 repository secrets listed at the top of
   `.github/workflows/deploy.yml`, push to `main`, watch the workflow go
   green. Prove it with a small change and a second green run. No manual
   deploys after this.
7. **Load test (Phase 5, Sat Dec 5–6).** From your laptop:
   `BASE_URL=https://<ec2-public-url> k6 run load-test.js`.
   Record the results in `LOAD_TEST_RESULTS.md` (template below).

## Load test

`load-test.js` (k6): 50 concurrent users, 10 minutes, ~80% reads
(`GET /api/products`, `GET /api/products/{id}`) and ~20% writes
(`POST /api/cart`), against the real endpoints. Thresholds: p95 < 200 ms,
p99 < 500 ms, error rate < 1%.

Targets (agreed 2026-11-29 — **not yet measured**):

| Metric | Target | Stretch |
|---|---|---|
| Sustained throughput | 200 req/s | 500 req/s |
| p95 latency | < 200 ms | < 300 ms at 500 req/s |
| p99 latency | < 500 ms | < 800 ms |
| Error rate | < 1% | < 0.5% |

After the test, find one bottleneck (missing MySQL index, small connection
pool), fix it, re-test, and record before/after in `LOAD_TEST_RESULTS.md`:

```markdown
# Load-test results — <date>
- Measured throughput: ___ req/s | p95: ___ ms | p99: ___ ms | Error rate: ___%
- Test: 50 VU, 10 min | Region: us-west-2 | EC2: t2.micro | RDS: db.t3.micro
- Endpoints: GET /api/products (read), POST /api/cart (write)
- Bottleneck found + fix: ___
- Live URL: ___
```

## Cost (lean path, free tier)

EC2 `t2.micro` $0 · RDS `db.t3.micro` $0 · ECR $0 (500 MB free) ·
CloudWatch basic $0. Skip ECS Fargate + ALB (~$30–50/month) — the resume
line is nearly as strong without it. Tear down anything you are not using.

## Interview questions (and short model answers)

**1. Why EC2 + Docker instead of Lambda or ECS Fargate?**
A single always-on API with a persistent MySQL connection pool fits a
long-lived container better than Lambda (cold starts, 15-min limit, and a
connection per invoke would exhaust the small RDS pool). ECS Fargate + ALB
adds ~$30–50/month for the same behaviour on one host, so EC2 + Docker is
the lean choice; the trade-off is that I own patching and restarts myself,
which `--restart unless-stopped` and the health check cover.

**2. How does the app know the database is healthy?**
`GET /health` is an Actuator alias backed by a custom `HealthIndicator`
that runs `SELECT 1` on every check. It returns 200 only when the query
succeeds and 503 otherwise — so Docker, the deploy workflow's `curl -f`
step, and CloudWatch all get a real signal instead of a hard-coded "UP".

**3. Who can reach the database, and who cannot?**
Only the EC2 instance: RDS sits in private subnets with no public IP, and
its security group allows 3306 only from the EC2 security group. The
internet reaches the app on 8080; the app is the only thing that talks to
the database. Credentials travel as environment variables / GitHub secrets,
never in code or the image.

**4. How does a deploy roll back if it breaks?**
Every image is tagged with its commit SHA as well as `latest`. Roll back by
re-running the workflow on the previous commit, or on the host:
`docker pull <registry>/flipkart-backend:<previous-sha>` and restart the
container with that tag. The deploy step also curls `/health` after the
restart, so a bad deploy fails the workflow instead of silently serving 503s.

**5. What was the load-test bottleneck, and what changed?**
*(Fill in after Phase 5.)* The expected candidates: a missing index on the
filtered catalog query (`products.category` — indexed), or the default
Hikari connection pool (10) saturating under 50 concurrent users — fixed by
raising `spring.datasource.hikari.maximum-pool-size` and re-testing to show
the before/after.

**6. How would you scale this to 10x traffic — what breaks first?**
The single EC2 host and its single MySQL instance. First the connection
pool, then CPU on the `t2.micro`, then RDS. The order: read replicas or
caching for the catalog reads (the 80% of traffic), move the app behind an
ALB with 2+ EC2 instances, then split reads/writes or shard. The stateless
app (no in-memory sessions; the cart lives in MySQL) makes horizontal
scaling straightforward.

## Project layout

```
flipkart-aws-project/
├── pom.xml                                  Spring Boot 3.3.5, Java 17
├── Dockerfile                               multi-stage Maven → slim JRE 17
├── docker-compose.yml                       app + MySQL 8.0 (local)
├── load-test.js                             k6: 50 VU, 10 min, real endpoints
├── .env.example                             placeholder env vars (copy to .env)
├── .github/workflows/deploy.yml             test → build → ECR → EC2
└── src/
    ├── main/java/com/kiran/flipkart/
    │   ├── FlipkartApplication.java
    │   ├── model/        Product, Category, CartItem, Order, OrderItem, User
    │   ├── repository/   Spring Data JPA repositories
    │   ├── service/      OrderService (transactional checkout)
    │   ├── controller/   Product/Category/Cart/Order/Health + exception handler
    │   └── health/       DatabaseHealthIndicator (SELECT 1)
    ├── main/resources/
    │   ├── application.properties
    │   ├── data.sql      14 seeded products, 4 categories (INR)
    │   └── static/       Flipkart-like storefront (index.html, styles.css, app.js) — served at /
    └── test/java/com/kiran/flipkart/
        ├── FlipkartApplicationTests.java     context-load test
        └── ProductControllerTest.java        MockMvc smoke tests (H2)
```
