const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3030;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
const SAVE_FILE = path.join(DATA_DIR, 'save.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(SAVE_FILE)) {
  const defaultState = {
    rooms: {
      town_square: {
        id: 'town_square',
        name: 'Town Square',
        description: 'A dusty cobblestone square dominated by a silent stone fountain. Weathered wooden benches face a rusted clock tower whose hands are frozen at 3:14.',
        originalDescription: 'A dusty cobblestone square dominated by a silent stone fountain. Weathered wooden benches face a rusted clock tower whose hands are frozen at 3:14.',
        firstDescription: null,
        alternateDescription: null,
        ghostVersions: null,
        trueName: 'The Weary Crossroads',
        x: 300,
        y: 300,
        connections: ['blacksmith', 'church'],
        status: 'fog',
        instability: 0,
        version: 'A',
        shardExhausted: false
      },
      blacksmith: {
        id: 'blacksmith',
        name: 'Blacksmith',
        description: 'An anvil sits cold under a collapsed awning. Horseshoes rust on pegs. The forge has not been lit in decades, yet a faint warmth radiates from its ashes.',
        originalDescription: 'An anvil sits cold under a collapsed awning. Horseshoes rust on pegs. The forge has not been lit in decades, yet a faint warmth radiates from its ashes.',
        firstDescription: null,
        alternateDescription: null,
        ghostVersions: null,
        trueName: 'The Silent Forge',
        x: 150,
        y: 300,
        connections: ['town_square'],
        status: 'fog',
        instability: 0,
        version: 'A',
        shardExhausted: false
      },
      church: {
        id: 'church',
        name: 'Church',
        description: 'A whitewashed chapel with a splintered wooden door hanging ajar. Stained glass windows depict saints with their faces scratched out. The pews are draped in cobwebs.',
        originalDescription: 'A whitewashed chapel with a splintered wooden door hanging ajar. Stained glass windows depict saints with their faces scratched out. The pews are draped in cobwebs.',
        firstDescription: null,
        alternateDescription: null,
        ghostVersions: null,
        trueName: 'The Hollow Sanctuary',
        x: 450,
        y: 150,
        connections: ['town_square'],
        status: 'fog',
        instability: 0,
        version: 'A',
        shardExhausted: false
      }
    },
    player: { currentRoom: 'town_square', shards: 0, coherence: 100, maxCoherence: 100, shardInventory: [], probeTokens: 0 },
    ghostSpaces: [],
    narrativeLog: ['The wind carries the smell of dust and iron. You are alone.'],
    instabilityCounter: 0,
    anchors: [
      { id: 'anchor_sun', text: 'The sun rises in the east.' },
      { id: 'anchor_water', text: 'Water freezes at 0 degrees Celsius.' },
      { id: 'anchor_cause', text: 'Every effect has a cause.' },
      { id: 'anchor_identity', text: 'A thing cannot be itself and something else at the same time.' }
    ],
    resolvedRooms: [],
    alignmentTracking: { realityScore: 0 }
  };
  fs.writeFileSync(SAVE_FILE, JSON.stringify(defaultState, null, 2));
}

app.post('/api/describe', async (req, res) => {
  let { messages, prompt, model, temperature } = req.body;

  if (!messages && prompt) {
    messages = [{ role: 'user', content: prompt }];
  }

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Missing required field: messages (array)' });
  }

  var ollamaBody = {
    model: model || 'llama3.2',
    messages: messages,
    stream: false
  };
  if (temperature !== undefined) {
    ollamaBody.temperature = temperature;
  }

  try {
    const ollamaResponse = await fetch('http://localhost:11434/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ollamaBody)
    });

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text();
      return res.status(502).json({ error: 'Ollama request failed', detail: errorText });
    }

    const data = await ollamaResponse.json();
    res.json({ response: data.choices[0].message.content });
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach Ollama', detail: err.message });
  }
});

app.post('/api/reset', (req, res) => {
  try {
    fs.writeFileSync(SAVE_FILE, JSON.stringify({}));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset state', detail: err.message });
  }
});

app.get('/api/state', (req, res) => {
  try {
    const state = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf-8'));
    res.json(state);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read state', detail: err.message });
  }
});

app.post('/api/state', (req, res) => {
  try {
    fs.writeFileSync(SAVE_FILE, JSON.stringify(req.body, null, 2));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save state', detail: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`GHOST CARTOGRAPHER running at http://localhost:${PORT}`);
});
