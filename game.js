// Last updated: 2025-11-27

// Game constants
const GRID_SIZE = 21;

const DIRECTIONS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 }
};

// Ghost configuration with classic AI personalities
// Ghost house spans rows 9-10, door at row 8
const GHOSTS = [
    { color: 'red', name: 'Blinky', startPos: { x: 10, y: 7 }, speed: 1, personality: 'aggressive' },
    { color: 'pink', name: 'Pinky', startPos: { x: 9, y: 9 }, speed: 1, personality: 'ambush' },
    { color: 'cyan', name: 'Inky', startPos: { x: 10, y: 9 }, speed: 1, personality: 'patrol' },
    { color: 'orange', name: 'Clyde', startPos: { x: 11, y: 9 }, speed: 1, personality: 'random' }
];

const GHOST_RELEASE_TIMING = [0, 4000, 8000, 12000];

// Classic Pac-Man bonus fruits (in order by level)
const BONUS_FRUITS = [
    { name: 'cherry', points: 100, symbol: '🍒' },
    { name: 'strawberry', points: 300, symbol: '🍓' },
    { name: 'orange', points: 500, symbol: '🍊' },
    { name: 'apple', points: 700, symbol: '🍎' },
    { name: 'melon', points: 1000, symbol: '🍈' },
    { name: 'galaxian', points: 2000, symbol: '🛸' },
    { name: 'bell', points: 3000, symbol: '🔔' },
    { name: 'key', points: 5000, symbol: '🔑' }
];

// Difficulty settings per level (speed multiplier, power duration, ghost release speed)
const DIFFICULTY_SETTINGS = [
    { ghostSpeed: 1.0, powerDuration: 6000, releaseMultiplier: 1.0 },    // Level 1
    { ghostSpeed: 1.05, powerDuration: 5000, releaseMultiplier: 0.9 },   // Level 2
    { ghostSpeed: 1.1, powerDuration: 4000, releaseMultiplier: 0.8 },    // Level 3
    { ghostSpeed: 1.15, powerDuration: 3000, releaseMultiplier: 0.7 },   // Level 4
    { ghostSpeed: 1.2, powerDuration: 2000, releaseMultiplier: 0.6 },    // Level 5
    { ghostSpeed: 1.25, powerDuration: 2000, releaseMultiplier: 0.5 },   // Level 6
    { ghostSpeed: 1.3, powerDuration: 1000, releaseMultiplier: 0.4 },    // Level 7
    { ghostSpeed: 1.35, powerDuration: 1000, releaseMultiplier: 0.3 }    // Level 8+
];

// Ghost eating score multiplier (200, 400, 800, 1600)
const GHOST_SCORES = [200, 400, 800, 1600];

// Character types
const CHARACTERS = {
    PACMAN: 'pacman',
    MS_PACMAN: 'ms-pacman'
};

