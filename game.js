// ================================================================
//  PAC-MAN — Authentic Namco Arcade Clone
//  Fixed, cleaned up, optimized with original ghost AI personalities
// ================================================================

// ==================== CONSTANTS ====================

const GRID_COLS = 28;
const GRID_ROWS = 31;

const DIRECTIONS = {
    ArrowUp:    { x:  0, y: -1 },
    ArrowDown:  { x:  0, y:  1 },
    ArrowLeft:  { x: -1, y:  0 },
    ArrowRight: { x:  1, y:  0 },
    w: { x:  0, y: -1 },
    s: { x:  0, y:  1 },
    a: { x: -1, y:  0 },
    d: { x:  1, y:  0 }
};

// Direction constants (shared references for performance)
const DIR_UP    = { x:  0, y: -1 };
const DIR_DOWN  = { x:  0, y:  1 };
const DIR_LEFT  = { x: -1, y:  0 };
const DIR_RIGHT = { x:  1, y:  0 };
const ALL_DIRS  = [DIR_UP, DIR_DOWN, DIR_LEFT, DIR_RIGHT];

const TUNNEL_Y = 14;

// Ghost configuration — authentic arcade AI personalities
const GHOSTS_CFG = [
    { color: 'red',    name: 'Blinky', startPos: { x: 14, y: 11 }, speed: 1, personality: 'aggressive' },
    { color: 'pink',   name: 'Pinky',  startPos: { x: 13, y: 14 }, speed: 1, personality: 'ambush' },
    { color: 'cyan',   name: 'Inky',   startPos: { x: 11, y: 14 }, speed: 1, personality: 'fickle' },
    { color: 'orange', name: 'Clyde',  startPos: { x: 16, y: 14 }, speed: 1, personality: 'shy' }
];

const GHOST_RELEASE_TIMING = [0, 4000, 8000, 12000];

// Classic bonus fruits by level
const BONUS_FRUITS = [
    { name: 'cherry',      points:  100, symbol: '🍒' },
    { name: 'strawberry',  points:  300, symbol: '🍓' },
    { name: 'orange',      points:  500, symbol: '🍊' },
    { name: 'apple',       points:  700, symbol: '🍎' },
    { name: 'melon',       points: 1000, symbol: '🍈' },
    { name: 'galaxian',    points: 2000, symbol: '🛸' },
    { name: 'bell',        points: 3000, symbol: '🔔' },
    { name: 'key',         points: 5000, symbol: '🔑' }
];

// Difficulty per level (speed, power duration, ghost release speed)
const DIFFICULTY = [
    { ghostSpeed: 1.00, powerDuration: 6000, releaseMultiplier: 1.0 },
    { ghostSpeed: 1.05, powerDuration: 5000, releaseMultiplier: 0.9 },
    { ghostSpeed: 1.10, powerDuration: 4000, releaseMultiplier: 0.8 },
    { ghostSpeed: 1.15, powerDuration: 3000, releaseMultiplier: 0.7 },
    { ghostSpeed: 1.20, powerDuration: 2000, releaseMultiplier: 0.6 },
    { ghostSpeed: 1.25, powerDuration: 2000, releaseMultiplier: 0.5 },
    { ghostSpeed: 1.30, powerDuration: 1000, releaseMultiplier: 0.4 },
    { ghostSpeed: 1.35, powerDuration: 1000, releaseMultiplier: 0.3 }
];

// Ghost eat combo scoring: 200, 400, 800, 1600
const GHOST_SCORES = [200, 400, 800, 1600];

const CHARACTERS = { PACMAN: 'pacman', MS_PACMAN: 'ms-pacman' };

// Original Pac-Man Maze (28×31 — authentic arcade layout)
// #=wall  .=dot  o=power pellet  P=pacman  G=ghost house  T=tunnel  -=ghost door
const ORIGINAL_MAZE = [
    "############################",
    "#............##............#",
    "#.####.#####.##.#####.####.#",
    "#o####.#####.##.#####.####o#",
    "#.####.#####.##.#####.####.#",
    "#..........................#",
    "#.####.##.########.##.####.#",
    "#.####.##.########.##.####.#",
    "#......##....##....##......#",
    "######.##### ## #####.######",
    "######.##### ## #####.######",
    "######.##          ##.######",
    "######.## ###--### ##.######",
    "######.## #GGGGGG# ##.######",
    "T     .   #GGGGGG#   .     T",
    "######.## #GGGGGG# ##.######",
    "######.## ######## ##.######",
    "######.##          ##.######",
    "######.## ######## ##.######",
    "######.## ######## ##.######",
    "#............##............#",
    "#.####.#####.##.#####.####.#",
    "#.####.#####.##.#####.####.#",
    "#o..##....... P.......##..o#",
    "###.##.##.########.##.##.###",
    "###.##.##.########.##.##.###",
    "#......##....##....##......#",
    "#.##########.##.##########.#",
    "#.##########.##.##########.#",
    "#..........................#",
    "############################"
];

// All rounds use the same maze; difficulty scales per level (like the original)
const LEVELS = Array(8).fill(ORIGINAL_MAZE);

// ==================== GAME STATE ====================

let score = 0;
let lives = 3;
let highScore = parseInt(localStorage.getItem('pacmanHighScore')) || 0;
let selectedCharacter = CHARACTERS.PACMAN;
let currentLevel = 0;

let pacman = {
    x: 14, y: 23,
    direction: { x: 0, y: 0 },
    nextDirection: { x: 0, y: 0 },
    mouthAngle: 0,
    mouthDirection: 1,
    moving: false
};

let ghosts = [];
let dots = [];
let powerDots = [];
let walls = [];

let isPowerMode = false;
let powerModeTimer = null;
let powerModeBlinkTimer = null;
let ghostsEatenThisPowerMode = 0;

let bonusFruit = null;
let bonusFruitTimer = null;
let dotsEatenForFruit = 0;
let totalDotsInLevel = 0;

let gameStarted = false;
let gamePaused = true;

let animationFrameId;
let lastFrameTime = 0;

