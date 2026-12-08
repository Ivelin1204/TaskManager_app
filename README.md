# Ledger — Task Manager

A multi-user task manager with groups, group chat and a calendar view, built with vanilla HTML/CSS/JS and Firebase (Auth + Firestore).

## Features
- Register / login (Firebase Authentication)
- Overview home page: greeting, stats, tasks needing attention, upcoming week, groups
- Personal tasks: create, edit, delete, complete, rich-text descriptions
- Search, filter (category / priority / status) and sort
- List, grid and calendar views
- Groups: invite members, assign tasks (to a member or all), group chat
- Dashboard stats, due / overdue notifications
- English and Bulgarian interface (switch in the sidebar or on the login screen)
- Light / dark theme, responsive (desktop, tablet, mobile)
- User profile with avatar and bio

## Project structure
```
index.html          # markup
css/style.css       # styles
js/app.js            # application logic (ES module, Firebase)
js/i18n.js           # English/Bulgarian translations
docs/firestore-rules.md  # Firestore security rules to paste in the Firebase console
```

## Run locally
ES modules require a web server:
```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Deploy
Works as a static site on GitHub Pages (Settings → Pages → Deploy from branch `main`, root).

## Firebase
Apply the rules from [`docs/firestore-rules.md`](docs/firestore-rules.md) in the Firebase console.

## License
MIT
