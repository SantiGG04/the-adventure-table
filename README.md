# The Adventure Table

A web app to create, run and play tabletop RPG adventures. You ask a question, it rolls on the right tables and gives you an idea. You decide what it means.

> **What does the messenger want?**
> Prophecy / Safety

It works offline, needs no installation and does not use AI when it runs. The interface is in Spanish.

## Why I made it

I play solo RPGs, and I also run games for my own groups. I had a collection of random tables that I liked, but using them was slow: roll the dice, find the table, read the result, and often jump to another table. That took the energy out of my sessions.

Asking an LLM for an adventure is faster, but it tends to give you the obvious answer. Random words push you somewhere you would not have gone on your own. They are not the story; they are a starting point for it.

I use it mostly for solo play. The next goal is to use it to prepare and improvise the games I run.

## What it does

- **Answers questions.** Write a question in plain Spanish. The app works out which table to use.
- **Learns from corrections.** It does not always pick the right table. If it is not sure, it shows the options and you choose. If it picks the wrong one, you select the right one from a list. It remembers both cases and uses them for similar questions.
- **Yes or no.** An oracle with seven levels of probability and answers such as "yes, but" and "no, but".
- **People, places and plot.** Words to interpret for characters, locations, objects and plot twists.
- **Exploration.** A hex map, weather, settlements and dungeons, with their floor plans drawn as you explore.
- **A record of the game.** It keeps the log, characters, places and open threads, and the connections between them.

Everything is saved in your browser. You can export a game to a file and import it on another computer.

## How to use it

1. Download or clone the repository.
2. Open `index.html` in Chrome, Edge or Firefox.
3. Click one of the example questions, or write your own.

## How it works

1. The interpreter reads the message and finds its intent. It checks your past corrections first, comparing the words of the new question with the ones you corrected. This is text comparison, not a language model.
2. The engine runs a procedure: which tables to roll, in what order, and what to do with each result.
3. The result goes into the log, and the app offers to save anything worth keeping.

The rules and tables are not part of the engine. They live in **packages** that can be replaced or edited from the app. The format is described in [docs/formato-paquetes.md](docs/formato-paquetes.md) (in Spanish).

| Folder | Content |
|---|---|
| `js/` | Engine, interpreter and interface |
| `paquetes/` | Rules and tables |
| `docs/` | Package format |

It is plain JavaScript, with no frameworks, no dependencies and no build step.

## How it was made

I built it with [Claude Code](https://claude.com/claude-code). Claude wrote the code. I defined what the app had to do, set the requirements, played with every version and reported what did not work.

Some decisions I made:

- **No AI and no internet when it runs.** The app has to work anywhere, and the interpretation is the fun part.
- **Replaceable content.** I asked for this on the first day, so no rule or table would be locked into the engine.
- **Words instead of finished answers.** Tables with very specific results get repetitive quickly.
- **No endless dungeons.** Some results had no size limit. I asked to remove them and to look for any other way a dungeon could end up without one. There were five. That search also found a bug: two dungeons in the same game shared the same limit.

## Tests

Open `tests.html` in the browser to run more than 950 automated checks of the engine and the packages. They do not cover the interface, which I test by playing.

## Limitations

- The interface, the tables and the code (names and comments) are in Spanish.
- `js/app.js` has more than 8,000 lines and should be split into modules.
- The interpreter compares words, not meaning, so a new way of asking the same thing may need another correction.
- Games are stored in one browser. Export them if you want a backup.

## What comes next

**An English version.** The tables and most of the question patterns already live in the packages, so English can be added as a second set of packages. The interface text still has to be moved out of the code.

**Optional interpretation.** A button that sends a result to a local language model and suggests how to interpret it, using the characters, places and events of the game. The app will still work without it.

## License

Copyright © 2026 Santiago Gandolfo. You can read this code and use the app for yourself. Commercial use is not allowed without my permission.