// Audio
let audioContext;
let isSoundInitialized = false;
let sirenOscillator = null;
let sirenGain = null;
let sirenModulateTimer = null;
let powerSirenOscillator = null;
let powerSirenModulateTimer = null;

// ==================== INITIALIZATION ====================

function initGame() {
    Renderer.init('game-board');

    setupCharacterSelection();
    setupControls();
    loadPreferences();

    createMaze();
    initGhosts();

    updateScoreDisplay();
    updateHighScoreDisplay();
    updateLivesDisplay();
    updateFruitDisplay();

    showMessage('READY!', 'Press any key to start');
}

function loadPreferences() {
    const saved = localStorage.getItem('pacmanCharacter');
    if (saved && Object.values(CHARACTERS).includes(saved)) {
        selectCharacter(saved);
    } else {
        selectCharacter(CHARACTERS.PACMAN);
    }

    const savedLvl = parseInt(localStorage.getItem('pacmanLevel'));
    if (!isNaN(savedLvl) && savedLvl >= 0 && savedLvl < LEVELS.length) {
        currentLevel = savedLvl;
    }
    updateRoundDisplay();
}

// ==================== UI MESSAGES ====================

function showMessage(title, subtitle, showButton = false) {
    const overlay  = document.getElementById('message-overlay');
    const titleEl  = document.getElementById('message-title');
    const subEl    = document.getElementById('message-subtitle');
    const btn      = document.getElementById('restart-btn');
    if (!overlay || !titleEl || !subEl || !btn) return;

    titleEl.textContent = title;
    subEl.textContent   = subtitle;
    overlay.classList.remove('hidden');

    if (showButton) {
        btn.classList.remove('hidden');
        btn.onclick = () => {
            overlay.classList.add('hidden');
            resetGame();
            createMaze();
            initGhosts();
            startGame();
        };
    } else {
        btn.classList.add('hidden');
    }
}

function hideMessage() {
    const overlay = document.getElementById('message-overlay');
    if (overlay) overlay.classList.add('hidden');
}

// ==================== CHARACTER SELECTION ====================

function setupCharacterSelection() {
    const pacBtn = document.getElementById('select-pacman');
    const msBtn  = document.getElementById('select-ms-pacman');
    if (pacBtn) pacBtn.addEventListener('click', () => selectCharacter(CHARACTERS.PACMAN));
    if (msBtn)  msBtn.addEventListener('click',  () => selectCharacter(CHARACTERS.MS_PACMAN));
}

function selectCharacter(character) {
    selectedCharacter = character;
    localStorage.setItem('pacmanCharacter', character);

    document.querySelectorAll('.char-btn').forEach(b => b.classList.remove('selected'));
    const btn = document.getElementById(`select-${character}`);
    if (btn) btn.classList.add('selected');

    Renderer.createPacman(selectedCharacter);
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
}

// ==================== CONTROLS ====================

