# future_plans

Gaps and next features noticed while reading the code and playtesting (2026-07-06):

- **Offline fallback for Ollama** — endpoint (`localhost:11434`) and model (`llama3.2`) are hardcoded in `server.js`/`game.js`; without Ollama running the game shows sync errors and can't generate rooms. Add env config + canned-description fallback so it's playable standalone.
- **Brittle verdict parsing** — the Tri-State Evaluator expects the LLM to output exactly one word (`CONSISTENT|UNCERTAIN|CONTRADICTION`) on line one; a chatty model breaks it. Add regex extraction + one retry.
- **No audio** — ambient drone, glitch stings on contradictions, and a heartbeat as coherence drops would carry the horror tone cheaply.
- **Single save slot** — `data/save.json` is the only state; `POST /api/state` accepts any body unvalidated. Add save slots or at least schema validation so a bad client write can't corrupt the run.
- **Hardcoded port 3030** — respect `process.env.PORT`.
- **Layer 4 / endgame content is thin** — layer progression exists (`checkLayerProgression`) but the deepest layer mostly reuses the same verbs; a distinct final sequence would land the ending better.
- **No mobile/responsive layout** — fixed two-pane layout; the SVG map doesn't scale below ~1000px width.
- **Map legibility** — fog/ghost/visited node states are subtle (small color shifts); add a legend and stronger ghost-space visual (static/flicker).
- **No tests** — even a smoke test that boots the server and asserts `/api/state` returns seedable state would catch regressions.
