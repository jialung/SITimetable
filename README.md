# SITimetable (web)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A free, open-source website that lets Singapore Institute of Technology (SIT) students
get their class and exam timetable from in4SIT, see where their next class is, and add
the whole term to their calendar.

It works on PC, iPhone and Android through a **bookmarklet**: a bookmark that runs a
small script on the page you have open. Nothing to install, and no account to create.

## Features

- **Next room at a glance.** The room code of your current or next class, set large.
- **Day and week views.** A day list, and an hour grid for the week. Online classes are dashed.
- **Exams**, with venue and seat number.
- **Calendar export.** One `.ics` file with every class or exam, for Apple Calendar,
  Google Calendar or Outlook. Re-importing updates events instead of copying them
  (Apple Calendar and Outlook).
- **Fits any screen**, from phones to wide monitors, in light and dark mode.
- **Private.** Your password and timetable never reach any server but SIT's.

## Privacy

- You log in on SIT's own page. SITimetable never sees your password.
- The bookmarklet reads the timetable in your browser and passes it to the site after
  the `#` in the link. Browsers never send that part of a link to a server.
- The bookmark fetches its code from this site each time, with no referrer, so the
  site's host does not learn which in4SIT page you are on. It sees only that the file was fetched.
- The site saves the timetable only in your browser's `localStorage`.
  **Setup -> Delete my timetable** removes it.
- There is no backend, no analytics and no cookies. The page's Content-Security-Policy
  only allows files from the site itself.

## How it works

1. The student logs in to in4SIT themselves (SIT's own login page, MFA included).
2. On "My Class Schedule" or "View My Exam Timetable", they tap the bookmarklet.
3. The bookmarklet loads `bookmarklet/bookmarklet.js` from this site. That script reads the
   table and opens this site with the data after `#`, compressed.
4. The site reads the data in the browser, removes it from the address bar, and saves it in `localStorage`.

The site never sees a password. The part of a link after `#` is never sent to a server.
There is no backend.

## Project layout

```text
index.html                 The page. Every element the JS needs has an id.
bookmarklet/bookmarklet.js The scraper that runs on in4SIT. Self-contained, no imports.
js/
  main.js                  Entry point: reads the link, wires tabs, renders views.
  config.js                Constants: time zone, storage key, breakpoints, colors.
  state.js                 What the user is looking at (view, picked day).
  transfer.js              Link payload format and decoding. Format is documented here.
  storage.js               localStorage read and write.
  timetable.js             Saved data -> events by day, with module colors.
  time.js                  Singapore date and time helpers.
  rooms.js                 Reads room codes like E1-02-03-SR100.
  ics.js                   Builds .ics files.
  bookmarklet-link.js      Builds the short "javascript:" loader that runs bookmarklet.js.
  dom.js                   Small DOM helpers.
  views/                   One file per tab: today, week, exams, setup, plus event-row
                           and month (the sidebar calendar on PC).
css/
  tokens.css               Font, colors, light and dark.
  base.css                 Reset and shared controls.
  layout.css               Sidebar (PC), bottom tab bar (phones), how Today and Week share the screen.
  event-row.css, today.css, week.css, setup.css   One file per view.
fonts/                     Archivo (SIL Open Font License, see fonts/OFL.txt).
LICENSE, CONTRIBUTING.md   MIT license; how to report problems and send changes.
scripts/serve.js           Local preview server, 127.0.0.1 only.
tests/                     Unit tests (node:test) and page fixtures for the bookmarklet.
```

Data flows one way:

```text
link #payload -> transfer.decodePayload -> storage.savePayload
storage.loadSaved -> timetable.buildTimetable -> views/*.render(timetable, state, now)
```

## Develop

Needs Node 20 or newer.

```powershell
npm install
npm run serve    # http://127.0.0.1:8765/
npm test
npm run lint
```

On Windows, `npm run` fails from a `\\server\share` path, because cmd.exe cannot start
in a UNC folder. Map the share to a drive letter first, or run the tools with node directly:

```powershell
node scripts/serve.js
node --test tests/
node node_modules/eslint/bin/eslint.js .
```

There is no build step. The browser loads the ES modules in `js/` as they are.

## Conventions

- **Modules:** plain ES modules, one job per file. Pure logic (`time`, `rooms`, `transfer`,
  `timetable`, `ics`) has no DOM access, so it runs in Node tests.
- **Views:** `createXView(actions)` finds its elements, adds its listeners once, and
  returns `{ render(timetable, state, now) }`. Views never change state; they call the
  actions that `main.js` passes in.
- **Text into the page:** always `textContent` (through `dom.h`), never `innerHTML`.
- **Times:** stored as ISO UTC; shown in Singapore time through `time.js`. A "day" is a
  `"YYYY-MM-DD"` string.
- **CSS:** tokens in `css/tokens.css`; one file per view; class names, not ids, for styling.
  Breakpoints live in `css/layout.css` and `js/config.js`; change both together.
- **Bookmarklet:** one classic script, no imports. If you change the payload, change
  `js/transfer.js` and `bookmarklet/bookmarklet.js` together and bump `PAYLOAD_VERSION`.
- **Security:** the page's Content-Security-Policy allows only files from this site.
  Keep scripts, styles and fonts local.

## Host it (GitHub Pages)

1. Push this repo to GitHub.
2. Repo **Settings -> Pages -> Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The site is at `https://<user>.github.io/<repo>/`.

Any static host works (Cloudflare Pages, Netlify). It must be HTTPS.

## When SIT changes its pages

1. Update `bookmarklet/bookmarklet.js`. The expected page structure is described above each scraper.
2. Update the fixtures in `tests/fixtures/` to match, and run the tests.
3. Push it. Students get the fix on their next tap, with no new bookmark. GitHub Pages can take
   up to 10 minutes to serve the new file.

Because the bookmark loads its code from the site, whoever can push to this repo controls code
that runs in students' logged-in in4SIT sessions. Use two-factor sign-in and protect `main`.

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first.
Please never post your own timetable or in4SIT page source in an issue.

## License

[MIT](LICENSE). The Archivo font in `fonts/` is under the SIL Open Font License 1.1
([fonts/OFL.txt](fonts/OFL.txt)).

## Disclaimer

SITimetable is an independent student project. It is not made by, linked to or
endorsed by Singapore Institute of Technology. It only reads what in4SIT already
shows you. If SIT changes its pages, the bookmarklet may stop working until it is updated.