function setupControls() {
    document.addEventListener('keydown', (e) => {
        // Start game on any key
        if (!gameStarted) {
            if (['ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) e.preventDefault();
            if (!isSoundInitialized) initAudio();
            startGame();
            return;
        }

        // Movement
        if (DIRECTIONS[e.key]) {
            pacman.nextDirection = DIRECTIONS[e.key];
            e.preventDefault();
            if (gamePaused) togglePause();
        }

        // Pause
        if (e.key === 'Escape' || e.key === ' ') {
            togglePause();
            e.preventDefault();
        }

        // Dev shortcuts: N=next level, P=previous (not visible in UI)
        if (e.key === 'n' || e.key === 'N') { changeLevel(1);  e.preventDefault(); }
        if (e.key === 'p' || e.key === 'P') { changeLevel(-1); e.preventDefault(); }
    });

    setupTouchControls();
}

function setupTouchControls() {
    let tx = 0, ty = 0;
    const board = document.getElementById('game-board');
    if (!board) return;

    board.addEventListener('touchstart', (e) => {
        tx = e.touches[0].clientX;
        ty = e.touches[0].clientY;
        if (!gameStarted) { if (!isSoundInitialized) initAudio(); startGame(); return; }
        if (gamePaused) togglePause();
    }, { passive: true });

    board.addEventListener('touchmove', (e) => {
        const dx = e.touches[0].clientX - tx;
        const dy = e.touches[0].clientY - ty;
        if (Math.abs(dx) > Math.abs(dy)) {
            pacman.nextDirection = dx > 0 ? DIR_RIGHT : DIR_LEFT;
        } else {
            pacman.nextDirection = dy > 0 ? DIR_DOWN : DIR_UP;
        }
    }, { passive: true });
}

function togglePause() {
    gamePaused = !gamePaused;
    if (!gamePaused && gameStarted) {
        lastFrameTime = performance.now();
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(updateGame);
        isPowerMode ? startPowerSiren() : startSiren();
    } else {
        stopSiren();
        stopPowerSiren();
    }
}

// ==================== LEVEL MANAGEMENT ====================

function changeLevel(delta) {
    currentLevel = (currentLevel + delta + LEVELS.length) % LEVELS.length;
    localStorage.setItem('pacmanLevel', currentLevel);
    updateRoundDisplay();
    updateFruitDisplay();
    resetGame();
    createMaze();
    initGhosts();
    showMessage('ROUND ' + (currentLevel + 1), 'Press any key to start');
}

function updateRoundDisplay() {
    const el = document.getElementById('round-display');
    if (el) el.textContent = currentLevel + 1;
}

function getDifficultySettings() {
    return DIFFICULTY[Math.min(currentLevel, DIFFICULTY.length - 1)];
}

// ==================== MAZE CREATION ====================

function createMaze() {
    walls = [];
    dots = [];
    powerDots = [];
    bonusFruit = null;
    dotsEatenForFruit = 0;

    const doors = [];

    Renderer.clear();

    if (currentLevel < 0 || currentLevel >= LEVELS.length) currentLevel = 0;
    const blueprint = LEVELS[currentLevel];
    if (!blueprint) { console.error('Invalid level'); return; }

    for (let y = 0; y < GRID_ROWS; y++) {
        const row = blueprint[y] || '';
        for (let x = 0; x < GRID_COLS; x++) {
            const ch = row[x] || '#';
            if (ch === '#')      walls.push({ x, y });
            else if (ch === 'o') powerDots.push({ x, y });
            else if (ch === '.') dots.push({ x, y });
            else if (ch === 'P') { pacman.x = x; pacman.y = y; }
            else if (ch === '-') doors.push({ x, y });
        }
    }

    totalDotsInLevel = dots.length + powerDots.length;

    Renderer.drawStatic(walls, dots, powerDots, doors, blueprint);
    Renderer.createPacman(selectedCharacter);
    Renderer.createGhosts(ghosts);
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
}

function isWall(x, y, isGhost = false) {
    const rx = Math.round(x);
    const ry = Math.round(y);

    // Tunnel passage
    if (ry === TUNNEL_Y && (rx < 0 || rx >= GRID_COLS)) return false;
    if (rx < 0 || rx >= GRID_COLS || ry < 0 || ry >= GRID_ROWS) return true;

    const blueprint = LEVELS[currentLevel];
    if (!blueprint || !blueprint[ry]) return true;
    const ch = blueprint[ry][rx] || '#';

    if (ch === '-') return !isGhost;   // door — ghosts pass, pacman cannot
    if (ch === 'G') return !isGhost;   // ghost house interior
    return ch === '#';
}

function isGhostHome(x, y) {
    const blueprint = LEVELS[currentLevel];
    if (!blueprint) return false;
    const ch = blueprint[Math.round(y)]?.[Math.round(x)] || '#';
    return ch === 'G' || ch === '-';
}

// ==================== GHOST MANAGEMENT ====================

function initGhosts() {
    const diff = getDifficultySettings();

    ghosts = GHOSTS_CFG.map((cfg, i) => ({
        ...cfg,
        x: cfg.startPos.x,
        y: cfg.startPos.y,
        direction: { x: 0, y: -1 },
        isReleased: i === 0,
        isEaten: false,
        releaseTimer: null,
        inHouse: i !== 0,
        currentSpeed: cfg.speed * diff.ghostSpeed,
        lastDecisionX: -1,
        lastDecisionY: -1,
        lastX: 0,
        lastY: 0,
        stuckFrames: 0
    }));

    Renderer.createGhosts(ghosts);
    scheduleGhostReleases();
}

function scheduleGhostReleases() {
    const diff = getDifficultySettings();
    ghosts.forEach((ghost, i) => {
        if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
        if (i > 0) {
            ghost.releaseTimer = setTimeout(() => releaseGhost(i),
                GHOST_RELEASE_TIMING[i] * diff.releaseMultiplier);
        }
    });
}

function releaseGhost(index) {
    if (index < 0 || index >= ghosts.length) return;
    const g = ghosts[index];
    g.isReleased = true;
    g.inHouse = true;
    g.direction = { x: 0, y: -1 };
}

function resetGhost(ghost, index) {
    const diff = getDifficultySettings();
    ghost.x = ghost.startPos.x;
    ghost.y = ghost.startPos.y;
    ghost.isEaten = false;
    ghost.isReleased = false;
    ghost.inHouse = true;
    ghost.direction = { x: 0, y: -1 };
    ghost.currentSpeed = ghost.speed * diff.ghostSpeed;
    ghost.lastDecisionX = -1;
    ghost.lastDecisionY = -1;
    ghost.lastX = ghost.x;
    ghost.lastY = ghost.y;
    ghost.stuckFrames = 0;

    if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
    ghost.releaseTimer = setTimeout(() => releaseGhost(index),
        3000 * diff.releaseMultiplier);
}

// ==================== GAME LOOP ====================

function startGame() {
    hideMessage();
    if (!isSoundInitialized) initAudio();

    gameStarted = true;
    gamePaused  = false;

    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    playStartSound();
    setTimeout(() => {
        if (!isPowerMode && gameStarted && !gamePaused) startSiren();
    }, 4000);

    lastFrameTime = performance.now();
    animationFrameId = requestAnimationFrame(updateGame);
}

function updateGame(ts) {
    if (gamePaused) return;

    const dt = (ts - lastFrameTime) / 1000;  // seconds
    lastFrameTime = ts;

    updatePacman(dt);
    updateGhosts(dt);
    checkCollisions();

    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
    Renderer.updateGhosts(ghosts, isPowerMode);
    updateScoreDisplay();

    if (dots.length === 0 && powerDots.length === 0) {
        handleWin();
        return;
    }

    animationFrameId = requestAnimationFrame(updateGame);
}

// ==================== PAC-MAN MOVEMENT ====================

function updatePacman(dt) {
    const speed = 5;
    const moveDist = speed * dt;
    const threshold = 0.15;

    const cellX = Math.round(pacman.x);
    const cellY = Math.round(pacman.y);

    // Try turning at grid center
    if (Math.abs(pacman.x - cellX) < threshold && Math.abs(pacman.y - cellY) < threshold) {
        if (pacman.nextDirection.x !== 0 || pacman.nextDirection.y !== 0) {
            if (!isWall(cellX + pacman.nextDirection.x, cellY + pacman.nextDirection.y)) {
                pacman.direction = { ...pacman.nextDirection };
                pacman.x = cellX;
                pacman.y = cellY;
                pacman.nextDirection = { x: 0, y: 0 };
            }
        }
    }

    let newX = pacman.x + pacman.direction.x * moveDist;
    let newY = pacman.y + pacman.direction.y * moveDist;

    // Tunnel wraparound
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < -1) newX = GRID_COLS;
        else if (newX > GRID_COLS) newX = -1;
    }

    const checkX = Math.round(newX + pacman.direction.x * 0.5);
    const checkY = Math.round(newY + pacman.direction.y * 0.5);

    if (!isWall(checkX, checkY)) {
        pacman.x = newX;
        pacman.y = newY;
        pacman.moving = true;
        collectDots();
    } else {
        const cx = Math.round(pacman.x);
        const cy = Math.round(pacman.y);
        if      (pacman.direction.x > 0) pacman.x = Math.min(pacman.x, cx);
        else if (pacman.direction.x < 0) pacman.x = Math.max(pacman.x, cx);
        if      (pacman.direction.y > 0) pacman.y = Math.min(pacman.y, cy);
        else if (pacman.direction.y < 0) pacman.y = Math.max(pacman.y, cy);
        pacman.moving = false;
    }

    animateMouth(dt);
}

