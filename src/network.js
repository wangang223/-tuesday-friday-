(function () {
  "use strict";

  const callbacks = {};
  const BROKER_URL = "wss://broker.emqx.io:8084/mqtt";
  const TOPIC_PREFIX = "tf/v1/tf2026";
  const MAX_MEMBERS = 8;
  const TEAM_SIZE = 4;
  const CHARACTER_NAMES = [
    "wpy",
    "ldl",
    "fxt",
    "fk",
    "wtr",
    "qty",
    "cyj",
    "wyz",
    "chr",
    "qym",
    "zhc",
    "lyc",
    "游客",
  ];

  const connection = {
    client: null,
    role: null,
    intent: null,
    room: null,
    status: "idle",
    selfId: null,
    clientId: "",
    base: "",
    hostMembers: new Map(),
    joinTimer: null,
    roomRefreshTimer: null,
    hostHeartbeatTimer: null,
    hostWatchdogTimer: null,
    hostLastSeenAt: 0,
    errorShown: false,
    manualClose: false,
  };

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
    const code = makeRoomCode();
    connection.manualClose = false;
    connection.intent = {
      type: "create",
      code,
      name: cleanName(name) || "游客",
    };
    connection.selfId = makeMemberId();
    connection.clientId = makeClientId();
    connection.base = baseFor(code);
    connect();
  }

  function joinRoom(code, name) {
    const normalized = normalizeCode(code);
    if (!normalized) {
      callbacks.onError?.("请输入房间号。");
      return;
    }
    leave(false);
    connection.manualClose = false;
    connection.intent = {
      type: "join",
      code: normalized,
      name: cleanName(name) || "游客",
    };
    connection.selfId = makeMemberId();
    connection.clientId = makeClientId();
    connection.base = baseFor(normalized);
    connect();
  }

  function connect() {
    if (!connection.intent) return;
    if (!window.mqtt || typeof window.mqtt.connect !== "function") {
      handleFailure("联机组件没有加载，请刷新页面后重试。");
      return;
    }

    clearTimeout(connection.joinTimer);
    connection.errorShown = false;
    setStatus("connecting");

    const topicBase = connection.base;
    const presenceTopic = `${topicBase}presence/${connection.selfId}`;
    const offlinePayload = JSON.stringify({
      id: connection.selfId,
      offline: true,
    });

    let client;
    try {
      client = window.mqtt.connect(BROKER_URL, {
        clientId: connection.clientId,
        clean: true,
        keepalive: 30,
        connectTimeout: 10000,
        reconnectPeriod: 1500,
        protocolVersion: 4,
        will: {
          topic: presenceTopic,
          payload: offlinePayload,
          qos: 0,
          retain: true,
        },
      });
    } catch (error) {
      handleFailure(error?.message || "无法启动联机连接。");
      return;
    }

    connection.client = client;
    client.on("connect", () => {
      if (connection.client !== client) return;
      connection.errorShown = false;
      setStatus("joining");
      subscribeForIntent(client, topicBase, () => {
        if (connection.client !== client || !connection.intent) return;
        if (connection.intent.type === "create") {
          seedHostMember();
          publishPresence();
          publishRoom();
          startHostHeartbeat();
          setStatus("ready");
        } else {
          publishPresence();
          publish(
            `${connection.base}room-request/${connection.selfId}`,
            { requestedAt: Date.now() },
            false,
            1,
          );
          clearTimeout(connection.joinTimer);
          connection.joinTimer = window.setTimeout(() => {
            if (
              connection.client === client &&
              connection.intent?.type === "join" &&
              !connection.room
            ) {
              callbacks.onError?.("没有找到这个房间，房主可能还没有上线。");
              leave(false);
            }
          }, 9000);
        }
      });
    });

    client.on("reconnect", () => {
      if (connection.client === client) setStatus("reconnecting");
    });
    client.on("offline", () => {
      if (connection.client === client && !connection.manualClose) {
        setStatus("reconnecting");
      }
    });
    client.on("close", () => {
      if (connection.client === client && !connection.manualClose) {
        setStatus("reconnecting");
      }
    });
    client.on("error", (error) => {
      if (
        connection.client === client &&
        !connection.manualClose &&
        !connection.errorShown
      ) {
        connection.errorShown = true;
        callbacks.onError?.(
          error?.message
            ? `联机服务暂时连不上：${error.message}`
            : "联机服务暂时连不上，请检查网络后重试。",
        );
      }
    });
    client.on("message", (topic, payload) => {
      if (connection.client === client) handleMessage(topic, payload);
    });
  }

  function subscribeForIntent(client, topicBase, done) {
    const topics =
      connection.intent.type === "create"
        ? [
            `${topicBase}presence/+`,
            `${topicBase}input/+`,
            `${topicBase}command/+`,
            `${topicBase}room-request/+`,
          ]
        : [
            `${topicBase}room`,
            `${topicBase}snapshot`,
            `${topicBase}room-closed`,
            `${topicBase}presence/+`,
            `${topicBase}error/+`,
          ];

    client.subscribe(topics, { qos: 0 }, (error) => {
      if (error) {
        handleFailure("无法订阅联机频道，请检查网络后重试。");
        return;
      }
      done();
    });
  }

  function handleMessage(topic, payload) {
    const base = connection.base;
    if (!base || !topic.startsWith(base)) return;
    const suffix = topic.slice(base.length);
    const message = parseMessage(payload);

    if (suffix === "room") {
      if (connection.intent?.type === "join" && message) {
        if (message.type === "room-closed") {
          callbacks.onClosed?.(message.message || "房主已经离开，房间已关闭。");
          resetRoom();
          setStatus("closed");
          return;
        }
        acceptRoom(message);
      }
      return;
    }

    if (suffix === "room-closed") {
      if (connection.intent?.type === "join") {
        callbacks.onClosed?.(
          message?.message || "房主已经离开，房间已关闭。",
        );
        resetRoom();
        setStatus("closed");
      }
      return;
    }

    if (suffix.startsWith("presence/")) {
      if (connection.role === "host") {
        handlePresence(suffix.slice("presence/".length), message);
      } else {
        const memberId = Number(suffix.slice("presence/".length));
        if (memberId === connection.room?.hostId) {
          if (!message || message.offline) {
            closeMissingHost();
          } else {
            connection.hostLastSeenAt = Date.now();
          }
        }
      }
      return;
    }

    if (suffix.startsWith("room-request/")) {
      if (connection.role === "host") publishRoom();
      return;
    }

    if (suffix.startsWith("input/")) {
      if (connection.role === "host" && message) {
        const memberId = Number(suffix.slice("input/".length));
        if (connection.hostMembers.has(String(memberId))) {
          callbacks.onInput?.(memberId, message);
        }
      }
      return;
    }

    if (suffix.startsWith("command/")) {
      if (connection.role === "host" && message) {
        const memberId = Number(suffix.slice("command/".length));
        if (connection.hostMembers.has(String(memberId))) {
          callbacks.onCommand?.(memberId, message);
        }
      }
      return;
    }

    if (suffix === "snapshot") {
      if (connection.role === "guest" && message) {
        callbacks.onSnapshot?.(message.snapshot || null);
      }
      return;
    }

    if (suffix.startsWith("error/")) {
      if (
        connection.intent?.type === "join" &&
        Number(suffix.slice("error/".length)) === connection.selfId
      ) {
        callbacks.onError?.(String(message?.message || "无法加入房间。"));
      }
    }
  }

  function handlePresence(topicId, message) {
    if (!message || message.offline) {
      const removed = connection.hostMembers.delete(String(topicId));
      if (removed) publishRoom();
      return;
    }

    const memberId = Number(topicId);
    if (!Number.isFinite(memberId)) return;
    if (
      !connection.hostMembers.has(String(memberId)) &&
      connection.hostMembers.size >= MAX_MEMBERS
    ) {
      publish(
        `${connection.base}error/${memberId}`,
        {
          type: "error",
          message: "房间已满，8 个位置都有玩家了。",
        },
        false,
      );
      return;
    }

    const existing = connection.hostMembers.get(String(memberId));
    if (!existing) {
      const member = {
        id: memberId,
        name: availableName(message.name),
        ready: Boolean(message.ready),
        joinedAt: Number(message.joinedAt) || Date.now(),
      };
      assignTeamSlot(member);
      connection.hostMembers.set(String(memberId), member);
      publishRoom();
      return;
    }

    existing.ready = Boolean(message.ready);
    const desiredName = cleanName(message.name);
    if (
      desiredName &&
      desiredName !== existing.name &&
      !nameUsedByOther(desiredName, memberId)
    ) {
      existing.name = desiredName;
    }
    publishRoom();
  }

  function seedHostMember() {
    if (connection.hostMembers.size) return;
    const member = {
      id: connection.selfId,
      name: cleanName(connection.intent.name) || "游客",
      ready: false,
      joinedAt: Date.now(),
      team: "home",
      slot: 0,
    };
    connection.hostMembers.set(String(member.id), member);
  }

  function publishPresence() {
    if (!connection.intent || !connection.client?.connected) return false;
    const existing = connection.hostMembers.get(String(connection.selfId));
    return publish(
      `${connection.base}presence/${connection.selfId}`,
      {
        id: connection.selfId,
        name: cleanName(connection.intent.name) || "游客",
        ready: Boolean(connection.intent.ready ?? existing?.ready),
        joinedAt: existing?.joinedAt || Date.now(),
        role: connection.intent.type === "create" ? "host" : "guest",
      },
      true,
      1,
    );
  }

  function publishRoom() {
    if (
      !connection.client?.connected ||
      (connection.role !== "host" && connection.intent?.type !== "create")
    ) {
      return false;
    }
    const room = makeRoomPayload();
    publish(`${connection.base}room`, { type: "room", ...room }, true, 1);
    acceptRoom(room);
    clearTimeout(connection.roomRefreshTimer);
    connection.roomRefreshTimer = window.setTimeout(() => {
      if (
        connection.client?.connected &&
        (connection.role === "host" || connection.intent?.type === "create")
      ) {
        const refreshedRoom = makeRoomPayload();
        publish(
          `${connection.base}room`,
          { type: "room", ...refreshedRoom },
          true,
          1,
        );
        acceptRoom(refreshedRoom);
      }
    }, 350);
    return true;
  }

  function acceptRoom(rawRoom) {
    const room = normalizeRoom(rawRoom, connection.selfId);
    if (!room || !room.members.length) return;
    if (!room.members.some((member) => member.id === connection.selfId)) {
      return;
    }

    const previous = connection.room;
    const previousIds = new Set(
      (previous?.members || []).map((member) => member.id),
    );
    connection.room = room;
    connection.role = room.selfId === room.hostId ? "host" : "guest";
    clearTimeout(connection.joinTimer);
    if (connection.role === "guest") {
      connection.hostLastSeenAt = Date.now();
      startHostWatchdog();
    } else {
      stopHostWatchdog();
    }
    setStatus("ready");
    callbacks.onRoom?.(roomState());

    if (previousIds.size) {
      const nextIds = new Set(room.members.map((member) => member.id));
      for (const member of room.members) {
        if (!previousIds.has(member.id) && member.id !== room.selfId) {
          callbacks.onMemberJoined?.(member, roomState());
        }
      }
      for (const id of previousIds) {
        if (!nextIds.has(id)) callbacks.onMemberLeft?.(id, roomState());
      }
    }
  }

  function makeRoomPayload() {
    const members = [...connection.hostMembers.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt || a.id - b.id)
      .map((member) => ({
        id: member.id,
        name: member.name,
        team: member.team,
        slot: member.slot,
        ready: Boolean(member.ready),
        host: member.id === connection.selfId,
      }));
    return {
      code: connection.intent.code,
      hostId: connection.selfId,
      maxMembers: MAX_MEMBERS,
      teamSize: TEAM_SIZE,
      members,
    };
  }

  function sendInput(input) {
    if (connection.role !== "guest" || !isOpen()) return false;
    return publish(
      `${connection.base}input/${connection.selfId}`,
      input || emptyInput(),
      false,
    );
  }

  function sendSnapshot(snapshot) {
    if (connection.role !== "host" || !isOpen()) return false;
    return publish(`${connection.base}snapshot`, { snapshot }, false);
  }

  function sendCommand(command) {
    if (connection.role !== "guest" || !isOpen()) return false;
    return publish(
      `${connection.base}command/${connection.selfId}`,
      command,
      false,
    );
  }

  function setProfile(profile) {
    if (!connection.room || !isOpen() || !connection.intent) return false;
    connection.intent.name = cleanName(profile?.name) || connection.intent.name;
    connection.intent.ready = Boolean(profile?.ready);
    const existing = connection.hostMembers.get(String(connection.selfId));
    if (existing) existing.ready = connection.intent.ready;
    return publishPresence();
  }

  function leave(notify) {
    const client = connection.client;
    const hadIntent = Boolean(connection.intent);
    connection.manualClose = true;
    connection.errorShown = false;
    clearTimeout(connection.joinTimer);
    connection.joinTimer = null;

    if (client && client.connected) {
      publishPresenceOffline();
      if (notify && connection.role === "host") {
        publish(
          `${connection.base}room-closed`,
          { type: "room-closed", message: "房主已经离开，房间已关闭。" },
          true,
          1,
        );
      }
    }

    connection.client = null;
    if (client) {
      window.setTimeout(() => {
        try {
          client.end(true);
        } catch (error) {
          // The client may already be closed by the broker.
        }
      }, hadIntent ? 120 : 0);
    }
    connection.intent = null;
    connection.base = "";
    resetRoom();
    setStatus("idle");
  }

  function publishPresenceOffline() {
    if (!connection.client?.connected) return;
    publish(`${connection.base}presence/${connection.selfId}`, "", true, 1);
  }

  function publish(topic, payload, retain, qos = 0) {
    const client = connection.client;
    if (!client?.connected) return false;
    const data =
      typeof payload === "string" ? payload : JSON.stringify(payload);
    client.publish(topic, data, {
      qos: Math.max(0, Math.min(1, Number(qos) || 0)),
      retain: Boolean(retain),
    });
    return true;
  }

  function isOpen() {
    return Boolean(connection.client?.connected);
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
      maxMembers: room?.maxMembers || MAX_MEMBERS,
      teamSize: room?.teamSize || TEAM_SIZE,
      peerConnected: (room?.members?.length || 0) > 1,
      status: connection.status,
      connected: isOpen(),
    };
  }

  function resetRoom() {
    clearTimeout(connection.roomRefreshTimer);
    connection.roomRefreshTimer = null;
    stopHostHeartbeat();
    stopHostWatchdog();
    connection.hostLastSeenAt = 0;
    connection.role = null;
    connection.room = null;
    connection.hostMembers.clear();
  }

  function startHostHeartbeat() {
    stopHostHeartbeat();
    connection.hostHeartbeatTimer = window.setInterval(() => {
      if (connection.role === "host") publishPresence();
    }, 10000);
  }

  function stopHostHeartbeat() {
    clearInterval(connection.hostHeartbeatTimer);
    connection.hostHeartbeatTimer = null;
  }

  function startHostWatchdog() {
    stopHostWatchdog();
    connection.hostWatchdogTimer = window.setInterval(() => {
      if (
        connection.role === "guest" &&
        connection.hostLastSeenAt &&
        Date.now() - connection.hostLastSeenAt > 40000
      ) {
        closeMissingHost();
      }
    }, 5000);
  }

  function stopHostWatchdog() {
    clearInterval(connection.hostWatchdogTimer);
    connection.hostWatchdogTimer = null;
  }

  function closeMissingHost() {
    if (connection.role !== "guest") return;
    callbacks.onClosed?.("房主连接已断开，房间已关闭。");
    leave(false);
  }

  function normalizeRoom(room, selfId) {
    if (!room || typeof room !== "object") return null;
    const members = Array.isArray(room.members)
      ? room.members
          .map((member) => ({
            id: Number(member.id),
            name: String(member.name || "游客"),
            team: member.team === "away" ? "away" : "home",
            slot: Math.max(0, Math.min(3, Number(member.slot) || 0)),
            ready: Boolean(member.ready),
            host: Boolean(member.host),
          }))
          .filter((member) => Number.isFinite(member.id))
          .sort((a, b) => a.id - b.id)
      : [];
    const ownId = members.some((member) => member.id === Number(selfId))
      ? Number(selfId)
      : null;
    return {
      code: normalizeCode(room.code),
      hostId: Number(room.hostId),
      selfId: ownId,
      maxMembers: Number(room.maxMembers) || MAX_MEMBERS,
      teamSize: Number(room.teamSize) || TEAM_SIZE,
      members,
    };
  }

  function assignTeamSlot(member) {
    const occupied = {
      home: new Set(),
      away: new Set(),
    };
    for (const current of connection.hostMembers.values()) {
      occupied[current.team]?.add(current.slot);
    }
    const homeCount = occupied.home.size;
    const awayCount = occupied.away.size;
    const team =
      homeCount < TEAM_SIZE && homeCount <= awayCount
        ? "home"
        : awayCount < TEAM_SIZE
          ? "away"
          : "home";
    const slots = occupied[team];
    member.team = team;
    member.slot = [...Array(TEAM_SIZE).keys()].find(
      (slot) => !slots.has(slot),
    ) ?? 0;
  }

  function availableName(rawName) {
    const desired = cleanName(rawName);
    if (desired && !nameUsedByOther(desired, null)) return desired;
    return (
      CHARACTER_NAMES.find((name) => !nameUsedByOther(name, null)) || "游客"
    );
  }

  function nameUsedByOther(name, excludedId) {
    return [...connection.hostMembers.values()].some(
      (member) =>
        member.id !== excludedId &&
        member.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
  }

  function parseMessage(payload) {
    const text = payload?.toString?.() || "";
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (error) {
      return null;
    }
  }

  function handleFailure(message) {
    setStatus("closed");
    callbacks.onError?.(message);
  }

  function baseFor(code) {
    return `${TOPIC_PREFIX}/${code}/`;
  }

  function makeRoomCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let index = 0; index < 4; index += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return code;
  }

  function makeMemberId() {
    return Date.now() * 1000 + Math.floor(Math.random() * 1000);
  }

  function makeClientId() {
    return `tf_${Math.random().toString(36).slice(2, 12)}${Date.now()
      .toString(36)
      .slice(-5)}`;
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
