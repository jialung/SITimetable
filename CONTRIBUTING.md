# Contributing to SITimetable

Thanks for helping. This guide covers how to report a problem, set up the project,
and send a change.

## Reporting a problem

Open an issue and include:

- what you did, what you expected, and what happened
- your device and browser (for example "iPhone 15, Safari" or "Windows, Chrome 140")
- which in4SIT page you were on, if it is about the bookmarklet

**Never paste your timetable, your student ID, screenshots with your name, or any
in4SIT page source into an issue.** If the bookmarklet breaks on a page, describe
the page's structure instead, or send a cut-down copy with the real data replaced
(see `tests/fixtures/` for the level of detail that helps).

### Security problems

Do not open a public issue for a security problem (for example, a way for a page
to run code in the site, or to read someone's saved timetable). Report it privately
through GitHub's **Security -> Report a vulnerability** on this repository.

## Setting up

You need Node 20 or newer and a recent browser.

```sh
git clone <this repo>
cd SITimetable
npm install
npm run serve      # http://127.0.0.1:8765/
```

There is no build step. Edit a file and reload the page.

To try the bookmarklet against your local copy, open the Setup tab on
`http://127.0.0.1:8765/` and add its bookmark. It sends your timetable to the
local site only.

## Before you send a change

```sh
npm run lint
npm test
```

Both must pass. Then check your change in a browser:

- phone width (about 390px), tablet (about 820px) and desktop (1280px or wider)
- light and dark mode (your system setting)
- with your own timetable, if your change touches the bookmarklet or the views

For a visible change, add before-and-after screenshots to the pull request.
Crop or blur your own timetable first.

## Pull requests

1. Fork the repo and make a branch from `main`, named for the change, like `fix-exam-dates`.
2. Keep each pull request to one change. Small ones get reviewed faster.
3. Write what changed and why in the description. Link the issue if there is one.
4. Add or update tests for any change to the logic in `js/` or `bookmarklet/`.
5. Update `README.md` if you change how something is set up or used.

## Code style

The full list is in [README.md](README.md#conventions). The short version:

- Plain ES modules with no framework and no build step. One job per file.
- Keep pure logic free of the DOM, so it can be tested in Node.
- Put text into the page with `textContent` (through `dom.h`), never `innerHTML`.
- Store times as ISO UTC, and show them in Singapore time through `js/time.js`.
- Style with classes. Use the tokens in `css/tokens.css`, not new hard-coded colors.
- Keep all files local. The page's Content-Security-Policy blocks outside scripts, styles and fonts.
- Format with 2 spaces and LF line endings. `.editorconfig` sets this up in most editors.

### The bookmarklet

`bookmarklet/bookmarklet.js` runs on SIT's site, inside students' logged-in sessions.
Changes to it get the closest review.

- Keep it one classic script with no imports. The bookmark is a short loader
  (`js/bookmarklet-link.js`) that adds this file to the in4SIT page.
- It may read the page and send data only to the SITimetable site, after `#`.
  It must never send data anywhere else, store a password, or change anything on in4SIT.
- If you change the data it sends, change `js/transfer.js` too, bump
  `PAYLOAD_VERSION` in both, and update `tests/transfer.test.js`.
- Update the fixtures in `tests/fixtures/` when SIT's page structure changes.
- Every student runs the new version on their next tap, with no review of their own.
  Test it on the real in4SIT pages before it is merged.

## License

By contributing, you agree that your contributions are licensed under the
[MIT License](LICENSE).