function animateMouth(dt) {
    if (!pacman.moving) return;
    pacman.mouthAngle += pacman.mouthDirection * 300 * dt;
    if (pacman.mouthAngle >= 45) { pacman.mouthAngle = 45; pacman.mouthDirection = -1; }
    else if (pacman.mouthAngle <= 0) { pacman.mouthAngle = 0; pacman.mouthDirection = 1; }
}

// ==================== GHOST MOVEMENT & AI ====================

function updateGhosts(dt) {
    ghosts.forEach((ghost, idx) => {
        if (!ghost.isReleased) return;

        let speed = ghost.currentSpeed * 4;
        if (ghost.isEaten)    speed *= 2;
        else if (isPowerMode) speed *= 0.5;
        const moveDist = speed * dt;

        if (ghost.isEaten) {
            // Return to ghost house
            moveTowardsTarget(ghost, 14, 14, moveDist);
            if (Math.abs(ghost.x - 14) < 0.5 && Math.abs(ghost.y - 14) < 0.5) {
                resetGhost(ghost, idx);
            }
        } else if (ghost.inHouse) {
            // Exit the ghost house through the door
            const doorX = 14, doorY = 12;
            if (Math.abs(ghost.x - doorX) > 0.1) {
                ghost.direction = ghost.x < doorX ? DIR_RIGHT : DIR_LEFT;
                ghost.x += ghost.direction.x * moveDist;
            } else {
                ghost.x = doorX;
                ghost.direction = DIR_UP;
                ghost.y -= moveDist;
                if (ghost.y <= 11) {
                    ghost.y = 11;
                    ghost.inHouse = false;
                    ghost.direction = Math.random() < 0.5 ? DIR_LEFT : DIR_RIGHT;
                }
            }
        } else {
            // Normal AI — decide direction at cell centers
            const cellX = Math.round(ghost.x);
            const cellY = Math.round(ghost.y);

            if (Math.abs(ghost.x - cellX) < 0.1 && Math.abs(ghost.y - cellY) < 0.1) {
                const blocked = isWall(cellX + ghost.direction.x, cellY + ghost.direction.y, true);

                if (ghost.lastDecisionX !== cellX || ghost.lastDecisionY !== cellY || blocked) {
                    ghost.x = cellX;
                    ghost.y = cellY;
                    ghost.lastDecisionX = cellX;
                    ghost.lastDecisionY = cellY;

                    if (isPowerMode) {
                        fleeFromPacman(ghost);
                    } else {
                        switch (ghost.personality) {
                            case 'aggressive': chasePlayer(ghost);    break;
                            case 'ambush':     ambushPlayer(ghost);   break;
                            case 'fickle':     fickleMovement(ghost); break;
                            case 'shy':        shyMovement(ghost);    break;
                        }
                    }
                }
            }

            moveGhost(ghost, moveDist);

            // Anti-stuck mechanism
            if (Math.abs(ghost.x - ghost.lastX) < 0.01 && Math.abs(ghost.y - ghost.lastY) < 0.01) {
                ghost.stuckFrames++;
                if (ghost.stuckFrames > 10) {
                    randomDirection(ghost);
                    ghost.stuckFrames = 0;
                    ghost.lastDecisionX = -1;
                    ghost.lastDecisionY = -1;
                }
            } else {
                ghost.stuckFrames = 0;
            }
            ghost.lastX = ghost.x;
            ghost.lastY = ghost.y;
        }
    });
}

function moveTowardsTarget(ghost, targetX, targetY, dist) {
    const dx = targetX - ghost.x;
    const dy = targetY - ghost.y;
    ghost.direction = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? DIR_RIGHT : DIR_LEFT)
        : (dy > 0 ? DIR_DOWN  : DIR_UP);
    ghost.x += ghost.direction.x * dist;
    ghost.y += ghost.direction.y * dist;
}

function setTargetDirection(ghost, targetX, targetY, flee = false) {
    const cx = Math.round(ghost.x);
    const cy = Math.round(ghost.y);

    const available = ALL_DIRS.filter(d => !isWall(cx + d.x, cy + d.y, true));
    const nonReverse = available.filter(d =>
        !(d.x === -ghost.direction.x && d.y === -ghost.direction.y)
    );
    const candidates = nonReverse.length > 0 ? nonReverse : available;
    if (candidates.length === 0) return;

    candidates.sort((a, b) => {
        const dA = (cx + a.x - targetX) ** 2 + (cy + a.y - targetY) ** 2;
        const dB = (cx + b.x - targetX) ** 2 + (cy + b.y - targetY) ** 2;
        return flee ? dB - dA : dA - dB;
    });

    ghost.direction = candidates[0];
}

// Blinky — targets Pac-Man directly
function chasePlayer(ghost) {
    setTargetDirection(ghost, pacman.x, pacman.y);
}

// Pinky — targets 4 tiles ahead of Pac-Man
function ambushPlayer(ghost) {
    setTargetDirection(ghost,
        pacman.x + pacman.direction.x * 4,
        pacman.y + pacman.direction.y * 4
    );
}

// Inky — uses vector from Blinky through 2 tiles ahead of Pac-Man, doubled
function fickleMovement(ghost) {
    const blinky  = ghosts[0];
    const aheadX  = pacman.x + pacman.direction.x * 2;
    const aheadY  = pacman.y + pacman.direction.y * 2;
    const targetX = 2 * aheadX - blinky.x;
    const targetY = 2 * aheadY - blinky.y;
    setTargetDirection(ghost, targetX, targetY);
}

