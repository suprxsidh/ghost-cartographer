
var SHARD_TEXTS = {
  town_square: { text: "The central fountain dried up before the evacuation.", alignment: "realityAligned", linkedRooms: ["church", "tavern"] },
  blacksmith: { text: "The forge fires were extinguished in 1888.", alignment: "realityAligned", linkedRooms: ["town_square", "old_mill"] },
  church: { text: "The bell tower collapsed inward, not outward.", alignment: "simulationAligned", linkedRooms: ["graveyard", "apothecary"] },
  tavern: { text: "The cellar was bricked up from the inside.", alignment: "simulationAligned", linkedRooms: ["town_square", "town_hall"] },
  apothecary: { text: "The ledger shows no medicine was sold after winter.", alignment: "realityAligned", linkedRooms: ["church", "clinic"] },
  graveyard: { text: "The headstones bear no names.", alignment: "simulationAligned", linkedRooms: ["church", "quarantine_zone"] },
  town_hall: { text: "The town records were burned, not lost.", alignment: "simulationAligned", linkedRooms: ["town_square", "data_archive"] },
  old_mill: { text: "The mill wheel turns without water.", alignment: "realityAligned", linkedRooms: ["blacksmith", "power_relay"] },
  clinic: { text: "The patient logs end on the same date.", alignment: "realityAligned", linkedRooms: ["town_square", "server_gateway"] },
  quarantine_zone: { text: "The airlock seals are intact, but the chamber beyond is empty.", alignment: "simulationAligned", linkedRooms: ["data_archive", "server_gateway"] },
  data_archive: { text: "The server banks hum with a frequency no human set.", alignment: "realityAligned", linkedRooms: ["quarantine_zone", "power_relay"] },
  power_relay: { text: "The conduits pulse with residual current, direction unknown.", alignment: "simulationAligned", linkedRooms: ["maintenance_shaft", "data_archive"] },
  server_gateway: { text: "The terminal displays a login prompt from a user who never existed.", alignment: "realityAligned", linkedRooms: ["power_relay", "quarantine_zone"] },
  maintenance_shaft: { text: "The crawlspace walls are lined with warnings in an unrecognized script.", alignment: "simulationAligned", linkedRooms: ["server_gateway", "power_relay"] },
  origin_core: { text: "The terminal screen flickers with a single question: what do you believe?", alignment: "realityAligned", linkedRooms: [] }
};

var INITIAL_ANCHORS = [
  { id: 'anchor_sun', text: 'The sun rises in the east.' },
  { id: 'anchor_water', text: 'Water freezes at 0 degrees Celsius.' },
  { id: 'anchor_cause', text: 'Every effect has a cause.' },
  { id: 'anchor_identity', text: 'A thing cannot be itself and something else at the same time.' }
];

