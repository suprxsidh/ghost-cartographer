# GHOST CARTOGRAPHER

A browser-based exploration game about mapping a town that no longer agrees with itself.

You wander a decaying ghost town rendered as an SVG node map. Every room description is generated live by a local LLM (Ollama). When you revisit a room, a "Tri-State Evaluator" compares your first memory of it (Version A) against what you experience now (Version B) and rules CONSISTENT, UNCERTAIN, or CONTRADICTION. Contradicted rooms fracture into ghost space. You spend memory shards and anchor-truths ("Water freezes at 0 degrees Celsius") to pin reality back down, while every step drains your coherence. Coherence at zero means the town consumes you; other endings depend on the evaluator's verdicts and how deep you descend through the layers.

![Screenshot](screenshot.png)

## Mechanics at a glance

- **Coherence** — health/sanity meter, drained by movement and anomalies
- **Memory shards** — earned on first visits, spent as evidence to ANCHOR REALITY
- **Probe Memory / Memory Burn** — interrogate or sacrifice memories for probe tokens
- **Anomaly queue & instability** — contradictions pile up and destabilize connected rooms
- **Layers 1-4** — resolving rooms peels the town down toward its true names

## Requirements

- Node.js 18+
- [Ollama](https://ollama.com) running locally on port 11434 with the `llama3.2` model pulled (`ollama pull llama3.2`) — all room descriptions and verdicts are generated through it

## Install and run

```bash
npm install
npm start
```

Open http://localhost:3030.

## State

Game state persists server-side in `data/save.json` (gitignored; the server regenerates a fresh town if the file is missing). The WIPE MEMORY button in-game resets it.

## Stack

Express static server + JSON state API + Ollama proxy (`server.js`); vanilla JS frontend (`public/game.js`, `state.js`, `map.js`) with no build step.
