
# Code0 Usage Log

Project: Bloom (MERN flower shop with a virtual assistant)
Tool: Code0 / CodeZero VS Code extension (connected through OpenRouter)
Period: Dec 2026, during Steps 3 to 8 of the build

**Setup note:** the first prompt failed with "OpenRouter is not connected". I connected my OpenRouter account from the Command Palette ("CodeZero: Connect OpenRouter"), reviewed the authorization page (a local callback on 127.0.0.1) before approving it, and set a credit limit on the key. I will revoke the key after submission.

**My rule:** I read the files myself and compared them with what Code0 said before keeping any conclusion.

---

## Entry 1: Understand the login flow

- **Task:** Understand how login works across route, controller and model.
- **What I asked:** "Explain how the login flow works in this project, from the route to the controller to the model."
- **What Code0 gave me:** An end-to-end explanation: (1) routes are mounted under `/api/auth`; (2) `authRoutes.js` defines `POST /login` with the chain `loginRules` → `validate` → `loginUser`; (3) `loginUser` in `authController.js` finds the user by email with `select("+password")`, calls `matchPassword`, and returns 401 with a generic message or 200 with the user and a JWT; (4) the `User` model hides the password by default (`select: false`), hashes it in a pre-save hook, and compares with `bcrypt.compare` in `matchPassword`.
- **What I verified myself:** I read `authRoutes.js`, `authController.js`, `validators.js` and `User.js` and the flow matches. One detail was out of date: Code0 said the route is mounted in `server.js`, but after I split the app for testing it is mounted in `app.js`. I also checked the behaviour with my Jest tests: wrong password and unknown email both return the same 401 message, and the password is stored hashed.
- **Outcome:** I understood the full login flow, including why the error message is identical for "user not found" and "wrong password" (it avoids revealing which emails exist). I used this understanding when writing the auth tests.

---

## Entry 2: Understand the debounce in Home.jsx

- **Task:** Understand how the search debounce works and why the `cancelled` flag is needed.
- **What I asked:** "Explain how the debounce in `Home.jsx` works and why the `cancelled` flag is needed."
- **What Code0 gave me:**
  - Input debounce (first `useEffect`): each change to `searchInput` schedules `setSearch(searchInput.trim())` after 400 ms, and the cleanup calls `clearTimeout`, so only a 400 ms pause triggers a search.
  - Stale-response guard (second `useEffect`): a local `let cancelled = false`, set to `true` in the cleanup. All `.then`, `.catch` and `.finally` handlers return early if it is `true`, so an older in-flight response cannot overwrite newer filter results.
  - `cancelled` is a local variable, not `useState`, because it must be checked synchronously inside the promise callbacks, with one flag per request.
- **What I verified myself:** I read `client/src/pages/Home.jsx` directly (both effects and their cleanup functions) and the explanation matches the code.
- **Outcome:** I understood the two layers: the debounce stops requests while the user is typing, and the `cancelled` flag stops stale responses when a filter or page changes mid-request.

---

## Entry 3: Review CartContext.jsx for edge cases

- **Task:** Find edge cases in the cart, such as stock changing after an item is already in the cart.
- **What I asked:** "Review `CartContext.jsx` for edge cases, for example stock changing after an item is already in the cart."
- **What Code0 gave me:** It read the whole file and listed these issues:
  1. Stock is snapshotted when an item is added (`stock: product.stock`) and never re-checked, so the cart keeps using an old value if backend stock drops.
  2. `updateQuantity` clamps to that stale `i.stock`, not live stock.
  3. Price and stock only refresh if the user re-adds the same product.
  4. Quantity clamping is silent: nothing tells the user when a quantity is reduced or capped.
  5. Nothing re-validates stock before checkout.
  6. `localStorage` persistence keeps stale price and stock indefinitely.
  7. `updateQuantity` cannot set 0 (`Math.max(1, ...)`), so removing must go through `removeFromCart`.