// Game state
let gameBoard;
let score = 0;
let lives = 3;
let highScore = parseInt(localStorage.getItem('pacmanHighScore')) || 0;
let selectedCharacter = CHARACTERS.PACMAN;
let pacman = { 
    x: 10, y: 15,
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
let gameStarted = false;
let gamePaused = true;
let ghostsEatenThisPowerMode = 0; // Track ghost combo for scoring
let bonusFruit = null; // Current bonus fruit on screen
let bonusFruitTimer = null;
let dotsEatenForFruit = 0; // Track dots eaten for fruit spawn
let totalDotsInLevel = 0; // Store initial dot count

// Classic Pac-Man Levels (21x21 grid)
// Legend: # = wall, . = dot, o = power dot, P = pacman start, G = ghost area (no dot), T = tunnel, - = ghost door
const LEVELS = [
    // Level 1 - Classic layout
    [
        "#####################",
        "#o........#........o#",
        "#.###.###.#.###.###.#",
        "#...................#",
        "#.###.#.#####.#.###.#",
        "#.....#...#...#.....#",
        "#####.###.#.###.#####",
        "#.....#.......#.....#",
        "#.###.#.##-##.#.###.#",
        "#.....#.#GGG#.#.....#",
        "T.###...#GGG#...###.T",
        "#.....#.#####.#.....#",
        "#.###.#.......#.###.#",
        "#.....#.......#.....#",
        "#####.###.#.###.#####",
        "#.....#...#...#.....#",
        "#.###.###.P.###.###.#",
        "#...................#",
        "#.###.###.#.###.###.#",
        "#o........#........o#",
        "#####################"
    ],
    // Level 2
    [
        "#####################",
        "#o.................o#",
        "#.###.###.#.###.###.#",
        "#.....#...#...#.....#",
        "#.###.#.#####.#.###.#",
        "#...................#",
        "#.###.#.#####.#.###.#",
        "#.....#.......#.....#",
        "#.###.#.##-##.#.###.#",
        "#.....#.#GGG#.#.....#",
        "T.###...#GGG#...###.T",
        "#.....#.#####.#.....#",
        "#.###.#.......#.###.#",
        "#.....#.......#.....#",
        "#.###.#.#####.#.###.#",
        "#...................#",
        "#.###.###.P.###.###.#",
        "#.....#...#...#.....#",
        "#.###.###.#.###.###.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 3
    [
        "#####################",
        "#o.................o#",
        "#.#####.#####.#####.#",
        "#...................#",
        "#.#####.#####.#####.#",
        "#.......#...#.......#",
        "#.#####.#.#.#.#####.#",
        "#.......#...#.......#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#.......#####.......#",
        "#.#####.......#####.#",
        "#.......#...#.......#",
        "#.#####.#.#.#.#####.#",
        "#.......#...#.......#",
        "#.#####.#.P.#.#####.#",
        "#...................#",
        "#.#####.#####.#####.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 4
    [
        "#####################",
        "#o.................o#",
        "#.###.###.#.###.###.#",
        "#...................#",
        "#.###.###.#.###.###.#",
        "#.....#...#...#.....#",
        "#.###.#.#####.#.###.#",
        "#...................#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#.......#####.......#",
        "#.#####...#...#####.#",
        "#...................#",
        "#.###.#.#####.#.###.#",
        "#.....#...#...#.....#",
        "#.###.###.P.###.###.#",
        "#...................#",
        "#.###.###.#.###.###.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 5
    [
        "#####################",
        "#o.................o#",
        "#.#.###.#####.###.#.#",
        "#.#.....#...#.....#.#",
        "#.#.###.#.#.#.###.#.#",
        "#.#.....#.#.#.....#.#",
        "#.#.###.#...#.###.#.#",
        "#...................#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#...................#",
        "#.#.###.#...#.###.#.#",
        "#.#.....#.#.#.....#.#",
        "#.#.###.#.#.#.###.#.#",
        "#.#.....#...#.....#.#",
        "#.#.###.#.P.#.###.#.#",
        "#.#.....#...#.....#.#",
        "#.#.###.#####.###.#.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 6
    [
        "#####################",
        "#o.................o#",
        "#.###.###.#.###.###.#",
        "#.....#...#...#.....#",
        "#.###.#.#####.#.###.#",
        "#...................#",
        "#.#####.#####.#####.#",
        "#.......#...#.......#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#.......#####.......#",
        "#.#####.#...#.#####.#",
        "#.......#...#.......#",
        "#.#####.#####.#####.#",
        "#...................#",
        "#.###.###.P.###.###.#",
        "#.....#...#...#.....#",
        "#.###.###.#.###.###.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 7
    [
        "#####################",
        "#o.................o#",
        "#.#.#.###.#.###.#.#.#",
        "#.#.#.....#.....#.#.#",
        "#.#.#.###.#.###.#.#.#",
        "#...................#",
        "#.#####.#####.#####.#",
        "#.......#...#.......#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#.......#####.......#",
        "#.#####.#...#.#####.#",
        "#.......#...#.......#",
        "#.#####.#####.#####.#",
        "#...................#",
        "#.#.#.###.P.###.#.#.#",
        "#.#.#.....#.....#.#.#",
        "#.#.#.###.#.###.#.#.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 8
    [
        "#####################",
        "#o.................o#",
        "#.#######.#.#######.#",
        "#...................#",
        "#.###.###.#.###.###.#",
        "#.....#...#...#.....#",
        "#.###.#.#####.#.###.#",
        "#...................#",
        "#.#####.##-##.#####.#",
        "#.......#GGG#.......#",
        "T.#####.#GGG#.#####.T",
        "#...................#",
        "#.###.#.#####.#.###.#",
        "#.....#...#...#.....#",
        "#.###.###.#.###.###.#",
        "#...................#",
        "#.#######.P.#######.#",
        "#...................#",
        "#.#######.#.#######.#",
        "#o.................o#",
        "#####################"
    ]
];

let currentLevel = 0;

// Animation variables
let animationFrameId;
let lastFrameTime = 0;
const TARGET_FPS = 8; // Classic Pac-Man speed
const FRAME_TIME = 1000 / TARGET_FPS;

// Direction constants for performance
const DIRECTION_UP = { x: 0, y: -1 };
const DIRECTION_DOWN = { x: 0, y: 1 };
const DIRECTION_LEFT = { x: -1, y: 0 };
const DIRECTION_RIGHT = { x: 1, y: 0 };
const ALL_DIRECTIONS = [DIRECTION_UP, DIRECTION_DOWN, DIRECTION_LEFT, DIRECTION_RIGHT];

// Tunnel row
const TUNNEL_Y = 10;

// Rendering cache
let staticElementsRendered = false;
let dotElements = new Map();

// Audio
let audioContext;
let isSoundInitialized = false;

// ==================== INITIALIZATION ====================

function initGame() {
    Renderer.init('game-board');
    gameBoard = document.getElementById('game-board');
    
    // Set up character selection
    setupCharacterSelection();
    
    // Set up level selection
    setupLevelSelection();
    
    // Set up controls
    setupControls();
    
    // Load saved preferences
    loadPreferences();
    
    // Create initial maze
    createMaze();
    initGhosts();
    
    // Update displays
    updateScoreDisplay();
    updateHighScoreDisplay();
    
    // Show ready message
    showMessage('READY!', 'Press any key to start');
}

function showMessage(title, subtitle, showButton = false) {
    const overlay = document.getElementById('message-overlay');
    const titleEl = document.getElementById('message-title');
    const subEl = document.getElementById('message-subtitle');
    const btn = document.getElementById('restart-btn');
    
    if (overlay && titleEl && subEl && btn) {
        titleEl.textContent = title;
        subEl.textContent = subtitle;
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
}

function hideMessage() {
    const overlay = document.getElementById('message-overlay');
    if (overlay) overlay.classList.add('hidden');
}

function setupCharacterSelection() {
    const pacmanBtn = document.getElementById('select-pacman');
    const msPacmanBtn = document.getElementById('select-ms-pacman');
    
    if (pacmanBtn) {
        pacmanBtn.addEventListener('click', () => selectCharacter(CHARACTERS.PACMAN));
    }
    if (msPacmanBtn) {
        msPacmanBtn.addEventListener('click', () => selectCharacter(CHARACTERS.MS_PACMAN));
    }
}

function selectCharacter(character) {
    selectedCharacter = character;
    localStorage.setItem('pacmanCharacter', character);
    
    // Update button states
    document.querySelectorAll('.character-btn').forEach(btn => btn.classList.remove('selected'));
    const selectedBtn = document.getElementById(`select-${character}`);
    if (selectedBtn) selectedBtn.classList.add('selected');
    
    // Update title
    const titleEl = document.getElementById('game-title');
    if (titleEl) {
        titleEl.textContent = character === CHARACTERS.MS_PACMAN ? 'MS. PAC-MAN' : 'PAC-MAN';
    }
    
    // Update body class for styling
    document.body.classList.remove('pacman-selected', 'ms-pacman-selected');
    document.body.classList.add(`${character}-selected`);
    
    // Re-create pacman element
    Renderer.createPacman(selectedCharacter);
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
}

function setupLevelSelection() {
    const prevBtn = document.getElementById('prev-level');
    const nextBtn = document.getElementById('next-level');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => changeLevel(-1));
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => changeLevel(1));
    }
}

function changeLevel(delta) {
    currentLevel = (currentLevel + delta + LEVELS.length) % LEVELS.length;
    localStorage.setItem('pacmanLevel', currentLevel);
    updateLevelDisplay();
    
    // Restart with new level
    resetGame();
    createMaze();
    initGhosts();
    showMessage('LEVEL ' + (currentLevel + 1), 'Press any key to start');
}

function updateLevelDisplay() {
    const levelDisplay = document.getElementById('level-display');
    if (levelDisplay) {
        levelDisplay.textContent = `Level ${currentLevel + 1}`;
    }
}

function loadPreferences() {
    // Load character preference
    const savedCharacter = localStorage.getItem('pacmanCharacter');
    if (savedCharacter && Object.values(CHARACTERS).includes(savedCharacter)) {
        selectCharacter(savedCharacter);
    } else {
        selectCharacter(CHARACTERS.PACMAN);
    }
    
    // Load level preference
    const savedLevel = parseInt(localStorage.getItem('pacmanLevel'));
    if (!isNaN(savedLevel) && savedLevel >= 0 && savedLevel < LEVELS.length) {
        currentLevel = savedLevel;
    }
    updateLevelDisplay();
}

function setupControls() {
    document.addEventListener('keydown', (e) => {
        // Handle "Press any key to start"
        if (!gameStarted) {
            // Prevent default for common keys to avoid scrolling
            if (['ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) {
                e.preventDefault();
            }
            
            if (!isSoundInitialized) initAudio();
            startGame();
            return;
        }

        // Movement controls
        if (DIRECTIONS[e.key]) {
            pacman.nextDirection = DIRECTIONS[e.key];
            e.preventDefault();
            
            // Resume if paused
            if (gamePaused) {
                togglePause();
            }
        }
        
        // Pause
        if (e.key === 'Escape' || e.key === ' ') {
            togglePause();
            e.preventDefault();
        }
    });
    
    // Touch controls for mobile
    setupTouchControls();
}

function setupTouchControls() {
    let touchStartX = 0;
    let touchStartY = 0;
    
    gameBoard.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        
        if (!gameStarted) {
            if (!isSoundInitialized) initAudio();
            startGame();
            return;
        }

        if (gamePaused) {
            togglePause();
        }
    }, { passive: true });
    
    gameBoard.addEventListener('touchmove', (e) => {
        if (!touchStartX || !touchStartY) return;
        
        const touchEndX = e.touches[0].clientX;
        const touchEndY = e.touches[0].clientY;
        
        const dx = touchEndX - touchStartX;
        const dy = touchEndY - touchStartY;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            pacman.nextDirection = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
        } else {
            pacman.nextDirection = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
        }
    }, { passive: true });
}

function togglePause() {
    gamePaused = !gamePaused;
    if (!gamePaused && gameStarted) {
        lastFrameTime = performance.now();
        animationFrameId = requestAnimationFrame(updateGame);
        // Resume appropriate siren based on mode
        if (isPowerMode) {
            startPowerSiren();
        } else {
            startSiren();
        }
    } else {
        // Stop sirens when paused
        stopSiren();
        stopPowerSiren();
    }
}

// ==================== MAZE CREATION ====================

function createMaze() {
    walls = [];
    dots = [];
    powerDots = [];
    bonusFruit = null;
    dotsEatenForFruit = 0;
    
    Renderer.clear();
    
    // Ensure currentLevel is valid
    if (currentLevel < 0 || currentLevel >= LEVELS.length) {
        currentLevel = 0;
    }
    
    const blueprint = LEVELS[currentLevel];
    if (!blueprint) {
        console.error('Invalid level blueprint');
        return;
    }
    
    // Parse blueprint
    for (let y = 0; y < GRID_SIZE; y++) {
        const row = blueprint[y] || '';
        
        for (let x = 0; x < GRID_SIZE; x++) {
            const ch = row[x] || '#';
            
            if (ch === '#') {
                walls.push({ x, y });
            } else if (ch === 'o') {
                powerDots.push({ x, y });
            } else if (ch === 'P') {
                pacman.x = x;
                pacman.y = y;
            } else if (ch === '.') {
                dots.push({ x, y });
            }
            // G = ghost area, T = tunnel, - = ghost door, space = empty (no walls, no dots)
        }
    }
    
    // Store total dots for fruit spawn timing
    totalDotsInLevel = dots.length + powerDots.length;
    
    Renderer.drawStatic(walls, dots, powerDots);
    Renderer.createPacman(selectedCharacter);
    Renderer.createGhosts(ghosts);
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
}

function isWall(x, y, isGhost = false) {
    const roundX = Math.round(x);
    const roundY = Math.round(y);
    
    if (roundX < 0 || roundX >= GRID_SIZE || roundY < 0 || roundY >= GRID_SIZE) {
        // Allow tunnel passage
        if (roundY === TUNNEL_Y && (roundX < 0 || roundX >= GRID_SIZE)) {
            return false;
        }
        return true;
    }
    
    // Check the blueprint character
    const blueprint = LEVELS[currentLevel];
    if (!blueprint || !blueprint[roundY]) return true;
    const ch = blueprint[roundY]?.[roundX] || '#';
    
    // Ghost door - ghosts can pass through, pacman cannot
    if (ch === '-') {
        return !isGhost;
    }
    
    // Ghost house interior - ghosts can be inside, pacman cannot enter
    if (ch === 'G') {
        return !isGhost;
    }
    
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
    const difficulty = getDifficulty();
    
    ghosts = GHOSTS.map((ghost, index) => ({
        ...ghost,
        x: ghost.startPos.x,
        y: ghost.startPos.y,
        direction: { x: 0, y: -1 },
        isReleased: index === 0, // Blinky starts outside
        isEaten: false,
        releaseTimer: null,
        inHouse: index !== 0, // All except Blinky start in house
        currentSpeed: ghost.speed * difficulty.ghostSpeed,
        lastDecisionX: -1,
        lastDecisionY: -1,
        lastX: 0,
        lastY: 0,
        stuckFrames: 0
    }));
    
    Renderer.createGhosts(ghosts);
    scheduleGhostReleases();
}

function getDifficulty() {
    const levelIndex = Math.min(currentLevel, DIFFICULTY_SETTINGS.length - 1);
    return DIFFICULTY_SETTINGS[levelIndex];
}

function scheduleGhostReleases() {
    const difficulty = getDifficulty();
    
    ghosts.forEach((ghost, index) => {
        if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
        
        if (index > 0) {
            const releaseTime = GHOST_RELEASE_TIMING[index] * difficulty.releaseMultiplier;
            ghost.releaseTimer = setTimeout(() => {
                releaseGhost(index);
            }, releaseTime);
        }
    });
}

function releaseGhost(index) {
    if (index >= 0 && index < ghosts.length) {
        const ghost = ghosts[index];
        ghost.isReleased = true;
        ghost.inHouse = true; // Will move out through door
        ghost.direction = { x: 0, y: -1 }; // Move up to exit
    }
}

function resetGhost(ghost, index) {
    const difficulty = getDifficulty();
    
    ghost.x = ghost.startPos.x;
    ghost.y = ghost.startPos.y;
    ghost.isEaten = false;
    ghost.isReleased = false;
    ghost.inHouse = true;
    ghost.direction = { x: 0, y: -1 };
    ghost.currentSpeed = ghost.speed * difficulty.ghostSpeed;
    ghost.lastDecisionX = -1;
    ghost.lastDecisionY = -1;
    ghost.lastX = ghost.x;
    ghost.lastY = ghost.y;
    ghost.stuckFrames = 0;
    
    if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
    ghost.releaseTimer = setTimeout(() => releaseGhost(index), 3000 * difficulty.releaseMultiplier);
}

// ==================== GAME LOOP ====================

function startGame() {
    hideMessage();
    if (!isSoundInitialized) initAudio();
    
    gameStarted = true;
    gamePaused = false;
    
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    
    // Play start sound and then begin
    playStartSound();
    
    // Start siren after intro melody
    setTimeout(() => {
        if (!isPowerMode && gameStarted && !gamePaused) startSiren();
    }, 4000);
    
    lastFrameTime = performance.now();
    animationFrameId = requestAnimationFrame(updateGame);
}

function updateGame(timestamp) {
    if (gamePaused) {
        lastFrameTime = timestamp;
        animationFrameId = requestAnimationFrame(updateGame);
        return;
    }
    
    const deltaTime = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    
    const timeScale = deltaTime / 1000; // seconds
    
    updatePacman(timeScale);
    updateGhosts(timeScale);
    checkCollisions();
    
    // Render
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
    Renderer.updateGhosts(ghosts, isPowerMode);
    
    updateScoreDisplay();
    
    // Check win condition
    if (dots.length === 0 && powerDots.length === 0) {
        handleWin();
        return;
    }
    
    animationFrameId = requestAnimationFrame(updateGame);
}

function updatePacman(dt) {
    const speed = 5; // cells per second
    const moveDist = speed * dt;
    
    // Try next direction if we are close to a cell center
    const centerThreshold = 0.15;
    
    // Current position relative to grid
    const cellX = Math.round(pacman.x);
    const cellY = Math.round(pacman.y);
    const offX = pacman.x - cellX;
    const offY = pacman.y - cellY;
    
    // Check if we can turn
    if (Math.abs(offX) < centerThreshold && Math.abs(offY) < centerThreshold) {
        if (pacman.nextDirection.x !== 0 || pacman.nextDirection.y !== 0) {
            const nextX = cellX + pacman.nextDirection.x;
            const nextY = cellY + pacman.nextDirection.y;
            
            if (!isWall(nextX, nextY)) {
                pacman.direction = { ...pacman.nextDirection };
                // Snap to center to turn cleanly
                pacman.x = cellX;
                pacman.y = cellY;
                pacman.nextDirection = { x: 0, y: 0 }; // Consumed
            }
        }
    }
    
    // Move in current direction
    let newX = pacman.x + pacman.direction.x * moveDist;
    let newY = pacman.y + pacman.direction.y * moveDist;
    
    // Wall collision detection
    const wallCheckDist = 0.5; // Center to edge of cell
    const checkX = Math.round(newX + pacman.direction.x * wallCheckDist);
    const checkY = Math.round(newY + pacman.direction.y * wallCheckDist);
    
    // Handle tunnel wraparound
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < -1) newX = GRID_SIZE;
        else if (newX > GRID_SIZE) newX = -1;
    }
    
    if (!isWall(checkX, checkY)) {
        pacman.x = newX;
        pacman.y = newY;
        pacman.moving = true;
        collectDots();
    } else {
        // Snap to center of current cell if we hit a wall
        const currentCellX = Math.round(pacman.x);
        const currentCellY = Math.round(pacman.y);
        
        if (pacman.direction.x > 0) pacman.x = Math.min(pacman.x, currentCellX);
        else if (pacman.direction.x < 0) pacman.x = Math.max(pacman.x, currentCellX);
        
        if (pacman.direction.y > 0) pacman.y = Math.min(pacman.y, currentCellY);
        else if (pacman.direction.y < 0) pacman.y = Math.max(pacman.y, currentCellY);
        
        pacman.moving = false;
    }
    
    // Animate mouth
    animatePacmanMouth(dt);
}

function animatePacmanMouth(dt) {
    if (pacman.moving) {
        pacman.mouthAngle += pacman.mouthDirection * 300 * dt;
        
        if (pacman.mouthAngle >= 45) {
            pacman.mouthAngle = 45;
            pacman.mouthDirection = -1;
        } else if (pacman.mouthAngle <= 0) {
            pacman.mouthAngle = 0;
            pacman.mouthDirection = 1;
        }
    }
}

function updateGhosts(dt) {
    ghosts.forEach((ghost, index) => {
        if (!ghost.isReleased) return;
        
        let speed = ghost.currentSpeed * 4; // Base speed multiplier
        if (ghost.isEaten) speed *= 2; // Return home fast
        else if (isPowerMode) speed *= 0.5; // Slow down when frightened
        
        const moveDist = speed * dt;
        
        if (ghost.isEaten) {
            // Return to ghost house
            const targetX = 10;
            const targetY = 9;
            
            moveTowardsTarget(ghost, targetX, targetY, moveDist);
            
            if (Math.abs(ghost.x - targetX) < 0.5 && Math.abs(ghost.y - targetY) < 0.5) {
                resetGhost(ghost, index);
            }
        } else if (ghost.inHouse) {
            // Move toward the door (x=10, y=8), then up through it
            const doorX = 10;
            const doorY = 8;
            
            // First align with door horizontally
            if (Math.abs(ghost.x - doorX) > 0.1) {
                ghost.direction = ghost.x < doorX ? DIRECTION_RIGHT : DIRECTION_LEFT;
                ghost.x += ghost.direction.x * moveDist;
            } else {
                // Aligned with door, move up
                ghost.x = doorX; // Snap to door position
                ghost.direction = DIRECTION_UP;
                ghost.y -= moveDist;
                
                // Check if exited the house (above the door at y=7)
                if (ghost.y <= 7) {
                    ghost.y = 7;
                    ghost.inHouse = false;
                    ghost.direction = Math.random() < 0.5 ? DIRECTION_LEFT : DIRECTION_RIGHT;
                }
            }
        } else {
            // Normal AI behavior
            // Only change direction at cell centers
            const cellX = Math.round(ghost.x);
            const cellY = Math.round(ghost.y);
            const offX = ghost.x - cellX;
            const offY = ghost.y - cellY;
            
            // Increased threshold to prevent skipping turns
            if (Math.abs(offX) < 0.1 && Math.abs(offY) < 0.1) {
                // Check if we are blocked ahead
                const blockedAhead = isWall(cellX + ghost.direction.x, cellY + ghost.direction.y, true);

                // Only make a decision if we haven't already for this cell
                // OR if we are blocked ahead (hit a wall) - we need a new plan immediately
                if (ghost.lastDecisionX !== cellX || ghost.lastDecisionY !== cellY || blockedAhead) {
                    // We are at a center, decide next move
                    ghost.x = cellX;
                    ghost.y = cellY;
                    ghost.lastDecisionX = cellX;
                    ghost.lastDecisionY = cellY;
                    
                    if (isPowerMode) {
                        fleeFromPacman(ghost);
                    } else {
                        switch (ghost.personality) {
                            case 'aggressive': chasePlayer(ghost); break;
                            case 'ambush': ambushPlayer(ghost); break;
                            case 'patrol': patrolArea(ghost); break;
                            case 'random': randomMovement(ghost); break;
                        }
                    }
                }
            } else {
                // Reset decision memory when we leave the center
                // We need a buffer so we don't reset it immediately while still in the center zone
                if (Math.abs(offX) > 0.2 || Math.abs(offY) > 0.2) {
                    // We are far enough away, so next time we are close, it's a new decision
                    // Actually, we don't need to reset it explicitly if we check !== cellX
                    // But if we loop back to the same cell?
                    // The logic `lastDecisionX !== cellX` handles moving to a new cell.
                    // But if we reverse and come back to the same cell?
                    // Then `cellX` is the same.
                    // So we should reset if we are "between" cells.
                    // But simply relying on `!==` is usually enough for forward movement.
                    // Let's keep it simple first.
                }
            }
            
            moveGhost(ghost, moveDist);
            
            // Anti-stuck mechanism
            if (Math.abs(ghost.x - ghost.lastX) < 0.01 && Math.abs(ghost.y - ghost.lastY) < 0.01) {
                ghost.stuckFrames++;
                if (ghost.stuckFrames > 10) {
                    // We are stuck! Force a random direction change
                    changeGhostDirection(ghost);
                    ghost.stuckFrames = 0;
                    // Reset decision memory to force re-evaluation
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
    
    if (Math.abs(dx) > Math.abs(dy)) {
        ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
    } else {
        ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
    }
    
    ghost.x += ghost.direction.x * dist;
    ghost.y += ghost.direction.y * dist;
}

function setTargetDirection(ghost, targetX, targetY, frightenMode = false) {
    const cellX = Math.round(ghost.x);
    const cellY = Math.round(ghost.y);
    
    // Get all valid directions
    const available = ALL_DIRECTIONS.filter(dir => 
        !isWall(cellX + dir.x, cellY + dir.y, true)
    );
    
    // Don't reverse unless necessary
    const nonReverse = available.filter(dir => 
        !(dir.x === -ghost.direction.x && dir.y === -ghost.direction.y)
    );
    
    const candidates = nonReverse.length > 0 ? nonReverse : available;
    
    if (candidates.length === 0) return; // Should not happen if map is valid
    
    // Sort by distance to target
    candidates.sort((a, b) => {
        const distA = Math.pow((cellX + a.x) - targetX, 2) + Math.pow((cellY + a.y) - targetY, 2);
        const distB = Math.pow((cellX + b.x) - targetX, 2) + Math.pow((cellY + b.y) - targetY, 2);
        
        // In frighten mode, we want to MAXIMIZE distance
        return frightenMode ? distB - distA : distA - distB;
    });
    
    ghost.direction = candidates[0];
}

function chasePlayer(ghost) {
    setTargetDirection(ghost, pacman.x, pacman.y);
}

function ambushPlayer(ghost) {
    const targetX = pacman.x + pacman.direction.x * 4;
    const targetY = pacman.y + pacman.direction.y * 4;
    setTargetDirection(ghost, targetX, targetY);
}

function patrolArea(ghost) {
    // Patrol corners based on ghost index/color if possible, or random corners
    const corners = [
        { x: 1, y: 1 }, { x: GRID_SIZE - 2, y: 1 },
        { x: 1, y: GRID_SIZE - 2 }, { x: GRID_SIZE - 2, y: GRID_SIZE - 2 }
    ];
    
    // Use a consistent corner for each ghost based on name/color hash or just pick one
    // For simplicity, let's cycle targets or pick random valid ones
    // But to prevent jitter, we should pick a target and stick to it for a bit?
    // The original code picked a random corner every time.
    // Let's stick to the original intent but use pathfinding.
    
    const target = corners[Math.floor(Math.random() * corners.length)];
    setTargetDirection(ghost, target.x, target.y);
}

function randomMovement(ghost) {
    changeGhostDirection(ghost);
}

function fleeFromPacman(ghost) {
    setTargetDirection(ghost, pacman.x, pacman.y, true);
}

function moveGhost(ghost, dist) {
    let newX = ghost.x + ghost.direction.x * dist;
    let newY = ghost.y + ghost.direction.y * dist;
    
    // Handle tunnels
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < -1) newX = GRID_SIZE;
        else if (newX > GRID_SIZE) newX = -1;
    }
    
    // Check wall ahead with improved precision
    // Use floor with offset to correctly check the cell we are entering
    const checkX = Math.floor(newX + 0.5 + ghost.direction.x * 0.51);
    const checkY = Math.floor(newY + 0.5 + ghost.direction.y * 0.51);
    
    if (!isWall(checkX, checkY, true)) {
        ghost.x = newX;
        ghost.y = newY;
    } else {
        // Hit wall, snap to center and change direction
        ghost.x = Math.round(ghost.x);
        ghost.y = Math.round(ghost.y);
        
        // If we hit a wall, our pathfinding might have failed or we are stuck.
        // Pick a random valid direction to unstick.
        changeGhostDirection(ghost);
    }
}

function changeGhostDirection(ghost) {
    const available = ALL_DIRECTIONS.filter(dir => 
        !isWall(Math.round(ghost.x) + dir.x, Math.round(ghost.y) + dir.y, true)
    );
    
    // Prefer not to reverse direction
    const nonReverse = available.filter(dir => 
        !(dir.x === -ghost.direction.x && dir.y === -ghost.direction.y)
    );
    
    const choices = nonReverse.length > 0 ? nonReverse : available;
    
    if (choices.length > 0) {
        ghost.direction = choices[Math.floor(Math.random() * choices.length)];
    }
}

// ==================== COLLISIONS & DOTS ====================

function collectDots() {
    const px = pacman.x;
    const py = pacman.y;
    
    // Regular dots
    const dotIndex = dots.findIndex(dot => 
        Math.abs(dot.x - px) < 0.5 && Math.abs(dot.y - py) < 0.5
    );
    
    if (dotIndex !== -1) {
        const dot = dots[dotIndex];
        dots.splice(dotIndex, 1);
        score += 10;
        dotsEatenForFruit++;
        playEatingSound();
        Renderer.removeDot(dot.x, dot.y);
        checkFruitSpawn();
    }
    
    // Power dots
    const powerIndex = powerDots.findIndex(dot => 
        Math.abs(dot.x - px) < 0.5 && Math.abs(dot.y - py) < 0.5
    );
    
    if (powerIndex !== -1) {
        const dot = powerDots[powerIndex];
        powerDots.splice(powerIndex, 1);
        score += 50;
        dotsEatenForFruit++;
        activatePowerMode();
        playPowerSound();
        Renderer.removeDot(dot.x, dot.y);
        checkFruitSpawn();
    }
    
    // Bonus fruit
    if (bonusFruit && Math.abs(bonusFruit.x - px) < 0.5 && Math.abs(bonusFruit.y - py) < 0.5) {
        score += bonusFruit.points;
        playFruitSound();
        showPointsPopup(bonusFruit.x, bonusFruit.y, bonusFruit.points);
        bonusFruit = null;
        Renderer.renderBonusFruit(null);
        if (bonusFruitTimer) {
            clearTimeout(bonusFruitTimer);
            bonusFruitTimer = null;
        }
    }
}

function checkFruitSpawn() {
    // Spawn fruit at 70 dots and 170 dots eaten (like original)
    const fruitTriggers = [Math.floor(totalDotsInLevel * 0.35), Math.floor(totalDotsInLevel * 0.7)];
    
    if (fruitTriggers.includes(dotsEatenForFruit) && !bonusFruit) {
        spawnBonusFruit();
    }
}

function spawnBonusFruit() {
    const fruitIndex = Math.min(currentLevel, BONUS_FRUITS.length - 1);
    const fruitType = BONUS_FRUITS[fruitIndex];
    
    // Spawn below ghost house (classic position)
    bonusFruit = {
        x: 10,
        y: 13,
        ...fruitType
    };
    
    Renderer.renderBonusFruit(bonusFruit);
    
    // Fruit disappears after 9-10 seconds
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
    el.style.left = (x * 100 / 21) + '%';
    el.style.top = (y * 100 / 21) + '%';
    
    const board = document.getElementById('game-board');
    if (board) {
        board.appendChild(el);
        setTimeout(() => el.remove(), 1000);
    }
}

function removeDotElement(dot) {
    const key = `${dot.x},${dot.y}`;
    const element = dotElements.get(key);
    if (element) {
        element.remove();
        dotElements.delete(key);
    }
}

function checkCollisions() {
    const px = pacman.x;
    const py = pacman.y;
    
    ghosts.forEach((ghost, index) => {
        if (!ghost.isReleased || ghost.isEaten) return;
        
        const dx = ghost.x - px;
        const dy = ghost.y - py;
        const distSq = dx * dx + dy * dy;
        
        if (distSq < 0.64) {
            if (isPowerMode) {
                ghost.isEaten = true;
                // Progressive scoring: 200, 400, 800, 1600
                const ghostScore = GHOST_SCORES[Math.min(ghostsEatenThisPowerMode, GHOST_SCORES.length - 1)];
                score += ghostScore;
                ghostsEatenThisPowerMode++;
                playGhostEatenSound();
                showPointsPopup(ghost.x, ghost.y, ghostScore);
            } else {
                handleDeath();
            }
        }
    });
}

function activatePowerMode() {
    isPowerMode = true;
    ghostsEatenThisPowerMode = 0; // Reset ghost combo counter
    document.body.classList.add('power-mode');
    
    // Reverse all ghosts immediately (classic behavior)
    ghosts.forEach(ghost => {
        if (ghost.isReleased && !ghost.isEaten && !ghost.inHouse) {
            ghost.direction = { x: -ghost.direction.x, y: -ghost.direction.y };
            // Reset decision memory so they can decide again at the next intersection
            ghost.lastDecisionX = -1;
            ghost.lastDecisionY = -1;
        }
    });
    
    // Stop normal siren and play power pellet sound
    stopSiren();
    playPowerSound();
    
    const difficulty = getDifficulty();
    
    if (powerModeTimer) clearTimeout(powerModeTimer);
    
    powerModeTimer = setTimeout(() => {
        isPowerMode = false;
        document.body.classList.remove('power-mode');
        stopPowerSiren();
    }, difficulty.powerDuration);
}

function handleDeath() {
    lives--;
    stopSiren();
    playDeathSound();
    
    updateScoreDisplay();
    
    if (lives <= 0) {
        handleGameOver();
    } else {
        resetPositions();
    }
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
    
    setTimeout(() => {
        showMessage('GAME OVER', `Score: ${score}`, true);
    }, 1000);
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
        updateLevelDisplay();
        
        showMessage('LEVEL COMPLETE!', `Score: ${score}`, false);
        
        setTimeout(() => {
            hideMessage();
            createMaze();
            initGhosts();
            startGame();
        }, 3000);
    }, 1000);
}

function resetPositions() {
    // Ensure currentLevel is valid
    if (currentLevel < 0 || currentLevel >= LEVELS.length) {
        currentLevel = 0;
    }
    
    // Find Pac-Man start position from blueprint
    const blueprint = LEVELS[currentLevel];
    if (!blueprint) return;
    
    for (let y = 0; y < GRID_SIZE; y++) {
        const row = blueprint[y] || '';
        for (let x = 0; x < GRID_SIZE; x++) {
            if (row[x] === 'P') {
                pacman.x = x;
                pacman.y = y;
                break;
            }
        }
    }
    
    pacman.direction = { x: 0, y: 0 };
    pacman.nextDirection = { x: 0, y: 0 };
    
    initGhosts();
    Renderer.updatePacman(pacman.x, pacman.y, pacman.direction, pacman.mouthAngle);
    Renderer.updateGhosts(ghosts, isPowerMode);
    
    gamePaused = true;
    setTimeout(() => {
        gamePaused = false;
        if (gameStarted) startSiren();
        startGame();
    }, 1000);
}

function resetGame() {
    score = 0;
    lives = 3;
    isPowerMode = false;
    gameStarted = false;
    gamePaused = true;
    
    pacman = {
        x: 10, y: 15,
        direction: { x: 0, y: 0 },
        nextDirection: { x: 0, y: 0 },
        mouthAngle: 45,
        mouthDirection: -1,
        moving: false
    };
    
    if (powerModeTimer) clearTimeout(powerModeTimer);
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    
    document.body.classList.remove('power-mode');
    updateScoreDisplay();
}

// ==================== RENDERING ====================

const Renderer = {
    gridSize: 21,
    cellSize: 0,
    gameBoard: null,
    pacmanEl: null,
    ghostEls: [],
    dotEls: new Map(),
    
    init(boardId) {
        this.gameBoard = document.getElementById(boardId);
        this.updateCellSize();
        window.addEventListener('resize', () => this.updateCellSize());
    },
    
    updateCellSize() {
        if (!this.gameBoard) return;
        const rect = this.gameBoard.getBoundingClientRect();
        this.cellSize = rect.width / this.gridSize;
    },
    
    clear() {
        if (this.gameBoard) this.gameBoard.innerHTML = '';
        this.dotEls.clear();
        this.pacmanEl = null;
        this.ghostEls = [];
    },
    
    drawStatic(walls, dots, powerDots) {
        const fragment = document.createDocumentFragment();
        
        walls.forEach(wall => {
            const el = document.createElement('div');
            el.className = 'wall';
            el.style.gridColumn = wall.x + 1;
            el.style.gridRow = wall.y + 1;
            fragment.appendChild(el);
        });
        
        dots.forEach(dot => {
            const el = document.createElement('div');
            el.className = 'dot';
            el.style.gridColumn = dot.x + 1;
            el.style.gridRow = dot.y + 1;
            this.dotEls.set(`${dot.x},${dot.y}`, el);
            fragment.appendChild(el);
        });
        
        powerDots.forEach(dot => {
            const el = document.createElement('div');
            el.className = 'power-dot';
            el.style.gridColumn = dot.x + 1;
            el.style.gridRow = dot.y + 1;
            this.dotEls.set(`${dot.x},${dot.y}`, el);
            fragment.appendChild(el);
        });
        
        this.gameBoard.appendChild(fragment);
    },
    
    removeDot(x, y) {
        const key = `${x},${y}`;
        const el = this.dotEls.get(key);
        if (el) {
            el.remove();
            this.dotEls.delete(key);
        }
    },
    
    createPacman(character) {
        if (this.pacmanEl) this.pacmanEl.remove();
        
        const el = document.createElement('div');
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
        return el;
    },
    
    updatePacman(x, y, direction, mouthAngle) {
        if (!this.pacmanEl) return;
        
        // Use transform for smooth movement
        const pctX = x * 100;
        const pctY = y * 100;
        this.pacmanEl.style.transform = `translate(${pctX}%, ${pctY}%)`;
        
        // Rotate body based on direction
        let rotation = 0;
        if (direction.x === 1) rotation = 0;
        else if (direction.x === -1) rotation = 180;
        else if (direction.y === -1) rotation = 270;
        else if (direction.y === 1) rotation = 90;
        
        const body = this.pacmanEl.querySelector('.pacman-body');
        body.style.transform = `rotate(${rotation}deg)`;
        
        // Animate mouth
        const mouth = this.pacmanEl.querySelector('.pacman-mouth');
        const mouthOpen = Math.abs(Math.sin(mouthAngle * Math.PI / 45)) * 35 + 5;
        mouth.style.clipPath = `polygon(50% 50%, 100% ${50 - mouthOpen}%, 100% ${50 + mouthOpen}%)`;
    },
    
    createGhosts(ghostData) {
        this.ghostEls.forEach(g => g.el.remove());
        this.ghostEls = [];
        
        ghostData.forEach((ghost, i) => {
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
    
    updateGhosts(ghosts, isPowerMode) {
        ghosts.forEach((ghost, i) => {
            const ghostEl = this.ghostEls[i];
            if (!ghostEl) return;
            
            const { el, inner } = ghostEl;
            
            // Position
            const pctX = ghost.x * 100;
            const pctY = ghost.y * 100;
            el.style.transform = `translate(${pctX}%, ${pctY}%)`;
            
            // State classes
            el.classList.toggle('frightened', isPowerMode && !ghost.isEaten);
            el.classList.toggle('eaten', ghost.isEaten);
            
            // Eyes direction
            const pupils = el.querySelectorAll('.pupil');
            let pupilX = 0, pupilY = 0;
            if (ghost.direction.x > 0) pupilX = 2;
            else if (ghost.direction.x < 0) pupilX = -2;
            if (ghost.direction.y > 0) pupilY = 2;
            else if (ghost.direction.y < 0) pupilY = -2;
            
            pupils.forEach(p => {
                p.style.transform = `translate(${pupilX}px, ${pupilY}px)`;
            });
        });
    },

    renderBonusFruit(fruit) {
        const existing = this.gameBoard.querySelector('.bonus-fruit');
        if (existing) existing.remove();

        if (!fruit) return;

        const el = document.createElement('div');
        el.className = `bonus-fruit ${fruit.name}`;
        el.style.gridColumn = fruit.x + 1;
        el.style.gridRow = fruit.y + 1;
        el.textContent = fruit.symbol;
        this.gameBoard.appendChild(el);
    }
};

function renderGame() {
    // Delegated to Renderer in update loop
}

function renderStaticElements() {
    // Delegated to Renderer
}

function renderPacman() {
    // Delegated to Renderer
}

function renderGhosts() {
    // Delegated to Renderer
}

// ==================== UI UPDATES ====================

function updateScoreDisplay() {
    const scoreEl = document.getElementById('score');
    const livesEl = document.getElementById('lives');
    
    if (scoreEl) scoreEl.textContent = score;
    if (livesEl) livesEl.textContent = lives;
}

function updateHighScoreDisplay() {
    const highScoreEl = document.getElementById('high-score');
    if (highScoreEl) highScoreEl.textContent = highScore;
}

// ==================== AUDIO - Classic Pac-Man Sounds ====================

let sirenOscillator = null;
let sirenGain = null;
let powerSirenOscillator = null;

function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        isSoundInitialized = true;
    } catch (e) {
        console.warn('Audio not supported');
    }
}

// Classic waka-waka eating sound
function playEatingSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    try {
        const time = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        // Alternating pitch like original waka-waka
        const pitch = (Math.floor(time * 10) % 2 === 0) ? 400 : 300;
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(pitch, time);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, time + 0.07);
        
        gain.gain.setValueAtTime(0.08, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start(time);
        osc.stop(time + 0.07);
    } catch (e) {}
}

// Power pellet sound - rising tone
function playPowerSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    try {
        const time = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, time);
        osc.frequency.exponentialRampToValueAtTime(800, time + 0.2);
        
        gain.gain.setValueAtTime(0.12, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start(time);
        osc.stop(time + 0.3);
        
        // Start the power mode siren
        startPowerSiren();
    } catch (e) {}
}

// Siren sound that plays during normal gameplay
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
        
        // Modulate siren frequency
        modulateSiren();
    } catch (e) {}
}

