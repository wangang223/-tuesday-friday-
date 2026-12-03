(function () {
  "use strict";

  const callbacks = {};
  const connection = {
    socket: null,
    role: null,
    intent: null,
    room: null,
    status: "idle",
    reconnectAttempts: 0,
    reconnectTimer: null,
  };
  let manualClose = false;

  function init(handlers) {
    Object.assign(callbacks, handlers || {});
    const roomFromUrl = normalizeCode(
      new URLSearchParams(window.location.search).get("room"),
    );
    if (roomFromUrl) {
      const input = document.getElementById("roomCodeInput");
      if (input) input.value = roomFromUrl;
      callbacks.onInviteCode?.(roomFromUrl);
    }
  }

  function createRoom(name) {
    leave(false);
    manualClose = false;
    connection.intent = { type: "create", name: cleanName(name) };
    connect();
  }

  function joinRoom(code, name) {
    const normalized = normalizeCode(code);
    if (!normalized) {
      callbacks.onError?.("请输入房间号。");
      return;
    }
    leave(false);
    manualClose = false;
    connection.intent = {
      type: "join",
      code: normalized,
      name: cleanName(name),
    };
    connect();
  }

  function connect() {
    if (!connection.intent) return;
    clearTimeout(connection.reconnectTimer);
    setStatus(connection.reconnectAttempts ? "reconnecting" : "connecting");

    let socket;
    try {
      socket = new WebSocket(webSocketUrl());
    } catch (error) {
      handleSocketFailure(error);
      return;
    }

    connection.socket = socket;
    let opened = false;

    socket.addEventListener("open", () => {
      opened = true;
      connection.reconnectAttempts = 0;
      setStatus("joining");
      send(connection.intent);
    });

    socket.addEventListener("message", (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch (error) {
        return;
      }
      handleMessage(message);
    });

    socket.addEventListener("error", () => {
      if (!opened) {
        callbacks.onError?.("无法连接联机服务器，请确认服务已启动。");
      }
    });

    socket.addEventListener("close", () => {
      if (connection.socket !== socket) return;
      connection.socket = null;

      if (manualClose) {
        setStatus("idle");
        return;
      }

      const canReconnect =
        connection.role === "guest" &&
        connection.intent?.type === "join" &&
        connection.reconnectAttempts < 4;
      if (canReconnect) {
        connection.reconnectAttempts += 1;
        setStatus("reconnecting");
        connection.reconnectTimer = window.setTimeout(
          connect,
          700 * connection.reconnectAttempts,
        );
        return;
      }

      setStatus("closed");
      callbacks.onClosed?.(
        connection.role === "host"
          ? "房间连接已断开。"
          : "与房间的连接已断开。",
      );
      resetRoom();
    });
  }

  function handleMessage(message) {
    if (!message || typeof message.type !== "string") return;

    switch (message.type) {
      case "room":
      case "room-update": {
        const previousIds = new Set(
          (connection.room?.members || []).map((member) => member.id),
        );
        const nextRoom = normalizeRoom(message.room);
        connection.room = nextRoom;
        connection.role =
          nextRoom.selfId === nextRoom.hostId ? "host" : "guest";
        setStatus("ready");
        callbacks.onRoom?.(roomState());
        if (message.type === "room-update" && previousIds.size) {
          const nextIds = new Set(nextRoom.members.map((member) => member.id));
          for (const member of nextRoom.members) {
            if (!previousIds.has(member.id) && member.id !== nextRoom.selfId) {
              callbacks.onMemberJoined?.(member, roomState());
            }
          }
          for (const id of previousIds) {
            if (!nextIds.has(id)) callbacks.onMemberLeft?.(id, roomState());
          }
        }
        break;
      }
      case "peer-input":
        if (connection.role === "host") {
          callbacks.onInput?.(
            Number(message.memberId),
            message.input || emptyInput(),
          );
        }
        break;
      case "peer-command":
        if (connection.role === "host") {
          callbacks.onCommand?.(Number(message.memberId), message.command);
        }
        break;
      case "snapshot":
        if (connection.role === "guest") {
          callbacks.onSnapshot?.(message.snapshot || null);
        }
        break;
      case "room-closed":
        callbacks.onClosed?.("房主已经离开，房间已关闭。");
        resetRoom();
        setStatus("closed");
        break;
      case "error":
        callbacks.onError?.(String(message.message || "联机发生错误。"));
        if (message.fatal) leave(false);
        break;
      default:
        break;
    }
  }

  function sendInput(input) {
    if (connection.role !== "guest" || !isOpen()) return false;
    return send({
      type: "input",
      memberId: connection.room?.selfId,
      input,
    });
  }

  function sendSnapshot(snapshot) {
    if (connection.role !== "host" || !isOpen()) return false;
    return send({ type: "snapshot", snapshot });
  }

  function sendCommand(command) {
    if (connection.role !== "guest" || !isOpen()) return false;
    return send({ type: "command", command });
  }

  function setProfile(profile) {
    if (!connection.room || !isOpen()) return false;
    return send({
      type: "profile",
      name: cleanName(profile?.name),
      ready: Boolean(profile?.ready),
    });
  }

  function leave(notify) {
    manualClose = true;
    clearTimeout(connection.reconnectTimer);
    if (connection.socket && isOpen() && notify !== false) {
      send({ type: "leave" });
    }
    if (connection.socket) {
      try {
        connection.socket.close();
      } catch (error) {
        // The close event can race a server-side disconnect.
      }
    }
    connection.socket = null;
    connection.intent = null;
    connection.reconnectAttempts = 0;
    resetRoom();
    setStatus("idle");
  }

  function send(message) {
    if (!isOpen()) return false;
    try {
      connection.socket.send(JSON.stringify(message));
      return true;
    } catch (error) {
      return false;
    }
  }

  function isOpen() {
    return connection.socket?.readyState === WebSocket.OPEN;
  }

  function setStatus(status) {
    connection.status = status;
    callbacks.onStatus?.(status, roomState());
  }

  function roomState() {
    const room = connection.room;
    const selfMember =
      room?.members?.find((member) => member.id === room.selfId) || null;
    return {
      code: room?.code || "",
      hostId: room?.hostId ?? null,
      selfId: room?.selfId ?? null,
      role: connection.role,
      self: selfMember,
      members: room?.members || [],
      memberCount: room?.members?.length || 0,
      maxMembers: room?.maxMembers || 8,
      teamSize: room?.teamSize || 4,
      peerConnected: (room?.members?.length || 0) > 1,
      status: connection.status,
      connected: Boolean(connection.socket && isOpen()),
    };
  }

  function resetRoom() {
    connection.role = null;
    connection.room = null;
  }

  function normalizeRoom(room) {
    if (!room || typeof room !== "object") return null;
    return {
      code: normalizeCode(room.code),
      hostId: Number(room.hostId),
      selfId: Number(room.selfId),
      maxMembers: Number(room.maxMembers) || 8,
      teamSize: Number(room.teamSize) || 4,
      members: Array.isArray(room.members)
        ? room.members
            .map((member) => ({
              id: Number(member.id),
              name: String(member.name || "游客"),
              team: member.team === "away" ? "away" : "home",
              slot: Math.max(0, Math.min(3, Number(member.slot) || 0)),
              ready: Boolean(member.ready),
              host: Boolean(member.host),
            }))
            .sort((a, b) => a.id - b.id)
        : [],
    };
  }

  function handleSocketFailure(error) {
    setStatus("closed");
    callbacks.onError?.(error?.message || "无法启动联机连接。");
  }

  function webSocketUrl() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${protocol}//${window.location.host}/ws`;
  }

  function normalizeCode(value) {
    return String(value || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
  }

  function cleanName(value) {
    return String(value || "").trim().slice(0, 12);
  }

  function emptyInput() {
    return {
      moveX: 0,
      moveZ: 0,
      sprint: false,
      shootSeq: 0,
      passSeq: 0,
      shootPower: 0,
    };
  }

  window.FootballNetwork = {
    init,
    createRoom,
    joinRoom,
    leave: () => leave(true),
    setProfile,
    sendInput,
    sendSnapshot,
    sendCommand,
    isOnlineGuest: () => connection.role === "guest",
    isOnlineHost: () => connection.role === "host",
    getRoom: roomState,
  };
})();