// Clyde — chases when far (>8 tiles), scatters to corner when close
function shyMovement(ghost) {
    const dx = ghost.x - pacman.x;
    const dy = ghost.y - pacman.y;
    if (dx * dx + dy * dy > 64) {
        setTargetDirection(ghost, pacman.x, pacman.y);
    } else {
        setTargetDirection(ghost, 0, GRID_ROWS - 1);  // bottom-left corner
    }
}

// Frightened — flee from Pac-Man
function fleeFromPacman(ghost) {
    setTargetDirection(ghost, pacman.x, pacman.y, true);
}

function moveGhost(ghost, dist) {
    let newX = ghost.x + ghost.direction.x * dist;
    let newY = ghost.y + ghost.direction.y * dist;

    // Tunnels
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < -1) newX = GRID_COLS;
        else if (newX > GRID_COLS) newX = -1;
    }

    const checkX = Math.floor(newX + 0.5 + ghost.direction.x * 0.51);
    const checkY = Math.floor(newY + 0.5 + ghost.direction.y * 0.51);

    if (!isWall(checkX, checkY, true)) {
        ghost.x = newX;
        ghost.y = newY;
    } else {
        ghost.x = Math.round(ghost.x);
        ghost.y = Math.round(ghost.y);
        randomDirection(ghost);
    }
}

function randomDirection(ghost) {
    const cx = Math.round(ghost.x);
    const cy = Math.round(ghost.y);
    const avail = ALL_DIRS.filter(d => !isWall(cx + d.x, cy + d.y, true));
    const noRev = avail.filter(d =>
        !(d.x === -ghost.direction.x && d.y === -ghost.direction.y)
    );
    const pool = noRev.length > 0 ? noRev : avail;
    if (pool.length > 0) ghost.direction = pool[Math.floor(Math.random() * pool.length)];
}

// ==================== COLLISIONS & DOTS ====================

function collectDots() {
    const px = pacman.x, py = pacman.y;

    // Regular dots
    const di = dots.findIndex(d => Math.abs(d.x - px) < 0.5 && Math.abs(d.y - py) < 0.5);
    if (di !== -1) {
        const d = dots[di];
        dots.splice(di, 1);
        score += 10;
        dotsEatenForFruit++;
        playEatingSound();
        Renderer.removeDot(d.x, d.y);
        checkFruitSpawn();
    }

    // Power pellets
    const pi = powerDots.findIndex(d => Math.abs(d.x - px) < 0.5 && Math.abs(d.y - py) < 0.5);
    if (pi !== -1) {
        const d = powerDots[pi];
        powerDots.splice(pi, 1);
        score += 50;
        dotsEatenForFruit++;
        activatePowerMode();
        playPowerSound();
        Renderer.removeDot(d.x, d.y);
        checkFruitSpawn();
    }

    // Bonus fruit
    if (bonusFruit && Math.abs(bonusFruit.x - px) < 0.5 && Math.abs(bonusFruit.y - py) < 0.5) {
        score += bonusFruit.points;
        playFruitSound();
        showPointsPopup(bonusFruit.x, bonusFruit.y, bonusFruit.points);
        bonusFruit = null;
        Renderer.renderBonusFruit(null);
        if (bonusFruitTimer) { clearTimeout(bonusFruitTimer); bonusFruitTimer = null; }
    }
}

function checkFruitSpawn() {
    const triggers = [Math.floor(totalDotsInLevel * 0.35), Math.floor(totalDotsInLevel * 0.7)];
    if (triggers.includes(dotsEatenForFruit) && !bonusFruit) spawnBonusFruit();
}

function spawnBonusFruit() {
    const fruit = BONUS_FRUITS[Math.min(currentLevel, BONUS_FRUITS.length - 1)];
    bonusFruit = { x: 14, y: 17, ...fruit };
    Renderer.renderBonusFruit(bonusFruit);

    if (bonusFruitTimer) clearTimeout(bonusFruitTimer);
    bonusFruitTimer = setTimeout(() => {
        bonusFruit = null;
        Renderer.renderBonusFruit(null);
    }, 9000 + Math.random() * 1000);
}

function showPointsPopup(x, y, points) {
    const el = document.createElement('div');
    el.className = 'points-popup';
    el.textContent = points;
    el.style.left = (x * 100 / GRID_COLS) + '%';
    el.style.top  = (y * 100 / GRID_ROWS) + '%';
    const board = document.getElementById('game-board');
    if (board) { board.appendChild(el); setTimeout(() => el.remove(), 800); }
}

function checkCollisions() {
    ghosts.forEach((ghost, idx) => {
        if (!ghost.isReleased || ghost.isEaten) return;

        const dx = ghost.x - pacman.x;
        const dy = ghost.y - pacman.y;
        if (dx * dx + dy * dy < 0.64) {
            if (isPowerMode) {
                ghost.isEaten = true;
                const pts = GHOST_SCORES[Math.min(ghostsEatenThisPowerMode, GHOST_SCORES.length - 1)];
                score += pts;
                ghostsEatenThisPowerMode++;
                playGhostEatenSound();
                showPointsPopup(ghost.x, ghost.y, pts);
            } else {
                handleDeath();
            }
        }
    });
}

// ==================== POWER MODE ====================

