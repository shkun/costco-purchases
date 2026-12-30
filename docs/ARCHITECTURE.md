# Architecture

![Receipts are collected weekly into a private Google account. A script checks who is asking before it sends purchases to the public web page.](architecture.svg)

## What happens when someone opens the app

1. The page loads from GitHub Pages. It holds no purchases.
2. The person signs in with Google, and Google gives the page a signed proof of who they are.
3. The page sends the proof to the door. The door checks it with Google and looks for the email on its own list.
4. If the email is on the list, the device gets a session for 30 days. The door checks the list again on every request.
5. The door reads the Sheet and sends the rows. An original receipt is sent only when someone presses **Show original receipt**.
6. The page keeps a copy on the device so that it opens fast next time. Signing out deletes it.

## What is public and what is private

| Public, in this repository | Private, only in the Google account |
|---|---|
| Page, styles and code | Purchases, prices and receipts |
| The door's code | The list of allowed emails |
| Google client ID and the door's web address | The secret that signs sessions |
| Tests with invented purchases | The addresses of the Sheet and the Drive folder |

The client ID and the door's address are safe to show. The door gives nothing to anyone who is not on the list.
