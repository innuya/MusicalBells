# Musical Bells

A browser-based musical bells app with a neon-style UI, playable bell notes, keyboard shortcuts, recording, loop playback, and saved compositions.

## Features

- Two-octave bell layout (lower + higher tones)
- Instrument modes: `Bell`, `Chime`, `Marimba`, `Synth`
- Scale options: `Major`, `Minor`, `Chromatic`, `Pentatonic`
- Keyboard shortcuts for fast playing
- Rhythm recording and loop playback
- Tempo controls with +/- adjustment
- Save and reload compositions (localStorage)
- Responsive layout for desktop, tablet, and mobile

## Tech Stack

- Node.js
- Express
- Vanilla HTML/CSS/JavaScript
- Web Audio API

## Project Structure

```text
MusicalBells/
  public/
    index.html
    styles.css
    app.js
  server.js
  package.json
```

## Run Locally

```bash
npm install
npm start
```

Open:

```text
http://localhost:5050
```

## Keyboard Shortcuts

- Lower octave: `C D E F G A B` or `1 2 3 4 5 6 7`
- Higher octave: `Shift + (C..B)` or `Shift + (1..7)`

## Notes

- Audio playback requires user interaction first (browser policy).
- Saved compositions are stored in the browser (`localStorage`).