function activatePowerMode() {
    isPowerMode = true;
    ghostsEatenThisPowerMode = 0;

    // Reverse all free ghosts (classic behavior)
    ghosts.forEach(g => {
        if (g.isReleased && !g.isEaten && !g.inHouse) {
            g.direction = { x: -g.direction.x, y: -g.direction.y };
            g.lastDecisionX = -1;
            g.lastDecisionY = -1;
        }
    });

    stopSiren();
    playPowerSound();

    const diff = getDifficultySettings();
    if (powerModeTimer) clearTimeout(powerModeTimer);
    if (powerModeBlinkTimer) clearTimeout(powerModeBlinkTimer);

    // Remove existing blink
    ghosts.forEach((_, i) => {
        const ge = Renderer.ghostEls[i];
        if (ge) ge.el.classList.remove('frightened-ending');
    });

    // Start blinking 2s before end
    const blinkAt = Math.max(0, diff.powerDuration - 2000);
    powerModeBlinkTimer = setTimeout(() => {
        ghosts.forEach((g, i) => {
            if (!g.isEaten) {
                const ge = Renderer.ghostEls[i];
                if (ge) ge.el.classList.add('frightened-ending');
            }
        });
    }, blinkAt);

    powerModeTimer = setTimeout(() => {
        isPowerMode = false;
        ghosts.forEach((_, i) => {
            const ge = Renderer.ghostEls[i];
            if (ge) ge.el.classList.remove('frightened-ending');
        });
        stopPowerSiren();
    }, diff.powerDuration);
}

// ==================== GAME STATE CHANGES ====================

function handleDeath() {
    lives--;
    stopSiren();
    playDeathSound();
    updateScoreDisplay();
    updateLivesDisplay();

    if (lives <= 0) handleGameOver();
    else resetPositions();
}

function handleGameOver() {
    cancelAnimationFrame(animationFrameId);
    gameStarted = false;
    stopSiren();

    if (score > highScore) {
        highScore = score;
        localStorage.setItem('pacmanHighScore', highScore);
        updateHighScoreDisplay();
    }

    setTimeout(() => showMessage('GAME OVER', `Score: ${score}`, true), 1000);
}

function handleWin() {
    cancelAnimationFrame(animationFrameId);
    stopSiren();
    playWinSound();

    if (score > highScore) {
        highScore = score;
        localStorage.setItem('pacmanHighScore', highScore);
        updateHighScoreDisplay();
    }

    setTimeout(() => {
        currentLevel = (currentLevel + 1) % LEVELS.length;
        localStorage.setItem('pacmanLevel', currentLevel);
        updateRoundDisplay();
        updateFruitDisplay();

        showMessage('ROUND COMPLETE!', `Score: ${score}`);

        setTimeout(() => {
            hideMessage();
            createMaze();
            initGhosts();
            startGame();
        }, 3000);
    }, 1000);
}

function resetPositions() {
    isPowerMode = false;
    if (powerModeTimer)      { clearTimeout(powerModeTimer); powerModeTimer = null; }
    if (powerModeBlinkTimer) { clearTimeout(powerModeBlinkTimer); powerModeBlinkTimer = null; }
    stopPowerSiren();
    stopSiren();

    // Find Pac-Man start from blueprint
    const bp = LEVELS[currentLevel];
    if (bp) {
        for (let y = 0; y < GRID_ROWS; y++) {
            for (let x = 0; x < GRID_COLS; x++) {
                if ((bp[y] || '')[x] === 'P') { pacman.x = x; pacman.y = y; }
            }
        }
    }

    pacman.direction = { x: 0, y: 0 };
    pacman.nextDirection = { x: 0, y: 0 };
    pacman.moving = false;

    initGhosts();
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
    Renderer.updateGhosts(ghosts, isPowerMode);

    gamePaused = true;
    setTimeout(() => {
        gamePaused = false;
        lastFrameTime = performance.now();
        if (gameStarted) {
            startSiren();
            animationFrameId = requestAnimationFrame(updateGame);
        }
    }, 1000);
}

function resetGame() {
    score = 0;
    lives = 3;
    isPowerMode = false;
    gameStarted = false;
    gamePaused = true;

    pacman = {
        x: 14, y: 23,
        direction: { x: 0, y: 0 },
        nextDirection: { x: 0, y: 0 },
        mouthAngle: 45,
        mouthDirection: -1,
        moving: false
    };

    if (powerModeTimer) { clearTimeout(powerModeTimer); powerModeTimer = null; }
    if (powerModeBlinkTimer) { clearTimeout(powerModeBlinkTimer); powerModeBlinkTimer = null; }
    if (bonusFruitTimer) { clearTimeout(bonusFruitTimer); bonusFruitTimer = null; }
    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    stopSiren();
    stopPowerSiren();
    updateScoreDisplay();
    updateLivesDisplay();
}

// ==================== RENDERER ====================

