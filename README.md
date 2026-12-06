# Shared Household Expense Splitter

A full-stack web application for roommates and travel groups to record shared expenses,
split them (equal, percentage, exact), record settlements, and get a simplified
debt-settlement plan.

- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, SQLite
- **Frontend:** React, TypeScript, Vite
- **AI rules:** [`AGENTS.md`](AGENTS.md) — shared instructions for all AI assistants

## Project status

_Last updated: 2026-12-06._

The main user workflow works end to end, through both the REST API and the web UI:

1. Log in as an existing user or create a new one.
2. Create a group (the creator becomes its admin) and, as admin, add or remove members.
3. Record an expense with an equal, percentage or exact split.
4. See every member's net balance and the simplified settlement plan.
5. Record a payment between two members; the balances and the plan update, and the
   payment is listed on the group's receipt.

| Area | State |
|------|-------|
| Backend API: users, groups, members, expenses, settlements, balances, settlement plan | Done — AC-1 … AC-8 covered by acceptance tests; 155 tests pass |
| Frontend: login, group list, group page with expense, payment and member forms and the list of recorded payments | Done — 25 tests pass; lint and typecheck are clean |
| Dual-AI implementation of debt simplification (AC-4) | Done — the Claude Code and the GitHub Copilot variants pass the same tests; see the [comparison](#dual-ai-implementation-ac-4) |
| AI decision log | Done — 3 cases recorded |

Known limitations:

- No real authentication: the caller is identified by the `X-User-Id` header, without
  passwords or tokens (out of scope for the assignment).
- Expenses and settlements cannot be edited or deleted.
- Local development setup only: a SQLite file database, no deployment or CI configuration.

The development history is documented by the git log (small, focused commits), the saved
[failing → passing test runs](#failing--passing-test-run) and the
[AI decision log](#ai-decision-log).

## Screenshots

| Login | Group list |
|-------|------------|
| ![Login page: pick an existing user or create a new one](screenshots/login.png) | ![Group list of the logged-in user with the new-group form](screenshots/group-list.png) |

The group page shows the expenses and the recorded payments on a receipt, next to the net
balances, the settlement plan and the forms:

![Group page: receipt with expenses and payments, balances, settlement plan and forms](screenshots/group-detail.png)

## Setup

Requirements: Python 3.12+, Node.js 20+.

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    | Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Running the application

Start the backend and the frontend in two terminals:

```bash
cd backend
uvicorn app.main:app --reload
```

```bash
cd frontend
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` requests to the backend.
The API runs on http://127.0.0.1:8000 (Swagger UI: http://127.0.0.1:8000/docs).
The SQLite database file (`expense_tracker.db`) is created on first start; set
`DATABASE_URL` to use a different location.

## Running the tests

```bash
cd backend
pytest -v
```

Tests use an isolated in-memory SQLite database, so they never touch the local database file.

```bash
cd frontend
npm test            # Vitest + React Testing Library (fetch is mocked)
npm run lint        # oxlint, including the no-lambdas rule from AGENTS.md
npm run typecheck
```

## Acceptance criteria coverage

End-to-end API tests live in `backend/tests/test_acceptance.py` (run one AC with
`pytest -k ac4 -v`); the business rules also have unit tests.

| AC   | Description                         | Acceptance test(s)                                  | Unit tests |
|------|-------------------------------------|-----------------------------------------------------|------------|
| AC-1 | Equal split                         | `test_ac1_equal_split_gives_each_member_a_quarter`  | `test_split.py`, `test_balance.py` |
| AC-2 | Percentage split                    | `test_ac2_percentage_split_follows_the_given_percentages` | `test_split.py` |
| AC-3 | Penny rounding                      | `test_ac3_leftover_cent_goes_to_the_lowest_user_id`, `test_ac3_leftover_cents_follow_numeric_user_id_order` | `test_split.py` |
| AC-4 | Transitive debt simplification      | `test_ac4_transitive_debt_becomes_a_single_payment` | `test_settlement.py` |
| AC-5 | Invalid split rejected (400)        | `test_ac5_invalid_split_is_rejected_with_400` (8 cases) | `test_split.py`, `test_schemas.py`, `test_fixed_point.py` |
| AC-6 | Removal with balance rejected (409) | `test_ac6_member_with_balance_cannot_be_removed`, `test_ac6_member_with_zero_balance_can_be_removed` | — |
| AC-7 | Non-member access rejected (403)    | `test_ac7_non_member_is_rejected_with_403` (9 endpoints) | `test_dependencies.py` |
| AC-8 | Settlement zeroes balances          | `test_ac8_settlement_brings_balances_to_zero`       | `test_balance.py` |

### Required test cases

The assignment asks for one normal case, two edge cases, one invalid-input or unauthorised
case and one regression case. These tests are the ones to show for each:

| Case | Test | What it demonstrates |
|------|------|----------------------|
| Normal | `test_ac1_equal_split_gives_each_member_a_quarter` | 100.00 among four members gives 25.00 each and the balances follow |
| Edge 1 | `test_ac3_leftover_cent_goes_to_the_lowest_user_id` | 100.00 among three members: 33.34, 33.33, 33.33, no cent is lost |
| Edge 2 | `test_ac6_member_with_balance_cannot_be_removed` | a member who owes 15.00 cannot be removed (409) and stays in the group |
| Invalid input | `test_ac5_invalid_split_is_rejected_with_400` (8 cases) | every invalid amount or split gets 400 and nothing is saved |
| Unauthorised operation | `test_ac7_non_member_is_rejected_with_403` (9 endpoints) | a non-member gets 403 on every group endpoint |
| Regression | `test_ac5_invalid_split_is_rejected_with_400[amount-too-large-to-store]`, `test_parse_hundredths_rejects_values_too_large_to_store`, `test_parse_hundredths_accepts_the_largest_storable_value` | the defect described [below](#defect-found-and-fixed-an-amount-too-large-to-store) stays fixed, and the fix does not reject the largest valid amount |

The regression tests failed on the faulty version and pass on the corrected one. They run
with every `pytest` call from now on, so the defect cannot come back unnoticed. The fix
itself was checked for regressions the same way: the 148 tests that passed before it still
pass after it, unchanged.

## Failing → passing test run

Development followed TDD: the tests were written first and run against stubs, so the
failing run shows assertion failures of the real tests, not import errors.

**Backend** — business logic stubbed with `NotImplementedError`:

| Run | Result | Commit |
|-----|--------|--------|
| [`2026-11-03-acceptance-red.txt`](docs/test-runs/2026-11-03-acceptance-red.txt) | 12 failed, 66 passed — every business-logic test fails; AC-7 and schema-level AC-5 already pass | `ef03804` |
| [`2026-11-03-acceptance-green.txt`](docs/test-runs/2026-11-03-acceptance-green.txt) | 131 passed — after implementing splitting, balances and debt simplification | `01df994` |

**Frontend** — expense and settlement forms stubbed as components that render nothing:

| Run | Result |
|-----|--------|
| [`2026-11-03-frontend-forms-red.txt`](docs/test-runs/2026-11-03-frontend-forms-red.txt) | 11 failed, 11 passed — every form and group-page test fails |
| [`2026-11-03-frontend-forms-green.txt`](docs/test-runs/2026-11-03-frontend-forms-green.txt) | 22 passed — after implementing the forms, member management and expense list |

**List of recorded payments** — added later, test-first again. The backend needed no stub:
the new tests fail on the missing `GET` endpoint. In the frontend the `SettlementList`
component was stubbed to render nothing.

| Run | Result |
|-----|--------|
| [`2026-12-06-settlement-list-red.txt`](docs/test-runs/2026-12-06-settlement-list-red.txt) | 4 failed, 143 passed — `GET /groups/{id}/settlements` answers 405, the path only has `POST` |
| [`2026-12-06-settlement-list-green.txt`](docs/test-runs/2026-12-06-settlement-list-green.txt) | 147 passed — after adding the endpoint and `list_settlements` |
| [`2026-12-06-frontend-payments-red.txt`](docs/test-runs/2026-12-06-frontend-payments-red.txt) | 4 failed, 21 passed — no "Payments" table, and the list is not reloaded after a payment |
| [`2026-12-06-frontend-payments-green.txt`](docs/test-runs/2026-12-06-frontend-payments-green.txt) | 25 passed — after implementing `SettlementList` and loading it on the group page |

### Defect found and fixed: an amount too large to store

This is a real defect of the version in commit `f1b4ea5`, not a deliberately introduced one.
It was found on 2026-12-06 while reviewing `parse_hundredths` with Claude Code and probing
the API with very large amounts.

- **Defect:** an expense or payment amount above 92233720368547758.07 made the API answer
  **500 Internal Server Error**. Two paths led there. Up to 28 digits the value passed
  validation and SQLite then refused to store it (`OverflowError`, cents no longer fit a
  signed 64-bit integer). Beyond 28 digits `Decimal.quantize()` raised
  `decimal.InvalidOperation`, which Pydantic does not treat as a validation error.
- **Expected behaviour:** an amount the database cannot store is invalid input, so AC-5
  applies: the request is rejected with **400** and nothing is saved.

Faulty version (`backend/app/schemas/fixed_point.py` in `f1b4ea5`):

```python
def parse_hundredths(value: object) -> int:
    decimal_value = to_finite_decimal(value)
    if decimal_value != decimal_value.quantize(TWO_DECIMAL_PLACES):
        raise ValueError("must have at most 2 decimal places")
    return int(decimal_value * HUNDREDTHS_PER_UNIT)
```

Corrected version:

```python
# SQLite stores integers as signed 64-bit values.
LARGEST_STORABLE_HUNDREDTHS = 2**63 - 1


def parse_hundredths(value: object) -> int:
    decimal_value = to_finite_decimal(value)
    ensure_storable(decimal_value)
    if decimal_value != decimal_value.quantize(TWO_DECIMAL_PLACES):
        raise ValueError("must have at most 2 decimal places")
    return int(decimal_value * HUNDREDTHS_PER_UNIT)


def ensure_storable(decimal_value: Decimal) -> None:
    if abs(decimal_value) * HUNDREDTHS_PER_UNIT > LARGEST_STORABLE_HUNDREDTHS:
        raise ValueError("is too large")
```

The size check runs before `quantize()`, so both paths end in a `ValueError`, which the
schema layer turns into a 400.

| Run | Result |
|-----|--------|
| [`2026-12-06-large-amount-red.txt`](docs/test-runs/2026-12-06-large-amount-red.txt) | 7 failed, 148 passed — the new tests on the faulty version: `OverflowError`, `InvalidOperation` and "DID NOT RAISE ValueError" |
| [`2026-12-06-large-amount-green.txt`](docs/test-runs/2026-12-06-large-amount-green.txt) | 155 passed — the same tests on the corrected version |

## Dual-AI implementation (AC-4)

The debt-simplification algorithm was written twice, by two different AI tools, behind one
interface — `simplify_debts(balances: dict[int, int]) -> list[Transfer]`, see
[`AGENTS.md`](AGENTS.md) §5. `backend/tests/test_settlement.py` is parametrized over both
variants, so every test runs against each of them.

| | Claude Code | GitHub Copilot |
|---|---|---|
| Model | Opus 5.5 | Copilot Fusion |
| File | [`claude_code.py`](backend/app/services/settlement/claude_code.py) | [`copilot.py`](backend/app/services/settlement/copilot.py) |
| Commit | `01df994` | `5d11167` |
| Data structure | one dict of the open balances | two `heapq` heaps: debtors and creditors |
| Finding the largest debtor and creditor | linear scan with `max()` in every round | heap pop; an unsettled remainder is pushed back |
| Time complexity for n members | O(n²) | O(n log n) |
| Tie-break by ascending user ID | negated IDs in the `max()` key | natural ordering of `(-amount, user_id)` tuples |
| Structure | 4 small functions, 40 non-blank lines | 1 function, 41 non-blank lines |
| Unbalanced input | `ValueError` | `ValueError` |

### Correctness

Both variants pass the same 12 unit tests. The Copilot variant was added test-first, like
the rest of the project:

| Run | Result |
|-----|--------|
| [`2026-11-12-copilot-settlement-red.txt`](docs/test-runs/2026-11-12-copilot-settlement-red.txt) | 12 failed, 12 passed — every `[copilot]` case fails on the `NotImplementedError` stub |
| [`2026-11-12-copilot-settlement-green.txt`](docs/test-runs/2026-11-12-copilot-settlement-green.txt) | 143 passed — the whole backend suite, both variants included |

Beyond the unit tests, a differential check fed 5,000 random balanced inputs (2–30 members,
about a third of them with forced ties) to both variants: they returned identical transfer
lists every time.

### Performance

Best wall-clock time of one call on a random balanced input (Python 3.14):

| Members | Claude Code | GitHub Copilot |
|--------:|------------:|---------------:|
| 4       | 0.006 ms    | 0.003 ms       |
| 20      | 0.05 ms     | 0.02 ms        |
| 100     | 0.66 ms     | 0.17 ms        |
| 1,000   | 60 ms       | 1.1 ms         |
| 2,000   | 280 ms      | 2.4 ms         |

The heap-based variant is faster at every size and scales far better. For a household or a
travel group both finish in microseconds, so the difference cannot be observed in the
application.

### Code quality

Measured against the Clean Code rules in [`AGENTS.md`](AGENTS.md) §6.1:

- **Claude Code** follows the project rules more closely: small single-purpose functions,
  absolute imports like the rest of the code base, and a docstring that documents the
  `ValueError`. Its weak points are the quadratic algorithm, the negated-ID trick that
  needs a comment to be understood, and a helper (`settle_largest_pair`) that both mutates
  its argument and returns a value.
- **GitHub Copilot** chose the more efficient algorithm, and its tie-break needs no trick.
  Its weak points are structural: the whole algorithm is one 40-line function that mixes
  levels of abstraction, it uses a relative import, its one-line docstring does not mention
  the `ValueError`, and it contains leftovers (an unneeded `dict(balances)` copy, `-abs()`
  on a value that is already negative).

### Notes on the comparison

- The two tools did not work under identical conditions. The unit tests were committed
  together with the Claude Code variant (`01df994`), so they fix the exact order of the
  transfers; Copilot implemented against this finished test suite and was instructed not
  to read `claude_code.py`.
- The differential check and the timings were run once with an ad-hoc script that is not
  part of the repository.
- This comparison was drafted with Claude Code, one of the two tools compared.

The API uses the Claude Code variant (`backend/app/services/settlement/__init__.py`).
Because both variants return identical plans, switching is a one-line import change.

## AI usage

| Tool | Model | Used for |
|------|-------|----------|
| Claude Code | Opus 5.5; Fable 5.2 from December | Main tool: design options, implementation, tests, drafts of this README |
| GitHub Copilot | Copilot Fusion | Second implementation of debt simplification (AC-4) |

Working method:

- [`AGENTS.md`](AGENTS.md) is the single rule file every assistant reads: stack,
  architecture, domain rules from the specification, Clean Code rules and working rules.
- Test first: the assistant writes the failing test, the failing run is saved, then the
  implementation and the passing run.
- Small, focused commits. The assistant proposes, the human decides; non-trivial decisions
  are recorded in the [decision log](#ai-decision-log).
- A local lint rule ([`frontend/lint/clean-code-plugin.js`](frontend/lint/clean-code-plugin.js))
  enforces the "no lambdas" rule of `AGENTS.md` mechanically, so it does not depend on the
  assistant remembering it.

AI was used in three development phases:

| Phase | How AI was used | Evidence |
|-------|-----------------|----------|
| Design decisions | Options for the UI technology, five visual directions, three placements for the payments list | Decision cases 1–3 |
| Implementation | Backend services and the React frontend, written under the rules of `AGENTS.md`; debt simplification by two tools | Commit history, [`backend/app/services/settlement/`](backend/app/services/settlement/) |
| Testing | Tests written before the code, failing and passing runs saved; a differential check of the two variants; the review that found the too-large-amount defect | [`docs/test-runs/`](docs/test-runs/), [failing → passing runs](#failing--passing-test-run) |

The two tools also worked in two different ways: Claude Code wrote both the tests and the
code, while Copilot implemented against a fixed interface and a finished test suite. What
that means for comparing them is discussed in the
[notes on the comparison](#notes-on-the-comparison).

## AI decision log

The prompts are quoted with spelling, grammar and punctuation corrected; their content is unchanged.

### Case 1

- **Problem:**  The specification requires a full-stack web application, but the approved tech stack only defined the backend. A UI technology had to be chosen.
- **Tool:** Claude Code (Opus 5.5)
- **Context:** The approved specification and the backend stack chosen so far. No code existed yet: the decision precedes the first commit.
- **Prompt:** "The application needs a user interface. What options do you suggest?"
- **Suggestion:** Server-rendered Jinja2 templates + HTMX. Rationale: single language (Python), no build toolchain, UI testable with the same pytest/TestClient setup, less AI-generated code to review, lower delivery risk. A comparison table against a React SPA was provided.
- **User decision:** Rejected - React (TypeScript, Vite) was chosen because it provides a clear separation between the frontend and backend, and React with Typescript is also the industry standard frontend stack nowadays. 
- **Verification:** `npm run build` and `npm test` pass; a UI test checks that a non-member sees the 403 error message; all business rules remain covered by the backend acceptance tests (AC-1 … AC-8).
- **Limits of the verification:** The checks show that the React frontend builds, passes its tests and leaves the business rules in the backend. They do not compare it with the rejected option, which was never built, and the cost of the decision (a second toolchain, more code to review) was not measured.

### Case 2

- **Problem:** The React frontend worked but had no real design: a plain default stylesheet in GitHub style. We needed a modern look for the main screen. The existing frontend tests had to keep passing. No new dependencies.
- **Tool:** Claude Code (Claude Opus 5.5). The designs were made with the `/design` command.
- **Context:** `AGENTS.md` (one global stylesheet, no UI framework, no new dependencies, tests must not be weakened) and the existing frontend code with its 22 tests.
- **Prompt:** "/design Let's implement the UI design. Give me five modern, suitable design options.", "Create the fifth option in three other colour schemes, labelled 5A, 5B and 5C.", "My choice is 5C · Night shift."
- **Suggestion:** Claude made five directions for the group detail page, all with the same consistent sample data: (1) Ledger, Swiss minimal; (2) Soft, card-based fintech; (3) Midnight, dark dashboard; (4) Bold, neo-brutalist; (5) Receipt, with the expenses shown as a printed receipt and the settlement-plan transfers as "IOU" slips. It recommended Ledger as the easiest to port. Asked for three colour variants of Receipt, it made 5A Terracotta, 5B Blueprint and 5C Night shift.
- **User decision:** rejected the recommended option, decided to ask for 3 new variants of the receipt option. And then picked the 5C nightshift option. Reasons: the receipt fits the domain, since the expenses read as a printed receipt and the settlement transfers as IOU slips; and among the three colour variants the dark one was preferred.
- **Verification:** `npm test` gave 22/22 passing both before and after the change, with no test modified. `npm run lint` and `npm run typecheck` were clean. A manual check in the browser (login, group list, group detail) at 1280 px and 375 px width showed no horizontal overflow and confirmed the fonts load.
- **Limits of the verification:** The tests check behaviour, not appearance, so 22/22 only proves that nothing broke. The look was checked by eye in one browser at two widths; no automated visual comparison or accessibility audit was run.

### Case 3

- **Problem:** Recorded payments were visible only through their effect on the balances: after "Record a payment" nobody could see who had paid whom. The payments had to appear on the group page, and the backend had no endpoint to list them.
- **Tool:** Claude Code (Fable 5.2)
- **Context:** `AGENTS.md` and the same Claude Code session, in which the assistant had already read the whole codebase and the README's known limitation about invisible payments.
- **Prompt:** "Let's show the recorded payments in the UI."
- **Suggestion:** Claude proposed a new `GET /groups/{id}/settlements` endpoint and, with ASCII mock-ups, three places for the list: (1) a "Payments" section on the receipt, under the expenses; (2) a separate panel in the right column, above the "Record a payment" form; (3) one timeline mixing expenses and payments. It recommended (1): the receipt then holds everything that was recorded and the right column what is derived from it. It advised against (3), because the frontend would have to merge and sort two API responses, logic it had avoided so far.
- **User decision:** Accepted — option 1, the "Payments" section on the receipt. Reasons: the receipt becomes the one place for everything that was recorded, and it needs no extra frontend logic, whereas the timeline would have made the frontend merge and sort two API responses.
- **Verification:** Written test-first, see the [failing → passing runs](#failing--passing-test-run): `pytest` 147 passed, `npm test` 25 passed, `npm run lint` and `npm run typecheck` clean. The AC-7 acceptance test was extended to the new endpoint (a non-member gets 403). The page was checked in headless Chrome against the real API at 1280 px and 375 px width: the payments are listed and there is no horizontal overflow.
- **Limits of the verification:** The tests cover the endpoint and the rendering, and the layout was checked at two widths with a handful of payments. The two other placements were not built, and a long payment history was not tried (the list is not paginated).
