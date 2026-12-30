# Set up

Do this once, on a computer. It takes about 15 minutes. Emails and links to the Sheet go only in Google, never in this repository.

## 1. Google sign-in

1. Open <https://console.cloud.google.com/auth/overview>. Create a project named `Costco purchases` if it asks for one.
2. Press **Get started**. App name `Costco purchases`, your email for support and contact, audience **External**. Create.
3. Under **Audience**, press **Publish app**. The app asks only for a name and an email, so Google needs no review. This does not let anyone in: the list in step 2 does that.
4. Under **Clients**, press **Create client**, choose **Web application**, and add this under **Authorized JavaScript origins**: `https://YOUR-GITHUB-NAME.github.io` (no path, no slash at the end).
5. Copy the **Client ID**. It ends in `.apps.googleusercontent.com`. It is not a secret. The client secret is not used.

## 2. The door

1. Open the Sheet, then **Extensions > Apps Script**.
2. Replace everything in `Code.gs` with [Code.gs](Code.gs).
3. In **Project Settings** (the gear), tick **Show "appsscript.json" manifest file in editor**. Back in the editor, replace that file with [appsscript.json](appsscript.json).
4. In **Project Settings > Script properties**, add:

   | Property | Value |
   |---|---|
   | `CLIENT_ID` | the client ID from step 1 |
   | `ALLOWED` | the Google emails that may look, separated by commas |
   | `HIDE_TIPS` | optional: products to leave out of recommendations, separated by `\|` |

5. In the editor choose `setup` and press **Run**. Google asks for permission to read this Sheet and to read Drive files (for the original receipts). It warns that the app is not verified, because it is your own: **Advanced > Go to project**. The log should say `Ready`.
6. **Deploy > New deployment > Web app**. Execute as **Me**, who has access **Anyone**. Deploy and copy the **Web app URL**, which ends in `/exec`.

"Anyone" lets the page reach the door. The door still answers nobody who is not on the list.

## 3. Connect the page

Put both values in `site/data/settings.json` and push:

```json
{ "clientId": "...apps.googleusercontent.com", "api": "https://script.google.com/macros/s/.../exec" }
```

In the repository, **Settings > Pages > Source** must be **GitHub Actions**.

## Later

- **Add or remove a person:** edit `ALLOWED`. No new deployment is needed.
- **Sign everyone out:** delete `SECRET` in Script properties and run `setup` again.
- **Change Code.gs:** paste it, then **Deploy > Manage deployments > Edit > New version**, so that the URL stays the same.
