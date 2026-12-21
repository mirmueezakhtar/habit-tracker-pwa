# Habit Tracker

A small habit tracker that runs in the browser and installs on your phone like a normal app. It works offline and keeps everything on your device. There is no account and no server.

I made it because most habit apps want a sign-up, show ads, or lock streak history behind a subscription. I only wanted to tick off a few habits each day and see a streak.

## Features

- Add habits with a weekly goal (for example "Gym, 3 days a week")
- Tick days in a 7-day grid for the current week
- Current streak and best streak per habit
- Progress against the weekly goal ("2/3 this week")
- Summary stats at the top (number of habits, done today, longest streak)
- Works offline after the first visit (service worker cache)
- Installable as an app on Android, iOS (Add to Home Screen) and desktop Chrome/Edge
- Export your data to a JSON file and import it again on another device
- Data is stored in `localStorage`, nothing is sent anywhere

## Run it

It is plain HTML, CSS and JavaScript. No build step.

```bash
git clone https://github.com/mirmueezakhtar/habit-tracker-pwa.git
cd habit-tracker-pwa
python -m http.server 8000
```

Open http://localhost:8000. A local server is needed (not `file://`) because service workers only run over http(s).

To host it, push the folder to GitHub Pages, Netlify or any static host.

## Install on your phone

1. Open the hosted page in Chrome (Android) or Safari (iOS).
2. Android: tap **Install app** in the footer or use the browser menu, "Add to Home screen".
3. iOS: Share button, then "Add to Home Screen".

After that it opens full screen and works without internet.

## Backups

Clearing browser data deletes your habits, so export now and then:

- **Export backup** downloads `habits-backup-YYYY-MM-DD.json`
- **Import backup** loads that file and replaces the current data

## How streaks are counted

The current streak counts days in a row that are ticked, going back from today. If today is not ticked yet, counting starts from yesterday, so the streak does not drop to zero in the morning. The best streak is the longest run of ticked days in the whole history of that habit.

## Files

```
index.html     page layout
style.css      styles (mobile first)
app.js         state, rendering, streak logic, import/export
sw.js          service worker, caches the app for offline use
manifest.json  app name, colors and icon for installing
icon.svg       app icon
```

## Limitations

- Data lives in one browser. It does not sync between devices on its own; use export/import.
- No reminders yet. Browsers only allow reliable notifications with a push server, which this app does not have.

## License

MIT. See [LICENSE](LICENSE).
