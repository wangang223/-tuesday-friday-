(function () {
  "use strict";

  const { M4, Renderer, createBoxMesh, createSphereMesh, createDiskMesh, createLineMesh } =
    window.MiniGL;

  const canvas = document.getElementById("gameCanvas");
  const radarCanvas = document.getElementById("radar");
  const radarContext = radarCanvas.getContext("2d");
  const ui = {
    hud: document.getElementById("hud"),
    startScreen: document.getElementById("startScreen"),
    startButton: document.getElementById("startButton"),
    pauseScreen: document.getElementById("pauseScreen"),
    resumeButton: document.getElementById("resumeButton"),
    restartFromPause: document.getElementById("restartFromPause"),
    pauseButton: document.getElementById("pauseButton"),
    endScreen: document.getElementById("endScreen"),
    replayButton: document.getElementById("replayButton"),
    homeScore: document.getElementById("homeScore"),
    awayScore: document.getElementById("awayScore"),
    clock: document.getElementById("clock"),
    seriesScore: document.getElementById("seriesScore"),
    smallMatchLabel: document.getElementById("smallMatchLabel"),
    notification: document.getElementById("notification"),
    goalFlash: document.getElementById("goalFlash"),
    goalText: document.getElementById("goalText"),
    staminaFill: document.getElementById("staminaFill"),
    soundButton: document.getElementById("soundButton"),
    connectionBadge: document.getElementById("connectionBadge"),
    connectionText: document.getElementById("connectionText"),
    finalHomeScore: document.getElementById("finalHomeScore"),
    finalAwayScore: document.getElementById("finalAwayScore"),
    resultTitle: document.getElementById("resultTitle"),
    resultKicker: document.getElementById("resultKicker"),
    resultCopy: document.getElementById("resultCopy"),
    noWebgl: document.getElementById("noWebgl"),
    joystick: document.getElementById("joystick"),
    joystickKnob: document.getElementById("joystickKnob"),
    shootTouch: document.getElementById("shootTouch"),
    passTouch: document.getElementById("passTouch"),
    shootPowerShell: document.getElementById("shootPowerShell"),
    shootPowerFill: document.getElementById("shootPowerFill"),
    shootPowerLabel: document.getElementById("shootPowerLabel"),
    teacherBadge: document.getElementById("teacherBadge"),
    teacherBadgeText: document.getElementById("teacherBadgeText"),
    disciplineShell: document.getElementById("disciplineShell"),
    prematchScreen: document.getElementById("prematchScreen"),
    prematchTitle: document.getElementById("prematchTitle"),
    prematchTimer: document.getElementById("prematchTimer"),
    prematchHomeKeeper: document.getElementById("prematchHomeKeeper"),
    prematchAwayKeeper: document.getElementById("prematchAwayKeeper"),
    prematchHomeList: document.getElementById("prematchHomeList"),
    prematchAwayList: document.getElementById("prematchAwayList"),
    prematchStatus: document.getElementById("prematchStatus"),
    prematchTeacher: document.getElementById("prematchTeacher"),
    keeperYesButton: document.getElementById("keeperYesButton"),
    keeperNoButton: document.getElementById("keeperNoButton"),
    penaltyScreen: document.getElementById("penaltyScreen"),
    penaltyHomeScore: document.getElementById("penaltyHomeScore"),
    penaltyAwayScore: document.getElementById("penaltyAwayScore"),
    penaltyRound: document.getElementById("penaltyRound"),
    penaltyRole: document.getElementById("penaltyRole"),
    penaltyStatus: document.getElementById("penaltyStatus"),
    penaltyButtons: Array.from(document.querySelectorAll("[data-penalty-direction]")),
    soloModeButton: document.getElementById("soloModeButton"),
    onlineModeButton: document.getElementById("onlineModeButton"),
    soloLobby: document.getElementById("soloLobby"),
    onlineLobby: document.getElementById("onlineLobby"),
    networkEntry: document.getElementById("networkEntry"),
    createRoomButton: document.getElementById("createRoomButton"),
    roomCodeInput: document.getElementById("roomCodeInput"),
    joinRoomButton: document.getElementById("joinRoomButton"),
    networkHint: document.getElementById("networkHint"),
    roomPanel: document.getElementById("roomPanel"),
    roomCode: document.getElementById("roomCode"),
    copyInviteButton: document.getElementById("copyInviteButton"),
    roomMembers: document.getElementById("roomMembers"),
    roomTeam: document.getElementById("roomTeam"),
    roomRoleBadge: document.getElementById("roomRoleBadge"),
    roomHint: document.getElementById("networkHintRoom"),
    playerCount: document.getElementById("playerCount"),
    rosterHome: document.getElementById("rosterHome"),
    rosterAway: document.getElementById("rosterAway"),
    readyButton: document.getElementById("readyButton"),
    readyLabel: document.getElementById("readyLabel"),
    hostStartButton: document.getElementById("hostStartButton"),
    leaveRoomButton: document.getElementById("leaveRoomButton"),
    pauseCopy: document.getElementById("pauseCopy"),
    pauseNetworkCopy: document.getElementById("pauseNetworkCopy"),
    leaveFromPause: document.getElementById("leaveFromPause"),
    replayButtonLabel: document.getElementById("replayButtonLabel"),
    leaveFromEnd: document.getElementById("leaveFromEnd"),
    characterSelect: document.getElementById("characterSelect"),
    characterStats: document.getElementById("characterStats"),
    identityHint: document.getElementById("identityHint"),
    incidentBanner: document.getElementById("incidentBanner"),
    incidentText: document.getElementById("incidentText"),
  };

  let renderer;
  try {
    renderer = new Renderer(canvas);
  } catch (error) {
    console.error(error);
    ui.noWebgl.hidden = false;
    return;
  }

  const FIELD = {
    halfLength: 17,
    halfWidth: 10.5,
    goalHalfWidth: 2.6,
    goalHeight: 2.35,
    wallHeight: 3.15,
    wallThickness: 0.56,
  };
  const CHARACTERS = [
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
  const ATTRIBUTE_LABELS = {
    shooting: "射门",
    dribbling: "盘带",
    speed: "速度",
    defense: "防守",
    physical: "身体",
    goalkeeping: "守门",
    strength: "力量",
  };
  const AI_STATS = Object.freeze({
    shooting: 55,
    dribbling: 55,
    speed: 55,
    defense: 55,
    physical: 55,
    goalkeeping: 55,
    strength: 55,
  });
  const PLAYER_STATS = Object.freeze({
    wpy: { shooting: 70, dribbling: 60, speed: 80, defense: 65, physical: 55, goalkeeping: 15, strength: 60 },
    ldl: { shooting: 99, dribbling: 99, speed: 99, defense: 99, physical: 99, goalkeeping: 99, strength: 99 },
    fxt: { shooting: 60, dribbling: 60, speed: 70, defense: 80, physical: 90, goalkeeping: 70, strength: 95 },
    fk: { shooting: 70, dribbling: 70, speed: 70, defense: 75, physical: 85, goalkeeping: 65, strength: 80 },
    wtr: { shooting: 70, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    qty: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    cyj: { shooting: 90, dribbling: 90, speed: 90, defense: 90, physical: 90, goalkeeping: 60, strength: 90 },
    wyz: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    chr: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    qym: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    zhc: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    lyc: { shooting: 60, dribbling: 60, speed: 60, defense: 60, physical: 60, goalkeeping: 60, strength: 60 },
    AI: AI_STATS,
    "游客": AI_STATS,
  });
  const DEFAULT_NAMES = {
    home: ["wpy", "ldl", "fxt", "fk"],
    away: ["wtr", "qty", "cyj", "wyz"],
  };
  const ROLE_NAMES = ["前锋", "边锋", "后卫", "门将"];
  const KICKOFF_POSITIONS = {
    home: [
      [-1.45, 0],
      [-6.2, -5.2],
      [-6.4, 5.2],
      [-12.8, 0],
    ],
    away: [
      [1.45, 0],
      [6.2, 5.2],
      [6.4, -5.2],
      [12.8, 0],
    ],
  };

  const COLORS = {
    concrete: [0.43, 0.44, 0.41],
    concreteLight: [0.5, 0.5, 0.46],
    concreteDark: [0.33, 0.34, 0.32],
    paint: [0.91, 0.88, 0.73],
    wall: [0.55, 0.54, 0.49],
    wallDark: [0.39, 0.39, 0.36],
    wallTop: [0.3, 0.31, 0.29],
    dark: [0.065, 0.074, 0.068],
    home: [0.12, 0.78, 0.57],
    homeDark: [0.025, 0.26, 0.18],
    away: [1, 0.34, 0.2],
    awayDark: [0.29, 0.075, 0.04],
    homePaint: [0.16, 0.86, 0.64],
    awayPaint: [1, 0.34, 0.17],
    skin: [0.67, 0.41, 0.24],
    skinLight: [0.89, 0.68, 0.5],
    hair: [0.055, 0.042, 0.033],
    white: [0.95, 0.94, 0.87],
    mint: [0.36, 0.91, 0.7],
    coral: [1, 0.42, 0.26],
    metal: [0.2, 0.23, 0.21],
    yellow: [0.96, 0.76, 0.23],
  };

  const MESH = {
    box: createBoxMesh(),
    sphere: createSphereMesh(18, 12),
    lowSphere: createSphereMesh(12, 8),
    ball: createSphereMesh(24, 15, (x, y, z, ring, segment) => {
      const panel =
        (ring === 2 && segment % 4 === 0) ||
        (ring === 5 && segment % 3 === 0) ||
        (ring === 8 && segment % 5 === 1) ||
        (ring === 11 && segment % 4 === 2) ||
        (ring === 13 && segment % 3 === 0);
      return panel ? [0.035, 0.045, 0.04] : [0.96, 0.95, 0.87];
    }),
    disk: createDiskMesh(0, 1, 28),
    ring: createDiskMesh(0.76, 1, 40),
    lineRing: createDiskMesh(0.965, 1, 64),
    tinyDisk: createDiskMesh(0, 1, 12),
  };

  const state = {
    mode: "start",
    previousMode: "playing",
    time: 180,
    homeScore: 0,
    awayScore: 0,
    seriesWins: {
      home: 0,
      away: 0,
    },
    smallMatchNumber: 1,
    smallResolved: false,
    countdown: 0,
    goalTimer: 0,
    kickoffTeam: "home",
    carrierKey: null,
    visualTime: 0,
    cameraShake: 0,
    noticeTimer: 0,
    noticeVersion: 0,
    kickoffLabelShown: false,
    lastSnapshotAt: 0,
    incident: null,
    prematch: {
      timer: 8,
    },
    penalty: null,
    smallBreak: null,
    teacherEvents: [],
    teacherActive: false,
    teacherElapsed: 0,
    shootPower: 0,
    shootCharging: false,
    ball: {
      x: 0,
      y: 0.32,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      pickupLock: 0,
      spin: 0,
      lastKickerKey: null,
    },
  };

  const players = [];
  for (const team of ["home", "away"]) {
    for (let slot = 0; slot < 4; slot += 1) {
      const position = KICKOFF_POSITIONS[team][slot];
      players.push(
        createPlayer(
          team,
          slot,
          position[0],
          position[1],
          DEFAULT_NAMES[team][slot],
        ),
      );
    }
  }

  let human = players[0];
  const keys = new Set();
  const virtualMove = { x: 0, z: 0 };
  let joystickPointer = null;
  let noticeTimeout = null;
  let goalTimeout = null;
  let lastFrame = performance.now();
  let lobbyMode = "solo";
  let matchRole = "solo";
  let onlineRoom = null;
  let localMemberId = null;
  let localTeam = "home";
  let localSlot = 0;
  let localReady = false;
  let localCharacter =
    localStorage.getItem("tuesday-friday-character") || CHARACTERS[0];
  if (!CHARACTERS.includes(localCharacter)) localCharacter = CHARACTERS[0];
  let remoteControls = new Map();
  let localActionSequence = { shoot: 0, pass: 0, shootPower: 0 };
  let inputSendTimer = 0;
  let snapshotSendTimer = 0;
  let latestSnapshot = null;
  let lastRemoteNoticeVersion = 0;
  let hudUpdateTimer = 0;
  let localShootCharge = {
    active: false,
    value: 0,
  };

  const audio = createAudio();
  const fieldLines = createFieldLines();
  const crackLines = createCrackLines();
  const wallCrackLines = createWallCrackLines();
  const goalPaintLines = createGoalPaintLines();
  const wallTopLines = createWallTopLines();

  bindEvents();
  initializeNetwork();
  ui.characterSelect.value = localCharacter;
  renderCharacterStats();
  setLobbyMode("solo");
  configureAllPlayers();
  alignPlayersForKickoff("home", true);
  updateHud();
  requestAnimationFrame(frame);

  function createPlayer(team, slot, x, z, name) {
    return {
      key: `${team}-${slot}`,
      team,
      slot,
      name,
      role: ROLE_NAMES[slot],
      x,
      z,
      vx: 0,
      vz: 0,
      facing: team === "home" ? 0 : Math.PI,
      controlled: false,
      controlType: "ai",
      remoteMemberId: null,
      stats: copyStats(AI_STATS),
      speed: speedForStat(AI_STATS.speed),
      stamina: 1,
      kickCooldown: 0,
      tackleCharge: 0,
      aiPassCooldown: 0.8 + Math.random(),
      homeX: x,
      homeZ: z,
      fouls: 0,
      ejected: false,
      injuredRemaining: 0,
      keeperChoice: null,
    };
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

  function bindEvents() {
    ui.startButton.addEventListener("click", startSoloMatch);
    ui.replayButton.addEventListener("click", restartCurrentMatch);
    ui.resumeButton.addEventListener("click", resumeMatch);
    ui.restartFromPause.addEventListener("click", restartCurrentMatch);
    ui.pauseButton.addEventListener("click", togglePause);
    ui.soundButton.addEventListener("click", () => {
      audio.enabled = !audio.enabled;
      if (audio.enabled) audio.ensure();
      ui.soundButton.classList.toggle("is-muted", !audio.enabled);
      ui.soundButton.setAttribute("aria-label", audio.enabled ? "关闭声音" : "打开声音");
    });

    ui.soloModeButton.addEventListener("click", () => setLobbyMode("solo"));
    ui.onlineModeButton.addEventListener("click", () => setLobbyMode("online"));
    ui.createRoomButton.addEventListener("click", createOnlineRoom);
    ui.joinRoomButton.addEventListener("click", joinOnlineRoom);
    ui.hostStartButton.addEventListener("click", startHostedMatch);
    ui.leaveRoomButton.addEventListener("click", leaveOnlineRoom);
    ui.leaveFromPause.addEventListener("click", leaveOnlineRoom);
    ui.leaveFromEnd.addEventListener("click", leaveOnlineRoom);
    ui.copyInviteButton.addEventListener("click", copyRoomInvite);
    ui.readyButton.addEventListener("click", toggleReady);
    ui.keeperYesButton.addEventListener("click", () => chooseKeeper(true));
    ui.keeperNoButton.addEventListener("click", () => chooseKeeper(false));
    for (const button of ui.penaltyButtons) {
      button.addEventListener("click", () => {
        choosePenaltyDirection(button.dataset.penaltyDirection);
      });
    }
    ui.characterSelect.addEventListener("change", () => {
      localCharacter = CHARACTERS.includes(ui.characterSelect.value)
        ? ui.characterSelect.value
        : CHARACTERS[0];
      localStorage.setItem("tuesday-friday-character", localCharacter);
      renderCharacterStats();
      if (onlineRoom?.code) {
        window.FootballNetwork?.setProfile({
          name: localCharacter,
          ready: localReady,
        });
      } else {
        configureAllPlayers();
      }
      setNetworkHint(`已选择 ${localCharacter}。`);
    });
    ui.roomCodeInput.addEventListener("input", () => {
      ui.roomCodeInput.value = normalizeRoomCode(ui.roomCodeInput.value);
    });
    ui.roomCodeInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        joinOnlineRoom();
      }
    });

    window.addEventListener("keydown", (event) => {
      const typing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement ||
        event.target instanceof HTMLTextAreaElement;
      if (typing && event.code !== "Escape") return;
      const controlKeys = [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
        "KeyE",
        "KeyP",
        "Escape",
      ];
      if (controlKeys.includes(event.code)) event.preventDefault();

      if (event.code === "Space" && state.mode === "start" && !event.repeat) {
        if (lobbyMode === "solo") startSoloMatch();
        return;
      }
      if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) {
        togglePause();
        return;
      }
      if (event.code === "Space" && !event.repeat) beginShootCharge();
      if (event.code === "KeyE" && !event.repeat) requestPass();
      keys.add(event.code);
    });

    window.addEventListener("keyup", (event) => {
      keys.delete(event.code);
      if (event.code === "Space") releaseShootCharge();
    });

    window.addEventListener("blur", () => {
      keys.clear();
      cancelShootCharge();
      if (matchRole !== "guest" && state.mode === "playing") pauseMatch();
    });

    document.addEventListener("visibilitychange", () => {
      if (
        document.hidden &&
        matchRole !== "guest" &&
        (state.mode === "playing" || state.mode === "kickoff" || state.mode === "incident")
      ) {
        pauseMatch();
      }
    });

    ui.joystick.addEventListener("pointerdown", (event) => {
      joystickPointer = event.pointerId;
      ui.joystick.setPointerCapture(event.pointerId);
      updateJoystick(event);
    });
    ui.joystick.addEventListener("pointermove", (event) => {
      if (event.pointerId === joystickPointer) updateJoystick(event);
    });
    const releaseJoystick = (event) => {
      if (event.pointerId !== joystickPointer) return;
      joystickPointer = null;
      virtualMove.x = 0;
      virtualMove.z = 0;
      ui.joystickKnob.style.transform = "translate(0, 0)";
    };
    ui.joystick.addEventListener("pointerup", releaseJoystick);
    ui.joystick.addEventListener("pointercancel", releaseJoystick);
    ui.shootTouch.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      ui.shootTouch.setPointerCapture(event.pointerId);
      beginShootCharge();
    });
    ui.shootTouch.addEventListener("pointerup", (event) => {
      event.preventDefault();
      releaseShootCharge();
    });
    ui.shootTouch.addEventListener("pointercancel", () => {
      cancelShootCharge();
    });
    ui.passTouch.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      requestPass();
    });
  }

  function initializeNetwork() {
    if (!window.FootballNetwork) {
      setNetworkHint("联机模块没有加载，请通过 server.py 启动游戏。", true);
      return;
    }
    window.FootballNetwork.init({
      onRoom: applyRoomState,
      onStatus: (status, room) => {
        if (room?.code) applyRoomState(room);
        updateConnectionBadge(status);
      },
      onMemberJoined: (member, room) => {
        applyRoomState(room);
        if (matchRole === "host" && state.mode !== "start") {
          configureAllPlayers();
          showNotice(`${member.name} 加入了比赛`, 1200);
        } else {
          setNetworkHint(`${member.name} 加入了房间。`);
        }
      },
      onMemberLeft: (memberId, room) => {
        const oldMember =
          onlineRoom?.members?.find((member) => member.id === memberId) || null;
        remoteControls.delete(memberId);
        applyRoomState(room);
        if (matchRole === "host" && state.mode !== "start") {
          configureAllPlayers();
          showNotice(`${oldMember?.name || "玩家"} 离开，位置交给 AI`, 1500);
        }
      },
      onClosed: (message) => {
        const wasInMatch = state.mode !== "start";
        resetOnlineSession();
        if (wasInMatch) returnToLobby(message || "联机连接已断开。");
        setNetworkHint(message || "联机连接已断开。", true);
        updateOnlineLobby();
      },
      onError: (message) => {
        setNetworkHint(message || "联机操作失败，请重试。", true);
      },
      onInput: (memberId, input) => {
        if (window.FootballNetwork.isOnlineHost()) {
          receiveRemoteInput(memberId, input);
        }
      },
      onCommand: (memberId, command) => {
        if (window.FootballNetwork.isOnlineHost()) {
          handleRemoteCommand(memberId, command);
        }
      },
      onSnapshot: (snapshot) => {
        if (window.FootballNetwork.isOnlineGuest()) applySnapshot(snapshot);
      },
      onInviteCode: (code) => {
        setLobbyMode("online");
        ui.roomCodeInput.value = code;
        setNetworkHint(`已带入房间号 ${code}，点击“加入”进入房间。`);
      },
    });
  }

  function setLobbyMode(mode) {
    if (state.mode !== "start") return;
    lobbyMode = mode === "online" ? "online" : "solo";
    const online = lobbyMode === "online";
    ui.soloModeButton.classList.toggle("is-active", !online);
    ui.onlineModeButton.classList.toggle("is-active", online);
    ui.soloLobby.hidden = online;
    ui.onlineLobby.hidden = !online;
    updateConnectionBadge();
    updateOnlineLobby();
  }

  function createOnlineRoom() {
    if (!window.FootballNetwork) {
      setNetworkHint("联机模块没有加载，请通过 server.py 启动游戏。", true);
      return;
    }
    audio.ensure();
    setLobbyMode("online");
    setNetworkHint("正在创建房间...");
    window.FootballNetwork.createRoom(localCharacter);
  }

  function joinOnlineRoom() {
    if (!window.FootballNetwork) {
      setNetworkHint("联机模块没有加载，请通过 server.py 启动游戏。", true);
      return;
    }
    const code = normalizeRoomCode(ui.roomCodeInput.value);
    if (!code) {
      setNetworkHint("请先输入房间号。", true);
      ui.roomCodeInput.focus();
      return;
    }
    audio.ensure();
    setLobbyMode("online");
    setNetworkHint(`正在加入房间 ${code}...`);
    window.FootballNetwork.joinRoom(code, localCharacter);
  }

  function applyRoomState(room) {
    onlineRoom = room?.code ? room : null;
    if (room?.code) {
      matchRole = room.role;
      localMemberId = room.selfId;
      localTeam = room.self?.team || "home";
      localSlot = room.self?.slot || 0;
      localReady = Boolean(room.self?.ready);
      if (room.self?.name && CHARACTERS.includes(room.self.name)) {
        localCharacter = room.self.name;
        ui.characterSelect.value = localCharacter;
        renderCharacterStats();
      }
      configureAllPlayers();
      if (state.mode === "start" && room.self?.ready) {
        setNetworkHint("已准备，等待房主开始。");
      }
    } else {
      matchRole = "solo";
      localMemberId = null;
      localTeam = "home";
      localSlot = 0;
      localReady = false;
      configureAllPlayers();
    }
    updateOnlineLobby();
    updateConnectionBadge(room?.status);
  }

  function updateOnlineLobby() {
    const room = onlineRoom;
    const hasRoom = Boolean(room?.code);
    ui.networkEntry.hidden = hasRoom;
    ui.roomPanel.hidden = !hasRoom;
    ui.connectionBadge.hidden = lobbyMode !== "online" || !hasRoom;
    ui.leaveFromPause.hidden = lobbyMode !== "online" || !hasRoom;
    ui.leaveFromEnd.hidden = lobbyMode !== "online" || !hasRoom;

    if (!hasRoom) {
      ui.hostStartButton.hidden = true;
      return;
    }

    const isHost = room.role === "host";
    const count = room.memberCount;
    ui.roomCode.textContent = room.code;
    ui.playerCount.textContent = `${count} / 8`;
    ui.roomTeam.textContent = `你在${room.self?.team === "away" ? "B队" : "A队"} · ${ROLE_NAMES[room.self?.slot || 0]}`;
    ui.roomRoleBadge.textContent = isHost ? "房主" : "访客";
    ui.roomMembers.textContent =
      count >= 8
        ? "8 名真人已满，准备开球"
        : `已有 ${count} 名真人，空位由 AI 补足`;
    ui.readyButton.hidden = isHost;
    ui.readyButton.classList.toggle("is-ready", localReady);
    ui.readyLabel.textContent = localReady ? "已准备" : "准备";
    ui.hostStartButton.hidden = !isHost;
    ui.hostStartButton.disabled = false;
    ui.roomHint.textContent = isHost
      ? "你可以立即开始；没有真人的位置会交给 AI。"
      : localReady
        ? "已准备，等待房主开始比赛。"
        : "点击准备，让房主知道你已经就位。";
    ui.roomPanel.classList.toggle("is-ready", count > 1);
    ui.replayButtonLabel.textContent = isHost ? "再来一场" : "请求房主重赛";
    renderRoster(room);
  }

  function renderRoster(room) {
    configureAllPlayers();
    ui.rosterHome.replaceChildren(buildRosterColumn("home", room));
    ui.rosterAway.replaceChildren(buildRosterColumn("away", room));
  }

  function buildRosterColumn(team, room) {
    const fragment = document.createDocumentFragment();
    for (let slot = 0; slot < 4; slot += 1) {
      const player = players.find(
        (candidate) => candidate.team === team && candidate.slot === slot,
      );
      const member = room.members.find(
        (candidate) => candidate.team === team && candidate.slot === slot,
      );
      const seat = document.createElement("div");
      seat.className = "roster-seat";
      if (!member) seat.classList.add("is-ai");
      if (member?.id === room.selfId) seat.classList.add("is-self");
      if (member?.ready) seat.classList.add("is-ready");
      if (member?.host) seat.classList.add("is-host");

      const number = document.createElement("span");
      number.className = "seat-number";
      number.textContent = String(slot + 1).padStart(2, "0");

      const name = document.createElement("strong");
      name.className = "seat-name";
      name.textContent = member ? member.name : `${player.name} · AI`;

      const seatState = document.createElement("span");
      seatState.className = "seat-state";
      seatState.textContent = member
        ? member.host
          ? "房主"
          : member.ready
            ? "已准备"
            : "真人"
        : "自动补位";

      seat.append(number, name, seatState);
      fragment.append(seat);
    }
    return fragment;
  }

  function setNetworkHint(message, isError) {
    for (const element of [ui.networkHint, ui.roomHint]) {
      if (!element) continue;
      element.textContent = message;
      element.classList.toggle("is-error", Boolean(isError));
    }
  }

  function updateConnectionBadge(status) {
    const room = onlineRoom;
    if (lobbyMode !== "online" || !room?.code) {
      ui.connectionBadge.hidden = true;
      return;
    }
    ui.connectionBadge.hidden = false;
    const team = room.self?.team === "away" ? "B队" : "A队";
    const stateText =
      status === "reconnecting"
        ? "正在重连"
        : matchRole === "guest"
          ? "同步中"
          : "房主";
    ui.connectionText.textContent = `${team} · ${room.code} · ${stateText}`;
    ui.connectionBadge.classList.toggle(
      "is-warning",
      status === "reconnecting" || status === "closed",
    );
  }

  async function copyRoomInvite() {
    if (!onlineRoom?.code) return;
    const base = window.location.href.split(/[?#]/)[0];
    const invite = `${base}?room=${encodeURIComponent(onlineRoom.code)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(invite);
      } else {
        const input = document.createElement("textarea");
        input.value = invite;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      setNetworkHint(`邀请链接已复制，房间号 ${onlineRoom.code}。`);
    } catch (error) {
      setNetworkHint(`请把房间号 ${onlineRoom.code} 发给同学。`, true);
    }
  }

  function toggleReady() {
    if (!onlineRoom?.code || onlineRoom.role === "host") return;
    localReady = !localReady;
    ui.readyButton.classList.toggle("is-ready", localReady);
    ui.readyLabel.textContent = localReady ? "已准备" : "准备";
    window.FootballNetwork?.setProfile({
      name: localCharacter,
      ready: localReady,
    });
  }

  function leaveOnlineRoom() {
    window.FootballNetwork?.leave();
    resetOnlineSession();
    returnToLobby();
    setLobbyMode("online");
    setNetworkHint("已离开房间。可以创建新房间或加入其他房间。");
    updateOnlineLobby();
  }

  function resetOnlineSession() {
    onlineRoom = null;
    matchRole = "solo";
    localMemberId = null;
    localTeam = "home";
    localSlot = 0;
    localReady = false;
    remoteControls = new Map();
    configureAllPlayers();
  }

  function updateJoystick(event) {
    const rect = ui.joystick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let x = (event.clientX - centerX) / (rect.width * 0.37);
    let y = (event.clientY - centerY) / (rect.height * 0.37);
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    virtualMove.x = x;
    virtualMove.z = y;
    ui.joystickKnob.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
  }

  function createAudio() {
    return {
      enabled: true,
      context: null,
      ensure() {
        if (!this.context) {
          const Context = window.AudioContext || window.webkitAudioContext;
          if (Context) this.context = new Context();
        }
        if (this.context?.state === "suspended") this.context.resume();
        return this.context;
      },
      tone(frequency, duration, volume, type, delay) {
        if (!this.enabled) return;
        const context = this.ensure();
        if (!context) return;
        const start = context.currentTime + (delay || 0);
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type || "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.04);
      },
      schoolStart() {
        const notes = [784, 659, 784, 659];
        notes.forEach((note, index) => {
          this.tone(note, 0.34, 0.055, "sine", index * 0.42);
          this.tone(note * 2, 0.18, 0.018, "triangle", index * 0.42);
        });
      },
      schoolEnd() {
        const notes = [659, 523, 659, 523, 392];
        notes.forEach((note, index) => {
          this.tone(note, 0.52, 0.06, "sine", index * 0.5);
          this.tone(note * 1.5, 0.24, 0.014, "triangle", index * 0.5);
        });
      },
      kick() {
        this.tone(92, 0.08, 0.11, "triangle");
        this.tone(210, 0.06, 0.045, "square", 0.01);
      },
      pass() {
        this.tone(145, 0.06, 0.055, "triangle");
      },
      tackle() {
        this.tone(73, 0.11, 0.09, "sawtooth");
      },
      goal() {
        [392, 523, 659, 784].forEach((note, index) => {
          this.tone(note, 0.27, 0.075, "triangle", index * 0.085);
        });
      },
      brawl() {
        this.tone(90, 0.18, 0.07, "square");
        this.tone(72, 0.2, 0.06, "triangle", 0.18);
        this.tone(105, 0.16, 0.05, "square", 0.36);
      },
    };
  }

  function startSoloMatch() {
    if (onlineRoom?.code) window.FootballNetwork?.leave();
    resetOnlineSession();
    matchRole = "solo";
    localTeam = "home";
    localSlot = 0;
    configureAllPlayers();
    beginMatch();
  }

  function startHostedMatch() {
    if (!onlineRoom || onlineRoom.role !== "host") {
      setNetworkHint("只有房主可以开始比赛。", true);
      return;
    }
    matchRole = "host";
    configureAllPlayers();
    beginMatch();
  }

  function beginMatch() {
    audio.ensure();
    audio.schoolStart();
    state.seriesWins = { home: 0, away: 0 };
    state.smallMatchNumber = 1;
    state.penalty = null;
    state.smallBreak = null;
    localShootCharge = { active: false, value: 0 };
    localActionSequence = { shoot: 0, pass: 0, shootPower: 0 };
    for (const control of remoteControls.values()) {
      control.input = emptyInput();
      control.lastShootSeq = 0;
      control.lastPassSeq = 0;
    }
    enterPrematch();
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function enterPrematch() {
    state.mode = "prematch";
    state.previousMode = "playing";
    state.time = 180;
    state.homeScore = 0;
    state.awayScore = 0;
    state.smallResolved = false;
    state.countdown = 0;
    state.goalTimer = 0;
    state.carrierKey = null;
    state.kickoffTeam = "home";
    state.kickoffLabelShown = false;
    state.cameraShake = 0;
    state.incident = null;
    state.prematch = { timer: 8 };
    state.penalty = null;
    state.smallBreak = null;
    state.teacherEvents = createTeacherEvents();
    state.teacherActive = false;
    state.teacherElapsed = 0;
    localShootCharge = { active: false, value: 0 };
    hideIncidentBanner();
    for (const player of players) {
      player.stamina = 1;
      player.kickCooldown = 0;
      player.tackleCharge = 0;
      player.fouls = 0;
      player.ejected = false;
      player.injuredRemaining = 0;
      player.keeperChoice = null;
      player.role = ROLE_NAMES[player.slot] === "门将" ? "后卫" : ROLE_NAMES[player.slot];
    }
    alignPlayersForKickoff("home", true);
    syncMatchScreens();
    updateHud();
    renderPrematch();
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function createTeacherEvents() {
    const count = Math.random() < 0.52 ? 1 : 2;
    const events = [];
    for (let index = 0; index < count; index += 1) {
      events.push({
        at: 35 + Math.random() * 125,
        triggered: false,
      });
    }
    return events.sort((a, b) => b.at - a.at);
  }

  function resolvePrematch() {
    if (state.mode !== "prematch") return;
    const homeKeeper = chooseTeamKeeper("home");
    const awayKeeper = chooseTeamKeeper("away");
    assignTeamRoles("home", homeKeeper?.key);
    assignTeamRoles("away", awayKeeper?.key);
    state.mode = "kickoff";
    state.previousMode = "playing";
    state.countdown = 1.9;
    state.kickoffLabelShown = false;
    state.goalTimer = 0;
    state.teacherActive = false;
    state.smallResolved = false;
    state.carrierKey = null;
    alignPlayersForKickoff(state.kickoffTeam, true);
    syncMatchScreens();
    updateHud();
    const teacherWarning = formatTeacherSchedule();
    showNotice(
      `第 ${state.smallMatchNumber} 局 · A门将 ${homeKeeper?.name || "-"} / B门将 ${awayKeeper?.name || "-"}`,
      1900,
    );
    if (teacherWarning) {
      window.setTimeout(() => {
        if (state.mode === "kickoff" || state.mode === "playing") {
          showNotice(teacherWarning, 1800);
        }
      }, 1100);
    }
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function chooseTeamKeeper(team) {
    const teamPlayers = players.filter((player) => player.team === team);
    const selected = teamPlayers.filter(
      (player) => player.keeperChoice === true && isPlayerAvailable(player),
    );
    const pool = selected.length ? selected : teamPlayers.filter(isPlayerAvailable);
    if (!pool.length) return teamPlayers[0] || null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function assignTeamRoles(team, keeperKey) {
    const outfieldRoles = ["前锋", "边锋", "后卫", "后卫"];
    let index = 0;
    for (const player of players.filter((candidate) => candidate.team === team).sort((a, b) => a.slot - b.slot)) {
      if (player.key === keeperKey) {
        player.role = "门将";
      } else {
        player.role = outfieldRoles[index % outfieldRoles.length];
        index += 1;
      }
    }
  }

  function formatTeacherSchedule() {
    if (!state.teacherEvents.length) return "";
    const times = state.teacherEvents
      .map((event) => clockForSeconds(event.at))
      .join("、");
    return `德育老师会在 ${times} 附近刷新，老师出现后持球方本局判负。`;
  }

  function finishSmallMatch(winner, reason) {
    if (state.smallResolved || !["home", "away"].includes(winner)) return;
    state.smallResolved = true;
    state.seriesWins[winner] += 1;
    const seriesOver = state.seriesWins[winner] >= 4;
    state.mode = "smallBreak";
    state.previousMode = "playing";
    state.carrierKey = null;
    state.ball.vx = 0;
    state.ball.vz = 0;
    state.ball.vy = 0;
    localShootCharge = { active: false, value: 0 };
    updateShootPowerUi();
    state.smallBreak = {
      winner,
      reason: reason || "本局结束",
      timer: 2.8,
      seriesOver,
    };
    showNotice(
      `第 ${state.smallMatchNumber} 局结束 · ${winner === "home" ? "A队" : "B队"}胜出`,
      1900,
    );
    syncMatchScreens();
    updateHud();
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function concludeRegulation() {
    if (state.smallResolved) return;
    if (state.homeScore === state.awayScore) {
      enterPenaltyShootout();
      return;
    }
    finishSmallMatch(
      state.homeScore > state.awayScore ? "home" : "away",
      "三分钟结束，按比分判胜",
    );
  }

  function enterPenaltyShootout() {
    if (state.smallResolved) return;
    state.mode = "penalty";
    state.previousMode = "playing";
    state.carrierKey = null;
    localShootCharge = { active: false, value: 0 };
    updateShootPowerUi();
    state.penalty = {
      round: 1,
      phase: "home",
      homeScore: 0,
      awayScore: 0,
      homeChoice: null,
      awayChoice: null,
      stage: "choosing",
      timer: 0,
      choiceTimer: 10,
      message: "三分钟打平，进入点球大战。双方各选方向，选定后不能更改。",
      resultScored: false,
    };
    syncMatchScreens();
    updateHud();
    renderPenalty();
    showNotice("三分钟打平，进入点球大战", 1600);
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function finishSeries() {
    if (state.mode === "ended") return;
    state.mode = "ended";
    state.previousMode = "playing";
    state.carrierKey = null;
    localShootCharge = { active: false, value: 0 };
    updateShootPowerUi();
    audio.schoolEnd();
    syncMatchScreens();
    updateHud();
    if (matchRole === "host") {
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function configureAllPlayers() {
    const members = onlineRoom?.members || [];
    const memberByKey = new Map(
      members.map((member) => [`${member.team}-${member.slot}`, member]),
    );
    const usedNames = new Set();
    for (const member of members) usedNames.add(member.name);
    if (matchRole === "solo") usedNames.add(localCharacter);
    const aiNames = new Map();

    for (const team of ["home", "away"]) {
      for (let slot = 0; slot < 4; slot += 1) {
        const key = `${team}-${slot}`;
        if (memberByKey.has(key)) continue;
        if (matchRole === "solo" && key === "home-0") {
          aiNames.set(key, localCharacter);
          continue;
        }
        const preferred = DEFAULT_NAMES[team][slot];
        const name = !usedNames.has(preferred)
          ? preferred
          : CHARACTERS.find((candidate) => !usedNames.has(candidate)) || "游客";
        aiNames.set(key, name);
        usedNames.add(name);
      }
    }

    for (const player of players) {
      const key = `${player.team}-${player.slot}`;
      const member = memberByKey.get(key) || null;
      const kickoff = KICKOFF_POSITIONS[player.team][player.slot];
      player.name = member?.name || aiNames.get(key) || DEFAULT_NAMES[player.team][player.slot];
      if (state.mode === "start") player.role = ROLE_NAMES[player.slot];
      player.homeX = kickoff[0];
      player.homeZ = kickoff[1];
      player.remoteMemberId = null;
      player.controlled = false;
      player.controlType = "ai";
      player.stats = copyStats(AI_STATS);
      player.speed = speedForStat(AI_STATS.speed);
    }

    remoteControls = new Map();
    if (matchRole === "solo") {
      const player = playerAt("home", 0);
      player.controlled = true;
      player.controlType = "local";
      human = player;
      applyPlayerAttributes();
      return;
    }

    if (matchRole === "guest") {
      human = playerAt(localTeam, localSlot);
      human.stats = getCharacterStats(human.name);
      human.speed = speedForStat(human.stats.speed);
      return;
    }

    for (const member of members) {
      const player = playerAt(member.team, member.slot);
      if (member.id === onlineRoom.selfId) {
        player.controlled = true;
        player.controlType = "local";
        human = player;
      } else {
        player.controlled = true;
        player.controlType = "remote";
        player.remoteMemberId = member.id;
        remoteControls.set(member.id, {
          memberId: member.id,
          playerKey: player.key,
          input: emptyInput(),
          lastShootSeq: 0,
          lastPassSeq: 0,
        });
      }
    }

    applyPlayerAttributes();
  }

  function applyPlayerAttributes() {
    for (const player of players) {
      player.stats =
        player.controlType === "ai"
          ? copyStats(AI_STATS)
          : getCharacterStats(player.name);
      player.speed = speedForStat(player.stats.speed);
    }
  }

  function returnToLobby(message) {
    state.mode = "start";
    state.previousMode = "playing";
    state.countdown = 0;
    state.goalTimer = 0;
    state.cameraShake = 0;
    state.incident = null;
    state.prematch = { timer: 8 };
    state.penalty = null;
    state.smallBreak = null;
    state.teacherEvents = [];
    state.teacherActive = false;
    state.teacherElapsed = 0;
    state.smallResolved = false;
    state.seriesWins = { home: 0, away: 0 };
    state.smallMatchNumber = 1;
    localShootCharge = { active: false, value: 0 };
    updateShootPowerUi();
    keys.clear();
    hideIncidentBanner();
    ui.goalFlash.classList.remove("show");
    configureAllPlayers();
    syncMatchScreens();
    updateHud();
    if (message) setNetworkHint(message);
    if (lobbyMode === "online") updateOnlineLobby();
  }

  function restartCurrentMatch() {
    if (matchRole === "guest") {
      window.FootballNetwork?.sendCommand("restart");
      showNotice("已请求房主重新开始", 900);
      return;
    }
    beginMatch();
  }

  function alignPlayersForKickoff(team, resetBall) {
    for (const player of players) {
      const position = KICKOFF_POSITIONS[player.team][player.slot];
      player.x =
        position[0] +
        (team === player.team ? (player.team === "home" ? -0.28 : 0.28) : 0);
      player.z = position[1];
      player.vx = 0;
      player.vz = 0;
      player.facing = player.team === "home" ? 0 : Math.PI;
      player.kickCooldown = 0.25;
      player.tackleCharge = 0;
      if (player.role === "门将") {
        player.x = player.team === "home" ? -FIELD.halfLength + 1.3 : FIELD.halfLength - 1.3;
        player.z = 0;
      }
    }

    if (resetBall) {
      Object.assign(state.ball, {
        x: 0,
        y: 0.32,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        pickupLock: 0.15,
        lastKickerKey: null,
      });
      state.carrierKey = null;
    }
  }

  function syncMatchScreens() {
    const waitingLobby = state.mode === "start";
    ui.hud.classList.toggle("is-match-active", !waitingLobby);
    ui.startScreen.classList.toggle("hidden", !waitingLobby);
    ui.pauseScreen.classList.toggle("hidden", state.mode !== "paused");
    ui.endScreen.classList.toggle("hidden", state.mode !== "ended");
    ui.prematchScreen.classList.toggle("hidden", state.mode !== "prematch");
    ui.penaltyScreen.classList.toggle("hidden", state.mode !== "penalty");
    ui.pauseButton.classList.toggle("is-paused", state.mode === "paused");

    if (state.mode === "paused") {
      if (matchRole === "guest") {
        ui.pauseCopy.textContent = "房主暂停了比赛，等待继续。";
        ui.pauseNetworkCopy.hidden = false;
        ui.pauseNetworkCopy.textContent = "你可以先休息一下。";
      } else {
        ui.pauseCopy.textContent =
          state.previousMode === "goal" ? "进球回放马上结束。" : "喘口气，马上回来。";
        ui.pauseNetworkCopy.hidden = matchRole !== "host";
        ui.pauseNetworkCopy.textContent =
          matchRole === "host" ? "暂停和继续会同步给房间里的所有人。" : "";
      }
    }

    if (state.mode === "prematch") renderPrematch();
    if (state.mode === "penalty") renderPenalty();
    if (state.mode === "ended") renderEndScreen();
  }

  function renderEndScreen() {
    ui.finalHomeScore.textContent = String(state.seriesWins.home);
    ui.finalAwayScore.textContent = String(state.seriesWins.away);
    ui.resultKicker.textContent = "下课铃";
    if (state.seriesWins.home > state.seriesWins.away) {
      ui.resultTitle.textContent = "A队胜出";
      ui.resultCopy.textContent = `大比分 ${state.seriesWins.home}:${state.seriesWins.away}，水泥地今晚属于A队。`;
    } else if (state.seriesWins.home < state.seriesWins.away) {
      ui.resultTitle.textContent = "B队胜出";
      ui.resultCopy.textContent = `大比分 ${state.seriesWins.home}:${state.seriesWins.away}，B队拿下了这场大比赛。`;
    } else {
      ui.resultTitle.textContent = "平局收场";
      ui.resultCopy.textContent = "大比分势均力敌，下一场继续分胜负。";
    }
    ui.leaveFromEnd.hidden = lobbyMode !== "online" || !onlineRoom?.code;
  }

  function renderPrematch() {
    const localPlayer = localControlledPlayer();
    ui.prematchTitle.textContent = `第 ${state.smallMatchNumber} 局门将选择`;
    ui.prematchTimer.textContent = String(Math.max(0, Math.ceil(state.prematch?.timer || 0))).padStart(2, "0");
    ui.prematchHomeList.replaceChildren(buildKeeperChoiceList("home"));
    ui.prematchAwayList.replaceChildren(buildKeeperChoiceList("away"));

    const homeChoices = players.filter(
      (player) => player.team === "home" && player.keeperChoice === true,
    );
    const awayChoices = players.filter(
      (player) => player.team === "away" && player.keeperChoice === true,
    );
    ui.prematchHomeKeeper.textContent = homeChoices.length
      ? `${homeChoices.length} 人选择门将`
      : "随机分配门将";
    ui.prematchAwayKeeper.textContent = awayChoices.length
      ? `${awayChoices.length} 人选择门将`
      : "随机分配门将";

    ui.keeperYesButton.classList.toggle("is-selected", localPlayer?.keeperChoice === true);
    ui.keeperNoButton.classList.toggle("is-selected", localPlayer?.keeperChoice === false);
    ui.keeperYesButton.disabled = !localPlayer || state.mode !== "prematch";
    ui.keeperNoButton.disabled = !localPlayer || state.mode !== "prematch";
    if (localPlayer?.keeperChoice === true) {
      ui.prematchStatus.textContent = "你已选择守门。若队内多人选择，开球前会在这些人里随机选一人。";
    } else if (localPlayer?.keeperChoice === false) {
      ui.prematchStatus.textContent = "你已选择去场上。若队内无人选择门将，系统会随机分配。";
    } else {
      ui.prematchStatus.textContent = "队内只有一人选择门将时直接生效，多人选择时随机选一人。";
    }
    const scheduleText = formatTeacherSchedule();
    ui.prematchTeacher.textContent = scheduleText || "本局暂时没有安排德育老师。";
  }

  function buildKeeperChoiceList(team) {
    const fragment = document.createDocumentFragment();
    for (const player of players
      .filter((candidate) => candidate.team === team)
      .sort((a, b) => a.slot - b.slot)) {
      const item = document.createElement("div");
      item.className = "keeper-choice-player";
      if (player.keeperChoice === true) item.classList.add("is-selected");
      const name = document.createElement("strong");
      name.textContent = player.name;
      const stateLabel = document.createElement("span");
      stateLabel.textContent =
        player.controlType === "ai"
          ? "AI"
          : player.keeperChoice === true
            ? "已选守门"
            : player.keeperChoice === false
              ? "选择上场"
              : "等待选择";
      item.append(name, stateLabel);
      fragment.append(item);
    }
    return fragment;
  }

  function chooseKeeper(value) {
    if (state.mode !== "prematch") return;
    const player = localControlledPlayer();
    if (!player) return;
    player.keeperChoice = Boolean(value);
    if (matchRole === "guest") {
      window.FootballNetwork?.sendCommand({
        type: "keeper-choice",
        choice: Boolean(value),
      });
    } else {
      renderPrematch();
    }
  }

  function setRemoteKeeperChoice(memberId, value) {
    if (state.mode !== "prematch") return;
    const member = onlineRoom?.members?.find((candidate) => candidate.id === memberId);
    if (!member || typeof value !== "boolean") return;
    const player = playerAt(member.team, member.slot);
    if (player) player.keeperChoice = value;
    renderPrematch();
  }

  function renderPenalty() {
    const penalty = state.penalty;
    if (!penalty) return;
    ui.penaltyHomeScore.textContent = String(penalty.homeScore);
    ui.penaltyAwayScore.textContent = String(penalty.awayScore);
    ui.penaltyRound.textContent =
      penalty.round <= 3 ? `第 ${penalty.round} 轮` : `加赛 ${penalty.round - 3}`;
    ui.penaltyRole.textContent =
      penalty.phase === "home"
        ? "A队射门 · B队扑救"
        : "B队射门 · A队扑救";
    const localChoice = penalty[`${localTeam}Choice`];
    for (const button of ui.penaltyButtons) {
      const direction = button.dataset.penaltyDirection;
      button.classList.toggle("is-selected", localChoice === direction);
      button.disabled =
        state.mode !== "penalty" ||
        penalty.stage !== "choosing" ||
        Boolean(localChoice);
    }
    if (penalty.stage === "result") {
      ui.penaltyStatus.textContent = penalty.message;
    } else if (localChoice) {
      ui.penaltyStatus.textContent =
        `你的方向已经锁定，等待双方完成选择（${Math.ceil(penalty.choiceTimer || 0)} 秒）。`;
    } else {
      const role = penalty.phase === localTeam ? "射门" : "扑救";
      ui.penaltyStatus.textContent =
        `请选择你方本轮的${role}方向，选定后不能更改（${Math.ceil(penalty.choiceTimer || 0)} 秒）。`;
    }
  }

  function choosePenaltyDirection(direction) {
    if (!["left", "middle", "right"].includes(direction)) return;
    const penalty = state.penalty;
    if (
      state.mode !== "penalty" ||
      !penalty ||
      penalty.stage !== "choosing" ||
      penalty[`${localTeam}Choice`]
    ) {
      return;
    }
    if (matchRole === "guest") {
      penalty[`${localTeam}Choice`] = direction;
      renderPenalty();
      window.FootballNetwork?.sendCommand({
        type: "penalty-direction",
        direction,
      });
      return;
    }
    recordPenaltyChoice(localTeam, direction);
  }

  function recordPenaltyChoice(team, direction) {
    if (
      state.mode !== "penalty" ||
      !state.penalty ||
      state.penalty.stage !== "choosing" ||
      !["left", "middle", "right"].includes(direction) ||
      !["home", "away"].includes(team)
    ) {
      return;
    }
    const choiceKey = `${team}Choice`;
    if (state.penalty[choiceKey]) return;
    state.penalty[choiceKey] = direction;
    updatePenalty(0);
    renderPenalty();
  }

  function updatePenalty(delta) {
    const penalty = state.penalty;
    if (state.mode !== "penalty" || !penalty) return;
    if (penalty.stage === "result") {
      penalty.timer = Math.max(0, penalty.timer - delta);
      if (penalty.timer <= 0) completePenaltyKick();
      return;
    }

    penalty.choiceTimer = Math.max(0, Number(penalty.choiceTimer) - delta);
    for (const team of ["home", "away"]) {
      if (!penalty[`${team}Choice`] && !teamHasHumanPlayers(team)) {
        penalty[`${team}Choice`] = ["left", "middle", "right"][
          Math.floor(Math.random() * 3)
        ];
      }
    }
    if (penalty.choiceTimer <= 0) {
      for (const team of ["home", "away"]) {
        const choiceKey = `${team}Choice`;
        if (!penalty[choiceKey]) {
          penalty[choiceKey] = ["left", "middle", "right"][
            Math.floor(Math.random() * 3)
          ];
        }
      }
    }
    if (penalty.homeChoice && penalty.awayChoice) beginPenaltyResolution();
  }

  function teamHasHumanPlayers(team) {
    return players.some(
      (player) =>
        player.team === team &&
        (player.controlType === "local" || player.controlType === "remote"),
    );
  }

  function beginPenaltyResolution() {
    const penalty = state.penalty;
    if (!penalty || penalty.stage !== "choosing") return;
    const shootingTeam = penalty.phase;
    const keeperTeam = shootingTeam === "home" ? "away" : "home";
    const shotDirection = penalty[`${shootingTeam}Choice`];
    const keeperDirection = penalty[`${keeperTeam}Choice`];
    const scored = shotDirection !== keeperDirection;
    penalty.stage = "result";
    penalty.timer = 1.15;
    penalty.resultScored = scored;
    penalty.message = scored
      ? `${shootingTeam === "home" ? "A队" : "B队"}命中，守门员扑向另一边。`
      : `${shootingTeam === "home" ? "A队" : "B队"}被扑出，双方方向相同。`;
    audio.kick();
    renderPenalty();
  }

  function completePenaltyKick() {
    const penalty = state.penalty;
    if (!penalty || penalty.stage !== "result") return;
    const shootingTeam = penalty.phase;
    if (penalty.resultScored) {
      penalty[`${shootingTeam}Score`] += 1;
    }
    showNotice(penalty.message, 1100);
    penalty.homeChoice = null;
    penalty.awayChoice = null;
    penalty.stage = "choosing";
    penalty.timer = 0;
    penalty.choiceTimer = 10;

    if (shootingTeam === "home") {
      penalty.phase = "away";
      updatePenalty(0);
      renderPenalty();
      return;
    }

    const completedRounds = penalty.round;
    if (completedRounds >= 3 && penalty.homeScore !== penalty.awayScore) {
      finishSmallMatch(
        penalty.homeScore > penalty.awayScore ? "home" : "away",
        `点球大战 ${penalty.homeScore}:${penalty.awayScore}`,
      );
      return;
    }
    penalty.round += 1;
    penalty.phase = "home";
    updatePenalty(0);
    renderPenalty();
  }

  function pauseMatch() {
    if (matchRole === "guest") {
      window.FootballNetwork?.sendCommand("pause");
      return;
    }
    if (["paused", "ended", "start"].includes(state.mode)) return;
    state.previousMode = state.mode;
    state.mode = "paused";
    syncMatchScreens();
    if (matchRole === "host") {
      window.FootballNetwork?.sendSnapshot(serializeSnapshot());
    }
  }

  function resumeMatch() {
    if (matchRole === "guest") {
      window.FootballNetwork?.sendCommand("resume");
      return;
    }
    if (state.mode !== "paused") return;
    state.mode = state.previousMode;
    syncMatchScreens();
    if (matchRole === "host") {
      window.FootballNetwork?.sendSnapshot(serializeSnapshot());
    }
  }

  function endMatch() {
    if (state.mode === "ended") return;
    state.mode = "ended";
    audio.schoolEnd();
    syncMatchScreens();
  }

  function togglePause() {
    if (state.mode === "paused") resumeMatch();
    else if (["playing", "kickoff", "goal", "incident"].includes(state.mode)) pauseMatch();
  }

  function frame(now) {
    const delta = Math.min(0.034, (now - lastFrame) / 1000 || 0);
    lastFrame = now;
    if (matchRole === "guest") {
      updateGuestView(delta);
    } else {
      update(delta);
      updateHostNetwork(delta);
    }
    hudUpdateTimer += delta;
    if (hudUpdateTimer >= 0.1) {
      hudUpdateTimer = 0;
      updateHud();
    }
    render(delta);
    requestAnimationFrame(frame);
  }

  function updateGuestView(delta) {
    state.visualTime += delta;
    state.cameraShake = Math.max(0, state.cameraShake - delta * 1.8);
    advanceShootCharge(delta);
    inputSendTimer += delta;
    if (inputSendTimer >= 0.05) {
      inputSendTimer = 0;
      if (["kickoff", "playing", "goal", "incident"].includes(state.mode)) {
        window.FootballNetwork?.sendInput(collectLocalInput());
      }
    }
    updateVisualUi();
  }

  function updateHostNetwork(delta) {
    if (matchRole !== "host") return;
    consumeRemoteActions();
    snapshotSendTimer += delta;
    if (snapshotSendTimer >= 0.05) {
      snapshotSendTimer = 0;
      latestSnapshot = serializeSnapshot();
      window.FootballNetwork?.sendSnapshot(latestSnapshot);
    }
  }

  function update(delta) {
    state.visualTime += delta;
    state.ball.pickupLock = Math.max(0, state.ball.pickupLock - delta);
    state.cameraShake = Math.max(0, state.cameraShake - delta * 1.8);
    if (state.noticeTimer > 0) state.noticeTimer = Math.max(0, state.noticeTimer - delta);
    if (state.teacherActive) state.teacherElapsed += delta;
    advanceShootCharge(delta);

    if (["paused", "start", "ended"].includes(state.mode)) {
      updateVisualUi();
      return;
    }

    if (state.mode === "prematch") {
      state.prematch.timer = Math.max(0, state.prematch.timer - delta);
      if (state.prematch.timer <= 0) resolvePrematch();
      updateVisualUi();
      return;
    }

    if (state.mode === "smallBreak") {
      state.smallBreak.timer = Math.max(0, state.smallBreak.timer - delta);
      if (state.smallBreak.timer <= 0) {
        if (state.smallBreak.seriesOver) {
          finishSeries();
        } else {
          state.smallMatchNumber += 1;
          enterPrematch();
        }
      }
      updateVisualUi();
      return;
    }

    if (state.mode === "penalty") {
      updatePenalty(delta);
      updateVisualUi();
      return;
    }

    if (state.mode === "kickoff") {
      state.countdown -= delta;
      if (!state.kickoffLabelShown && state.countdown < 0.7) {
        state.kickoffLabelShown = true;
        showNotice("开球！", 600);
      }
      if (state.countdown <= 0) {
        state.mode = "playing";
        for (const player of players) player.kickCooldown = 0.1;
      }
      updateVisualUi();
      return;
    }

    if (state.mode === "goal") {
      state.goalTimer -= delta;
      updateGoalBall(delta);
      if (state.goalTimer <= 0) {
        if (state.time <= 0) {
          concludeRegulation();
        } else {
          state.mode = "kickoff";
          state.countdown = 0.95;
          state.kickoffLabelShown = false;
          alignPlayersForKickoff(state.kickoffTeam, true);
          showNotice(`${state.kickoffTeam === "home" ? "A队" : "B队"}开球`, 800);
        }
      }
      updateVisualUi();
      return;
    }

    if (state.mode === "incident") {
      updateIncident(delta);
      if (state.mode !== "incident" && state.time <= 0) concludeRegulation();
      updateVisualUi();
      return;
    }

    if (state.mode !== "playing") {
      updateVisualUi();
      return;
    }

    state.time = Math.max(0, state.time - delta);
    for (const player of players) {
      player.kickCooldown = Math.max(0, player.kickCooldown - delta);
      player.aiPassCooldown = Math.max(0, player.aiPassCooldown - delta);
      updatePlayerInjury(player, delta);
    }

    updatePlayers(delta);
    resolvePlayerCollisions();
    updatePossession(delta);
    if (state.mode !== "playing") {
      updateVisualUi();
      return;
    }
    updateBall(delta);
    updateTeacherEvents();
    updateVisualUi();

    if (state.time <= 0 && state.mode === "playing") concludeRegulation();
  }

  function updatePlayers(delta) {
    for (const player of players) {
      if (!isPlayerAvailable(player)) {
        player.vx = 0;
        player.vz = 0;
        continue;
      }
      if (player.controlType === "local") {
        updateControlledPlayer(player, readLocalMoveInput(), readLocalSprint(), delta);
      } else if (player.controlType === "remote") {
        const control = remoteControls.get(player.remoteMemberId);
        const input = control?.input || emptyInput();
        updateControlledPlayer(
          player,
          {
            x: input.moveX,
            z: input.moveZ,
            length: Math.min(1, Math.hypot(input.moveX, input.moveZ)),
          },
          input.sprint,
          delta,
        );
      } else {
        updateAiPlayer(player, delta);
      }
      player.x += player.vx * delta;
      player.z += player.vz * delta;
      player.x = clamp(player.x, -FIELD.halfLength + 0.7, FIELD.halfLength - 0.7);
      player.z = clamp(player.z, -FIELD.halfWidth + 0.7, FIELD.halfWidth - 0.7);
    }
  }

  function updateControlledPlayer(player, input, sprinting, delta) {
    const playerCarrier = getCarrier() === player;
    if (input.length > 0.01) {
      const canSprint = player.stamina > 0.02;
      const sprint = sprinting && canSprint ? 1.33 : 1;
      const speed =
        player.speed *
        (playerCarrier ? dribbleSpeedMultiplier(player.stats.dribbling) : 1) *
        sprint;
      player.vx += (input.x * speed - player.vx) * Math.min(1, delta * 13);
      player.vz += (input.z * speed - player.vz) * Math.min(1, delta * 13);
      if (sprinting && canSprint) player.stamina = Math.max(0, player.stamina - delta * 0.24);
      faceDirection(player, player.vx, player.vz);
    } else {
      player.vx *= Math.pow(0.003, delta);
      player.vz *= Math.pow(0.003, delta);
    }
    if (!sprinting) player.stamina = Math.min(1, player.stamina + delta * 0.12);
  }

  function readLocalSprint() {
    return keys.has("ShiftLeft") || keys.has("ShiftRight");
  }

  function readLocalMoveInput() {
    let x = virtualMove.x;
    let z = virtualMove.z;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) z -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) z += 1;
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z, length: Math.min(1, length) };
  }

  function updateAiPlayer(player, delta) {
    if (!isPlayerAvailable(player)) return;
    const carrier = getCarrier();
    const goalX =
      player.team === "home" ? FIELD.halfLength - 0.7 : -FIELD.halfLength + 0.7;
    const ownGoalX = -goalX;
    const nearest = nearestTeammateToBall(player.team);
    let targetX = player.homeX;
    let targetZ = player.homeZ;
    let speed = player.speed;

    if (player.role === "门将") {
      targetX = ownGoalX + (player.team === "home" ? 1.3 : -1.3);
      const tracking = 0.56 + player.stats.goalkeeping * 0.0016;
      targetZ = clamp(
        state.ball.z * tracking,
        -FIELD.goalHalfWidth + 0.25,
        FIELD.goalHalfWidth - 0.25,
      );
      speed = player.speed * (0.84 + player.stats.goalkeeping * 0.0008);
      if (
        carrier?.team !== player.team &&
        carrier &&
        Math.abs(carrier.x - ownGoalX) < 4.3 &&
        player.kickCooldown <= 0
      ) {
        const direction = normalize(state.ball.x - player.x, state.ball.z - player.z);
        const saveReach = 1.22 + player.stats.goalkeeping * 0.004;
        if (Math.hypot(state.ball.x - player.x, state.ball.z - player.z) < saveReach) {
          kickBall(player, direction, 8.4 + player.stats.goalkeeping * 0.035, 1.8);
          return;
        }
      }
    } else if (carrier === player) {
      const lane = clamp(player.z * 0.62 + Math.sin(state.visualTime * 1.1 + player.slot) * 1.2, -3.8, 3.8);
      targetX = goalX;
      targetZ = lane;
      speed = player.speed * dribbleSpeedMultiplier(player.stats.dribbling);

      const opponentNear = players.find(
        (other) =>
          other.team !== player.team &&
          Math.hypot(other.x - player.x, other.z - player.z) < 1.5,
      );
      if (
        opponentNear &&
        player.aiPassCooldown <= 0 &&
        Math.abs(player.x - goalX) > 5.2
      ) {
        const teammate = findOpenTeammate(player);
        if (teammate) {
          tryPass(player, teammate);
          player.aiPassCooldown = 1.7;
          return;
        }
      }

      if (Math.abs(player.x - goalX) < 8.7 && player.kickCooldown <= 0) {
        tryShoot(player, 0.2 + Math.random() * 0.58);
        return;
      }
    } else if (carrier?.team === player.team) {
      const attackingDirection = player.team === "home" ? 1 : -1;
      targetX = clamp(state.ball.x + attackingDirection * (player.slot === 2 ? 2.8 : 5.4), -14, 14);
      targetZ = player.slot === 1 ? -4.2 : player.slot === 2 ? 4.1 : player.z * 0.6;
    } else if (!carrier || carrier.team !== player.team) {
      if (nearest?.key === player.key) {
        targetX = state.ball.x;
        targetZ = state.ball.z;
        speed = player.speed * (1 + player.stats.defense / 520);
      } else {
        const ballFactor = player.role === "后卫" ? 0.42 : 0.6;
        targetX = state.ball.x * ballFactor + ownGoalX * (1 - ballFactor) * 0.58;
        targetZ = clamp(state.ball.z * 0.5 + (player.slot === 1 ? -3.1 : player.slot === 2 ? 3.1 : 0), -7.6, 7.6);
      }
    }

    if (carrier && carrier.team !== player.team) {
      const distanceToCarrier = Math.hypot(carrier.x - player.x, carrier.z - player.z);
      if ((nearest?.key === player.key || distanceToCarrier < 2.4) && player.role !== "门将") {
        targetX = carrier.x;
        targetZ = carrier.z;
        speed = player.speed * (1 + player.stats.defense / 480);
      }
    }

    const direction = normalize(targetX - player.x, targetZ - player.z);
    const arrival = Math.min(1, Math.hypot(targetX - player.x, targetZ - player.z) / 1.2);
    player.vx += (direction.x * speed * arrival - player.vx) * Math.min(1, delta * 7.5);
    player.vz += (direction.z * speed * arrival - player.vz) * Math.min(1, delta * 7.5);
    if (Math.hypot(player.vx, player.vz) > 0.22) faceDirection(player, player.vx, player.vz);
  }

  function nearestTeammateToBall(team) {
    return players
      .filter(
        (player) =>
          player.team === team &&
          player.role !== "门将" &&
          isPlayerAvailable(player),
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - state.ball.x, a.z - state.ball.z) -
          Math.hypot(b.x - state.ball.x, b.z - state.ball.z),
      )[0];
  }

  function findOpenTeammate(player) {
    const direction = player.team === "home" ? 1 : -1;
    return players
      .filter(
        (other) =>
          other.team === player.team &&
          other.key !== player.key &&
          isPlayerAvailable(other),
      )
      .sort((a, b) => {
        const aScore = (a.x - player.x) * direction - Math.abs(a.z - player.z) * 0.25;
        const bScore = (b.x - player.x) * direction - Math.abs(b.z - player.z) * 0.25;
        return bScore - aScore;
      })[0];
  }

  function resolvePlayerCollisions() {
    for (let i = 0; i < players.length; i += 1) {
      for (let j = i + 1; j < players.length; j += 1) {
        const a = players[i];
        const b = players[j];
        if (!isPlayerAvailable(a) || !isPlayerAvailable(b)) continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let distance = Math.hypot(dx, dz);
        const minimum = 0.74;
        if (distance > 0 && distance < minimum) {
          dx /= distance;
          dz /= distance;
          const overlap = (minimum - distance) * 1.02;
          const aShare = clamp(
            0.5 + (b.stats.physical - a.stats.physical) / 500,
            0.27,
            0.73,
          );
          a.x -= dx * overlap * aShare;
          a.z -= dz * overlap * aShare;
          b.x += dx * overlap * (1 - aShare);
          b.z += dz * overlap * (1 - aShare);
        }
      }
    }
  }

  function updatePossession(delta) {
    let carrier = getCarrier();
    if (carrier && !isPlayerAvailable(carrier)) {
      state.carrierKey = null;
      carrier = null;
    }
    if (carrier) {
      for (const player of players) {
        if (player.team === carrier.team || !isPlayerAvailable(player)) {
          player.tackleCharge = 0;
          continue;
        }
        const distance = Math.hypot(player.x - state.ball.x, player.z - state.ball.z);
        const tackleRange = 0.54 + player.stats.defense * 0.0009;
        if (distance < tackleRange && state.ball.y < 0.82 && state.ball.pickupLock <= 0) {
          player.tackleCharge += delta;
          const controlledBonus = carrier.controlled || player.controlled ? 0.08 : 0;
          const required = clamp(
            0.34 +
              carrier.stats.dribbling * 0.002 -
              player.stats.defense * 0.0014 +
              controlledBonus,
            0.2,
            0.72,
          );
          if (player.tackleCharge >= required) {
            if (Math.random() < foulChance(player, carrier)) {
              commitFoul(player, carrier);
            } else {
              giveBall(player);
              audio.tackle();
              showNotice("抢断了", 520);
            }
            player.tackleCharge = 0;
            break;
          }
        } else {
          player.tackleCharge = Math.max(0, player.tackleCharge - delta * 2.2);
        }
      }
      return;
    }

    if (state.ball.pickupLock > 0 || state.ball.y > 0.92) return;
    let closest = null;
    let closestDistance = 0.69;
    for (const player of players) {
      if (!isPlayerAvailable(player)) continue;
      const distance = Math.hypot(player.x - state.ball.x, player.z - state.ball.z);
      const ownGoalX = player.team === "home" ? -FIELD.halfLength : FIELD.halfLength;
      const keeperBonus =
        player.role === "门将" && Math.abs(player.x - ownGoalX) < 5
          ? player.stats.goalkeeping * 0.0022
          : 0;
      if (distance < closestDistance + keeperBonus && player.kickCooldown < 0.4) {
        closest = player;
        closestDistance = distance - keeperBonus;
      }
    }
    if (closest) giveBall(closest);
  }

  function giveBall(player) {
    if (!player || !isPlayerAvailable(player)) return false;
    state.carrierKey = player.key;
    state.ball.pickupLock = 0.22;
    state.ball.vy = 0;
    state.ball.y = Math.max(0.32, state.ball.y);
    player.kickCooldown = Math.max(player.kickCooldown, 0.25);
    if (state.teacherActive && state.mode === "playing") {
      finishSmallMatch(
        player.team === "home" ? "away" : "home",
        `德育老师出现后，${player.name} 拿到了球`,
      );
      return false;
    }
    return true;
  }

  function foulChance(offender, victim) {
    const defenseGap = Math.max(0, 78 - offender.stats.defense);
    return clamp(
      0.055 + defenseGap * 0.006 + victim.stats.dribbling * 0.0008,
      0.055,
      0.64,
    );
  }

  function commitFoul(offender, victim) {
    if (!isPlayerAvailable(offender) || !isPlayerAvailable(victim)) return;
    offender.tackleCharge = 0;
    offender.fouls += 1;
    const injuryChance = clamp(
      0.08 +
        Math.max(0, 78 - victim.stats.physical) * 0.004 +
        Math.max(0, offender.stats.strength - victim.stats.physical) * 0.0025,
      0.06,
      0.5,
    );
    const injured = Math.random() < injuryChance;
    if (injured) {
      victim.injuredRemaining = 15;
      victim.vx = 0;
      victim.vz = 0;
      victim.x = victim.team === "home" ? -FIELD.halfLength + 1.1 : FIELD.halfLength - 1.1;
      victim.z = FIELD.halfWidth + 0.45;
    }
    const ejected = offender.fouls >= 3;
    if (ejected) {
      offender.ejected = true;
      offender.vx = 0;
      offender.vz = 0;
      offender.x = offender.team === "home" ? -FIELD.halfLength + 1.1 : FIELD.halfLength - 1.1;
      offender.z = -FIELD.halfWidth - 0.45;
    }

    state.carrierKey = null;
    state.ball.pickupLock = 0.7;
    const replacement = nearestAvailableTeammate(victim.team, victim);
    if (replacement) {
      giveBall(replacement);
    } else {
      state.ball.x = victim.x;
      state.ball.z = victim.z;
      state.ball.y = 0.32;
      state.ball.vx = 0;
      state.ball.vz = 0;
      state.ball.vy = 0;
    }
    audio.tackle();
    if (state.mode === "playing") {
      const injuryText = injured ? `，${victim.name} 受伤 15 秒` : "";
      const ejectText = ejected ? "，达到 3 次犯规被罚下" : "";
      showNotice(
        `${offender.name} 抢断犯规${injuryText}${ejectText}`,
        1500,
      );
    }
  }

  function nearestAvailableTeammate(team, excluded) {
    return players
      .filter(
        (player) =>
          player.team === team &&
          player.key !== excluded?.key &&
          isPlayerAvailable(player),
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - excluded.x, a.z - excluded.z) -
          Math.hypot(b.x - excluded.x, b.z - excluded.z),
      )[0] || null;
  }

  function isPlayerAvailable(player) {
    return Boolean(player && !player.ejected && player.injuredRemaining <= 0);
  }

  function updatePlayerInjury(player, delta) {
    if (player.ejected || player.injuredRemaining <= 0) return;
    player.injuredRemaining = Math.max(0, player.injuredRemaining - delta);
    if (player.injuredRemaining > 0) return;
    player.x = player.homeX;
    player.z = player.homeZ;
    player.vx = 0;
    player.vz = 0;
    player.kickCooldown = 0.35;
    if (state.mode === "playing") showNotice(`${player.name} 伤停结束，回到场上`, 800);
  }

  function updateTeacherEvents() {
    if (state.mode !== "playing" || state.teacherActive) return;
    const event = state.teacherEvents.find(
      (candidate) => !candidate.triggered && state.time <= candidate.at,
    );
    if (!event) return;
    event.triggered = true;
    state.teacherActive = true;
    state.teacherElapsed = 0;
    showNotice("德育老师从围墙外走进来了！谁拿球，谁的队伍本局判负。", 2200);
    audio.brawl();
    const carrier = getCarrier();
    if (carrier && isPlayerAvailable(carrier)) {
      finishSmallMatch(
        carrier.team === "home" ? "away" : "home",
        `德育老师出现时，${carrier.name} 正拿着球`,
      );
    }
  }

  function getCarrier() {
    if (!state.carrierKey) return null;
    return players.find((player) => player.key === state.carrierKey) || null;
  }

  function updateBall(delta) {
    const carrier = getCarrier();
    if (carrier) {
      const forwardX = Math.cos(carrier.facing);
      const forwardZ = -Math.sin(carrier.facing);
      const pace = Math.hypot(carrier.vx, carrier.vz);
      const lead =
        0.54 +
        carrier.stats.dribbling * 0.0012 +
        Math.min(0.16, pace * 0.02);
      const targetX = carrier.x + forwardX * lead;
      const targetZ = carrier.z + forwardZ * lead;
      const blend = Math.min(1, delta * 17);
      state.ball.x += (targetX - state.ball.x) * blend;
      state.ball.z += (targetZ - state.ball.z) * blend;
      state.ball.y = 0.32 + Math.sin(state.visualTime * 12) * 0.025;
      state.ball.vx = carrier.vx;
      state.ball.vz = carrier.vz;
      if (pace > 0.3) state.ball.spin += delta * pace * 0.9;
      return;
    }

    state.ball.vy -= 9.8 * delta;
    state.ball.x += state.ball.vx * delta;
    state.ball.y += state.ball.vy * delta;
    state.ball.z += state.ball.vz * delta;

    const groundDrag = Math.pow(0.986, delta * 60);
    state.ball.vx *= groundDrag;
    state.ball.vz *= groundDrag;
    state.ball.spin += Math.hypot(state.ball.vx, state.ball.vz) * delta * 1.25;

    if (state.ball.y < 0.32) {
      state.ball.y = 0.32;
      if (Math.abs(state.ball.vy) > 0.8) state.ball.vy *= -0.46;
      else state.ball.vy = 0;
      state.ball.vx *= 0.94;
      state.ball.vz *= 0.94;
    }

    if (checkGoal()) return;
    handleWallCollisions();
  }

  function handleWallCollisions() {
    if (state.mode !== "playing") return;
    const halfX = FIELD.halfLength - 0.34;
    const halfZ = FIELD.halfWidth - 0.32;

    if (Math.abs(state.ball.z) > halfZ) {
      if (state.ball.y > FIELD.wallHeight - 0.08) {
        startWallIncident();
        return;
      }
      state.ball.z = Math.sign(state.ball.z) * halfZ;
      state.ball.vz *= -0.68;
      state.ball.vx *= 0.9;
    }

    if (Math.abs(state.ball.x) > halfX) {
      const inGoalMouth =
        Math.abs(state.ball.z) < FIELD.goalHalfWidth - 0.08 &&
        state.ball.y < FIELD.goalHeight - 0.06;
      if (inGoalMouth) {
        checkGoal();
        return;
      }
      if (state.ball.y > FIELD.wallHeight - 0.08) {
        startWallIncident();
        return;
      }
      state.ball.x = Math.sign(state.ball.x) * halfX;
      state.ball.vx *= -0.62;
      state.ball.vz *= 0.82;
    }
  }

  function checkGoal() {
    if (Math.abs(state.ball.x) < FIELD.halfLength - 0.12) return false;
    if (Math.abs(state.ball.z) > FIELD.goalHalfWidth - 0.08) return false;
    if (state.ball.y > FIELD.goalHeight - 0.08) return false;

    const scoringTeam = state.ball.x > 0 ? "home" : "away";
    state.carrierKey = null;
    state.mode = "goal";
    state.goalTimer = 2.15;
    state.kickoffTeam = scoringTeam === "home" ? "away" : "home";
    state.cameraShake = 1;

    if (scoringTeam === "home") state.homeScore += 1;
    else state.awayScore += 1;

    updateHud();
    animateGoal(scoringTeam);
    showNotice(
      scoringTeam === "home" ? "A队踢进喷漆球门！" : "B队踢进喷漆球门！",
      1500,
    );
    return true;
  }

  function updateGoalBall(delta) {
    state.ball.y = Math.max(0.32, state.ball.y - delta * 0.45);
    state.ball.x *= Math.pow(0.15, delta);
    state.ball.z *= Math.pow(0.15, delta);
    state.ball.spin += delta;
  }

  function tryShoot(player, holdPower) {
    if (state.mode !== "playing") return;
    const charge = clamp(Number(holdPower) || 0, 0, 1);
    const carrier = getCarrier();
    const distanceToBall = Math.hypot(player.x - state.ball.x, player.z - state.ball.z);

    if (carrier && carrier.team !== player.team && distanceToBall < 1.38) {
      giveBall(player);
      audio.tackle();
      showNotice("抢断了", 520);
      return;
    }

    if (carrier !== player && distanceToBall > 1.5) return;
    if (player.kickCooldown > 0) return;

    const input = movementForPlayer(player);
    let direction;
    if (input.length > 0.15) {
      direction = { x: Math.cos(player.facing), z: -Math.sin(player.facing) };
    } else {
      const goalX = player.team === "home" ? FIELD.halfLength : -FIELD.halfLength;
      direction = normalize(goalX - state.ball.x, -state.ball.z * 0.18);
    }
    const shot = createShotProfile(player, charge);
    const wild = Math.random() < shot.wildChance;
    const power = wild ? shot.wildPower : shot.normalPower;
    const lift = wild ? shot.wildLift : shot.normalLift;
    if (wild) {
      const jitter = (Math.random() - 0.5) * shot.wildSpray;
      const baseAngle = Math.atan2(direction.z, direction.x) + jitter;
      direction = { x: Math.cos(baseAngle), z: Math.sin(baseAngle) };
    }
    kickBall(player, direction, power, lift);
    if (wild) {
      const overWallText =
        charge > 0.62 ? `${player.name} 发力过猛，球朝围墙外飞了！` : `${player.name} 这脚踢得有点失控！`;
      showNotice(overWallText, 1000);
    } else if (charge > 0.82 && player.controlled) {
      showNotice("满力射门，下一次再久一点就容易踢飞。", 820);
    }
  }

  function tryPass(player, forcedTarget) {
    if (state.mode !== "playing") return;
    if (player.controlled && getCarrier() !== player) return;
    if (player.kickCooldown > 0) return;

    const target = forcedTarget || choosePassTarget(player);
    if (!target) return;

    const direction = normalize(target.x - state.ball.x, target.z - state.ball.z);
    const distance = Math.hypot(target.x - state.ball.x, target.z - state.ball.z);
    kickBall(
      player,
      direction,
      clamp(distance * 0.95 + 4.6, 7.5, 13),
      clamp(distance * 0.06, 0.45, 1.2),
    );
    if (player.controlled) showNotice(`传给 ${target.name}`, 560);
  }

  function choosePassTarget(player) {
    const input = movementForPlayer(player);
    const aim =
      input.length > 0.1 ? input : { x: Math.cos(player.facing), z: -Math.sin(player.facing) };
    let best = null;
    let bestScore = -Infinity;
    for (const teammate of players) {
      if (teammate.team !== player.team || teammate.key === player.key) continue;
      const dx = teammate.x - player.x;
      const dz = teammate.z - player.z;
      const distance = Math.hypot(dx, dz) || 0.01;
      const alignment = (dx * aim.x + dz * aim.z) / distance;
      const score =
        alignment * 2.2 -
        distance * 0.025 +
        (player.team === "home" ? dx * 0.03 : -dx * 0.03);
      if (score > bestScore) {
        bestScore = score;
        best = teammate;
      }
    }
    return best;
  }

  function movementForPlayer(player) {
    if (player.controlType === "local") return readLocalMoveInput();
    if (player.controlType === "remote") {
      const input = remoteControls.get(player.remoteMemberId)?.input || emptyInput();
      return {
        x: input.moveX,
        z: input.moveZ,
        length: Math.min(1, Math.hypot(input.moveX, input.moveZ)),
      };
    }
    return { x: Math.cos(player.facing), z: -Math.sin(player.facing), length: 0 };
  }

  function kickBall(player, direction, power, lift) {
    const length = Math.hypot(direction.x, direction.z) || 1;
    state.carrierKey = null;
    state.ball.x = player.x + (direction.x / length) * 0.62;
    state.ball.z = player.z + (direction.z / length) * 0.62;
    state.ball.y = Math.max(0.32, state.ball.y);
    state.ball.vx = (direction.x / length) * power;
    state.ball.vz = (direction.z / length) * power;
    state.ball.vy = lift;
    state.ball.pickupLock = 0.25;
    state.ball.lastKickerKey = player.key;
    player.kickCooldown = 0.52;
    if (player.controlled) audio.kick();
    else audio.pass();
  }

  function beginShootCharge() {
    if (state.mode !== "playing" || localShootCharge.active) return;
    const player = localControlledPlayer();
    if (!player || !isPlayerAvailable(player)) return;
    localShootCharge.active = true;
    localShootCharge.value = 0.08;
    state.shootCharging = true;
    state.shootPower = localShootCharge.value;
    updateShootPowerUi();
  }

  function advanceShootCharge(delta) {
    if (!localShootCharge.active) {
      updateShootPowerUi();
      return;
    }
    if (state.mode !== "playing") {
      cancelShootCharge();
      return;
    }
    localShootCharge.value = clamp(
      localShootCharge.value + delta / 1.35,
      0,
      1,
    );
    state.shootPower = localShootCharge.value;
    updateShootPowerUi();
  }

  function releaseShootCharge() {
    if (!localShootCharge.active) return;
    const power = clamp(localShootCharge.value, 0.12, 1);
    localShootCharge.active = false;
    state.shootCharging = false;
    state.shootPower = 0;
    updateShootPowerUi();
    if (state.mode === "playing") requestShoot(power);
  }

  function cancelShootCharge() {
    localShootCharge.active = false;
    localShootCharge.value = 0;
    state.shootCharging = false;
    state.shootPower = 0;
    updateShootPowerUi();
  }

  function updateShootPowerUi() {
    if (!ui.shootPowerShell || !ui.shootPowerFill) return;
    const power = localShootCharge.active
      ? clamp(localShootCharge.value, 0, 1)
      : 0;
    ui.shootPowerShell.classList.toggle(
      "is-active",
      localShootCharge.active && state.mode === "playing",
    );
    ui.shootPowerFill.style.transform = `scaleX(${power.toFixed(3)})`;
    if (ui.shootPowerLabel) {
      ui.shootPowerLabel.textContent = localShootCharge.active
        ? `射门力量 ${Math.round(power * 100)}%`
        : "射门力量";
    }
  }

  function requestShoot(holdPower) {
    if (state.mode !== "playing") return;
    const power = clamp(Number(holdPower) || 0, 0.12, 1);
    if (matchRole === "guest") {
      localActionSequence.shoot += 1;
      localActionSequence.shootPower = power;
      inputSendTimer = 0;
      window.FootballNetwork?.sendInput(collectLocalInput());
      return;
    }
    const player = localControlledPlayer();
    if (player) tryShoot(player, power);
  }

  function requestPass() {
    if (state.mode !== "playing") return;
    if (matchRole === "guest") {
      localActionSequence.pass += 1;
      inputSendTimer = 0;
      window.FootballNetwork?.sendInput(collectLocalInput());
      return;
    }
    const player = localControlledPlayer();
    if (player) tryPass(player);
  }

  function collectLocalInput() {
    const movement = readLocalMoveInput();
    return {
      moveX: movement.x,
      moveZ: movement.z,
      sprint: readLocalSprint(),
      shootSeq: localActionSequence.shoot,
      passSeq: localActionSequence.pass,
      shootPower: localActionSequence.shootPower,
    };
  }

  function receiveRemoteInput(memberId, input) {
    const control = remoteControls.get(memberId);
    if (!control) return;
    control.input = {
      moveX: clamp(Number(input.moveX) || 0, -1, 1),
      moveZ: clamp(Number(input.moveZ) || 0, -1, 1),
      sprint: Boolean(input.sprint),
      shootSeq: Math.max(0, Math.floor(Number(input.shootSeq) || 0)),
      passSeq: Math.max(0, Math.floor(Number(input.passSeq) || 0)),
      shootPower: clamp(Number(input.shootPower) || 0, 0, 1),
    };
  }

  function consumeRemoteActions() {
    if (matchRole !== "host") return;
    for (const control of remoteControls.values()) {
      const player = players.find((candidate) => candidate.key === control.playerKey);
      if (!player) continue;
      const shootRequested = control.input.shootSeq > control.lastShootSeq;
      const passRequested = control.input.passSeq > control.lastPassSeq;
      control.lastShootSeq = control.input.shootSeq;
      control.lastPassSeq = control.input.passSeq;
      if (state.mode !== "playing") continue;
      if (passRequested) tryPass(player);
      if (shootRequested) tryShoot(player, control.input.shootPower);
    }
  }

  function handleRemoteCommand(memberId, command) {
    if (matchRole !== "host" || state.mode === "start") return;
    const member = onlineRoom?.members?.find((candidate) => candidate.id === memberId);
    if (!member) return;
    if (command && typeof command === "object") {
      if (command.type === "keeper-choice") {
        setRemoteKeeperChoice(memberId, command.choice);
      } else if (command.type === "penalty-direction") {
        recordPenaltyChoice(member.team, command.direction);
      }
      return;
    }
    if (command === "pause") {
      showNotice(`${member.name} 请求暂停`, 800);
      pauseMatch();
    } else if (command === "resume") {
      resumeMatch();
    } else if (command === "restart") {
      showNotice(`${member.name} 请求重新开始`, 900);
      beginMatch();
    }
  }

  function startWallIncident() {
    if (state.mode !== "playing") return;
    const kicker =
      players.find((player) => player.key === state.ball.lastKickerKey) || human;
    state.mode = "incident";
    state.carrierKey = null;
    state.cameraShake = 1;
    state.incident = {
      timer: 3.5,
      total: 3.5,
      kickerKey: kicker.key,
      seed: Math.random() * 10,
    };
    ui.incidentText.textContent = `${kicker.name} 把球踢飞了，大家围了上来`;
    ui.incidentBanner.classList.add("show");
    audio.brawl();
    showNotice("球飞出围墙！", 1200);
  }

  function updateIncident(delta) {
    const incident = state.incident;
    if (!incident) {
      state.mode = "kickoff";
      return;
    }
    incident.timer = Math.max(0, incident.timer - delta);
    const kicker = players.find((player) => player.key === incident.kickerKey) || human;
    const crowd = players.filter(
      (player) => player.key !== kicker.key && isPlayerAvailable(player),
    );
    kicker.vx = 0;
    kicker.vz = 0;
    kicker.facing += delta * 0.8;
    state.cameraShake = Math.max(0.15, incident.timer / incident.total);

    crowd.forEach((player, index) => {
      const angle = (index / crowd.length) * Math.PI * 2 + incident.seed * 0.05;
      const radius = 0.92 + Math.sin(state.visualTime * 5 + index) * 0.06;
      const targetX = clamp(kicker.x + Math.cos(angle) * radius, -FIELD.halfLength + 0.7, FIELD.halfLength - 0.7);
      const targetZ = clamp(kicker.z + Math.sin(angle) * radius, -FIELD.halfWidth + 0.7, FIELD.halfWidth - 0.7);
      player.x += (targetX - player.x) * Math.min(1, delta * 8);
      player.z += (targetZ - player.z) * Math.min(1, delta * 8);
      player.vx = Math.sin(state.visualTime * 22 + index) * 0.5;
      player.vz = Math.cos(state.visualTime * 19 + index) * 0.5;
      faceDirection(player, kicker.x - player.x, kicker.z - player.z);
    });
    state.ball.spin += delta * 2;

    if (incident.timer <= 0) {
      const kickerTeam = kicker.team;
      state.incident = null;
      state.mode = "kickoff";
      state.countdown = 1.2;
      state.kickoffLabelShown = false;
      state.kickoffTeam = kickerTeam === "home" ? "away" : "home";
      alignPlayersForKickoff(state.kickoffTeam, true);
      hideIncidentBanner();
      showNotice("散开，继续上课。", 1000);
    }
  }

  function hideIncidentBanner() {
    ui.incidentBanner.classList.remove("show");
  }

  function serializeSnapshot() {
    return {
      version: 3,
      mode: state.mode,
      previousMode: state.previousMode,
      time: state.time,
      countdown: state.countdown,
      goalTimer: state.goalTimer,
      homeScore: state.homeScore,
      awayScore: state.awayScore,
      seriesWins: {
        home: state.seriesWins.home,
        away: state.seriesWins.away,
      },
      smallMatchNumber: state.smallMatchNumber,
      smallResolved: state.smallResolved,
      kickoffTeam: state.kickoffTeam,
      carrierKey: state.carrierKey,
      kickoffLabelShown: state.kickoffLabelShown,
      prematch: {
        timer: state.prematch?.timer || 0,
      },
      penalty: state.penalty
        ? {
            round: state.penalty.round,
            phase: state.penalty.phase,
            homeScore: state.penalty.homeScore,
            awayScore: state.penalty.awayScore,
            homeChoice: state.penalty.homeChoice,
            awayChoice: state.penalty.awayChoice,
            stage: state.penalty.stage,
            timer: state.penalty.timer,
            choiceTimer: state.penalty.choiceTimer,
            message: state.penalty.message,
            resultScored: state.penalty.resultScored,
          }
        : null,
      smallBreak: state.smallBreak
        ? {
            winner: state.smallBreak.winner,
            reason: state.smallBreak.reason,
            timer: state.smallBreak.timer,
            seriesOver: state.smallBreak.seriesOver,
          }
        : null,
      teacherEvents: state.teacherEvents.map((event) => ({
        at: event.at,
        triggered: event.triggered,
      })),
      teacherActive: state.teacherActive,
      teacherElapsed: state.teacherElapsed,
      noticeText: ui.notification.textContent,
      noticeDuration: state.noticeTimer,
      noticeVisible: ui.notification.classList.contains("visible"),
      noticeVersion: state.noticeVersion,
      incident: state.incident
        ? {
            timer: state.incident.timer,
            total: state.incident.total,
            kickerKey: state.incident.kickerKey,
            seed: state.incident.seed,
          }
        : null,
      players: players.map((player) => ({
        key: player.key,
        team: player.team,
        slot: player.slot,
        name: player.name,
        role: player.role,
        controlType: player.controlType,
        stats: copyStats(player.stats),
        x: player.x,
        z: player.z,
        vx: player.vx,
        vz: player.vz,
        facing: player.facing,
        stamina: player.stamina,
        kickCooldown: player.kickCooldown,
        tackleCharge: player.tackleCharge,
        fouls: player.fouls,
        ejected: player.ejected,
        injuredRemaining: player.injuredRemaining,
        keeperChoice: player.keeperChoice,
      })),
      ball: {
        x: state.ball.x,
        y: state.ball.y,
        z: state.ball.z,
        vx: state.ball.vx,
        vy: state.ball.vy,
        vz: state.ball.vz,
        spin: state.ball.spin,
        pickupLock: state.ball.pickupLock,
        lastKickerKey: state.ball.lastKickerKey,
      },
    };
  }

  function applySnapshot(snapshot) {
    if (!snapshot || snapshot.version !== 3) return;
    state.lastSnapshotAt = performance.now();
    const oldMode = state.mode;
    const oldHomeScore = state.homeScore;
    const oldAwayScore = state.awayScore;
    const validModes = [
      "start",
      "prematch",
      "kickoff",
      "playing",
      "goal",
      "incident",
      "penalty",
      "smallBreak",
      "paused",
      "ended",
    ];
    state.mode = validModes.includes(snapshot.mode) ? snapshot.mode : "playing";
    state.previousMode = validModes.includes(snapshot.previousMode)
      ? snapshot.previousMode
      : "playing";
    state.time = Number(snapshot.time) || 0;
    state.countdown = Number(snapshot.countdown) || 0;
    state.goalTimer = Number(snapshot.goalTimer) || 0;
    state.homeScore = Number(snapshot.homeScore) || 0;
    state.awayScore = Number(snapshot.awayScore) || 0;
    state.seriesWins = {
      home: Math.max(0, Math.floor(Number(snapshot.seriesWins?.home) || 0)),
      away: Math.max(0, Math.floor(Number(snapshot.seriesWins?.away) || 0)),
    };
    state.smallMatchNumber = Math.max(
      1,
      Math.floor(Number(snapshot.smallMatchNumber) || 1),
    );
    state.smallResolved = Boolean(snapshot.smallResolved);
    state.kickoffTeam = snapshot.kickoffTeam === "away" ? "away" : "home";
    state.carrierKey = snapshot.carrierKey || null;
    state.kickoffLabelShown = Boolean(snapshot.kickoffLabelShown);
    state.prematch = {
      timer: Math.max(0, Number(snapshot.prematch?.timer) || 0),
    };
    state.penalty = snapshot.penalty
      ? {
          round: Math.max(1, Math.floor(Number(snapshot.penalty.round) || 1)),
          phase: snapshot.penalty.phase === "away" ? "away" : "home",
          homeScore: Math.max(0, Math.floor(Number(snapshot.penalty.homeScore) || 0)),
          awayScore: Math.max(0, Math.floor(Number(snapshot.penalty.awayScore) || 0)),
          homeChoice: ["left", "middle", "right"].includes(snapshot.penalty.homeChoice)
            ? snapshot.penalty.homeChoice
            : null,
          awayChoice: ["left", "middle", "right"].includes(snapshot.penalty.awayChoice)
            ? snapshot.penalty.awayChoice
            : null,
          stage: snapshot.penalty.stage === "result" ? "result" : "choosing",
          timer: Math.max(0, Number(snapshot.penalty.timer) || 0),
          choiceTimer: Math.max(0, Number(snapshot.penalty.choiceTimer) || 0),
          message: String(snapshot.penalty.message || ""),
          resultScored: Boolean(snapshot.penalty.resultScored),
        }
      : null;
    state.smallBreak = snapshot.smallBreak
      ? {
          winner: snapshot.smallBreak.winner === "away" ? "away" : "home",
          reason: String(snapshot.smallBreak.reason || "本局结束"),
          timer: Math.max(0, Number(snapshot.smallBreak.timer) || 0),
          seriesOver: Boolean(snapshot.smallBreak.seriesOver),
        }
      : null;
    state.teacherEvents = Array.isArray(snapshot.teacherEvents)
      ? snapshot.teacherEvents
          .map((event) => ({
            at: clamp(Number(event?.at) || 0, 0, 180),
            triggered: Boolean(event?.triggered),
          }))
          .sort((a, b) => b.at - a.at)
      : [];
    state.teacherActive = Boolean(snapshot.teacherActive);
    state.teacherElapsed = Math.max(0, Number(snapshot.teacherElapsed) || 0);
    state.incident = snapshot.incident
      ? {
          timer: Math.max(0, Number(snapshot.incident.timer) || 0),
          total: Math.max(0.01, Number(snapshot.incident.total) || 3.5),
          kickerKey: String(snapshot.incident.kickerKey || ""),
          seed: Number(snapshot.incident.seed) || 0,
        }
      : null;

    if (Array.isArray(snapshot.players)) {
      for (const remotePlayer of snapshot.players) {
        const player = players.find((candidate) => candidate.key === remotePlayer.key);
        if (!player) continue;
        const isLocalSeat =
          matchRole === "guest" &&
          player.team === localTeam &&
          player.slot === localSlot;
        player.name = String(remotePlayer.name || player.name);
        player.role = ROLE_NAMES.includes(remotePlayer.role)
          ? remotePlayer.role
          : player.role;
        player.controlType = isLocalSeat
          ? "local"
          : remotePlayer.controlType === "ai"
            ? "ai"
            : remotePlayer.controlType === "local" ||
                remotePlayer.controlType === "remote"
              ? "remote"
              : player.controlType;
        if (remotePlayer.stats) {
          player.stats = sanitizeStats(remotePlayer.stats);
          player.speed = speedForStat(player.stats.speed);
        }
        player.x = Number(remotePlayer.x) || 0;
        player.z = Number(remotePlayer.z) || 0;
        player.vx = Number(remotePlayer.vx) || 0;
        player.vz = Number(remotePlayer.vz) || 0;
        player.facing = Number(remotePlayer.facing) || 0;
        player.stamina = clamp(Number(remotePlayer.stamina) || 0, 0, 1);
        player.kickCooldown = Math.max(0, Number(remotePlayer.kickCooldown) || 0);
        player.tackleCharge = Math.max(0, Number(remotePlayer.tackleCharge) || 0);
        player.fouls = Math.max(0, Math.floor(Number(remotePlayer.fouls) || 0));
        player.ejected = Boolean(remotePlayer.ejected);
        player.injuredRemaining = Math.max(
          0,
          Number(remotePlayer.injuredRemaining) || 0,
        );
        player.keeperChoice =
          remotePlayer.keeperChoice === true
            ? true
            : remotePlayer.keeperChoice === false
              ? false
              : null;
      }
    }
    if (snapshot.ball) {
      state.ball.x = Number(snapshot.ball.x) || 0;
      state.ball.y = Number(snapshot.ball.y) || 0.32;
      state.ball.z = Number(snapshot.ball.z) || 0;
      state.ball.vx = Number(snapshot.ball.vx) || 0;
      state.ball.vy = Number(snapshot.ball.vy) || 0;
      state.ball.vz = Number(snapshot.ball.vz) || 0;
      state.ball.spin = Number(snapshot.ball.spin) || 0;
      state.ball.pickupLock = Math.max(0, Number(snapshot.ball.pickupLock) || 0);
      state.ball.lastKickerKey = snapshot.ball.lastKickerKey || null;
    }

    const incidentActive = state.mode === "incident" && state.incident;
    if (oldMode !== "incident" && incidentActive) audio.brawl();
    ui.incidentBanner.classList.toggle("show", Boolean(incidentActive));
    if (incidentActive) {
      const kicker = players.find((player) => player.key === state.incident.kickerKey);
      ui.incidentText.textContent = `${kicker?.name || "有人"} 把球踢飞了，大家围了上来`;
      state.cameraShake = Math.max(0.15, state.incident.timer / state.incident.total);
    }

    if (state.homeScore > oldHomeScore) {
      state.cameraShake = 1;
      animateGoal("home");
    } else if (state.awayScore > oldAwayScore) {
      state.cameraShake = 1;
      animateGoal("away");
    }

    if (oldMode === "start" && state.mode !== "start") audio.schoolStart();
    if (oldMode !== "ended" && state.mode === "ended") audio.schoolEnd();

    human = playerAt(localTeam, localSlot);
    updateHud();
    syncMatchScreens();
    applyRemoteNotice(snapshot);
    updateConnectionBadge("ready");
  }

  function applyRemoteNotice(snapshot) {
    const version = Math.max(0, Math.floor(Number(snapshot.noticeVersion) || 0));
    if (version <= lastRemoteNoticeVersion) return;
    lastRemoteNoticeVersion = version;
    state.noticeVersion = version;
    state.noticeTimer = Math.max(0, Number(snapshot.noticeDuration) || 0);
    clearTimeout(noticeTimeout);
    if (snapshot.noticeVisible && snapshot.noticeText) {
      ui.notification.textContent = String(snapshot.noticeText);
      ui.notification.classList.add("visible");
      noticeTimeout = window.setTimeout(
        () => ui.notification.classList.remove("visible"),
        state.noticeTimer * 1000,
      );
    } else {
      ui.notification.classList.remove("visible");
    }
  }

  function animateGoal(scoringTeam) {
    ui.goalText.textContent = scoringTeam === "home" ? "A队进球！" : "B队进球！";
    ui.goalFlash.classList.remove("show");
    void ui.goalFlash.offsetWidth;
    ui.goalFlash.classList.add("show");
    clearTimeout(goalTimeout);
    goalTimeout = window.setTimeout(() => ui.goalFlash.classList.remove("show"), 2200);
    audio.goal();
  }

  function faceDirection(player, x, z) {
    if (Math.hypot(x, z) < 0.01) return;
    player.facing = Math.atan2(-z, x);
  }

  function updateVisualUi() {
    const stamina = human?.stamina ?? 1;
    ui.staminaFill.style.transform = `scaleX(${stamina.toFixed(3)})`;
    ui.staminaFill.style.background =
      stamina < 0.22 ? "var(--coral)" : stamina < 0.5 ? "#f1d06d" : "var(--mint)";
    updateRadar();
  }

  function updateHud() {
    ui.homeScore.textContent = String(state.homeScore);
    ui.awayScore.textContent = String(state.awayScore);
    ui.seriesScore.textContent = `大比分 A ${state.seriesWins.home} : ${state.seriesWins.away} B`;
    const seconds = Math.ceil(state.time);
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    ui.clock.textContent = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
    if (state.mode === "penalty") {
      ui.smallMatchLabel.textContent = `第 ${state.smallMatchNumber} 局 · 点球大战`;
    } else if (state.mode === "smallBreak" && state.smallBreak) {
      ui.smallMatchLabel.textContent =
        `第 ${state.smallMatchNumber} 局 · ${state.smallBreak.winner === "home" ? "A队" : "B队"}胜出`;
    } else {
      ui.smallMatchLabel.textContent = `第 ${state.smallMatchNumber} 局 · 先胜 4 局`;
    }

    const teacherVisible =
      state.teacherActive && !["start", "ended"].includes(state.mode);
    ui.teacherBadge.hidden = !teacherVisible;
    if (teacherVisible) {
      const carrier = getCarrier();
      ui.teacherBadgeText.textContent = carrier
        ? `${carrier.team === "home" ? "A队" : "B队"}持球，本局判负`
        : "老师已进场 · 持球方本局判负";
    }
    renderDisciplineHud();
  }

  function renderDisciplineHud() {
    const entries = players
      .map((player) => {
        if (player.ejected) {
          return { player, priority: 0, text: "第 3 次犯规 · 罚下" };
        }
        if (player.injuredRemaining > 0) {
          return {
            player,
            priority: 1,
            text: `伤停 · ${Math.ceil(player.injuredRemaining)} 秒后回场`,
          };
        }
        if (player.fouls > 0) {
          return {
            player,
            priority: 2,
            text: `${player.fouls} 次犯规${player.fouls === 2 ? " · 再犯罚下" : ""}`,
          };
        }
        return null;
      })
      .filter(Boolean)
      .sort((a, b) => a.priority - b.priority || b.player.fouls - a.player.fouls);

    ui.disciplineShell.hidden = entries.length === 0;
    if (!entries.length) {
      ui.disciplineShell.replaceChildren();
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of entries.slice(0, 4)) {
      const item = document.createElement("div");
      item.className = "discipline-item";
      if (entry.priority === 0 || entry.priority === 1) item.classList.add("is-out");
      if (entry.player.fouls === 2 && entry.priority === 2) item.classList.add("is-danger");
      const name = document.createElement("strong");
      name.textContent = entry.player.name;
      const status = document.createElement("span");
      status.textContent = entry.text;
      item.append(name, status);
      fragment.append(item);
    }
    if (entries.length > 4) {
      const overflow = document.createElement("div");
      overflow.className = "discipline-item";
      overflow.textContent = `另有 ${entries.length - 4} 名球员有纪律记录`;
      fragment.append(overflow);
    }
    ui.disciplineShell.replaceChildren(fragment);
  }

  function showNotice(text, duration) {
    state.noticeVersion += 1;
    ui.notification.textContent = text;
    ui.notification.classList.add("visible");
    state.noticeTimer = (duration || 1000) / 1000;
    clearTimeout(noticeTimeout);
    noticeTimeout = window.setTimeout(() => {
      ui.notification.classList.remove("visible");
    }, duration || 1000);
  }

  function updateRadar() {
    const context = radarContext;
    const width = radarCanvas.width;
    const height = radarCanvas.height;
    const marginX = 9;
    const marginY = 8;
    context.clearRect(0, 0, width, height);

    context.fillStyle = "rgba(176, 177, 162, 0.2)";
    context.fillRect(marginX, marginY, width - marginX * 2, height - marginY * 2);
    context.strokeStyle = "rgba(242, 237, 223, 0.34)";
    context.lineWidth = 1;
    context.strokeRect(
      marginX + 0.5,
      marginY + 0.5,
      width - marginX * 2 - 1,
      height - marginY * 2 - 1,
    );
    context.beginPath();
    context.moveTo(width / 2, marginY);
    context.lineTo(width / 2, height - marginY);
    context.stroke();
    context.beginPath();
    context.arc(width / 2, height / 2, 13, 0, Math.PI * 2);
    context.stroke();

    const mapX = (x) =>
      marginX + ((x + FIELD.halfLength) / (FIELD.halfLength * 2)) * (width - marginX * 2);
    const mapZ = (z) =>
      marginY + ((z + FIELD.halfWidth) / (FIELD.halfWidth * 2)) * (height - marginY * 2);

    for (const player of players) {
      if (!isPlayerAvailable(player)) continue;
      context.beginPath();
      context.arc(mapX(player.x), mapZ(player.z), player.key === human?.key ? 5 : 3.4, 0, Math.PI * 2);
      context.fillStyle = player.team === "home" ? "#55d8b1" : "#ff7048";
      context.fill();
      if (player.key === human?.key) {
        context.strokeStyle = "#ffffff";
        context.lineWidth = 1.4;
        context.stroke();
      }
    }

    if (state.teacherActive) {
      const teacherX = mapX(0);
      const teacherZ = mapZ(FIELD.halfWidth - 1.15);
      context.beginPath();
      context.arc(teacherX, teacherZ, 4.4, 0, Math.PI * 2);
      context.fillStyle = "#f1d06d";
      context.fill();
      context.strokeStyle = "rgba(31, 28, 16, 0.9)";
      context.lineWidth = 1.5;
      context.stroke();
    }

    context.beginPath();
    context.arc(mapX(state.ball.x), mapZ(state.ball.z), 2.8, 0, Math.PI * 2);
    context.fillStyle = "#fff7dd";
    context.fill();
  }

  function render(delta) {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const aspect = width / height;
    const portrait = aspect < 0.9;
    const cameraFollowX = state.ball.x * (portrait ? 0.18 : 0.25);
    const cameraFollowZ = state.ball.z * (portrait ? 0.08 : 0.1);
    const shake = state.cameraShake;
    const shakeX = shake > 0 ? (Math.random() - 0.5) * shake * 0.42 : 0;
    const shakeY = shake > 0 ? (Math.random() - 0.5) * shake * 0.22 : 0;
    const fov = (portrait ? 66 : 49) * (Math.PI / 180);
    const cameraY = portrait ? 25.2 : 16.4;
    const cameraZ = portrait ? 33 : 23;
    const eye = [cameraFollowX + shakeX, cameraY + shakeY, cameraZ];
    const target = [cameraFollowX, 0.1, cameraFollowZ];
    const projection = M4.perspective(fov, aspect, 0.1, 100);
    const view = M4.lookAt(eye, target, [0, 1, 0]);

    renderer.begin(projection, view);
    drawWorld();
    drawPlayers();
    drawTeacher();
    drawBall();
    drawIncidentEffects();
    drawShadows();
  }

  function drawWorld() {
    drawBox([0.3, 0.31, 0.29], 0, -0.54, 0, 48, 0.8, 34);
    drawBox(COLORS.concreteDark, 0, -0.21, 0, 38, 0.35, 25);
    drawBox(COLORS.concrete, 0, -0.05, 0, FIELD.halfLength * 2 + 1.5, 0.25, FIELD.halfWidth * 2 + 1.5);
    drawBox(COLORS.concreteLight, 0, 0.055, 0, 2.4, 0.02, 22);
    drawBox(COLORS.concreteDark, 0, 0.058, 0, 0.035, 0.02, FIELD.halfWidth * 2);
    for (let x = -16; x <= 16; x += 4) {
      drawBox([0.38, 0.39, 0.36], x, 0.058, 0, 0.025, 0.018, FIELD.halfWidth * 2, 0, 0, 0, 0.75);
    }
    for (let z = -9; z <= 9; z += 4.5) {
      drawBox([0.38, 0.39, 0.36], 0, 0.057, z, FIELD.halfLength * 2, 0.018, 0.025, 0, 0, 0, 0.7);
    }

    renderer.drawLines(crackLines, M4.identity(), [0.22, 0.23, 0.21], 0.52);
    drawPitchMarkings();
    drawWalls();
    drawWallDecor();
    drawFloodlights();
  }

  function drawPitchMarkings() {
    const marking = [0.9, 0.86, 0.69];
    const y = 0.082;
    const height = 0.018;
    const thickness = 0.075;
    const length = FIELD.halfLength * 2;
    const width = FIELD.halfWidth * 2;

    drawBox(marking, 0, y, -FIELD.halfWidth, length, height, thickness, 0, 0, 0, 0.58);
    drawBox(marking, 0, y, FIELD.halfWidth, length, height, thickness, 0, 0, 0, 0.58);
    drawBox(marking, -FIELD.halfLength, y, 0, thickness, height, width, 0, 0, 0, 0.58);
    drawBox(marking, FIELD.halfLength, y, 0, thickness, height, width, 0, 0, 0, 0.58);
    drawBox(marking, 0, y, 0, thickness, height, width, 0, 0, 0, 0.58);

    renderer.draw(MESH.lineRing, M4.model(0, 0.087, 0, 0, 2.65, 1, 2.65), marking, 0.52);
    renderer.draw(MESH.disk, M4.model(0, 0.09, 0, 0, 0.1, 1, 0.1), marking, 0.62);

    for (const side of [-1, 1]) {
      const goalLine = side * FIELD.halfLength;
      const boxLine = side * 12.3;
      drawBox(marking, boxLine, y, 0, thickness, height, 8.6, 0, 0, 0, 0.5);
      drawBox(
        marking,
        (goalLine + boxLine) / 2,
        y,
        -4.3,
        Math.abs(goalLine - boxLine),
        height,
        thickness,
        0,
        0,
        0,
        0.5,
      );
      drawBox(
        marking,
        (goalLine + boxLine) / 2,
        y,
        4.3,
        Math.abs(goalLine - boxLine),
        height,
        thickness,
        0,
        0,
        0,
        0.5,
      );
      drawBox(
        COLORS.homePaint,
        side * (FIELD.halfLength - 0.03),
        0.094,
        0,
        0.05,
        0.018,
        FIELD.goalHalfWidth * 2,
        0,
        0,
        0,
        0.8,
      );
    }
    renderer.drawLines(fieldLines, M4.identity(), marking, 0.52);
  }

  function drawWalls() {
    const endX = FIELD.halfLength + FIELD.wallThickness / 2 + 0.33;
    const sideZ = FIELD.halfWidth + FIELD.wallThickness / 2 + 0.33;
    drawBox(
      COLORS.wall,
      endX,
      FIELD.wallHeight / 2,
      0,
      FIELD.wallThickness,
      FIELD.wallHeight,
      FIELD.halfWidth * 2 + 2,
    );
    drawBox(
      COLORS.wall,
      -endX,
      FIELD.wallHeight / 2,
      0,
      FIELD.wallThickness,
      FIELD.wallHeight,
      FIELD.halfWidth * 2 + 2,
    );
    drawBox(
      COLORS.wall,
      0,
      FIELD.wallHeight * 0.44,
      sideZ,
      FIELD.halfLength * 2 + 1.7,
      FIELD.wallHeight * 0.88,
      FIELD.wallThickness,
    );
    drawBox(
      COLORS.wall,
      0,
      FIELD.wallHeight * 0.44,
      -sideZ,
      FIELD.halfLength * 2 + 1.7,
      FIELD.wallHeight * 0.88,
      FIELD.wallThickness,
    );
    for (const side of [-1, 1]) {
      drawBox(
        COLORS.wallTop,
        side * endX,
        FIELD.wallHeight + 0.08,
        0,
        FIELD.wallThickness + 0.12,
        0.16,
        FIELD.halfWidth * 2 + 2.2,
      );
      drawBox(
        COLORS.wallTop,
        0,
        FIELD.wallHeight * 0.88 + 0.08,
        side * sideZ,
        FIELD.halfLength * 2 + 1.9,
        0.16,
        FIELD.wallThickness + 0.12,
      );
    }

    drawSprayGoal("home", 1);
    drawSprayGoal("away", -1);
    renderer.drawLines(goalPaintLines, M4.identity(), [0.94, 0.91, 0.76], 0.58);
    renderer.drawLines(wallCrackLines, M4.identity(), [0.3, 0.3, 0.28], 0.72);
    renderer.drawLines(wallTopLines, M4.identity(), [0.34, 0.34, 0.31], 0.68);
  }

  function drawSprayGoal(team, side) {
    const paint = team === "home" ? COLORS.homePaint : COLORS.awayPaint;
    const x = side * (FIELD.halfLength + 0.025);
    drawBox([0.18, 0.18, 0.16], x, FIELD.goalHeight / 2 + 0.12, 0, 0.035, FIELD.goalHeight + 0.28, FIELD.goalHalfWidth * 2 + 0.3, 0, 0, 0, 0.84);
    drawBox(paint, x - side * 0.025, FIELD.goalHeight / 2 + 0.1, 0, 0.03, FIELD.goalHeight + 0.08, FIELD.goalHalfWidth * 2 + 0.1, 0, 0, 0, 0.95);
    drawBox([0.09, 0.1, 0.085], x - side * 0.045, FIELD.goalHeight / 2 + 0.1, 0, 0.026, FIELD.goalHeight - 0.1, FIELD.goalHalfWidth * 2 - 0.12, 0, 0, 0, 0.42);
    for (let index = -2; index <= 2; index += 1) {
      drawBox(
        [0.98, 0.94, 0.75],
        x - side * 0.06,
        0.42 + (index + 2) * 0.31,
        index * 0.7,
        0.02,
        0.045,
        0.7,
        0,
        0,
        index * 0.12,
        0.4,
      );
    }
    drawBox(
      team === "home" ? COLORS.mint : COLORS.coral,
      x - side * 0.07,
      FIELD.goalHeight + 0.48,
      0,
      0.02,
      0.16,
      FIELD.goalHalfWidth * 2 + 0.7,
      0,
      0,
      0,
      0.7,
    );
  }

  function drawWallDecor() {
    const endX = FIELD.halfLength + 0.315;
    for (const side of [-1, 1]) {
      const x = side * endX;
      drawBox([0.2, 0.24, 0.22], x - side * 0.012, 1.88, -6.7, 0.02, 0.55, 2.8, 0, 0, 0, 0.76);
      drawBox([0.82, 0.35, 0.18], x - side * 0.02, 1.93, -7.1, 0.018, 0.22, 1.25, 0, 0, -0.08, 0.9);
      drawBox([0.95, 0.77, 0.26], x - side * 0.02, 1.8, -5.5, 0.018, 0.1, 1.3, 0, 0, 0.1, 0.82);
      drawBox([0.18, 0.2, 0.18], x - side * 0.012, 1.68, 7.2, 0.02, 0.65, 2.2, 0, 0, 0, 0.7);
      drawBox([0.23, 0.66, 0.54], x - side * 0.022, 1.8, 7.6, 0.018, 0.18, 1.1, 0, 0, 0.05, 0.8);
    }
    for (let x = -14; x <= 14; x += 5.6) {
      drawBox([0.22, 0.23, 0.21], x, 1.24, FIELD.halfWidth + 0.31, 2.8, 0.58, 0.02, 0, 0, 0, 0.5);
      if ((x + 14) % 11.2 === 0) {
        drawBox([0.82, 0.36, 0.18], x + 0.8, 1.3, FIELD.halfWidth + 0.292, 1.1, 0.16, 0.018, 0, 0, -0.08, 0.6);
      }
    }
  }

  function drawFloodlights() {
    const positions = [
      [-14.6, -11.6],
      [14.6, -11.6],
      [-14.6, 11.6],
      [14.6, 11.6],
    ];
    for (const [x, z] of positions) {
      drawBox(COLORS.metal, x, 3.65, z, 0.12, 7.3, 0.12);
      drawBox([0.24, 0.26, 0.23], x, 7.35, z, 1.35, 0.2, 0.42);
      for (let index = -1; index <= 1; index += 1) {
        drawBox([1, 0.96, 0.72], x + index * 0.37, 7.23, z + 0.02, 0.24, 0.1, 0.3);
      }
    }
  }

  function drawPlayers() {
    for (const player of players) {
      if (isPlayerAvailable(player)) drawPlayer(player);
    }
  }

  function drawTeacher() {
    if (!state.teacherActive) return;
    const enterProgress = clamp((state.teacherElapsed || 0) / 0.9, 0, 1);
    const eased = 1 - Math.pow(1 - enterProgress, 3);
    const x = Math.sin(state.visualTime * 1.8) * 0.22;
    const z =
      FIELD.halfWidth +
      1.25 +
      (FIELD.halfWidth - 1.15 - (FIELD.halfWidth + 1.25)) * eased;
    const base = M4.model(x, 0, z, Math.PI / 2, 1, 1, 1);
    const fabric = [0.19, 0.22, 0.2];
    const trim = [0.74, 0.58, 0.22];

    renderer.draw(
      MESH.ring,
      M4.model(x, 0.086, z, state.visualTime, 0.72, 1, 0.72),
      COLORS.yellow,
      0.44,
    );
    drawPart(base, COLORS.hair, 0.02, 1.92, 0, 0.26, 0.17, 0.26);
    drawPart(base, COLORS.skinLight, 0.02, 1.73, 0, 0.27, 0.31, 0.26);
    drawPart(base, fabric, 0, 1.17, 0, 0.41, 0.62, 0.34);
    drawPart(base, trim, 0.025, 1.42, 0, 0.42, 0.08, 0.35);
    drawPart(base, [0.12, 0.14, 0.13], -0.02, 0.72, 0, 0.36, 0.46, 0.3);
    drawPart(base, [0.08, 0.09, 0.085], 0.15, 0.12, -0.17, 0.43, 0.18, 0.24);
    drawPart(base, [0.08, 0.09, 0.085], 0.15, 0.12, 0.17, 0.43, 0.18, 0.24);
    drawPart(base, fabric, -0.02, 1.22, -0.44, 0.15, 0.5, 0.15, -1.18, -0.1);
    drawPart(base, fabric, -0.02, 1.22, 0.44, 0.15, 0.5, 0.15, -0.18, 0.08);
    drawPart(base, COLORS.skinLight, -0.16, 1.69, -0.44, 0.13, 0.13, 0.13);
    drawPart(base, COLORS.skinLight, -0.16, 1.69, 0.44, 0.13, 0.13, 0.13);
  }

  function drawPlayer(player) {
    const speed = Math.hypot(player.vx, player.vz);
    const movement = clamp(speed / 4.5, 0, 1.25);
    const run = Math.sin(
      state.visualTime * 11 + player.slot * 1.8 + (player.team === "away" ? 1 : 0),
    );
    const stride = run * 0.42 * movement;
    const isIncidentKicker =
      state.mode === "incident" && state.incident?.kickerKey === player.key;
    const isCrowd =
      state.mode === "incident" && state.incident && state.incident.kickerKey !== player.key;
    const scaleY = isIncidentKicker
      ? 0.82 + Math.sin(state.visualTime * 18) * 0.035
      : 1;
    const base = M4.model(player.x, 0, player.z, player.facing, 1, scaleY, 1);
    const shirt = player.team === "home" ? COLORS.home : COLORS.away;
    const shorts = player.team === "home" ? COLORS.homeDark : COLORS.awayDark;
    const skin = player.slot % 3 === 0 ? COLORS.skin : COLORS.skinLight;

    if (player.key === human?.key && ["playing", "kickoff", "incident"].includes(state.mode)) {
      const pulse = 1 + Math.sin(state.visualTime * 4) * 0.06;
      renderer.draw(
        MESH.ring,
        M4.model(player.x, 0.088, player.z, player.facing, 0.76 * pulse, 1, 0.76 * pulse),
        player.team === "home" ? COLORS.mint : COLORS.coral,
        0.7,
      );
    }

    const armLift = isCrowd ? -0.65 + Math.sin(state.visualTime * 13 + player.slot) * 0.2 : -stride * 0.7;
    const armLiftOther = isCrowd ? -0.65 + Math.cos(state.visualTime * 14 + player.slot) * 0.2 : stride * 0.7;

    drawPart(base, COLORS.hair, 0.02, 1.9, 0, 0.25, 0.16, 0.25);
    drawPart(base, skin, 0.02, 1.72, 0, 0.255, 0.29, 0.25);
    drawPart(base, shirt, 0, 1.19, 0, 0.36, 0.53, 0.31);
    drawPart(base, shorts, -0.02, 0.79, 0, 0.34, 0.27, 0.3);
    drawPart(base, [0.92, 0.91, 0.83], 0.31, 1.14, 0, 0.08, 0.36, 0.18);
    drawPart(base, skin, 0.17, 0.39, -0.19, 0.17, 0.56, 0.19, stride, 0);
    drawPart(base, skin, 0.17, 0.39, 0.19, 0.17, 0.56, 0.19, -stride, 0);
    drawPart(base, skin, -0.02, 1.2, -0.43, 0.14, 0.48, 0.14, armLift, -0.08);
    drawPart(base, skin, -0.02, 1.2, 0.43, 0.14, 0.48, 0.14, armLiftOther, 0.08);
    drawPart(base, COLORS.dark, 0.26, 0.1, -0.19, 0.42, 0.16, 0.24, -stride * 0.2, 0);
    drawPart(base, COLORS.dark, 0.26, 0.1, 0.19, 0.42, 0.16, 0.24, stride * 0.2, 0);
    drawPart(base, player.team === "home" ? COLORS.homeDark : COLORS.awayDark, 0.015, 1.46, 0, 0.37, 0.09, 0.32);
  }

  function drawPart(base, tint, x, y, z, sx, sy, sz, rotationX, rotationZ) {
    const geometry = sy < 0.2 && sx > 0.2 ? MESH.lowSphere : MESH.sphere;
    const model = M4.part(base, x, y, z, sx, sy, sz, rotationX || 0, rotationZ || 0);
    renderer.draw(geometry, model, tint, 1);
  }

  function drawBall() {
    const ball = state.ball;
    renderer.draw(
      MESH.ball,
      M4.model(ball.x, ball.y, ball.z, ball.spin * 0.65, 0.32, 0.32, 0.32, ball.spin * 0.32, 0),
      [1, 1, 1],
      1,
    );
  }

  function drawIncidentEffects() {
    if (state.mode !== "incident" || !state.incident) return;
    const kicker = players.find((player) => player.key === state.incident.kickerKey);
    if (!kicker) return;
    const progress = 1 - state.incident.timer / state.incident.total;
    for (let index = 0; index < 18; index += 1) {
      const angle = index * 2.39 + state.visualTime * (1.1 + (index % 3) * 0.15);
      const radius = 0.6 + ((index * 0.37 + progress * 1.4) % 1.3);
      const y = 0.1 + ((index * 0.13 + state.visualTime * 0.22) % 0.55);
      const size = 0.035 + (index % 4) * 0.012;
      renderer.draw(
        MESH.tinyDisk,
        M4.model(
          kicker.x + Math.cos(angle) * radius,
          y,
          kicker.z + Math.sin(angle) * radius,
          angle,
          size,
          1,
          size,
          0,
          angle,
        ),
        [0.58, 0.55, 0.47],
        0.36,
      );
    }
    renderer.draw(
      MESH.ring,
      M4.model(
        kicker.x,
        0.09,
        kicker.z,
        state.visualTime,
        1.35 + Math.sin(state.visualTime * 6) * 0.08,
        1,
        1.35 + Math.sin(state.visualTime * 6) * 0.08,
      ),
      COLORS.coral,
      0.35,
    );
  }

  function drawShadows() {
    for (const player of players) {
      if (!isPlayerAvailable(player)) continue;
      const size = 0.5 + Math.abs(Math.sin(state.visualTime * 9 + player.slot)) * 0.02;
      renderer.draw(
        MESH.disk,
        M4.model(player.x + 0.05, 0.073, player.z, player.facing, size, 1, 0.32 + size * 0.1),
        [0.02, 0.025, 0.022],
        0.24,
      );
    }
    if (state.teacherActive) {
      renderer.draw(
        MESH.disk,
        M4.model(0, 0.074, FIELD.halfWidth - 1.15, 0, 0.58, 1, 0.36),
        [0.02, 0.025, 0.022],
        0.24,
      );
    }
    renderer.draw(
      MESH.disk,
      M4.model(state.ball.x + 0.04, 0.075, state.ball.z, 0, 0.28, 1, 0.16),
      [0.02, 0.025, 0.022],
      0.2,
    );
  }

  function drawBox(tint, x, y, z, sx, sy, sz, rotationX, rotationY, rotationZ, alpha) {
    renderer.draw(
      MESH.box,
      M4.model(x, y, z, rotationY || 0, sx, sy, sz, rotationX || 0, rotationZ || 0),
      tint,
      alpha === undefined ? 1 : alpha,
    );
  }

  function createFieldLines() {
    const lines = [];
    const y = 0.09;
    const add = (x1, z1, x2, z2) => lines.push(x1, y, z1, x2, y, z2);

    add(-FIELD.halfLength, -FIELD.halfWidth, FIELD.halfLength, -FIELD.halfWidth);
    add(-FIELD.halfLength, FIELD.halfWidth, FIELD.halfLength, FIELD.halfWidth);
    add(-FIELD.halfLength, -FIELD.halfWidth, -FIELD.halfLength, FIELD.halfWidth);
    add(FIELD.halfLength, -FIELD.halfWidth, FIELD.halfLength, FIELD.halfWidth);
    add(0, -FIELD.halfWidth, 0, FIELD.halfWidth);

    const circleSegments = 56;
    for (let index = 0; index < circleSegments; index += 1) {
      const angleA = (index / circleSegments) * Math.PI * 2;
      const angleB = ((index + 1) / circleSegments) * Math.PI * 2;
      add(
        Math.cos(angleA) * 2.65,
        Math.sin(angleA) * 2.65,
        Math.cos(angleB) * 2.65,
        Math.sin(angleB) * 2.65,
      );
    }

    for (const side of [-1, 1]) {
      const goalLine = side * FIELD.halfLength;
      const boxDepth = side * 4.7;
      const boxHalf = 4.3;
      add(goalLine, -boxHalf, boxDepth, -boxHalf);
      add(goalLine, boxHalf, boxDepth, boxHalf);
      add(boxDepth, -boxHalf, boxDepth, boxHalf);
      add(
        goalLine - side * 0.08,
        -FIELD.goalHalfWidth,
        goalLine - side * 0.08,
        FIELD.goalHalfWidth,
      );
    }
    return createLineMesh(lines);
  }

  function createCrackLines() {
    const y = 0.086;
    const lines = [];
    const add = (x1, z1, x2, z2) => lines.push(x1, y, z1, x2, y, z2);
    const cracks = [
      [-13.2, -7.4, -12.5, -6.45, -12.5, -6.45, -11.95, -6.8],
      [-12.5, -6.45, -12.1, -5.6],
      [8.6, 6.9, 9.2, 6.25, 9.2, 6.25, 10.1, 6.5],
      [9.2, 6.25, 9.5, 5.3],
      [-4.2, 8.9, -3.55, 8.2, -3.55, 8.2, -2.8, 8.55],
      [5.2, -8.7, 5.8, -8.15, 5.8, -8.15, 6.55, -8.4],
      [1.2, -3.8, 1.8, -3.25, 1.8, -3.25, 2.5, -3.5],
      [-8.3, -2.1, -7.75, -1.55, -7.75, -1.55, -7.05, -1.9],
      [12.4, -1.6, 11.8, -1.2, 11.8, -1.2, 11.2, -1.65],
    ];
    for (const crack of cracks) {
      add(crack[0], crack[1], crack[2], crack[3]);
      if (crack.length > 4) add(crack[2], crack[3], crack[4], crack[5]);
      if (crack.length > 6) add(crack[4], crack[5], crack[6], crack[7]);
    }
    return createLineMesh(lines);
  }

  function createWallCrackLines() {
    const lines = [];
    const endX = FIELD.halfLength + 0.015;
    for (const side of [-1, 1]) {
      const x = side * endX;
      lines.push(x, 1.1, -9.2, x, 1.7, -8.75, x, 1.7, -8.75, x, 1.45, -8.15);
      lines.push(x, 1.7, -8.75, x, 2.2, -9.0);
      lines.push(x, 1.1, 9.2, x, 1.7, 8.75, x, 1.7, 8.75, x, 1.45, 8.15);
      lines.push(x, 1.7, 8.75, x, 2.2, 9.0);
    }
    return createLineMesh(lines);
  }

  function createGoalPaintLines() {
    const lines = [];
    for (const side of [-1, 1]) {
      const x = side * (FIELD.halfLength - 0.005);
      const y0 = 0.12;
      const y1 = FIELD.goalHeight + 0.12;
      const z = FIELD.goalHalfWidth + 0.06;
      lines.push(x, y0, -z, x, y1, -z);
      lines.push(x, y0, z, x, y1, z);
      lines.push(x, y1, -z, x, y1, z);
      lines.push(x, y0, -z, x, y0, z);
      for (let offset = -1.9; offset <= 1.9; offset += 0.7) {
        lines.push(x, y0 + 0.18, offset - 0.26, x, y0 + 0.65, offset + 0.22);
      }
    }
    return createLineMesh(lines);
  }

  function createWallTopLines() {
    const lines = [];
    const y = FIELD.wallHeight + 0.17;
    const endX = FIELD.halfLength + FIELD.wallThickness / 2 + 0.33;
    const sideZ = FIELD.halfWidth + FIELD.wallThickness / 2 + 0.33;
    lines.push(-endX, y, -sideZ, endX, y, -sideZ);
    lines.push(-endX, y, sideZ, endX, y, sideZ);
    lines.push(-endX, y, -sideZ, -endX, y, sideZ);
    lines.push(endX, y, -sideZ, endX, y, sideZ);
    return createLineMesh(lines);
  }

  function assignRandomRoles() {
    for (const team of ["home", "away"]) {
      const teamPlayers = players
        .filter((player) => player.team === team)
        .sort((a, b) => a.slot - b.slot);
      const goalkeeperIndex = Math.floor(Math.random() * teamPlayers.length);
      const outfieldRoles = ["前锋", "边锋", "后卫"];
      let outfieldIndex = 0;
      teamPlayers.forEach((player, index) => {
        if (index === goalkeeperIndex) {
          player.role = "门将";
        } else {
          player.role = outfieldRoles[outfieldIndex % outfieldRoles.length];
          outfieldIndex += 1;
        }
      });
    }
  }

  function renderCharacterStats() {
    if (!ui.characterStats) return;
    const stats = getCharacterStats(localCharacter);
    const fragment = document.createDocumentFragment();
    for (const [key, label] of Object.entries(ATTRIBUTE_LABELS)) {
      const item = document.createElement("span");
      item.className = "character-stat";
      const name = document.createElement("small");
      name.textContent = label;
      const value = document.createElement("strong");
      value.textContent = String(stats[key]);
      item.append(name, value);
      fragment.append(item);
    }
    ui.characterStats.replaceChildren(fragment);
  }

  function getCharacterStats(name) {
    return copyStats(PLAYER_STATS[name] || AI_STATS);
  }

  function copyStats(stats) {
    return sanitizeStats(stats);
  }

  function sanitizeStats(stats) {
    return Object.fromEntries(
      Object.keys(ATTRIBUTE_LABELS).map((key) => [
        key,
        clamp(Number(stats?.[key]) || 0, 0, 100),
      ]),
    );
  }

  function speedForStat(speed) {
    return 3.97 + (clamp(Number(speed) || 0, 0, 100) / 100) * 2.2;
  }

  function dribbleSpeedMultiplier(dribbling) {
    return 0.94 + (clamp(Number(dribbling) || 0, 0, 100) / 100) * 0.17;
  }

  function shotWildChance(strength, holdPower) {
    const normalized = clamp(Number(strength) || 0, 0, 100) / 100;
    const charge = clamp(Number(holdPower) || 0, 0, 1);
    const chargeRisk = Math.pow(charge, 1.7) * (0.2 + normalized * 0.3);
    return clamp(0.008 + normalized * 0.11 + chargeRisk, 0.008, 0.58);
  }

  function createShotProfile(player, holdPower) {
    const shooting = player.stats.shooting;
    const strength = player.stats.strength;
    const charge = clamp(Number(holdPower) || 0, 0, 1);
    const chargeCurve = charge * charge;
    return {
      wildChance: shotWildChance(strength, charge),
      normalPower:
        11.8 +
        shooting * 0.025 +
        strength * 0.018 +
        player.stamina * 1.4 +
        charge * 8.5,
      wildPower:
        21.4 +
        strength * 0.034 +
        shooting * 0.022 +
        player.stamina * 0.8 +
        charge * 2.6,
      normalLift:
        1.3 + shooting * 0.004 + player.stamina * 0.2 + chargeCurve * 3.6,
      wildLift:
        8.2 +
        strength * 0.025 +
        shooting * 0.006 +
        charge * 2.2,
      wildSpray: 0.07 + (1 - shooting / 100) * 0.16 + charge * 0.04,
    };
  }

  function clockForSeconds(seconds) {
    const total = Math.max(0, Math.ceil(Number(seconds) || 0));
    const minutes = Math.floor(total / 60);
    const remainder = total % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function playerAt(team, slot) {
    return (
      players.find((player) => player.team === team && player.slot === slot) ||
      players[0]
    );
  }

  function localControlledPlayer() {
    return players.find((player) => player.controlType === "local") || human;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function normalize(x, z) {
    const length = Math.hypot(x, z);
    if (length < 0.0001) return { x: 0, z: 0 };
    return { x: x / length, z: z / length };
  }

  function normalizeRoomCode(value) {
    return String(value || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
  }

  window.footballGame = {
    start: startSoloMatch,
    restart: restartCurrentMatch,
    pause: pauseMatch,
    resume: resumeMatch,
    resolvePrematch,
    startPenaltyShootout: enterPenaltyShootout,
    finishSeries,
    state,
    players,
    shoot: requestShoot,
    pass: requestPass,
    setMove: (x, z) => {
      virtualMove.x = x;
      virtualMove.z = z;
    },
    getAttributes: () =>
      Object.fromEntries(
        Object.entries(PLAYER_STATS).map(([name, stats]) => [name, copyStats(stats)]),
      ),
    getShotWildChance: (strength, holdPower = 0) =>
      shotWildChance(strength, holdPower),
    getNetwork: () => getNetworkDebug(),
    getMatch: () => ({
      mode: state.mode,
      time: state.time,
      score: [state.homeScore, state.awayScore],
      seriesWins: { ...state.seriesWins },
      smallMatchNumber: state.smallMatchNumber,
      human: human?.key,
      playerNames: players.map((player) => player.name),
      roles: players.map((player) => ({ key: player.key, role: player.role })),
      discipline: players.map((player) => ({
        key: player.key,
        fouls: player.fouls,
        ejected: player.ejected,
        injuredRemaining: player.injuredRemaining,
        keeperChoice: player.keeperChoice,
      })),
      attributes: players.map((player) => ({
        key: player.key,
        controlType: player.controlType,
        stats: copyStats(player.stats),
      })),
      prematch: state.prematch ? { ...state.prematch } : null,
      penalty: state.penalty ? { ...state.penalty } : null,
      smallBreak: state.smallBreak ? { ...state.smallBreak } : null,
      teacherActive: state.teacherActive,
      teacherEvents: state.teacherEvents.map((event) => ({ ...event })),
      incident: state.incident,
    }),
  };

  function getNetworkDebug() {
    return {
      lobbyMode,
      matchRole,
      localTeam,
      localSlot,
      localMemberId,
      humanKey: human?.key,
      room: onlineRoom,
      remoteMemberIds: [...remoteControls.keys()],
      lastSnapshotAt: state.lastSnapshotAt,
    };
  }
})();
