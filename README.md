# Semaphore and Critical Section Simulator

**OS Visual Lab, Group G5 (Nexora)**

* Live demo: `https://semaphore-simulator-silk.vercel.app`
* Repository: `https://manangupta-12.github.io/semaphore-simulator/`

## Overview

A discrete-tick simulator showing how semaphores protect a shared counter, and how updates are lost without them.

## Features

* Remainder, Entry, Critical Section and Exit pipeline with a FIFO wait queue
* Synchronized (S = 1, 2, 3) and Unsynchronized modes
* Non-atomic read, modify, write with lost-update and violation detection
* 2 to 6 processes, Play, Pause, Step, Reset and 0.5x to 3.0x speed
* Viva presets, pseudocode trace, event log and results comparison

## Tech stack

HTML5, CSS3 and vanilla JavaScript. No dependencies or build step.

## Verified test cases (P1–P3 request together)

|Case|Actual / Expected|Lost|Violations|
|-|-|-|-|
|Synchronized, S = 1|3 / 3|0|0|
|Unsynchronized|1 / 3|2|2|
|Synchronized, S = 2|2 / 3|1|0|
|Synchronized, S = 3|1 / 3|2|0|

A violation is counted for each process that enters beyond the allowed limit. With S > 1, lost updates are expected: a counting semaphore does not give mutual exclusion.

## Run locally

Open `index.html`, or run `python -m http.server 8000` and visit `http://localhost:8000`.

## Deploy

**Vercel:** push to GitHub, import the repository at vercel.com/new, choose Framework Preset **Other**, leave the build command empty and deploy.

**GitHub Pages:** Settings, Pages, Deploy from a branch, `main`, `/ (root)`, Save.

## Team G5 (Nexora)

|Name|Roll number|Contribution|
|-|-|-|
|*MANAN GUPTA*|0827CI241066|Simulation engine|
|*GARVIT KALA*|0827CI241040|UI and styling|
|*SHAIFALI CHAVAN*|0827CI241031|Testing|
|*NIHARIKA TIWARI*|0827CI241081|Documentation|



