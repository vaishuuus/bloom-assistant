# Testing & Findings

**Environment:** Node v24.14.1 · Express 5.3.0 · Mongoose 9.13.4 · Jest + Supertest · Windows

## Summary

| Run                     | Result                               | Evidence                            |
| ----------------------- | ------------------------------------ | ----------------------------------- |
| First run, before fixes | 62 of 72 passed, **10 failed** | [first-run.txt](first-run.txt)       |
| Final run, after fixes  | **72 of 72 passed**            | [test-results.txt](test-results.txt) |

The suite has 72 tests in 7 files: auth, products, orders, assistant, recommender, general behaviour, and edge cases (concurrency, state rules, malformed input). It runs against a **separate test database** (`bloomshop_test`), and the test setup refuses to run unless the database name contains "test", so real shop data is never touched. Run it with `cd server && npm test`.

## What the tests prove

- Passwords are stored hashed, and a client cannot register itself as an admin.
- The server ignores prices sent by the client and calculates the total itself.
- An order larger than the stock is rejected and leaves stock unchanged; a half-failed order puts back the stock it had already taken.
- Two customers racing for the last bouquet produce exactly one order (stock never goes negative).
- Customers cannot read other people's orders or use admin routes.
- The assistant ranks, filters by budget, and falls back as designed.

## Bugs found and fixed

| #  | Found by                                | Expected / Received                                           | Cause                                                                                                                           | Fix                                                                                          | Commit  |
| -- | --------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------- |
| 1  | malformed JSON test                     | 400 / 500                                                     | The body-parser's client-error status was ignored; the error handler turned it into 500                                         | Handle `entity.parse.failed` and pass 4xx statuses through                                 | 413f8b0 |
| 2  | oversized body test                     | 413 / 500                                                     | Same root cause as #1                                                                                                           | Same fix                                                                                     | 413f8b0 |
| 3  | assistant with no body                  | 200 / 500                                                     | Express 5 leaves `req.body` undefined when no body is sent, and the controller destructured it                                | Default `req.body` to `{}` in `app.js` (committed together with the new `app.js`)    | ad128f8 |
| 4  | error-leak test                         | generic message / raw `connect ECONNREFUSED 10.0.0.5:27017` | The handler echoed `err.message` for server errors                                                                            | Log the real error server-side; send "Internal server error"                                 | 413f8b0 |
| 5  | repeated query params                   | 400 / 500                                                     | `?search=a&search=b` became an array and `.replace` threw                                                                   | Reject non-string query values                                                               | e917cba |
| 6  | `minPrice=abc`                        | 400 / 404                                                     | My first guess (200 with an empty list) was wrong: NaN caused a Mongoose CastError, which my handler mapped to a misleading 404 | Validate that price filters are numbers                                                      | e917cba |
| 7  | negative `limit`                      | at most 1 / 2                                                 | `limit(-5)` behaves like 5 in MongoDB                                                                                         | Clamp limit to at least 1                                                                    | e917cba |
| 8  | cancel the same order twice at once     | [200, 400] / [200, 200]                                       | Check-then-save race: both requests saw "pending", so stock could be restored twice                                             | One atomic `findOneAndUpdate` on status "pending"; only the winning request restores stock | 49e072d |
| 9  | delivered order moved back to confirmed | 400 / 200                                                     | No status-transition rule                                                                                                       | Atomic, ordered status flow (pending → confirmed → delivered)                              | 49e072d |
| 10 | pending order jumped to delivered       | 400 / 200                                                     | Same                                                                                                                            | Same                                                                                         | 49e072d |

Two further findings did not come from a failing test:

| #  | Found by                          | What happened                                                                 | Cause                                                                                                                                                       | Fix                                                            | Commit       |
| -- | --------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------ |
| 11 | Warnings in test output           | Many `[MONGOOSE] Warning: the 'new' option ... is deprecated` lines per run | `{ new: true }` is deprecated in the installed Mongoose 9                                                                                                 | Use `{ returnDocument: "after" }` in all four places         | <<NEW_HASH>> |
| 12 | Starting the server after an edit | Server crashed: `ReferenceError: asyncHandler is not defined`               | While replacing `getProducts`, the two `require` lines at the top of `productController.js` were deleted, and I committed before re-running the suite | Restored the imports; I now run `npm test` before committing | 8d4bb11      |

## Edge cases that passed (no change needed)

- Two customers racing for the last bouquet: exactly one order succeeds
- Two simultaneous registrations with the same email create one account
- A token belonging to a deleted user is rejected
- Login ignores the letter case of the email
- Cancelling an order whose product was deleted does not crash

## Security incident

Real database credentials were accidentally committed in `server/.env.example` (commit `ad128f8`), and GitHub secret scanning flagged them within minutes. I changed the database password, replaced the file with placeholders (commit `8d4bb11`), and closed the alerts as revoked. The old commit remains in the history, but the exposed password no longer works. Lesson: `.env.example` must only ever contain placeholders, and I now check `git grep "mongodb+srv://"` before pushing.

## Known limitations

| Limitation                                                    | Why it matters                                                      | Mitigation in place                                               | Real fix                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| JWT stored in `localStorage`, 7-day life, no revocation     | Readable if an XSS bug ever appears                                 | React escapes output by default                                   | httpOnly cookies and refresh tokens                   |
| No rate limiting or `helmet`; CORS is open                  | Login can be brute-forced                                           | bcrypt slows guessing                                             | `express-rate-limit`, `helmet`, restricted origin |
| Minimal password rules; no reset or email verification        | Weak accounts, no recovery                                          | Hashing and server-side validation                                | Stronger policy and an email flow                     |
| Admins are created by editing a user's role in the database   | Operational friction                                                | Registration cannot set a role (tested)                           | Admin management screen                               |
| Orders do not use database transactions                       | A crash between stock reservation and order insert could lose stock | Atomic stock updates, rollback on handled errors, race tests      | MongoDB transactions                                  |
| No idempotency keys on orders                                 | A network retry could create a duplicate order                      | None                                                              | Idempotency keys                                      |
| Cart price and stock can go stale (the cart keeps a snapshot) | Confusing totals or quantities before checkout                      | The server re-checks stock and recalculates the total at checkout | Refresh cart data when the cart opens                 |
| Assistant is rule-based                                       | Limited flexibility, three fixed questions                          | Deterministic and unit-tested                                     | An NLP or LLM layer                                   |
| No online payments or notifications                           | Not production-ready                                                | None                                                              | Payment gateway, email/SMS                            |
| No image upload                                               | Admin must supply a path or URL                                     | Path and URL format validated                                     | Cloud storage upload                                  |
| Search is a regex scan                                        | Slow at large scale                                                 | Pagination and filters                                            | Text index or Atlas Search                            |
| No frontend automated tests                                   | UI regressions could slip in                                        | Manual checks of the main workflows                               | React Testing Library, Playwright                     |
| Not deployed, no CI                                           | Reviewers must run it locally                                       | One-command test suite                                            | GitHub Actions and a hosted deploy                    |