const GhostState = (function () {
  let _state = null;
  let _subscribers = [];

  function loadInitialState() {
    return {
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
          connections: ['blacksmith', 'church', 'tavern', 'town_hall', 'clinic'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 1,
          hidden: false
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
          connections: ['town_square', 'old_mill'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 1,
          hidden: false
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
          connections: ['town_square', 'apothecary', 'graveyard'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 1,
          hidden: false
        },
        tavern: {
          id: 'tavern',
          name: 'Tavern',
          description: 'The wooden floorboards are sticky with spilled ale and something darker. A single lantern flickers on the bar, casting dancing shadows across empty tables.',
          originalDescription: 'The wooden floorboards are sticky with spilled ale and something darker. A single lantern flickers on the bar, casting dancing shadows across empty tables.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Last Call',
          x: 150,
          y: 150,
          connections: ['town_square'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 1,
          hidden: false
        },
        apothecary: {
          id: 'apothecary',
          name: 'Apothecary',
          description: 'Rows of amber bottles line the shelves, their labels faded and illegible. A mortar and pestle sit on the counter, a fine dust still clinging to the bowl.',
          originalDescription: 'Rows of amber bottles line the shelves, their labels faded and illegible. A mortar and pestle sit on the counter, a fine dust still clinging to the bowl.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Bitter Cure',
          x: 450,
          y: 450,
          connections: ['church'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 1,
          hidden: false
        },
        graveyard: {
          id: 'graveyard',
          name: 'Graveyard',
          description: 'Weathered headstones lean at impossible angles, their inscriptions long since worn smooth by wind and rain. A withered tree spreads skeletal branches over the burial ground.',
          originalDescription: 'Weathered headstones lean at impossible angles, their inscriptions long since worn smooth by wind and rain. A withered tree spreads skeletal branches over the burial ground.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Unquiet Earth',
          x: 550,
          y: 250,
          connections: ['church', 'server_gateway'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 2,
          hidden: true
        },
        town_hall: {
          id: 'town_hall',
          name: 'Town Hall',
          description: 'The grand wooden doors hang open, revealing a cavernous hall filled with overturned chairs and scattered papers. A portrait on the wall has been torn in half.',
          originalDescription: 'The grand wooden doors hang open, revealing a cavernous hall filled with overturned chairs and scattered papers. A portrait on the wall has been torn in half.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Vacant Seat',
          x: 300,
          y: 50,
          connections: ['town_square', 'quarantine_zone'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 2,
          hidden: true
        },
        old_mill: {
          id: 'old_mill',
          name: 'Old Mill',
          description: 'The great waterwheel creaks in the breeze, its paddles splintered and dry. Inside, the grinding stones sit motionless, a fine layer of dust covering everything.',
          originalDescription: 'The great waterwheel creaks in the breeze, its paddles splintered and dry. Inside, the grinding stones sit motionless, a fine layer of dust covering everything.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Hungry Stones',
          x: 50,
          y: 450,
          connections: ['blacksmith', 'power_relay', 'maintenance_shaft'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 2,
          hidden: true
        },
        clinic: {
          id: 'clinic',
          name: 'Clinic',
          description: 'Surgical instruments rust on steel trays. A row of iron beds stands empty, their sheets stained and stiff. The air smells of ether and decay.',
          originalDescription: 'Surgical instruments rust on steel trays. A row of iron beds stands empty, their sheets stained and stiff. The air smells of ether and decay.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Fever Ward',
          x: 450,
          y: 500,
          connections: ['town_square', 'data_archive'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 2,
          hidden: true
        },
        quarantine_zone: {
          id: 'quarantine_zone',
          name: 'Quarantine Zone',
          description: 'Hazmat suits hang on pegs like hollow men. The decontamination chamber cycles silently, its lights flashing a warning no one reads.',
          originalDescription: 'Hazmat suits hang on pegs like hollow men. The decontamination chamber cycles silently, its lights flashing a warning no one reads.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Sterile Threshold',
          x: 200,
          y: 50,
          connections: ['town_hall', 'data_archive'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 3,
          hidden: true
        },
        data_archive: {
          id: 'data_archive',
          name: 'Data Archive',
          description: 'Server racks line the walls, their indicator lights blinking in irregular patterns. A single terminal glows with text that seems to rewrite itself when not directly watched.',
          originalDescription: 'Server racks line the walls, their indicator lights blinking in irregular patterns. A single terminal glows with text that seems to rewrite itself when not directly watched.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Recursive Vault',
          x: 550,
          y: 500,
          connections: ['clinic', 'quarantine_zone', 'server_gateway', 'origin_core'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 3,
          hidden: true
        },
        power_relay: {
          id: 'power_relay',
          name: 'Power Relay',
          description: 'Cables as thick as arms snake across the floor, converging on a central junction box. The hum is deafening, yet nothing seems to be powered.',
          originalDescription: 'Cables as thick as arms snake across the floor, converging on a central junction box. The hum is deafening, yet nothing seems to be powered.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Dead Current',
          x: 50,
          y: 500,
          connections: ['old_mill', 'maintenance_shaft', 'data_archive'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 3,
          hidden: true
        },
        server_gateway: {
          id: 'server_gateway',
          name: 'Server Gateway',
          description: 'A massive steel door stands ajar, revealing a corridor of blinking server racks. The air is cold and dry, carrying the faint smell of ozone and burned silicon.',
          originalDescription: 'A massive steel door stands ajar, revealing a corridor of blinking server racks. The air is cold and dry, carrying the faint smell of ozone and burned silicon.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Data Threshold',
          x: 550,
          y: 50,
          connections: ['graveyard', 'power_relay', 'quarantine_zone', 'origin_core'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 3,
          hidden: true
        },
        maintenance_shaft: {
          id: 'maintenance_shaft',
          name: 'Maintenance Shaft',
          description: 'A narrow vertical tunnel lined with rusted ladders. Far below, an emergency light pulses red, casting long shadows that seem to move independently.',
          originalDescription: 'A narrow vertical tunnel lined with rusted ladders. Far below, an emergency light pulses red, casting long shadows that seem to move independently.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Deep Passage',
          x: 200,
          y: 550,
          connections: ['old_mill', 'power_relay'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 3,
          hidden: true
        },
        origin_core: {
          id: 'origin_core',
          name: 'The Origin',
          description: 'A vast circular chamber pulsing with a soft, rhythmic light. At its center, a single terminal glows — the source of all memories, all contradictions.',
          originalDescription: 'A vast circular chamber pulsing with a soft, rhythmic light. At its center, a single terminal glows — the source of all memories, all contradictions.',
          firstDescription: null,
          alternateDescription: null,
          ghostVersions: null,
          trueName: 'The Origin Core',
          x: 380,
          y: 280,
          connections: ['server_gateway', 'data_archive'],
          status: 'fog',
          instability: 0,
          version: 'A',
          shardExhausted: false,
          layer: 4,
          hidden: true
        }
      },
      player: {
        currentRoom: 'town_square',
        shards: 0,
        coherence: 100,
        maxCoherence: 100,
        coherenceCeiling: 100,
        shardInventory: [],
        probeTokens: 0
      },
      ghostSpaces: [],
      anomalyQueue: [],
      layer: 1,
      endingState: null,
      unclearCount: 0,
      narrativeLog: ['The wind carries the smell of dust and iron. You are alone.'],
      instabilityCounter: 0,
      anchors: INITIAL_ANCHORS.slice(),
      resolvedRooms: [],
      alignmentTracking: {
        realityScore: 0,
        simulationScore: 0
      }
    };
  }

  function getState() {
    return _state;
  }

  function setState(newState) {
    _state = JSON.parse(JSON.stringify(newState));
    _subscribers.forEach(fn => fn(_state));
  }

  function subscribe(fn) {
    _subscribers.push(fn);
    return function unsubscribe() {
      _subscribers = _subscribers.filter(s => s !== fn);
    };
  }

  function getRoom(id) {
    return _state && _state.rooms[id] ? { ..._state.rooms[id] } : null;
  }

  function getCurrentRoom() {
    if (!_state || !_state.player.currentRoom) return null;
    return getRoom(_state.player.currentRoom);
  }

  function addNarrative(text) {
    if (!_state) return;
    const next = { ..._state, narrativeLog: [..._state.narrativeLog, text] };
    setState(next);
  }

  function updateRoom(roomId, changes) {
    if (!_state || !_state.rooms[roomId]) return;
    const next = JSON.parse(JSON.stringify(_state));
    Object.assign(next.rooms[roomId], changes);
    setState(next);
  }

  function addGhostSpace(roomId) {
    if (!_state) return;
    const next = JSON.parse(JSON.stringify(_state));
    if (!next.ghostSpaces.includes(roomId)) {
      next.ghostSpaces.push(roomId);
    }
    setState(next);
  }

  if (!_state) {
    _state = loadInitialState();
  }

  return {
    loadInitialState,
    getState,
    setState,
    subscribe,
    getRoom,
    getCurrentRoom,
    addNarrative,
    updateRoom,
    addGhostSpace
  };
})();
