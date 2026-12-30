# Maintenance

Day to day there is nothing to do. The weekly task adds purchases, and the page shows them the next time it opens.

## A quick check, once a month

1. Open the app. The newest receipt should be your last Costco trip that is more than a week old.
2. Open that receipt and press **Show original receipt**.
3. In the Sheet, every row on **Receipts** should say `OK` under **Check** and have a link under **Receipt file**.

If receipts are missing, see [When something breaks](#when-something-breaks).

## People

**Add someone**
1. Sheet > **Extensions > Apps Script > Project Settings > Script properties**: add their Google email to `ALLOWED`, after a comma.
2. Send them the link. They see all purchases and original receipts, including the membership number, and the address on online orders.

That is the only place. The Google sign-in is published (**In production**), so there is no list of test users to keep. Anyone can reach the sign-in button, but only people in `ALLOWED` get any purchases.

**Remove someone:** delete their email from `ALLOWED`. They are locked out at once. The copy on their device goes the next time the app connects.

**Lost or stolen phone:** delete `SECRET` in Script properties, then run `setup` in the editor. Every device has to sign in again. If the phone's Google account could be misused, sign that phone out at <https://myaccount.google.com/device-activity> too.

## Changes

| To change | Do this | Publish |
|---|---|---|
| Product names or categories | Edit the **Catalog** tab | Nothing |
| Price limit or number of days | Edit the top of **Price watch** | Nothing |
| Card or reward rates | Edit **Card rates** or **Rewards** | Nothing |
| Products to leave out of tips | Edit `HIDE_TIPS`, separated by `\|` | Nothing |
| The page: `site/` | Commit to `main` | By itself, after the tests pass |
| The door: `backend/Code.gs` | Commit it, **and** paste it into Apps Script | **Deploy > Manage deployments > Edit > New version** |
| What the weekly task does | Ask Claude to change the scheduled task | Nothing |

Two things to watch:
- **For the door, always edit the existing deployment.** A *new* deployment gets a new address, and the page would keep using the old one.
- **Do not rename the Sheet's tabs or column headings.** The page, the door and the weekly task look for them by name or position. New columns go to the right of the existing ones.

**Undo a bad change to the page:** open the commit on GitHub, press **Revert**, and merge. The older page is published again.

**Undo a bad change to the Sheet:** **File > Version history**.

## Google sign-in settings

These are at <https://console.cloud.google.com/auth/overview>. Leave them as they are:

| Page | Setting | Value |
|---|---|---|
| Audience | Publishing status | **In production** |
| Branding | Home page | The site's address |
| Branding | Privacy policy | The site's address, then `privacy.html` |
| Branding | Logo | Empty. A logo makes Google ask for a review |
| Clients | Authorized JavaScript origins | The site's address without the path |

Keep `site/privacy.html` online, because Google links to it. Update it if the app starts to use or keep anything new.

## When something breaks

| What you see | Likely cause | Fix |
|---|---|---|
| New receipts are missing | The home computer was off, Chrome was closed, or Costco signed out | Turn it on, sign in to Costco in Chrome, then run the weekly task again from Claude |
| No **Show original receipt** button | The PDF was not saved that week | Nothing. The task tries again on its next run |
| "Your purchases couldn't be loaded" | The script lost its permission or has an error | In Apps Script, run `setup`. For details see **Executions** |
| Your account isn't on the list | Email missing or misspelled in `ALLOWED` | Correct it |
| Google says access is blocked | The sign-in went back to **Testing** | Press **Publish app** on the [Audience page](https://console.cloud.google.com/auth/audience) |
| **Publish app** is gray | A link is missing on the **Branding** page | Fill in the home page and privacy policy links, save, and reload |
| Google says the origin is not allowed | The site's address changed | Add the new one under **Clients > Authorized JavaScript origins** |
| It asks to sign in every time | `CLIENT_ID` in Script properties differs from `site/data/settings.json` | Make them the same |
| A change to the page does not show | Tests failed, or an old copy is open | Look at the **Actions** tab, then reload the page |
| Publishing failed but the tests passed | A GitHub hiccup | **Actions >** the run **> Re-run failed jobs** |

## Once a year

- **Review `ALLOWED`** and remove anyone who no longer needs access.
- **Copy the Sheet** with **File > Make a copy**, as a backup.
- **Check the rates** on **Card rates** and **Rewards** against Citi and Costco.
- **Update the GitHub tools** in `.github/workflows/site.yml` if the **Actions** tab shows warnings about old versions.

## Never put in this repository

Links to the Sheet or the Drive folder, email addresses, the Google client secret, `SECRET`, receipts, or real purchases. The repository is public and keeps its history, so a later deletion does not remove them. A test fails if it finds most of these, but it cannot recognize everything.

If something slips in, treat it as seen: change the secret, or check the sharing of the file, and then remove it.
