
# 🌸 Bloom – Flower Shop with a Virtual Assistant

A full-stack MERN flower shop application where customers can browse and order bouquets, manage their cart, and get flower recommendations through a guided virtual assistant. Administrators can manage products, inventory, and customer orders.

**Repository:** [https://github.com/vaishuuus/bloom-assistant](https://github.com/vaishuuus/bloom-assistant)
**Testing & Findings:** [docs/TESTING.md](docs/TESTING.md)
**Code0 Usage Log:** [code0-log.md](code0-log.md)

---

## Problem It Solves

Small florists often manage orders through phone calls or chat messages and track inventory manually. Customers may also find it difficult to choose suitable bouquets based on their occasion, budget, or colour preferences.

Bloom addresses these challenges through an online flower catalogue, automated order management, inventory validation, and a guided virtual assistant that helps customers discover suitable bouquets.

## Features

### Customer Features

- User registration and login with JWT authentication.
- Browse bouquets with search, occasion, colour, and price filters.
- Pagination for product listings.
- Shopping cart with browser-side persistence.
- Checkout with delivery address and order notes.
- View order history and cancel pending orders.
- Stock is restored when an order is successfully cancelled.
- **Ask Bloom:** A guided assistant that recommends flowers based on occasion, budget, and colour preferences.

### Admin Features

- Add, update, and delete products.
- Manage product inventory.
- View all customer orders.
- Filter orders by status.
- Confirm orders and mark them as delivered.

### Platform Features

- Frontend and backend input validation.
- Centralised error handling.
- Server-side price calculation.
- Atomic stock updates to prevent overselling.
- Role-based access control.
- Automated API testing using Jest and Supertest.

## Technologies Used

| Category          | Technologies                      |
| ----------------- | --------------------------------- |
| Frontend          | React, Vite                       |
| Backend           | Node.js, Express.js 5.3.0         |
| Database          | MongoDB Atlas, Mongoose 9.13.4    |
| Authentication    | JWT, bcryptjs                     |
| Validation        | express-validator                 |
| API communication | Axios                             |
| Routing           | React Router                      |
| Testing           | Yes, Super test                   |
| Development tools | ESLint, Code0 (VS Code extension) |

## Architecture

```text
React Application (Vite :5173)
          |
          | /api proxy
          |
Express Backend (:5000)
          |
          | Routes
          |    |
          | Validators
          |    |
          | Middleware
          |    |
          | Controllers
          |    |
          | Models
          |
     MongoDB Atlas
```

**Frontend structure:**

- Pages and reusable components
- API configuration
- AuthContext
- CartContext

**Backend structure:**

- `config/` – Database configuration
- `models/` – User, Product and Order schemas
- `controllers/` – Application logic
- `routes/` – API endpoints
- `middleware/` – Authentication, authorisation and error handling
- `services/` – Recommendation assistant logic
- `tests/` – Automated API tests

## Database Models

| Model   | Important Fields                                     |
| ------- | ---------------------------------------------------- |
| User    | name, email, hashed password, role                   |
| Product | name, price, occasion, colours, stock, imageUrl      |
| Order   | user, items, price snapshots, total, address, status |

## API Endpoints

| Method | Endpoint                     | Access                     |
| ------ | ---------------------------- | -------------------------- |
| POST   | `/api/auth/register`       | Public                     |
| POST   | `/api/auth/login`          | Public                     |
| GET    | `/api/auth/me`             | Authenticated              |
| GET    | `/api/products`            | Public                     |
| GET    | `/api/products/:id`        | Public                     |
| POST   | `/api/products`            | Admin                      |
| PUT    | `/api/products/:id`        | Admin                      |
| DELETE | `/api/products/:id`        | Admin                      |
| POST   | `/api/orders`              | Authenticated              |
| GET    | `/api/orders/my`           | Authenticated              |
| GET    | `/api/orders/:id`          | Owner / Admin              |
| PUT    | `/api/orders/:id/cancel`   | Owner, pending orders only |
| GET    | `/api/orders`              | Admin                      |
| PUT    | `/api/orders/:id/status`   | Admin                      |
| POST   | `/api/assistant/recommend` | Public                     |

## Key Design Decisions

**1. Server-side price calculation**

The client sends product IDs and quantities rather than trusted prices. The backend retrieves current product prices and calculates the final order total.

**2. Atomic stock management**

Stock is reduced using conditional atomic database updates. If processing an order fails after stock has been reserved, the previously deducted stock is restored.

**3. Atomic order status transitions**

Order status changes are validated and performed atomically. This prevents concurrent cancellation requests from restoring the same stock more than once.

**4. Rule-based recommendation assistant**

The assistant uses a scoring-based recommendation approach involving occasion, colour, and budget. This keeps recommendations predictable and testable without requiring an external AI service.

**5. Role-based access control**

Administrative operations are restricted to users with the admin role. Registration does not accept a role from the client.

---

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm
- A MongoDB Atlas account and database cluster
- Git

### 1. Clone the repository

```bash
git clone https://github.com/vaishuuus/bloom-assistant.git

cd bloom-assistant
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
MONGO_URI_TEST=your_test_database_connection_string
JWT_SECRET=your_long_random_secret
```

Refer to `.env.example` for the required environment variables.

### 3. Seed sample products

```bash
npm run seed
```

This loads eight sample bouquets into the database.

### 4. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

### 5. Run the application

Run the backend and frontend in separate terminals.

**Terminal 1 – Backend**

```bash
cd server
npm run dev
```

Backend: `http://localhost:5000`

**Terminal 2 – Frontend**

```bash
cd client
npm run dev
```

Frontend: `http://localhost:5173`

### Creating an Admin Account

Register a normal account first. Then, update that user's `role` field to `admin` in MongoDB Atlas and log in again.

---

## Testing

The backend includes an automated test suite built using Jest and Supertest.

**Latest test results: 72/72 tests passing.**

Run the tests using:

```bash
cd server
npm test
```

### Testing Progress

| Stage            | Passed | Failed |
| ---------------- | -----: | -----: |
| Initial test run |     62 |     10 |
| After fixes      |     72 |      0 |

The tests cover seven areas:

- Authentication
- Product APIs
- Order APIs
- Assistant APIs
- Recommendation logic
- General API behaviour
- Edge cases

**Testing documentation:**

- [Complete Testing & Findings](docs/TESTING.md)
- [Initial Test Results](docs/first-run.txt)
- [Final Test Results](docs/test-results.txt)

### Bugs Found and Fixed

| Issue                                                                                         | Fix                                                   | Commit      |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----------- |
| Malformed JSON and oversized request bodies returned 500 instead of appropriate 4xx responses | Added appropriate error handling and status codes     | `413f8b0` |
| Internal error details were exposed in server responses                                       | Replaced internal details with generic error messages | `413f8b0` |
| Repeated and non-numeric product query parameters caused listing failures                     | Added query validation and handling                   | `e917cba` |
| Negative pagination limits were not clamped                                                   | Added limit handling                                  | `e917cba` |
| Concurrent order cancellations could restore stock twice                                      | Made cancellation atomic                              | `49e072d` |
| Order status could skip or move backwards through invalid transitions                         | Enforced valid order status flow                      | `49e072d` |
| Missing imports in product controller caused issues                                           | Corrected imports and verified the test suite         | `8d4bb11` |

Additional edge cases, implementation details, and testing evidence are documented in [docs/TESTING.md](docs/TESTING.md).

---

## Screenshots

### Home Page and VirtuaL Assistant
<img width="958" height="476" alt="home" src="https://github.com/user-attachments/assets/4486b119-1740-465f-80fc-240755e02c6f" />

<img width="950" height="474" alt="assistant1" src="https://github.com/user-attachments/assets/69d8fb05-995a-4488-98b8-abb77451556f" />
<img width="958" height="477" alt="assistant2" src="https://github.com/user-attachments/assets/7133b52d-b484-4d13-9704-2cc83a20f798" />


                  
### Checkout, Tests and Admin Dashboard
<img width="959" height="474" alt="checkout-orders" src="https://github.com/user-attachments/assets/5f9c5234-4fd5-4682-a44a-7eb2a7c1623a" />

<img width="275" height="389" alt="test" src="https://github.com/user-attachments/assets/95487647-eef2-4d91-aa4c-dc953f7e532f" />

<img width="959" height="478" alt="admin" src="https://github.com/user-attachments/assets/1ad00b69-6cdb-4f72-8b14-de8941c81dea" />



### Automated Testing

---

## AI-Assisted Development Experience – Code0

I used Code0 (CodeZero VS Code extension), connected through OpenRouter, during the development of Bloom. The initial setup required connecting my OpenRouter account and configuring an API key with a usage limit.

Code0 was particularly useful for understanding existing application logic, tracing frontend-to-backend workflows, and reviewing potential edge cases. However, I independently read the source files, ran tests, and verified its explanations before accepting any conclusions.

### Where I Used Code0

**1. Understanding the Authentication Flow**

- **Task:** Trace login functionality across routes, controllers, and models.
- **How Code0 helped:** Explained the login process, password verification, password hashing, and JWT generation.
- **What I verified independently:** Inspected the authentication files and tested incorrect passwords, unknown email addresses, and hashed password storage using Jest.
- **Outcome:** Confirmed the explanation and identified one outdated reference to the application entry file.

**2. Understanding Search Debouncing**

- **Task:** Understand the debounce implementation and the purpose of the `cancelled` flag in `Home.jsx`.
- **How Code0 helped:** Explained the 400 ms debounce delay, effect cleanup, and prevention of stale API responses.
- **What I verified independently:** Read both `useEffect` implementations and their cleanup functions.
- **Outcome:** Understood how the application avoids unnecessary requests and prevents outdated responses from overwriting newer results.

**3. Reviewing CartContext.jsx**

- **Task:** Identify cart edge cases, especially when product stock changes after an item is added.
- **How Code0 helped:** Identified stale stock and price snapshots, quantity handling issues, and localStorage persistence limitations.
- **What I verified independently:** Inspected `CartContext.jsx` and tested backend stock validation, including simultaneous purchases of the last available product.
- **Outcome:** Documented stale cart prices and stock as a known limitation. Rejected Code0's incorrect claim that the issue could cause overselling because the backend correctly rejects orders exceeding available stock.

**4. Tracing the Order Placement Flow**

- **Task:** Trace the Place Order operation from `Checkout.jsx` to the database.
- **How Code0 helped:** Explained the request flow through routes, middleware, controllers, models, and database updates.
- **What I verified independently:** Inspected the order controller and model and tested server-side price calculation, duplicate item merging, stock reduction, and rollback behaviour.
- **Outcome:** Understood how backend validation and atomic stock updates protect the order-processing flow.

**5. Reviewing productController.js**

- **Task:** Review the product controller for bugs and missing edge cases.
- **How Code0 helped:** Its response incorrectly claimed that the product controller and related files did not exist.
- **What I verified independently:** Checked the working repository and GitHub, confirmed the files existed, and used Jest tests to investigate product API behaviour.
- **Outcome:** Rejected the incorrect response. Independent testing revealed three actual issues involving repeated query parameters, non-numeric `minPrice`, and negative `limit` values. These were fixed in commit `e917cba`.

### Where Code0 Was Wrong or Incomplete

Code0 occasionally provided outdated file references and one incorrect technical claim. In one instance, it failed to recognise an existing `productController.js`, apparently using information corresponding to an earlier project snapshot.

These experiences reinforced my approach of treating AI tools as development assistants rather than authoritative sources. Every important explanation or suggested finding was checked against the actual code and, where applicable, verified through automated tests.

**Detailed usage history:** [code0-log.md](code0-log.md)

---

## Security Note

During development, real database credentials were accidentally committed in `server/.env.example` in commit `ad128f8`. GitHub secret scanning flagged the exposure.

I took the following steps:

- Changed the exposed database password.
- Rotated the JWT secret.
- Replaced the exposed values in `.env.example` with placeholders.
- Checked MongoDB Atlas for unexpected activity.
- Closed the GitHub security alerts after revoking the exposed credentials.

The actual `.env` file is excluded from version control.

---

## Known Limitations

- The virtual assistant uses rule-based recommendations with three fixed questions rather than natural-language understanding.
- No online payment integration or automated order notifications.
- Admin accounts currently require changing the user's role directly in the database.
- JWT tokens are stored in `localStorage`.
- No refresh-token mechanism or password-reset functionality.
- No rate limiting or Helmet security middleware.
- Stock management uses atomic updates and rollback rather than database transactions.
- Product images are provided through static files or URLs; there is no image-upload functionality.
- Frontend testing is currently manual; automated tests cover the backend.
- The application is not yet deployed.

Further details and possible improvements are included in [docs/TESTING.md](docs/TESTING.md).

---

## Author

**Vaishnavi Thakur**

GitHub: [https://github.com/vaishuuus](https://github.com/vaishuuus)