function modulateSiren() {
    if (!sirenOscillator || !sirenGain) return;
    
    const time = audioContext.currentTime;
    sirenOscillator.frequency.setValueAtTime(200, time);
    sirenOscillator.frequency.linearRampToValueAtTime(280, time + 0.3);
    sirenOscillator.frequency.linearRampToValueAtTime(200, time + 0.6);
    
    setTimeout(modulateSiren, 600);
}

function stopSiren() {
    if (sirenOscillator) {
        try {
            sirenOscillator.stop();
            sirenOscillator = null;
            sirenGain = null;
        } catch (e) {}
    }
}

// Blue ghost siren during power mode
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
        
        // Warbling effect
        modulatePowerSiren();
    } catch (e) {}
}

function modulatePowerSiren() {
    if (!powerSirenOscillator) return;
    
    const time = audioContext.currentTime;
    powerSirenOscillator.frequency.setValueAtTime(100, time);
    powerSirenOscillator.frequency.linearRampToValueAtTime(150, time + 0.15);
    powerSirenOscillator.frequency.linearRampToValueAtTime(100, time + 0.3);
    
    if (isPowerMode) {
        setTimeout(modulatePowerSiren, 300);
    }
}

function stopPowerSiren() {
    if (powerSirenOscillator) {
        try {
            powerSirenOscillator.stop();
            powerSirenOscillator = null;
        } catch (e) {}
    }
    // Resume normal siren
    if (gameStarted && !gamePaused) {
        startSiren();
    }
}

