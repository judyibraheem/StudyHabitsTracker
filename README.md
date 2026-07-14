# StudyHabitsTracker

A simple, motivating web app for tracking summer self-study — built to keep momentum through AI/ML/Data Science courses ahead of internship season next summer(Summer 2026, prepping for 3rd-year Computer Engineering).

## Features

- **Log sessions** — course, topic, date, duration (minutes), and optional notes
- **Streaks** — current streak and longest streak, calculated from logged days
- **Commit-style heatmap** — a 13-week GitHub-style calendar showing daily study intensity
- **Course breakdown** — progress bars showing total time per course
- **Custom courses** — add your own courses beyond the defaults
- **Local-only storage** — all data lives in your browser's `localStorage`; nothing is sent anywhere

## Getting started

No build step, no dependencies, no server required.

1. Download or clone this folder
2. Open `index.html` directly in a browser

That's it. Your data persists in that browser until you clear site data.

## File structure

```
study-tracker/
├── index.html   # page structure and layout
├── style.css    # dark "dev-log" visual theme
└── script.js    # data model, storage, streak logic, rendering
```

## Data model

Each session is stored as:

```js
{
  id: string,       // unique identifier
  date: 'YYYY-MM-DD',
  course: string,
  topic: string,
  duration: number, // minutes
  notes: string
}
```

Sessions are stored under the `studyTracker.sessions` key in `localStorage`; custom courses under `studyTracker.courses`.

## Notes

- Since data is local to the browser, it won't sync across devices — if you switch computers, sessions logged elsewhere won't appear.
- Built as part of the AI Fluency Framework Foundations course, in collaboration with Claude (Anthropic). See project diligence statement for details on the AI-assisted development process.