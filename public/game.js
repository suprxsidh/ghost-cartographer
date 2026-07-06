var ENDING_MESSAGES = {
  fullTruth: 'SYSTEM HALTED. The paradox is resolved. You have aligned your mind with the bedrock of this reality. You may rest.',
  fractured: 'SYSTEM CORRUPTED. Your intent contradicts your own actions. The memory matrix collapses. You are trapped in the contradiction.',
  consumed: 'COHERENCE LOST. Your identity has dissolved into the noise.'
};

const Game = (function () {
  let _locked = false;
  let _booted = false;
  let _lastGhostRoomId = null;
  let _memoryBurnPingRoom = null;

  const els = {};

  function init() {
    els.main = document.getElementById('main');
    els.roomName = document.getElementById('room-name');
    els.roomDesc = document.getElementById('room-description');
    els.logEntries = document.getElementById('log-entries');
    els.coherenceFill = document.getElementById('coherence-fill');
    els.coherenceText = document.getElementById('coherence-text');
    els.shardCount = document.getElementById('shard-count');
    els.map = document.getElementById('map');
    els.syncIndicator = document.getElementById('sync-indicator');
    els.syncMessage = document.getElementById('sync-message');
    els.ghostInterface = document.getElementById('ghost-interface');
    els.versionAText = document.getElementById('version-a-text');
    els.versionBText = document.getElementById('version-b-text');
    els.evidenceSelect = document.getElementById('evidence-select');
    els.btnAnchor = document.getElementById('btn-anchor');
    els.btnProbe = document.getElementById('btn-probe');
    els.probeResult = document.getElementById('probe-result');
    els.layerDisplay = document.getElementById('layer-display');
    els.anomalyQueueCount = document.getElementById('anomaly-queue-count');
    els.btnMemoryBurn = document.getElementById('btn-memory-burn');
    els.terminalInterface = document.getElementById('terminal-interface');
    els.ghostControls = document.querySelector('.ghost-controls');
    els.intentInput = document.getElementById('intent-input');
    els.btnSubmitIntent = document.getElementById('btn-submit-intent');
    els.endingScreen = document.getElementById('ending-screen');
    els.endingText = document.getElementById('ending-text');
    els.btnHelp = document.getElementById('btn-help');
    els.tutorialModal = document.getElementById('tutorial-modal');
    els.btnCloseTutorial = document.getElementById('btn-close-tutorial');
    els.btnReset = document.getElementById('btn-reset');

    els.btnAnchor.addEventListener('click', anchorReality);
    els.btnProbe.addEventListener('click', probeMemory);
    els.btnMemoryBurn.addEventListener('click', triggerMemoryBurn);
    els.btnSubmitIntent.addEventListener('click', submitIntent);
    els.btnHelp.addEventListener('click', function () {
      els.tutorialModal.classList.remove('hidden');
    });
    els.btnCloseTutorial.addEventListener('click', function () {
      els.tutorialModal.classList.add('hidden');
    });
    els.btnReset.addEventListener('click', function () {
      if (!confirm('WARNING: This will permanently delete your current simulation state. Proceed?')) return;
      fetch('/api/reset', { method: 'POST' }).then(function () {
        window.location.reload();
      });
    });

    GhostState.subscribe(render);
  }

  function render() {
    const s = GhostState.getState();
    if (!s) return;

    if (s.player.coherence <= 0 && !s.endingState) {
      var consumed = JSON.parse(JSON.stringify(s));
      consumed.endingState = 'consumed';
      GhostState.setState(consumed);
      return;
    }

    if (s.endingState) {
      document.getElementById('header').style.display = 'none';
      els.main.style.display = 'none';
      els.endingScreen.classList.remove('hidden');
      els.endingText.textContent = ENDING_MESSAGES[s.endingState] || ENDING_MESSAGES.consumed;
      return;
    }

    document.getElementById('header').style.display = '';
    els.main.style.display = '';
    els.endingScreen.classList.add('hidden');

    const room = GhostState.getCurrentRoom();
    if (room) {
      if (room.status === 'anchored' && room.trueName) {
        els.roomName.textContent = room.trueName;
      } else {
        els.roomName.textContent = room.name;
      }
      els.roomDesc.textContent = room.description;
    }

    els.logEntries.innerHTML = s.narrativeLog.map(function (entry) {
      return '<div class="log-entry">' + escapeHtml(entry) + '</div>';
    }).join('');

    var pct = Math.max(0, Math.round(s.player.coherence));
    els.coherenceFill.style.width = pct + '%';
    els.coherenceText.textContent = pct + '%';

    els.shardCount.textContent = s.player.shards;

    if (room && room.status === 'ghost' && room.ghostVersions) {
      els.ghostInterface.classList.remove('hidden');
      if (room.id !== _lastGhostRoomId) {
        _lastGhostRoomId = room.id;
        els.probeResult.classList.add('hidden');
        els.probeResult.textContent = '';
      }
      els.versionAText.textContent = room.ghostVersions.A;
      els.versionBText.textContent = room.ghostVersions.B;
      populateEvidenceDropdown(s);
      els.btnProbe.disabled = (s.player.probeTokens <= 0);
      if (room.layer === 4) {
        els.ghostControls.classList.add('hidden');
        els.terminalInterface.classList.remove('hidden');
      } else {
        els.terminalInterface.classList.add('hidden');
        els.ghostControls.classList.remove('hidden');
      }
    } else {
      els.ghostInterface.classList.add('hidden');
      _lastGhostRoomId = null;
    }

    els.layerDisplay.textContent = s.layer || 1;
    els.anomalyQueueCount.textContent = (s.anomalyQueue && s.anomalyQueue.length) || 0;

    var mapState = JSON.parse(JSON.stringify(s));
    for (var mid in mapState.rooms) {
      if (mapState.rooms[mid].hidden) {
        delete mapState.rooms[mid];
      }
    }
    MapRenderer.renderMap(els.map, mapState, moveToRoom);

    if (s.anomalyQueue && s.anomalyQueue.length > 0) {
      s.anomalyQueue.forEach(function (item) {
        var g = els.map.querySelector('[data-room-id="' + item.roomId + '"]');
        if (g) {
          var circle = g.querySelector('circle');
          if (circle) circle.classList.add('queued-anomaly');
        }
      });
    }

    if (_memoryBurnPingRoom) {
      var mg = els.map.querySelector('[data-room-id="' + _memoryBurnPingRoom + '"]');
      if (mg) {
        var mCircle = mg.querySelector('circle');
        if (mCircle) mCircle.classList.add('memory-burn-ping');
      }
    }

    els.btnMemoryBurn.disabled = (s.player.probeTokens !== 0);
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  function showSyncMessage(msg) {
    els.syncMessage.textContent = msg;
    els.syncIndicator.classList.remove('hidden');
  }

  function hideSyncMessage() {
    els.syncIndicator.classList.add('hidden');
  }

  async function moveToRoom(targetId) {
    if (_locked) return;
    _memoryBurnPingRoom = null;

    var s = GhostState.getState();
    if (!s || targetId === s.player.currentRoom) return;

    _locked = true;

    var drain = targetId === 'origin_core' ? 0 : 0.5 + 1.0 * s.ghostSpaces.length;
    var updated = JSON.parse(JSON.stringify(s));
    updated.player.currentRoom = targetId;
    updated.player.coherence = Math.max(0, updated.player.coherence - drain);

    var targetRoom = updated.rooms[targetId];
    if (!targetRoom) {
      _locked = false;
      return;
    }

    if (targetId === 'origin_core' && targetRoom.status === 'fog') {
      targetRoom.status = 'ghost';
      targetRoom.ghostVersions = {
        A: 'I am a simulation. None of this is real.',
        B: 'The server is a lie. Varek\'s Hollow is real.',
        decayTicksRemaining: Infinity
      };
      updated.narrativeLog.push('You stand at the origin of all memory. The truth is split.');
    } else if (targetRoom.status === 'fog') {
      await fogPipeline(updated, targetRoom);
    } else if (targetRoom.status === 'visited') {
      await visitedPipeline(updated, targetRoom);
    } else if (targetRoom.status === 'ghost') {
      if (!targetRoom.ghostVersions) {
        targetRoom.ghostVersions = {
          A: targetRoom.originalDescription,
          B: targetRoom.alternateDescription || targetRoom.description,
          decayTicksRemaining: 0
        };
      }
      updated.narrativeLog.push(
        'The ' + targetRoom.name + ' hums with fractured memories. Its truths are split.'
      );
    }

    GhostState.setState(updated);
    render();

    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
    } catch (e) {
      console.warn('Failed to persist state:', e);
    }

    _locked = false;
  }

  async function fogPipeline(state, room) {
    showSyncMessage('Booting Memory Matrix...');

    var response = await callOllama([
      {
        role: 'system',
        content: 'You are the narrator of GHOST CARTOGRAPHER, a liminal ghost town escape room. Write in present tense, second person. Be atmospheric, eerie, and sparse. 2-3 sentences.'
      },
      {
        role: 'user',
        content: "Describe the player's first entry into the " + room.name + '.'
      }
    ]);

    room.description = response;
    room.originalDescription = response;
    room.firstDescription = response;
    room.status = 'visited';
    room.shardExhausted = true;
    state.player.shards += 1;
    var shardData = SHARD_TEXTS[room.id] || { text: 'A splinter of forgotten truth.', alignment: 'realityAligned', linkedRooms: [] };
    state.player.shardInventory.push({
      id: room.id,
      text: shardData.text,
      alignment: shardData.alignment,
      linkedRooms: shardData.linkedRooms || []
    });
    state.narrativeLog.push(response);

    hideSyncMessage();
  }

  async function visitedPipeline(state, room) {
    showSyncMessage('Extracting Memory...');

    var currentDescription = await callOllama([
      {
        role: 'system',
        content: "System Instruction: You are the fragmented memory of a dying AI describing " + room.name + ".\nInstruction: Provide a sensory description under 80 words. Your memory matrix is corrupt. You MUST aggressively alter at least one major physical detail, material, or historical fact from how this room usually looks. Do not self-correct or apologize. Output the sensory entry immediately."
      },
      {
        role: 'user',
        content: 'Describe the ' + room.name + '.'
      }
    ]);

    showSyncMessage('Checking for Paradoxes...');

    var verdictText = await callOllama([
      {
        role: 'system',
        content: 'You are the Tri-State Evaluator for GHOST CARTOGRAPHER. Compare the established memory of a room (Version A) with the current experience of the room (Version B).\n\nVersion A: "' + room.firstDescription + '"\nVersion B: "' + currentDescription + '"\n\nRespond with exactly one word: CONSISTENT, UNCERTAIN, or CONTRADICTION. Then on a new line, write a brief eerie narrative paragraph describing what the player feels.\n\nCONSISTENT means the new experience enriches the memory without contradiction — the room feels the same but deeper.\nUNCERTAIN means the new experience slightly diverges — the room feels off, but could still be the same space.\nCONTRADICTION means the two descriptions fundamentally cannot coexist — the room has fractured.'
      }
    ]);

    console.log("[EVALUATOR RAW OUTPUT]: ", verdictText);

    var lines = verdictText.trim().split('\n');
    var verdict = lines[0].trim().toUpperCase();
    var narrativeLine = lines.slice(1).join(' ').trim();

    if (verdict === 'CONSISTENT') {
      room.firstDescription = currentDescription;
      room.description = currentDescription;
      room.instability = 0;
      state.narrativeLog.push(currentDescription);
    } else if (verdict === 'UNCERTAIN') {
      room.instability += 1;
      room.description = currentDescription;
      state.narrativeLog.push(currentDescription);

      if (room.instability >= 2) {
        var maxGhosts = state.layer === 1 ? 3 : (state.layer === 2 ? 4 : 5);
        if (state.ghostSpaces.length < maxGhosts) {
          room.status = 'ghost';
          room.alternateDescription = currentDescription;
          room.ghostVersions = {
            A: room.originalDescription,
            B: currentDescription,
            decayTicksRemaining: 0
          };
          if (!state.ghostSpaces.includes(room.id)) {
            state.ghostSpaces.push(room.id);
          }
          console.log(
            'GHOST ROOM: ' + room.name +
            ' -- A: "' + room.originalDescription + '"' +
            ' -- B: "' + room.alternateDescription + '"'
          );
          state.narrativeLog.push(
            'The ' + room.name + ' fractures into divergent memories.'
          );
        } else {
          room.instability = 0;
          if (!state.anomalyQueue) state.anomalyQueue = [];
          state.anomalyQueue.push({ roomId: room.id, versionB: currentDescription });
          state.narrativeLog.push(
            'Structural limit reached. Anomaly queued at ' + room.name + '.'
          );
        }
      }
    } else {
      var maxGhosts = state.layer === 1 ? 3 : (state.layer === 2 ? 4 : 5);
      if (state.ghostSpaces.length < maxGhosts) {
        room.status = 'ghost';
        room.alternateDescription = currentDescription;
        room.description = currentDescription;
        room.ghostVersions = {
          A: room.originalDescription,
          B: currentDescription,
          decayTicksRemaining: 0
        };
        if (!state.ghostSpaces.includes(room.id)) {
          state.ghostSpaces.push(room.id);
        }
        console.log(
          'GHOST ROOM: ' + room.name +
          ' -- A: "' + room.originalDescription + '"' +
          ' -- B: "' + room.alternateDescription + '"'
        );
        state.narrativeLog.push(
          'The ' + room.name + ' cannot hold together. ' + (narrativeLine || 'It splits into two conflicting truths.')
        );
      } else {
        if (!state.anomalyQueue) state.anomalyQueue = [];
        state.anomalyQueue.push({ roomId: room.id, versionB: currentDescription });
        state.narrativeLog.push(
          'Structural limit reached. Anomaly queued at ' + room.name + '.'
        );
      }
    }

    hideSyncMessage();
  }

  async function callOllama(messages, temperature) {
    try {
      var body = { messages: messages };
      if (temperature !== undefined) {
        body.temperature = temperature;
      }
      var res = await fetch('/api/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) return "SYSTEM ERROR: LLM Proxy failed to respond. Check backend.";
      var data = await res.json();
      return data.response || "SYSTEM ERROR: LLM Proxy failed to respond. Check backend.";
    } catch (e) {
      console.warn('Ollama call failed:', e);
      return "SYSTEM ERROR: LLM Proxy failed to respond. Check backend.";
    }
  }

  function boot() {
    fetch('/api/state')
      .then(function (r) { return r.json(); })
      .then(function (serverState) {
        if (!serverState || !serverState.rooms) {
          serverState = GhostState.loadInitialState();
          fetch('/api/state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(serverState)
          }).catch(function (e) { console.warn('Failed to re-seed state:', e); });
        }
        GhostState.setState(serverState);
        var s = GhostState.getState();
        var startRoom = s.rooms[s.player.currentRoom];
        if (startRoom && startRoom.status === 'fog') {
          return autoVisitStart(serverState, startRoom);
        }
        render();
      })
      .then(function () {
        var s = GhostState.getState();
        if (s && s.resolvedRooms.length === 0 && s.player.coherence === 100) {
          els.tutorialModal.classList.remove('hidden');
        }
      })
      .catch(function () {
        render();
      });
  }

  async function autoVisitStart(state, room) {
    _locked = true;
    _booted = false;
    showSyncMessage('Booting Memory Matrix...');

    var response = await callOllama([
      {
        role: 'system',
        content: 'You are the narrator of GHOST CARTOGRAPHER, a liminal ghost town escape room. Write in present tense, second person. Be atmospheric, eerie, and sparse. 2-3 sentences.'
      },
      {
        role: 'user',
        content: "Describe the player's first entry into the " + room.name + '.'
      }
    ]);

    room.description = response;
    room.originalDescription = response;
    room.firstDescription = response;
    room.status = 'visited';
    room.shardExhausted = true;
    state.player.shards += 1;
    var shardData = SHARD_TEXTS[room.id] || { text: 'A splinter of forgotten truth.', alignment: 'realityAligned', linkedRooms: [] };
    state.player.shardInventory.push({
      id: room.id,
      text: shardData.text,
      alignment: shardData.alignment,
      linkedRooms: shardData.linkedRooms || []
    });
    state.narrativeLog.push(response);

    GhostState.setState(state);

    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      });
    } catch (e) {
      console.warn('Failed to persist initial state:', e);
    }

    hideSyncMessage();
    _locked = false;
    _booted = true;
    render();
  }

  function populateEvidenceDropdown(s) {
    els.evidenceSelect.innerHTML = '';

    var anchorsGroup = document.createElement('optgroup');
    anchorsGroup.label = 'Anchors';
    s.anchors.forEach(function (a) {
      var opt = document.createElement('option');
      opt.value = 'anchor:' + a.id;
      opt.textContent = a.text;
      anchorsGroup.appendChild(opt);
    });
    els.evidenceSelect.appendChild(anchorsGroup);

    if (s.player.shardInventory.length > 0) {
      var shardsGroup = document.createElement('optgroup');
      shardsGroup.label = 'Shards';
      s.player.shardInventory.forEach(function (sh) {
        var opt = document.createElement('option');
        opt.value = 'shard:' + sh.id;
        var label = sh.text;
        if (label.length > 60) label = label.substring(0, 60) + '...';
        opt.textContent = label;
        shardsGroup.appendChild(opt);
      });
      els.evidenceSelect.appendChild(shardsGroup);
    }
  }

  async function anchorReality() {
    if (_locked) return;
    _memoryBurnPingRoom = null;
    _locked = true;
    showSyncMessage('Verifying Dimensional Alignment...');
    els.ghostInterface.classList.add('hidden');

    var s = GhostState.getState();
    var room = s.rooms[s.player.currentRoom];
    if (!room || room.status !== 'ghost' || !room.ghostVersions) {
      _locked = false;
      hideSyncMessage();
      return;
    }

    var selectedVersion = document.querySelector('input[name="ver"]:checked');
    var selectedEvidence = els.evidenceSelect.value;
    if (!selectedVersion || !selectedEvidence) {
      _locked = false;
      hideSyncMessage();
      return;
    }

    var versionLabel = selectedVersion.value;
    var versionText = versionLabel === 'A' ? room.ghostVersions.A : room.ghostVersions.B;
    var parts = selectedEvidence.split(':');
    var evidenceType = parts[0];
    var evidenceId = parts.slice(1).join(':');

    var evidenceText = '';
    if (evidenceType === 'anchor') {
      var anchor = s.anchors.find(function (a) { return a.id === evidenceId; });
      evidenceText = anchor ? anchor.text : '';
    } else if (evidenceType === 'shard') {
      var shard = s.player.shardInventory.find(function (sh) { return sh.id === evidenceId; });
      evidenceText = shard ? shard.text : '';
    }

    var prompt =
      'System Instruction: You are a strict logic compiler. The user asserts that the provided Evidence supports the selected Version of reality and invalidates the opposing version.\n' +
      'Version A: "' + room.ghostVersions.A + '"\n' +
      'Version B: "' + room.ghostVersions.B + '"\n' +
      'Selected Version: ' + versionLabel + '\n' +
      'Evidence: "' + evidenceText + '"\n' +
      'If the Evidence logically aligns with the Selected Version or explicitly contradicts the unselected version, output exactly: VALID. If it does not, output exactly: INVALID.';

    var result = await callOllama([{ role: 'user', content: prompt }], 0.0);
    var verdict = result ? result.trim().toUpperCase() : 'INVALID';

    var updated = JSON.parse(JSON.stringify(GhostState.getState()));
    var updatedRoom = updated.rooms[s.player.currentRoom];
    if (!updatedRoom) {
      _locked = false;
      hideSyncMessage();
      return;
    }

    if (verdict === 'VALID') {
      updatedRoom.status = 'anchored';
      updated.ghostSpaces = updated.ghostSpaces.filter(function (id) { return id !== updatedRoom.id; });
      updated.resolvedRooms.push(updatedRoom.id);
      updated.player.coherence = Math.min(updated.player.coherenceCeiling || updated.player.maxCoherence, updated.player.coherence + 10);
      updated.player.probeTokens += 1;

      if (updated.anomalyQueue && updated.anomalyQueue.length > 0) {
        var queued = updated.anomalyQueue.shift();
        var qRoom = updated.rooms[queued.roomId];
        if (qRoom) {
          qRoom.status = 'ghost';
          qRoom.ghostVersions = {
            A: qRoom.originalDescription,
            B: queued.versionB,
            decayTicksRemaining: 0
          };
          updated.ghostSpaces.push(queued.roomId);
          updated.narrativeLog.push(
            'Queued anomaly fractured at ' + qRoom.name + '.'
          );
        }
      }

      if (evidenceType === 'shard') {
        var usedShard = updated.player.shardInventory.find(function (sh) { return sh.id === evidenceId; });
        updated.player.shardInventory = updated.player.shardInventory.filter(function (sh) { return sh.id !== evidenceId; });
        if (usedShard && usedShard.alignment === 'simulationAligned') {
          updated.alignmentTracking.simulationScore = (updated.alignmentTracking.simulationScore || 0) + 1;
        } else {
          updated.alignmentTracking.realityScore = (updated.alignmentTracking.realityScore || 0) + 1;
        }
      }

      updated.narrativeLog.push(
        'The ' + updatedRoom.name + ' stabilizes. Its true name is ' + (updatedRoom.trueName || updatedRoom.name) + '.'
      );
    } else {
      var cascaded = false;

      if (updated.layer < 3) {
        updated.player.coherence = Math.max(0, updated.player.coherence - 20);
      }

      if (updatedRoom.ghostVersions) {
        updatedRoom.ghostVersions.decayTicksRemaining = 5;
      }

      if (evidenceType === 'shard') {
        updated.player.shardInventory = updated.player.shardInventory.filter(function (sh) { return sh.id !== evidenceId; });

        if (updated.layer === 3) {
          var burnedShardMeta = SHARD_TEXTS[evidenceId];
          if (burnedShardMeta && burnedShardMeta.linkedRooms && burnedShardMeta.linkedRooms.length > 0) {
            var targetId = null;
            for (var ci = 0; ci < burnedShardMeta.linkedRooms.length; ci++) {
              var candidate = burnedShardMeta.linkedRooms[ci];
              var cRoom = updated.rooms[candidate];
              if (cRoom && cRoom.status !== 'ghost' && cRoom.status !== 'anchored') {
                targetId = candidate;
                break;
              }
            }
            if (!targetId) {
              var firstLinked = updated.rooms[burnedShardMeta.linkedRooms[0]];
              if (firstLinked && firstLinked.connections) {
                var valid = firstLinked.connections.filter(function (c) {
                  var cr = updated.rooms[c];
                  return cr && cr.status !== 'ghost' && cr.status !== 'anchored';
                });
                if (valid.length > 0) {
                  targetId = valid[Math.floor(Math.random() * valid.length)];
                }
              }
            }
            if (targetId) {
              cascaded = true;
              showSyncMessage('Paradox Spreading...');

              var targetRoom = updated.rooms[targetId];
              var cascadePrompt = [
                {
                  role: 'system',
                  content: 'You are revisiting a space in a ghost town. Things may have shifted. Write in present tense, second person. Describe what the player notices this time. The description should feel like a return to a familiar but unstable place. 2-3 sentences.'
                },
                {
                  role: 'user',
                  content: 'The player returns to the ' + targetRoom.name + '. The current memory of the room is: "' + (targetRoom.firstDescription || targetRoom.originalDescription) + '"'
                }
              ];

              var cascadeDesc = await callOllama(cascadePrompt, 1.2);
              if (!cascadeDesc) cascadeDesc = targetRoom.originalDescription;

              var maxGhosts = updated.layer === 1 ? 3 : (updated.layer === 2 ? 4 : 5);
              targetRoom.alternateDescription = cascadeDesc;
              targetRoom.description = cascadeDesc;
              targetRoom.ghostVersions = {
                A: targetRoom.originalDescription,
                B: cascadeDesc,
                decayTicksRemaining: 0
              };
              if (updated.ghostSpaces.length < maxGhosts) {
                targetRoom.status = 'ghost';
                updated.ghostSpaces.push(targetId);
              } else {
                if (!updated.anomalyQueue) updated.anomalyQueue = [];
                updated.anomalyQueue.push({ roomId: targetId, versionB: cascadeDesc });
              }
              updated.narrativeLog.push('The paradox spreads to ' + targetRoom.name + '.');
            }
          }
        }
      }

      if (evidenceType === 'anchor' && updated.layer === 3) {
        updated.player.coherence = Math.max(0, updated.player.coherence - 20);
      }

      if (!cascaded) {
        updated.narrativeLog.push('Dimensional Rejection. Coherence Severely Damaged.');
      }
    }

    if (verdict === 'VALID') {
      checkLayerProgression(updated);
    }

    GhostState.setState(updated);

    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
    } catch (e) {
      console.warn('Failed to persist state:', e);
    }

    hideSyncMessage();
    _locked = false;
  }

  async function probeMemory() {
    if (_locked) return;
    _memoryBurnPingRoom = null;
    var s = GhostState.getState();
    if (s.player.probeTokens <= 0) return;

    _locked = true;
    showSyncMessage('Running Core Diagnostic...');

    var updated = JSON.parse(JSON.stringify(s));
    updated.player.probeTokens -= 1;
    GhostState.setState(updated);

    var room = updated.rooms[updated.player.currentRoom];
    if (!room || !room.ghostVersions) {
      _locked = false;
      hideSyncMessage();
      return;
    }

    var anchorTexts = updated.anchors.map(function (a) { return a.text; }).join('; ');
    var prompt =
      'System Instruction: You are a fragmented memory core running a diagnostic. You have two conflicting readouts: Version A: "' +
      room.ghostVersions.A + '" and Version B: "' + room.ghostVersions.B +
      '". Verified anchor facts: "' + anchorTexts +
      '". Output a single recovered memory fragment under 40 words. Cryptically suggest which version aligns with the anchors without stating the answer directly. Speak as broken, degraded memory.';

    var result = await callOllama([{ role: 'user', content: prompt }], 0.7);

    hideSyncMessage();
    _locked = false;

    var output = result || 'Signal lost. Memory fragment corrupted.';

    if (s.layer === 3) {
      var currentRoom = updated.rooms[updated.player.currentRoom];
      if (currentRoom && currentRoom.connections && currentRoom.connections.length > 0) {
        var rndIdx = Math.floor(Math.random() * currentRoom.connections.length);
        var connId = currentRoom.connections[rndIdx];
        var connRoom = updated.rooms[connId];
        if (connRoom) {
          output += ' // WARNING: Linked anomaly detected near ' + connRoom.name;
        }
      }
    }

    els.probeResult.textContent = output;
    els.probeResult.classList.remove('hidden');
    els.probeResult.className = 'probe-glitch-text';
  }

  function triggerMemoryBurn() {
    if (_locked) return;
    var s = GhostState.getState();
    if (s.player.probeTokens !== 0) return;
    _memoryBurnPingRoom = null;

    var updated = JSON.parse(JSON.stringify(s));
    var newCeiling = Math.max(10, (updated.player.coherenceCeiling || 100) - 20);
    updated.player.coherenceCeiling = newCeiling;
    if (updated.player.coherence > newCeiling) {
      updated.player.coherence = newCeiling;
    }
    updated.player.probeTokens += 1;

    var pingRoomId = null;
    for (var rid in updated.rooms) {
      if (updated.rooms[rid].shardExhausted === false) {
        pingRoomId = rid;
        break;
      }
    }
    if (pingRoomId) {
      updated.narrativeLog.push('Memory trace located.');
      _memoryBurnPingRoom = pingRoomId;
    } else {
      var lowestDecay = Infinity;
      for (var gi = 0; gi < updated.ghostSpaces.length; gi++) {
        var gRoom = updated.rooms[updated.ghostSpaces[gi]];
        if (gRoom && gRoom.ghostVersions && gRoom.ghostVersions.decayTicksRemaining !== undefined && gRoom.ghostVersions.decayTicksRemaining < lowestDecay) {
          lowestDecay = gRoom.ghostVersions.decayTicksRemaining;
          pingRoomId = gRoom.id;
        }
      }
      if (pingRoomId) {
        updated.narrativeLog.push('Critical fracture detected.');
        _memoryBurnPingRoom = pingRoomId;
      }
    }

    GhostState.setState(updated);
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    }).catch(function (e) { console.warn('Failed to persist:', e); });
  }

  function computeEndingType(verdict, state) {
    var sim = state.alignmentTracking.simulationScore || 0;
    var real = state.alignmentTracking.realityScore || 0;
    if (sim > real) return verdict === 'ACCEPT' ? 'fullTruth' : 'fractured';
    if (real > sim) return verdict === 'REJECT' ? 'fullTruth' : 'fractured';
    return 'fractured';
  }

  function triggerEnding(type) {
    var s = GhostState.getState();
    var updated = JSON.parse(JSON.stringify(s));
    updated.endingState = type;
    GhostState.setState(updated);
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    }).catch(function (e) { console.warn('Failed to persist ending:', e); });
  }

  async function submitIntent() {
    if (_locked) return;
    var input = els.intentInput.value.trim();
    if (!input) return;
    _locked = true;
    showSyncMessage('Analyzing existential intent...');

    var s = GhostState.getState();
    var prompt =
      'System Instruction: You are an intent classification engine. The user is responding to a prompt asking if they ACCEPT that their reality is a simulation, or REJECT it.\n' +
      'User Input: \'' + input + '\'\n' +
      'Rules:\n' +
      '- If the input indicates agreement, submission, or accepting the simulation, output exactly: ACCEPT\n' +
      '- If the input indicates defiance, denial, or fighting for reality, output exactly: REJECT\n' +
      '- If the input is gibberish, an unrelated question, or ambiguous, output exactly: UNCLEAR';

    var result = await callOllama([{ role: 'user', content: prompt }], 0.0);
    var verdict = result ? result.trim().toUpperCase() : 'UNCLEAR';
    var updated = JSON.parse(JSON.stringify(GhostState.getState()));

    if (verdict === 'UNCLEAR') {
      updated.unclearCount = (updated.unclearCount || 0) + 1;
      if (updated.unclearCount >= 3) {
        var sim = updated.alignmentTracking.simulationScore || 0;
        var real = updated.alignmentTracking.realityScore || 0;
        var forcedVerdict = sim >= real ? 'ACCEPT' : 'REJECT';
        updated.narrativeLog.push('Your hesitation is itself an answer. The simulation has decided.');
        var endingType = computeEndingType(forcedVerdict, updated);
        GhostState.setState(updated);
        hideSyncMessage();
        _locked = false;
        triggerEnding(endingType);
      } else {
        updated.narrativeLog.push('Input not recognized. State your intent clearly.');
        GhostState.setState(updated);
        hideSyncMessage();
        _locked = false;
      }
    } else {
      var endingType = computeEndingType(verdict, updated);
      updated.endingState = endingType;
      updated.narrativeLog.push('The Origin accepts your answer.');
      GhostState.setState(updated);
      try {
        await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated)
        });
      } catch (e) {
        console.warn('Failed to persist:', e);
      }
      hideSyncMessage();
      _locked = false;
      triggerEnding(endingType);
    }
    els.intentInput.value = '';
  }

  function checkLayerProgression(state) {
    if (state.resolvedRooms.length >= 4 && state.layer === 1) {
      state.layer = 2;
      for (var roomId in state.rooms) {
        if (state.rooms[roomId].layer === 2) {
          state.rooms[roomId].hidden = false;
        }
      }
      state.player.probeTokens += 2;
      state.narrativeLog.push(
        'Layer 1 stabilized. Deeper memory sectors unsealed.'
      );
    }
    if (state.resolvedRooms.length >= 9 && state.layer === 2) {
      state.layer = 3;
      for (var roomId in state.rooms) {
        if (state.rooms[roomId].layer === 3) {
          state.rooms[roomId].hidden = false;
        }
      }
      state.player.probeTokens += 3;
      state.narrativeLog.push(
        'Layer 2 stabilized. Warning: Entering Incident District. Memory webs detected.'
      );
    }
    if (state.resolvedRooms.length >= 14 && state.layer === 3) {
      state.layer = 4;
      for (var roomId in state.rooms) {
        if (state.rooms[roomId].layer === 4) {
          state.rooms[roomId].hidden = false;
        }
      }
      state.narrativeLog.push(
        'CRITICAL: All memory webs severed. The Core is exposed.'
      );
    }
  }

  return {
    init: init,
    render: render,
    moveToRoom: moveToRoom,
    boot: boot,
    anchorReality: anchorReality,
    probeMemory: probeMemory,
    triggerMemoryBurn: triggerMemoryBurn,
    submitIntent: submitIntent
  };
})();
