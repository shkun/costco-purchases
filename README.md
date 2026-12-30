# Costco purchases

A private view of our own Costco receipts: by receipt, product or category, with price drops and spending insights.

The code is public. The purchases are not. They stay in a Google Sheet, and this repository holds no link to it.

## How it fits together

| Part | Where | What it does |
|---|---|---|
| Page | `site/`, published by GitHub Pages | Shows a Google sign-in, then the purchases |
| Door | `backend/Code.gs`, inside the Sheet | Checks who is asking and only then answers |
| Purchases | Google Sheet and a Drive folder | Private. The page never learns their addresses |

A visitor signs in with Google. The door checks Google's proof and its own list of allowed emails, and gives the device a session for 30 days. It checks the list again on every request, so removing an email locks that person out at once.

The page keeps a copy of the purchases on a signed-in device so that it opens fast. Signing out deletes it.

- [Architecture](docs/ARCHITECTURE.md): the diagram, step by step, and what is public or private
- [Maintenance](docs/MAINTENANCE.md): people, changes, fixes and yearly checks
- [To do](docs/TODO.md): what to build next
- [Set up](backend/SETUP.md): connect it for the first time

## Work on it

```
npm install
npx playwright install chromium
npm test
```

The tests use invented purchases and a pretend Google. One of them fails if a Sheet or Drive link, an email or a key gets into the repository. Every push to `main` runs the tests and then publishes `site/`.