- **What I verified myself:** I read `CartContext.jsx` and confirmed points 1, 2, 4, 6 and 7 in the code. Code0 also said an oversold quantity could "fail server-side (or oversell)". The "oversell" part is wrong: my Jest tests show the server rejects an order bigger than stock with a 400, leaves stock unchanged, and that two customers racing for the last bouquet produce exactly one order.
- **Outcome:** I kept points 1 to 6 as the real weakness: the cart trusts a stale snapshot, but the server re-checks stock and recalculates prices at checkout, so the risk is a confusing user experience, not overselling. I listed this in my Known Limitations ("cart prices and stock can go stale"). I rejected the "oversell" claim.

---

## Entry 4: Trace "Place order" from the UI to the database

- **Task:** Understand which files are involved when a customer places an order.
- **What I asked:** "Trace what happens from clicking 'Place order' in `Checkout.jsx` to the database. Which backend files are involved?"
- **What Code0 gave me:**
  - Flow: `Checkout.jsx` posts cart items, address and note to `POST /api/orders`; the route runs `protect` → `orderRules` → `validate` → `createOrder`; the controller merges duplicate lines, reduces each product's stock with an atomic `findOneAndUpdate` (only if enough remains), computes the total from live product prices, and creates the order with status `pending`.
  - Database effects: the `products` collection has stock decremented per item; the `orders` collection gets a new document with a snapshot of item names and prices; on any failure the stock already taken is put back with `$inc`.
  - Files: `Checkout.jsx`, `orderRoutes.js`, `orderController.js`, `Order.js`, `Product.js`, the auth and validation middleware, and the app entry file that mounts the routes.
- **What I verified myself:** I compared the trace with `orderController.js` and `Order.js`, and my Jest tests confirm the behaviour: the total is calculated on the server (a price sent by the client is ignored), duplicate lines are merged, stock drops after an order, and a failing second item rolls back the first item's stock. One detail was out of date: Code0 said the routes are mounted in `server.js` (only auth and orders), but they are mounted in `app.js`, together with the products and assistant routes.
- **Outcome:** I understood the full order flow and why the server, not the client, decides prices and stock. This directly shaped my edge-case tests (last-bouquet race and double-cancel race).

---

## Entry 5: Review productController.js, and Code0 got it wrong

- **Task:** Review `productController.js` for bugs and missing edge cases.
- **What I asked:** "Review `productController.js` for bugs or missing edge cases."
- **What Code0 gave me:** It said no such file exists. It reported that the repo contains only authentication code (auth controller, routes, middleware, the `User` model) and no product controller, model or routes. It offered to search other repositories in the organisation or to plan a new product controller.
- **What I verified myself:** The answer is wrong. `server/controllers/productController.js` exists in my working tree and on GitHub, with `productRoutes.js` and the `Product` model, and my suite has 16 product API tests. Code0's description matches an earlier snapshot of my project, so I suspect its index was stale; I did not confirm this.
- **Outcome:** I rejected the answer and did not rely on it. I reviewed the product code through my own tests instead: edge-case tests found three real problems in `getProducts` (repeated query parameters returned 500, a non-numeric `minPrice` returned a misleading 404, and a negative `limit` was not clamped), fixed in commit `e917cba`. Lesson: I check an AI review against the actual repository before trusting it, especially when it says something doesn't exist.

---

## Summary

| # | Activity                 | Category                  | Result                                        |
| - | ------------------------ | ------------------------- | --------------------------------------------- |
| 1 | Login flow               | Application understanding | Accurate, one outdated detail                 |
| 2 | Debounce in Home.jsx     | Application understanding | Accurate                                      |
| 3 | CartContext review       | Review / edge cases       | Mostly useful, one wrong claim ("oversell")   |
| 4 | Place-order trace        | Application understanding | Accurate, one outdated detail                 |
| 5 | productController review | Review                    | Wrong (said the file did not exist), rejected |
