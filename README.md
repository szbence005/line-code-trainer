# Line Code Trainer

Three modes: draw the signal (click or drag), read the bits, or name the code.

## Structure
- `public/index.html`, `public/css/style.css`: page and design
- `public/js/codes.js`: encoders and descriptions
- `public/js/board.js`: clickable signal grid
- `public/js/app.js`: task logic
- `test/`: encoder tests (`npm test`)

## Run locally
`npm start` (ES modules need a web server; opening the file directly does not work).

## Deploy on Render
Push this folder to GitHub, then in Render choose New > Blueprint and select the repo.
Or choose New > Static Site with publish directory `public`.
