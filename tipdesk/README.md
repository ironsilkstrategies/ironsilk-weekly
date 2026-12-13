# Send It to the Desk (IronSilk Weekly tip line)

The tip line lives inside `index.html`. Nothing here runs on its own; this folder holds the setup notes and the print and social pieces.

## Links to share

Every link opens the tip form directly (no intro animation, no sign-in pop-up). The `src` tag shows up on each tip in the Tip Desk, so you can see which promotion brings tips in.

| Where | Link |
| --- | --- |
| Facebook pinned post, page button, Messenger auto-reply | `https://ironsilkweekly.com/?tip&src=fb` |
| Printed flyer (the QR code already uses this) | `https://ironsilkweekly.com/?tip&src=flyer` |
| Short version for radio, signs, word of mouth | `ironsilkweekly.com/?tip` |
| Sender checking on a tip | `https://ironsilkweekly.com/?tip=ISW-XXXXX` |

## Files

- `tip-flyer.pdf`: letter-size flyer with QR code and 8 tear-off tabs. Print at 100% scale.
- `tip-social.png`: 1080x1350 graphic for the Facebook pinned post and Instagram.
- `qr-flyer.png`: the QR code alone, for other print pieces.

## Firestore rules (apply BEFORE merging)

Tips can hold a sender's phone or email, so only the editor account may read them. Add these blocks inside your existing `match /databases/{database}/documents { ... }` in Firebase console > Firestore > Rules. Do not replace your whole rules file, or other parts of the site will stop working.

Replace `YOUR-EDITOR-EMAIL` with the email you use to sign in to the editor panel. Reader accounts sign in to the same Firebase project, so `request.auth != null` alone is NOT enough.

```
    function isEditor() {
      return request.auth != null
        && request.auth.token.email == 'YOUR-EDITOR-EMAIL';
    }

    // Private: tips (may hold contact info). Public can only create.
    match /tips/{tipId} {
      allow create: if request.resource.data.keys().hasOnly(['code','what','town','type','photos','contact','nameOk','name','status','notes','ts','date','source'])
        && request.resource.data.code is string && request.resource.data.code.matches('ISW-[A-Z0-9]{5}')
        && request.resource.data.what is string && request.resource.data.what.size() >= 10 && request.resource.data.what.size() <= 2000
        && request.resource.data.photos is list && request.resource.data.photos.size() <= 3
        && request.resource.data.contact is string && request.resource.data.contact.size() <= 120
        && request.resource.data.name is string && request.resource.data.name.size() <= 80
        && request.resource.data.nameOk in ['yes', 'no', 'anon']
        && request.resource.data.status == 'new'
        && request.resource.data.notes == '';
      allow read, update, delete: if isEditor();
    }

    // Public by tip number only (no listing): status + optional note to sender.
    match /tipStatus/{code} {
      allow get: if true;
      allow list: if false;
      allow write: if isEditor();
    }

    // Public: You Asked, We Checked answers.
    match /tipAnswers/{answerId} {
      allow read: if true;
      allow write: if isEditor();
    }
```

**Important:** Firestore rules add up. If your rules have a catch-all like `match /{document=**} { allow read, write: if true; }`, it overrides everything above and tips stay public. Tighten that catch-all first.

To test after applying: open the site in a private window, send a test tip, then in the Rules Playground try a `get` on `tips/<id>` while signed out. It should be denied.

## How the desk works

1. Sender fills the form (what, town, type, up to 3 photos compressed in the browser, optional contact, naming choice). A hidden spam trap and a short time and rate check filter bots.
2. The tip lands in `tips` with status New and a tip number like `ISW-7K2QX`.
3. Editor panel > Tip Desk: filter by status, search, change status, private notes, a note to the sender, Start a draft (loads the Write article form with a reporting checklist, never the sender's contact), Answer publicly, Export CSV, Delete.
4. Sender looks up their number on the tip page and sees the status and your note.
5. Answer publicly posts to You Asked, We Checked on the tip page (no contact info; a name only if the sender chose "Yes, name me" and you tick the credit box).

Desk rules: nothing from a tip runs until a document or two independent sources back it. Never publish an accusation from a tip alone. Protect anyone who asked not to be named, including from other sources.
