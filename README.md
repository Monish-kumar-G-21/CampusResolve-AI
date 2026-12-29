# CampusResolve AI

A campus facilities desk where students can report a fault, staff can document the repair and reporters can verify the result. Repeated reports about one broken projector share a repair history. Separate failures in the same room count towards an inspection.

[Try the interactive demo](https://monish-kumar-g-21.github.io/CampusResolve-AI/) · [Download the project](https://github.com/Monish-kumar-G-21/CampusResolve-AI/archive/refs/heads/main.zip) · [Test runs](https://github.com/Monish-kumar-G-21/CampusResolve-AI/actions/workflows/verify.yml)

![CampusResolve service desk showing fictional cases and their assigned teams](assets/desk.png)

## Try it in two minutes

1. Select **Report issue**. Enter **Projector loses signal** in **Lecture Hall 204** and describe what happened. Review the suggested team and priority.
2. Choose **Link to existing case**. Check the new entry in the case history. The team still has one repair to handle.
3. Select **Submit repair** after writing a repair note. Try **Confirm fix** or **Reopen** with a verification note. If the original case had a photo, a repair photo is required.
4. Open **Maintenance**. The three separate projector incidents in Lecture Hall 204 trigger an inspection suggestion. Multiple witnesses to one incident count once.

The public demo uses fictional examples and IndexedDB in this browser. You can play both roles. **Reset demo** replaces local reports and media with fresh examples after confirmation. Nothing goes to a university or an emergency dispatcher. Use test data only.

## Run locally

Extract the ZIP. With Python 3 installed, double-click **Start.cmd** on Windows or run `python local.py --open`. The bundled app runs at http://127.0.0.1:8789/ without a build. Ctrl+C stops it.

## Run the shared edition

Start Docker with Compose v2 and run `python team.py` from the project directory. The first build downloads dependencies. Once the services finish starting, open http://127.0.0.1:8790/ in two browser windows.

- Use the **REPORTER_KEY** from the generated private .env file in one window. Submit a new case.
- Use **STAFF_KEY** in the other window. Refresh, accept work and document the repair.
- Refresh the reporter window and verify or reopen the case. The shared database starts empty.
- Stop with `docker compose stop`. Restart with `docker compose start`. Keep .env private and retain it for the existing database.

This configuration binds to loopback for a small trusted evaluation. All key holders can view all cases and attachments. Avoid real student data, identifying audio and faces. Campus deployment needs institutional authorization, individual sign-in, scoped permissions, HTTPS, upload controls, retention policies and backups. No paid cloud account is required.

## How it works

| Component | Responsibility |
| --- | --- |
| React and Vite | Search, filters, media capture, routing suggestions and case timelines |
| Spring Boot and Java 21 | Role checks, input validation and workflow transitions |
| PostgreSQL | JSONB case histories, row locking and stale update detection |
| FastAPI and Redis | Weekly estimates from category totals with a five-minute cache |
| GitHub Actions | Browser regression checks and disposable Docker integration tests |

The [routing code](src/core.mjs) matches English text to 21 hand-written examples using inverse-frequency weighted cosine similarity. Users can override the result. Priority uses impact and keywords. Duplicate suggestions require a matching normalized location and similar text or photo. The browser compares 64-bit image difference hashes. A person decides whether to link reports. Voice notes are evidence only and are never transcribed.

Three distinct incidents in one location and category in 30 days suggest inspection. The weekly estimate multiplies the 30-day count by 7/30. This is a planning baseline with no measured prediction accuracy. [Design and limitations](DESIGN.md)

## Development

Use Node 24 and Python 3. Run `npm install`, then `npm run build` to regenerate docs for GitHub Pages and the Java server. Run `npm test` for core checks. For the browser suite, install Chrome and run `npm install --no-save playwright@1.56.1` then `node tests/browser.cjs`. It uses a synthetic microphone and a disposable browser profile. The [workflow](.github/workflows/verify.yml) runs the API suite against an empty Compose database.

Built by Monish Kumar G · Integrated M.Tech Software Engineering · VIT Vellore. Independent portfolio project.
