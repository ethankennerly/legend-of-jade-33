# The Legend of Jade

`index.html` is the finished card. It is built, so edit `src/` instead and rebuild.

## Setup, once

Needs macOS, for its Apple Chancery font. Put the song at `song.mp3`.

    npm install
    python3 -m venv .venv
    .venv/bin/pip install pillow

## Build

    npm run build

This writes `index.html`, which plays `song.mp3` from beside it, so publish both. It also writes `one-file.html`, which carries the song inside, for sending as a single file.

## Check

Needs Google Chrome and ffmpeg. Pictures go to the folder you name.

    node tools/check.mjs index.html /tmp/jade play
    node tools/check.mjs index.html /tmp/jade sizes
    node tools/check.mjs index.html /tmp/jade motion
    node tools/check.mjs index.html /tmp/jade clip
    node tools/check.mjs index.html /tmp/jade pop
    node tools/check.mjs index.html /tmp/jade cost

Letters `a` to `k` photograph scenes.

With an Android tablet connected by USB, this measures loading time and smoothness on it:

    node tools/tablet.mjs /tmp/jade
