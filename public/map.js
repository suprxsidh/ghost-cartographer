const MapRenderer = (function () {
  const NS = 'http://www.w3.org/2000/svg';

  function renderMap(svgEl, state, onClickRoom) {
    if (!svgEl || !state) return;
    svgEl.innerHTML = '';

    const currentId = state.player.currentRoom;
    const currentRoom = state.rooms[currentId];
    if (!currentRoom) return;

    const drawn = new Set();

    for (const roomId in state.rooms) {
      const room = state.rooms[roomId];
      if (!room.connections) continue;

      for (const connId of room.connections) {
        const edgeKey = [roomId, connId].sort().join(':');
        if (drawn.has(edgeKey)) continue;
        drawn.add(edgeKey);

        const target = state.rooms[connId];
        if (!target) continue;

        const isGhost = room.status === 'ghost' || target.status === 'ghost';
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', room.x);
        line.setAttribute('y1', room.y);
        line.setAttribute('x2', target.x);
        line.setAttribute('y2', target.y);
        line.setAttribute('class', 'connection-line' + (isGhost ? ' ghost' : ''));
        svgEl.appendChild(line);
      }
    }

    for (const roomId in state.rooms) {
      const room = state.rooms[roomId];
      const g = document.createElementNS(NS, 'g');
      g.dataset.roomId = roomId;

      const isCurrent = roomId === currentId;
      const isConnected = currentRoom.connections && currentRoom.connections.includes(roomId);
      const isClickable = !isCurrent && isConnected;

      const circle = document.createElementNS(NS, 'circle');
      circle.setAttribute('cx', room.x);
      circle.setAttribute('cy', room.y);
      const r = isCurrent ? 32 : 26;
      circle.setAttribute('r', r);
      let cls = 'room-node ' + room.status;
      if (isCurrent) cls += ' current';
      if (isClickable) cls += ' clickable';
      if (room.instability > 0) cls += ' glitch-node';
      circle.setAttribute('class', cls);
      g.appendChild(circle);

      if (room.status !== 'fog') {
        const text = document.createElementNS(NS, 'text');
        text.setAttribute('x', room.x);
        text.setAttribute('y', room.y + 4);
        text.setAttribute('class', 'room-label');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.textContent = room.name;
        g.appendChild(text);
      }

      if (isClickable) {
        g.style.cursor = 'pointer';
        g.addEventListener('click', function (e) {
          e.stopPropagation();
          onClickRoom(roomId);
        });
        g.addEventListener('mouseenter', function () {
          circle.setAttribute('r', r + 4);
        });
        g.addEventListener('mouseleave', function () {
          circle.setAttribute('r', r);
        });
      }

      svgEl.appendChild(g);
    }
  }

  return { renderMap };
})();
