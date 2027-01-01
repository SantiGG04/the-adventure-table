# The Adventure Table

A web app to create, run and play tabletop RPG adventures. You ask a question, it rolls on the right tables and gives you an idea. You decide what it means.

**[Open the app](https://santigg04.github.io/the-adventure-table/)**

> **What does the messenger want?**
> Prophecy / Safety

It works offline, in English and Spanish, with no installation. AI suggestions are optional.

## Why I made it

I play solo RPGs and run games for my own groups. I had many random tables, but using them was slow: roll, find the table, read the result, jump to another one. That took the energy out of my sessions.

Asking an LLM for an adventure is faster, but it tends to give you the obvious answer. Random words push you somewhere you would not have gone on your own.

## What it does

- **Answers questions** written in plain English or Spanish. It works out which table to use, and learns when you correct it.
- **Yes or no**, with an oracle that has seven levels of probability.
- **Characters, places, objects and plot twists**, as words to interpret.
- **Exploration**: a hex map, weather, settlements and dungeons with floor plans.
- **A record of the game**: log, characters, places, open threads and what each result meant.
- **AI suggestions**, if you want them, from a model running on your own computer.

Everything is saved in your browser, and you can export your games to a file.

## How to use it

Download the repository, open `index.html` in Chrome, Edge or Firefox, and click one of the example questions.

**AI suggestions (optional).** Load a model in [LM Studio](https://lmstudio.ai), enable CORS and start the server. Then turn on **Interpret with AI** in the app's options. I test with Gemma 4 12B. Turn the server off when you finish: while it is on, other pages open in your browser could also send requests to it.

**Obsidian notes (optional).** With AI suggestions on, each game can connect a folder of notes in the options (Chrome or Edge on a computer). The app looks for the notes named in the roll by title, alias or heading, and for those that mention what you ask about. It sends the model only those excerpts. It never writes to the folder. Notes tagged `#secret` or `#secreto` are never sent, and you can exclude folders.

## How it works

1. The interpreter compares your question with its patterns and with your past corrections. This is text comparison, not a language model.
2. The engine rolls the tables and writes the result in the log.
3. If you ask for a suggestion, the app sends the model the question, the words, what already happened in the scene and the relevant notes. The model only proposes; you decide.

> **Why is the tavern full?**
> Deliver / Rumor
>
> *The tavern is crowded because the locals are gathered to hear a rumor about a lost shipment of grain. They are waiting for someone to deliver the final confirmation of the news.*

Rules and tables live in **packages** that can be replaced or edited from the app ([format](docs/pack-format.md)). It is plain JavaScript, with no frameworks, dependencies or build step.

## How it was made

I built it with [Claude Code](https://claude.com/claude-code). Claude wrote most of the code; I defined what the app had to do, played with every version and reported what did not work. I worked directly on the module that talks to the model, [js/interpretation.js](js/interpretation.js).

Some decisions I made:

- **Replaceable content**, so no rule or table is locked into the engine.
- **AI is optional and local.** It never decides a result.
- **Words are read together.** Interpreting each one separately kept giving the same ideas.
- **No endless dungeons.** I asked for every way a dungeon could end up without a size limit. There were five, and the search also found a bug.

## Tests

Open `tests.html` to run more than 1,100 checks of the engine and the packages. I test the interface by playing.

## Limitations

- Saved data and the package format keep their keys in Spanish, so that existing games and packages do not break.
- The English version is new and has been played less.
- `js/app.js` has more than 8,000 lines and should be split.
- Small models sometimes take a word too literally.

## License

Copyright © 2026 Santiago Gandolfo. You can read this code and use the app for yourself. Commercial use is not allowed without my permission.
