# The Legend of Jade

`index.html` is the finished card. It is built, so edit `src/` instead and rebuild.

## Setup, once

Needs macOS, for its Apple Chancery font. Put the song at `song.mp3`.

    npm install
    python3 -m venv .venv
    .venv/bin/pip install pillow

## Build

    npm run build

## Check

Needs Google Chrome and ffmpeg. Pictures go to the folder you name.

    node tools/check.mjs index.html /tmp/jade play
    node tools/check.mjs index.html /tmp/jade sizes
    node tools/check.mjs index.html /tmp/jade motion

Letters `a` to `h` photograph scenes.
