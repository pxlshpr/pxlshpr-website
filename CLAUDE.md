# pxlshpr.app

My own site. Static pages made by one script, no framework. **This repo is public**: nothing private in a file, a test or a
commit message (a pre-push hook looks for private words; if it is missing in a clone, copy it from the main folder).

- **Make it:** `node make/site.mjs` → `out/` (not in git). **Put it live:** commit, then `make/deploy.sh` (pushes to `main`,
  builds what is committed, sends `out/` to Vercel). A push alone deploys nothing. Never send the repo itself to Vercel, as was
  done before 28 Dec 2026: the pages only exist in `out/`.
- **An app is a folder:** `apps/<id>/app.json`, `icon.webp` (320 px, square corners), `art/*.webp`, maybe `film/`. Nothing else
  changes for a new app, except its line in `APPS` in `make/record.py` so its days count (and its name in the nightly job).
  - `stage`: 1 an idea, 2 being built, 3 in testing, 4 released. `hue` is its colour everywhere, `deep` the dark ground.
  - `timeline`: in order of `at`. `era` marks a new name, `kind: "break"` with `until` a pause, `kind: "next"` what is planned
    (no date). Only what is really planned.
  - `began`: what the first message asked for, as short `points` (`now`: done, doing, later), never the message itself.
  - `versus`: pictures of then and now with a line to pull across (`pairs`, each with one `now` and one or more `then`, all of one shape).
    A pair may carry a `link` (`words`, `url`), a button under it: the assistant's goes to getnutrikit.app/assistant, where its chats play.
  - `brand`: `names` that were tried (`picked: true` on the one), `colours`, `pictures`. `links.store`, `links.testflight` with
    `testing.open: true` when anyone can join.
- **An app's own website here:** `apps/<id>/website/` goes up as it is at `/<id>`, and the app's page moves to `/<id>/journey`.
  Pontiki's is made in its own repo: change it there, copy the finished files over. It asks search engines to stay away until it has a domain.
- **The record** (`make/record.py`) runs every 5 minutes on my Mac and writes JSON to the branch `live`; the pages read it from
  there, so no deploy is needed. It says only which app, when, and what kind of work. The line for each day is written once a night,
  and a story for each month (`stories.json`, shown by `src/js/stories.js`) once the month is over. `src/js/slide.js` is the slider through the days.
- **`/idea`** posts to `api/idea.mjs`, which keeps an idea in a private store until my Mac collects it. At most 20 a day.
- **The game** is `src/js/game.js`, opened by the bug or the ship at the foot of a page, or by typing "bug".
- `/flick` is made by the Flick repo and `/pipeline`'s skills by theirs: change them there, then deploy from here.
- `/unposted` is made by the Unposted repo, whole: `node demo/publish.mjs <this folder> https://pxlshpr.app/unposted` in there, commit here, deploy.
  GSAP moves it and isn't mine to hand on: `make/site.mjs` fetches it from npm and puts it beside; never commit it.
- `/glidekeys` is my floating keyboard's page: words and drawing in `make/glidekeys.mjs`, `llms.txt` and pictures in `glidekeys/`. Its package's README is the full guide.
- **Colours and dark:** some browsers darken pages by force. App colours are plain values per class (`.c-<id>`), and squares of
  colour are pictures (`chip()`), because a darkener changes backgrounds but not pictures. Words on a canvas never start at alpha 0.
- Words: plain, short, first person. Phone first.