const Renderer = {
    gameBoard: null,
    pacmanEl: null,
    ghostEls: [],
    dotEls: new Map(),

    init(boardId) {
        this.gameBoard = document.getElementById(boardId);
    },

    clear() {
        if (!this.gameBoard) return;
        // Keep the message overlay, remove everything else
        const overlay = document.getElementById('message-overlay');
        this.gameBoard.innerHTML = '';
        if (overlay) this.gameBoard.appendChild(overlay);
        this.dotEls.clear();
        this.pacmanEl = null;
        this.ghostEls = [];
    },

    /**
     * Draw maze walls with adjacency-based outlines, dots, power pellets, and ghost doors.
     * Wall cells are black with blue borders only on sides facing corridors,
     * replicating the authentic outlined-maze look of the original Pac-Man arcade.
     */
    drawStatic(walls, dots, powerDots, doors, blueprint) {
        const frag = document.createDocumentFragment();

        // Helper: is cell at (cx,cy) a wall-like cell?
        const isWallLike = (cx, cy) => {
            if (cy === TUNNEL_Y && (cx < 0 || cx >= GRID_COLS)) return false;
            if (cx < 0 || cx >= GRID_COLS || cy < 0 || cy >= GRID_ROWS) return true;
            const ch = (blueprint[cy] || '')[cx] || '#';
            return ch === '#';
        };

        walls.forEach(({ x, y }) => {
            const el = document.createElement('div');
            let cls = 'wall';

            // Face classes — side faces a corridor (non-wall)
            const n = !isWallLike(x, y - 1);
            const s = !isWallLike(x, y + 1);
            const w = !isWallLike(x - 1, y);
            const e = !isWallLike(x + 1, y);

            if (n) cls += ' face-n';
            if (s) cls += ' face-s';
            if (w) cls += ' face-w';
            if (e) cls += ' face-e';

            el.className = cls;
            el.style.gridColumn = x + 1;
            el.style.gridRow    = y + 1;
            frag.appendChild(el);
        });

        // Ghost doors
        doors.forEach(({ x, y }) => {
            const el = document.createElement('div');
            el.className = 'ghost-door';
            el.style.gridColumn = x + 1;
            el.style.gridRow    = y + 1;
            frag.appendChild(el);
        });

        // Dots
        dots.forEach(({ x, y }) => {
            const el = document.createElement('div');
            el.className = 'dot';
            el.style.gridColumn = x + 1;
            el.style.gridRow    = y + 1;
            this.dotEls.set(`${x},${y}`, el);
            frag.appendChild(el);
        });

        // Power pellets
        powerDots.forEach(({ x, y }) => {
            const el = document.createElement('div');
            el.className = 'power-dot';
            el.style.gridColumn = x + 1;
            el.style.gridRow    = y + 1;
            this.dotEls.set(`${x},${y}`, el);
            frag.appendChild(el);
        });

        this.gameBoard.appendChild(frag);
    },

    removeDot(x, y) {
        const key = `${x},${y}`;
        const el = this.dotEls.get(key);
        if (el) { el.remove(); this.dotEls.delete(key); }
    },

    createPacman(character) {
        if (this.pacmanEl) this.pacmanEl.remove();

        const el   = document.createElement('div');
        el.className = `pacman ${character}`;

        const body = document.createElement('div');
        body.className = 'pacman-body';

        const mouth = document.createElement('div');
        mouth.className = 'pacman-mouth';
        body.appendChild(mouth);

        const eye = document.createElement('div');
        eye.className = 'pacman-eye';
        body.appendChild(eye);

        el.appendChild(body);
        this.gameBoard.appendChild(el);
        this.pacmanEl = el;
    },

    updatePacman(x, y, dir, mouthAngle) {
        if (!this.pacmanEl) return;

        this.pacmanEl.style.transform = `translate(${x * 100}%, ${y * 100}%)`;

        let rot = 0;
        if (dir.x ===  1) rot = 0;
        else if (dir.x === -1) rot = 180;
        else if (dir.y === -1) rot = 270;
        else if (dir.y ===  1) rot = 90;

        const body = this.pacmanEl.querySelector('.pacman-body');
        if (body) body.style.transform = `rotate(${rot}deg)`;

        const mouth = this.pacmanEl.querySelector('.pacman-mouth');
        if (mouth) {
            const open = Math.abs(Math.sin(mouthAngle * Math.PI / 45)) * 35 + 5;
            mouth.style.clipPath = `polygon(50% 50%, 100% ${50 - open}%, 100% ${50 + open}%)`;
        }
    },

    createGhosts(ghostData) {
        this.ghostEls.forEach(g => g.el.remove());
        this.ghostEls = [];

        ghostData.forEach((ghost) => {
            const el = document.createElement('div');
            el.className = `ghost ${ghost.name.toLowerCase()}`;

            const inner = document.createElement('div');
            inner.className = 'ghost-inner';

            const body = document.createElement('div');
            body.className = 'ghost-body';
            inner.appendChild(body);

            const skirt = document.createElement('div');
            skirt.className = 'ghost-skirt';
            for (let j = 0; j < 3; j++) {
                const wave = document.createElement('div');
                wave.className = 'ghost-skirt-wave';
                skirt.appendChild(wave);
            }
            inner.appendChild(skirt);

            const eyes = document.createElement('div');
            eyes.className = 'ghost-eyes';
            for (let j = 0; j < 2; j++) {
                const eye = document.createElement('div');
                eye.className = 'eye';
                const pupil = document.createElement('div');
                pupil.className = 'pupil';
                eye.appendChild(pupil);
                eyes.appendChild(eye);
            }
            inner.appendChild(eyes);

            el.appendChild(inner);
            this.gameBoard.appendChild(el);
            this.ghostEls.push({ el, inner });
        });
    },

    updateGhosts(ghosts, powerMode) {
        ghosts.forEach((ghost, i) => {
            const ge = this.ghostEls[i];
            if (!ge) return;

            ge.el.style.transform = `translate(${ghost.x * 100}%, ${ghost.y * 100}%)`;
            ge.el.classList.toggle('frightened', powerMode && !ghost.isEaten);
            ge.el.classList.toggle('eaten', ghost.isEaten);

            let px = 0, py = 0;
            if (ghost.direction.x > 0) px = 2;
            else if (ghost.direction.x < 0) px = -2;
            if (ghost.direction.y > 0) py = 2;
            else if (ghost.direction.y < 0) py = -2;

            ge.el.querySelectorAll('.pupil').forEach(p => {
                p.style.transform = `translate(${px}px, ${py}px)`;
            });
        });
    },

    renderBonusFruit(fruit) {
        const old = this.gameBoard.querySelector('.bonus-fruit');
        if (old) old.remove();
        if (!fruit) return;

        const el = document.createElement('div');
        el.className = `bonus-fruit ${fruit.name}`;
        el.style.gridColumn = fruit.x + 1;
        el.style.gridRow    = fruit.y + 1;
        el.textContent = fruit.symbol;
        this.gameBoard.appendChild(el);
    }
};

// ==================== UI UPDATES ====================

function updateScoreDisplay() {
    const el = document.getElementById('score');
    if (el) el.textContent = score === 0 ? '00' : score;
}

function updateHighScoreDisplay() {
    const el = document.getElementById('high-score');
    if (el) el.textContent = highScore === 0 ? '00' : highScore;
}

function updateLivesDisplay() {
    const c = document.getElementById('lives-display');
    if (!c) return;
    c.innerHTML = '';
    // Show lives-1 icons (current life is on screen)
    for (let i = 0; i < lives - 1; i++) {
        const icon = document.createElement('div');
        icon.className = 'life-icon';
        c.appendChild(icon);
    }
}