// Ghost eaten sound - ascending sweep
function playGhostEatenSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    try {
        const time = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, time);
        osc.frequency.exponentialRampToValueAtTime(1200, time + 0.3);
        
        gain.gain.setValueAtTime(0.1, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start(time);
        osc.stop(time + 0.4);
    } catch (e) {}
}

// Fruit eaten sound - happy ascending arpeggio
function playFruitSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    try {
        const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            setTimeout(() => {
                const time = audioContext.currentTime;
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, time);
                
                gain.gain.setValueAtTime(0.08, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
                
                osc.connect(gain);
                gain.connect(audioContext.destination);
                
                osc.start(time);
                osc.stop(time + 0.1);
            }, i * 50);
        });
    } catch (e) {}
}

// Death sound - descending notes
function playDeathSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    stopSiren();
    stopPowerSiren();
    
    const notes = [500, 470, 440, 415, 390, 370, 350, 330, 300, 280, 260, 240, 220, 200, 180, 160];
    
    notes.forEach((freq, i) => {
        setTimeout(() => {
            try {
                const time = audioContext.currentTime;
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, time);
                
                gain.gain.setValueAtTime(0.1, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
                
                osc.connect(gain);
                gain.connect(audioContext.destination);
                
                osc.start(time);
                osc.stop(time + 0.08);
            } catch (e) {}
        }, i * 80);
    });
}

