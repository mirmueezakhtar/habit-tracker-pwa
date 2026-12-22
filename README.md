# Habit Tracker

**Live:** https://mirmueezakhtar.github.io/habit-tracker-pwa/

A small habit tracker that runs in the browser and installs on your phone like a normal app. It works offline and keeps everything on your device. There is no account and no server.

Most habit apps want a sign-up, show ads, or lock the history behind a subscription. This one only ticks off habits and shows how it is going.

## Features

- Add habits with a weekly goal (for example "Gym, 3 days a week")
- Tick the last 7 days in the list
- Current streak and best streak per habit, in days or in weeks
- Tap a habit to see the last 26 weeks as a heatmap, correct old days, rename it, change the goal, move or delete it
- Progress against the weekly goal ("2/3 this week")
- Summary at the top (done today, weekly goals reached, days in a row)
- Works offline after the first visit (service worker cache)
- Installable as an app on Android, iOS (Add to Home Screen) and desktop Chrome/Edge
- Backup to a file and back, and a CSV export for Excel
- Data is stored in `localStorage`, nothing is sent anywhere

## Run it

Open the live link, or run it yourself. It is plain HTML, CSS and JavaScript. No build step.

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

**Every day habits** count days in a row. If today is not ticked yet, the streak from yesterday still stands, so it does not drop to zero in the morning.

**Habits with a goal per week** ("Gym, 3 days a week") count weeks in a row that reached the goal. With days, every rest day would end the streak, although everything went as planned. Weeks go from Monday to Sunday.

## Files

```
index.html     page layout
style.css      styles (mobile first)
habits.js      dates, streaks, heatmap, checking of backups (no page code, tested)
app.js         the page
sw.js          service worker, caches the app for offline use
manifest.json  app name, colors and icon for installing
icon.svg       app icon
```

## Tests

```bash
node --test
```

## Limitations

- Data lives in one browser. It does not sync between devices, use the backup to move it.
- No reminders yet. Browsers only allow reliable notifications with a push server, which this app does not have.

## License

MIT. See [LICENSE](LICENSE).