function updateFruitDisplay() {
    const c = document.getElementById('fruit-display');
    if (!c) return;
    c.innerHTML = '';
    // Show last 7 level fruits (like original arcade)
    const start = Math.max(0, currentLevel - 6);
    for (let i = start; i <= currentLevel; i++) {
        const fi = Math.min(i, BONUS_FRUITS.length - 1);
        const span = document.createElement('span');
        span.className = 'fruit-indicator';
        span.textContent = BONUS_FRUITS[fi].symbol;
        c.appendChild(span);
    }
}

// ==================== AUDIO — Classic Pac-Man Sounds ====================

function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        isSoundInitialized = true;
    } catch (e) { console.warn('Audio not supported'); }
}

function playTone(freq, dur, type = 'square', vol = 0.08, rampEnd = null) {
    if (!isSoundInitialized || !audioContext) return;
    try {
        const t    = audioContext.currentTime;
        const osc  = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (rampEnd !== null) osc.frequency.exponentialRampToValueAtTime(rampEnd, t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(t);
        osc.stop(t + dur);
    } catch (e) {}
}

// Classic waka-waka
function playEatingSound() {
    const pitch = (Math.floor((audioContext?.currentTime || 0) * 10) % 2 === 0) ? 400 : 300;
    playTone(pitch, 0.07, 'square', 0.08, pitch * 0.5);
}

// Power pellet — rising tone
function playPowerSound() {
    playTone(120, 0.3, 'square', 0.12, 800);
    startPowerSiren();
}

// Siren — ambient during normal play
function startSiren() {
    if (!isSoundInitialized || !audioContext || sirenOscillator) return;
    try {
        sirenOscillator = audioContext.createOscillator();
        sirenGain = audioContext.createGain();
        sirenOscillator.type = 'sawtooth';
        sirenOscillator.frequency.setValueAtTime(200, audioContext.currentTime);
        sirenGain.gain.setValueAtTime(0.03, audioContext.currentTime);
        sirenOscillator.connect(sirenGain);
        sirenGain.connect(audioContext.destination);
        sirenOscillator.start();
        modulateSiren();
    } catch (e) {}
}

function modulateSiren() {
    if (!sirenOscillator) return;
    const t = audioContext.currentTime;
    sirenOscillator.frequency.setValueAtTime(200, t);
    sirenOscillator.frequency.linearRampToValueAtTime(280, t + 0.3);
    sirenOscillator.frequency.linearRampToValueAtTime(200, t + 0.6);
    sirenModulateTimer = setTimeout(modulateSiren, 600);
}

function stopSiren() {
    if (sirenModulateTimer) { clearTimeout(sirenModulateTimer); sirenModulateTimer = null; }
    if (sirenOscillator) {
        try { sirenOscillator.stop(); } catch (e) {}
        sirenOscillator = null;
        sirenGain = null;
    }
}

// Power mode siren
function startPowerSiren() {
    stopSiren();
    if (!isSoundInitialized || !audioContext || powerSirenOscillator) return;
    try {
        powerSirenOscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        powerSirenOscillator.type = 'square';
        powerSirenOscillator.frequency.setValueAtTime(100, audioContext.currentTime);
        gain.gain.setValueAtTime(0.04, audioContext.currentTime);
        powerSirenOscillator.connect(gain);
        gain.connect(audioContext.destination);
        powerSirenOscillator.start();
        modulatePowerSiren();
    } catch (e) {}
}

function modulatePowerSiren() {
    if (!powerSirenOscillator) return;
    const t = audioContext.currentTime;
    powerSirenOscillator.frequency.setValueAtTime(100, t);
    powerSirenOscillator.frequency.linearRampToValueAtTime(150, t + 0.15);
    powerSirenOscillator.frequency.linearRampToValueAtTime(100, t + 0.3);
    if (isPowerMode) powerSirenModulateTimer = setTimeout(modulatePowerSiren, 300);
}

function stopPowerSiren() {
    if (powerSirenModulateTimer) { clearTimeout(powerSirenModulateTimer); powerSirenModulateTimer = null; }
    if (powerSirenOscillator) {
        try { powerSirenOscillator.stop(); } catch (e) {}
        powerSirenOscillator = null;
    }
    if (gameStarted && !gamePaused && !isPowerMode) startSiren();
}

// Ghost eaten — ascending sweep
function playGhostEatenSound() {
    playTone(200, 0.4, 'square', 0.1, 1200);
}

// Fruit eaten — ascending arpeggio
function playFruitSound() {
    if (!isSoundInitialized || !audioContext) return;
    [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.1, 'square', 0.08), i * 50);
    });
}

// Death — descending tones
function playDeathSound() {
    if (!isSoundInitialized || !audioContext) return;
    stopSiren();
    stopPowerSiren();
    const notes = [500, 470, 440, 415, 390, 370, 350, 330, 300, 280, 260, 240, 220, 200, 180, 160];
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.08, 'square', 0.1), i * 80);
    });
}

// Start jingle — classic intro melody
function playStartSound() {
    if (!isSoundInitialized || !audioContext) return;
    const melody = [
        { f: 493, d: 0.15 }, { f: 587, d: 0.15 }, { f: 698, d: 0.15 },
        { f: 587, d: 0.15 }, { f: 493, d: 0.30 }, { f: 440, d: 0.15 },
        { f: 523, d: 0.15 }, { f: 659, d: 0.15 }, { f: 523, d: 0.15 },
        { f: 440, d: 0.30 }
    ];
    let t = audioContext.currentTime;
    melody.forEach(n => {
        try {
            const osc  = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(n.f, t);
            gain.gain.setValueAtTime(0.08, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + n.d);
            osc.connect(gain);
            gain.connect(audioContext.destination);
            osc.start(t);
            osc.stop(t + n.d);
        } catch (e) {}
        t += n.d;
    });
}

// Win / level complete — ascending C major scale
function playWinSound() {
    if (!isSoundInitialized || !audioContext) return;
    stopSiren();
    stopPowerSiren();
    [523, 587, 659, 698, 784, 880, 988, 1047].forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.15, 'square', 0.08), i * 100);
    });
}

// ==================== BOOT ====================

window.addEventListener('load', initGame);
