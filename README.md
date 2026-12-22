# QuickBite+

**A Food Delivery Platform Built as Polyglot Microservices**

QuickBite+ is an end-to-end food delivery system with four roles — customer, restaurant owner, delivery partner, and admin. Five independent services (Spring Boot and Node.js) communicate over REST and Kafka, with live order tracking over WebSocket, a payment saga, and rider matching with proximity checks.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Screenshots](#screenshots)
- [Getting Started](#getting-started)
- [Demo Accounts & Test Payments](#demo-accounts--test-payments)
- [Demo Script](#demo-script)
- [Design Decisions](#design-decisions)
- [Known Limitations](#known-limitations)
- [Future Enhancements](#future-enhancements)

---

## Features

**Customers** — Browse restaurants, menus with variants and add-ons, cart and checkout with a distance-based delivery fee and 5% tax, pay with card/UPI/COD/wallet (test gateway), live rider tracking on a road route, order history with month filter, tabs and summaries, and cancellation while the order is Confirmed or Accepted.

**Restaurant owners** — Manage restaurants, menus, variants, and add-ons; accept or reject incoming orders; live order board; order history with sales summaries (sales exclude GST, which is shown separately); deactivate a restaurant without losing its history.

**Delivery partners** — Go online, receive delivery offers with a pickup map, accept or decline, and follow a pickup/dropoff map with an *Open in Google Maps* link. Two modes: **Demo trip** (simulated movement) and **Live GPS** (needs HTTPS and a phone).

**Admin** — Platform dashboard with order stats and top riders, users and restaurants lists, suspend a restaurant, and activate or deactivate users (an owner's restaurants follow the owner).

**Platform** — JWT auth with roles; order saga where payment failures are committed as `PAYMENT_FAILED`; Kafka events between services; delivery matching with offers, a retry queue, and proximity checks; signed-in people skip the login page while the token is valid; the browser checks the account every minute; styled dialogs instead of browser popups.

## Architecture

```mermaid
flowchart LR
    B[React frontend<br/>nginx :5173] -->|REST + JWT| US[user-service :8081<br/>Spring Boot]
    B --> OS[restaurant-order-service :8082<br/>Spring Boot]
    B --> PS[payment-service :8083<br/>Node.js]
    B --> DS[delivery-matching-service :8084<br/>Node.js]
    B <-->|WebSocket| NS[notification-service :8085<br/>Node.js]
    OS -->|internal key| US
    OS -->|internal key| PS
    DS -->|internal key| OS
    US --> PG1[(Postgres<br/>quickbite_users)]
    OS --> PG2[(Postgres<br/>quickbite_orders)]
    PS --> MG[(MongoDB<br/>quickbite_payments)]
    DS --> PG3[(Postgres<br/>quickbite_delivery)]
    DS --> RD[(Redis<br/>rider locations)]
    OS -- order-events --> K{{Kafka}}
    DS -- delivery-events<br/>rider-locations --> K
    K --> NS
    K --> DS
```

Each service owns its data; there are no foreign keys across services (only UUID references). Service-to-service calls use a shared `INTERNAL_SERVICE_SECRET`.

| Service | Port | Stack | Data |
|---|---|---|---|
| user-service | 8081 | Spring Boot 3, Java 21 | Postgres `quickbite_users` |
| restaurant-order-service | 8082 | Spring Boot 3, Java 21 | Postgres `quickbite_orders` |
| payment-service | 8083 | Node.js 24, Express | MongoDB `quickbite_payments` |
| delivery-matching-service | 8084 | Node.js | Redis + Postgres `quickbite_delivery` |
| notification-service | 8085 | Node.js, WebSocket | Kafka consumer |
| frontend | 5173 | React 19, Vite, CSS modules | — |

**Kafka topics:** `order-events`, `delivery-events`, `rider-locations`.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, CSS modules, Leaflet maps, OSRM road routing |
| Backend | Spring Boot 3 (Java 21), Node.js 24 (Express) |
| Messaging | Apache Kafka, WebSocket |
| Databases | PostgreSQL, MongoDB, Redis |
| Media | Cloudinary |
| Infrastructure | Docker Compose, nginx |

## Screenshots

### Sign in & register
<table>
  <tr>
    <td><img src="docs/screenshots/login.png" alt="Login"></td>
    <td><img src="docs/screenshots/register.png" alt="Register"></td>
  </tr>
</table>

### Customer

**Home — restaurants**
![Customer home](docs/screenshots/customer-home.png)

**Restaurant menu**
![Restaurant menu](docs/screenshots/restaurant-menu.png)

**Cart & checkout**
<table>
  <tr>
    <td><img src="docs/screenshots/cart.png" alt="Cart"></td>
    <td><img src="docs/screenshots/check-out.png" alt="Checkout"></td>
  </tr>
</table>

**Payment methods**
![Payment methods](docs/screenshots/payment-methods.png)

**Order confirmation & live tracking**
<table>
  <tr>
    <td><img src="docs/screenshots/order-confirmation-1.png" alt="Order confirmation"></td>
    <td><img src="docs/screenshots/order-confirmation-2.png" alt="Live tracking"></td>
  </tr>
</table>

**Order complete**
![Order complete](docs/screenshots/order-complete.png)

**Order history**
![Order history](docs/screenshots/order-history.png)

**Profile & saved addresses**
![Customer profile](docs/screenshots/customer-profile.png)
<table>
  <tr>
    <td><img src="docs/screenshots/address-1.png" alt="Addresses"></td>
    <td><img src="docs/screenshots/address-2.png" alt="Add address"></td>
  </tr>
</table>

### Restaurant owner

**Home & restaurant setup**
![Owner home](docs/screenshots/owner-home.png)
<table>
  <tr>
    <td><img src="docs/screenshots/add-restaurant.png" alt="Add restaurant"></td>
    <td><img src="docs/screenshots/edit-restaurant.png" alt="Edit restaurant"></td>
  </tr>
</table>

**Menu management**
![Manage menu](docs/screenshots/manage-menu.png)
<table>
  <tr>
    <td><img src="docs/screenshots/create-menu.png" alt="Create menu item"></td>
    <td><img src="docs/screenshots/menu-details-completion.png" alt="Menu item details"></td>
  </tr>
</table>

**Variants & add-ons**
<table>
  <tr>
    <td><img src="docs/screenshots/menu-variant.png" alt="Menu variants"></td>
    <td><img src="docs/screenshots/menu-addons.png" alt="Menu add-ons"></td>
  </tr>
</table>

**Orders**
![Restaurant orders](docs/screenshots/restaurant-orders.png)
<table>
  <tr>
    <td><img src="docs/screenshots/restaurant-order-details.png" alt="Order details"></td>
    <td><img src="docs/screenshots/restaurant-order-summary.png" alt="Order summary"></td>
  </tr>
</table>

**Profile**
![Owner profile](docs/screenshots/owner-profile.png)

### Delivery partner

**Home — offers, pickup and dropoff map**
<table>
  <tr>
    <td><img src="docs/screenshots/delivery-home-1.png" alt="Delivery home"></td>
    <td><img src="docs/screenshots/delivery-home-2.png" alt="Delivery map"></td>
  </tr>
</table>

**History & profile**
<table>
  <tr>
    <td><img src="docs/screenshots/delivery-history.png" alt="Delivery history"></td>
    <td><img src="docs/screenshots/delivery-profile.png" alt="Delivery profile"></td>
  </tr>
</table>

### Admin

**Dashboard**
<table>
  <tr>
    <td><img src="docs/screenshots/admin-home-1.png" alt="Admin dashboard"></td>
    <td><img src="docs/screenshots/admin-home-2.png" alt="Admin dashboard (continued)"></td>
  </tr>
</table>

**Users, restaurants and rider history**
![Admin users](docs/screenshots/admin-users.png)
![Admin restaurants](docs/screenshots/admin-restaurants.png)
![Admin rider history](docs/screenshots/admin-rider-history.png)

## Getting Started

### Prerequisites
- Docker Desktop (Compose v2)

### Run everything with one command
```bash
cp .env.example .env
# set the secrets in .env (JWT_SECRET, INTERNAL_SERVICE_SECRET, database passwords, Cloudinary keys)
docker compose --profile app up -d --build
```
Open `http://localhost:5173`.

- Without `--profile app`, only the infrastructure starts (Postgres, MongoDB, Kafka, Redis, Kafka UI) so you can run services from your IDE.
- Each service also has its own `.env.example`.
- The schema and seed data in `infra/postgres-init` run only on an **empty** database volume.

### Optional: share it through one public HTTPS address
`docker-compose.tunnel.yml` and `quickbite-frontend/nginx.tunnel.conf` put nginx in front of every service, so a tunnel (for example ngrok) only needs to expose port 5173. HTTPS also lets a phone use Live GPS.
```bash
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml --profile app up -d --build
ngrok http 5173
```

## Demo Accounts & Test Payments

Seeded on a fresh database (for local demos — change them for any public deployment):

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@12345 |
| Customer | customer@example.com | Demo@12345 |
| Restaurant owner | owner@example.com | Demo@12345 |
| Delivery partner | rider@example.com | Demo@12345 |

The demo restaurant is **Demo Kitchen**.

| Payment method | Test value | Result |
|---|---|---|
| Card | `4111 1111 1111 1111` | Succeeds |
| Card | `4000 0000 0000 0002` | Declined |
| Card | `4000 0000 0000 9995` | Insufficient funds |
| UPI | `success@razorpay` | Succeeds |
| UPI | `failure@razorpay` | Declined |
| COD / wallets | — | Succeed |

The browser exchanges card details for a single-use token at `POST /api/payments/methods`; the order service only ever sees that token.

## Demo Script

1. **Customer** — sign in, open *Demo Kitchen*, add items with a variant and add-on, check out with the success card.
2. **Owner** (second browser window) — accept the incoming order and mark it preparing, then ready.
3. **Rider** — go online, accept the delivery offer, start a **Demo trip**.
4. **Customer** — watch the rider move along the road route and the status change live.
5. **Customer / Owner** — open order history to see the month summary (GST shown separately).
6. **Admin** — view the dashboard, then deactivate a restaurant to show it disappear from listings.

## Design Decisions

- **Database per service, UUID references only.** Services can change their schema independently; consistency across services is handled by events and the order saga.
- **Order saga with committed failure.** A failed payment is saved as `PAYMENT_FAILED` instead of being rolled back, so the customer sees what happened.
- **Idempotent payments.** Each payment has a unique `idempotencyKey` in MongoDB, so a retry can't charge twice.
- **Card details never reach the order service.** The browser trades them for a short-lived token (15-minute TTL index in MongoDB).
- **Two independent restaurant flags.** `active` (owner) and `adminSuspended` (admin); a restaurant is listed only when it is active and not suspended, so one never undoes the other.
- **Kafka for fan-out.** Order, delivery, and rider-location events feed the notification service and delivery matching without the producers knowing the consumers.
- **Sales exclude GST.** Platforms pay GST on restaurant orders, so history shows it separately from the restaurant's sales.

## Known Limitations

- Only the user service rejects a deactivated user's token immediately; other services accept it until the 24-hour JWT expires (the browser signs the user out within a minute). Immediate revocation everywhere needs short-lived tokens with refresh or a deny-list fed by a Kafka event.
- The cancelled sub-tabs ("No partner found", "Not accepted") match on the cancellation-reason text; a `cancelled_by` column would be cleaner.
- A COD order cancelled after acceptance shows its payment as `REFUNDED`.
- The menu of a deactivated restaurant is still readable by direct URL.
- No ban reason is stored.
- Live GPS needs HTTPS and a real phone, and has not been tested on a device; the demo trip stops on a hard refresh and stalls in a background tab.
- The payment method label is not stored.
- CORS in the Spring services allows only `http://localhost:5173`.
- No password reset, email verification, delivery OTP, or order notifications by email/SMS, and an accepted delivery is not reassigned if the rider stays idle.

## Future Enhancements

- Short-lived access tokens with refresh and cross-service revocation
- Delivery OTP, email/SMS order updates, and password reset
- Automatic reassignment when an accepted delivery stalls
- Discount and coupon engine (minimum order value, first order, order frequency)
- Live link on a free-credit VM (docker compose + Caddy path routing)

---

*Built by Mit Patil.*