// Game start jingle
function playStartSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    // Classic Pac-Man intro melody (simplified)
    const melody = [
        { freq: 493, dur: 0.15 }, // B4
        { freq: 587, dur: 0.15 }, // D5
        { freq: 698, dur: 0.15 }, // F5
        { freq: 587, dur: 0.15 }, // D5
        { freq: 493, dur: 0.3 },  // B4
        { freq: 440, dur: 0.15 }, // A4
        { freq: 523, dur: 0.15 }, // C5
        { freq: 659, dur: 0.15 }, // E5
        { freq: 523, dur: 0.15 }, // C5
        { freq: 440, dur: 0.3 },  // A4
    ];
    
    let time = audioContext.currentTime;
    
    melody.forEach((note) => {
        try {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(note.freq, time);
            
            gain.gain.setValueAtTime(0.08, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + note.dur);
            
            osc.connect(gain);
            gain.connect(audioContext.destination);
            
            osc.start(time);
            osc.stop(time + note.dur);
        } catch (e) {}
        
        time += note.dur;
    });
}

// Win/level complete sound
function playWinSound() {
    if (!isSoundInitialized || !audioContext) return;
    
    stopSiren();
    stopPowerSiren();
    
    const melody = [523, 587, 659, 698, 784, 880, 988, 1047]; // C major scale up
    
    melody.forEach((freq, i) => {
        setTimeout(() => {
            try {
                const time = audioContext.currentTime;
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, time);
                
                gain.gain.setValueAtTime(0.08, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
                
                osc.connect(gain);
                gain.connect(audioContext.destination);
                
                osc.start(time);
                osc.stop(time + 0.15);
            } catch (e) {}
        }, i * 100);
    });
}

// ==================== INIT ====================

window.addEventListener('load', initGame);
