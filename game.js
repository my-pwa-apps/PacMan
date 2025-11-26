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
    
    // Initial render
    renderGame();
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
    
    // Re-render if game is active
    if (staticElementsRendered) {
        renderGame();
    }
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
    renderGame();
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
        // Movement controls
        if (DIRECTIONS[e.key]) {
            pacman.nextDirection = DIRECTIONS[e.key];
            e.preventDefault();
            
            // Start game if paused
            if (gamePaused) {
                gamePaused = false;
                if (!isSoundInitialized) initAudio();
                startGame();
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
        
        if (gamePaused) {
            gamePaused = false;
            if (!isSoundInitialized) initAudio();
            startGame();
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
    dotElements.clear();
    staticElementsRendered = false;
    bonusFruit = null;
    dotsEatenForFruit = 0;
    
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
        currentSpeed: ghost.speed * difficulty.ghostSpeed
    }));
    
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
    
    if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
    ghost.releaseTimer = setTimeout(() => releaseGhost(index), 3000 * difficulty.releaseMultiplier);
}

// ==================== GAME LOOP ====================

function startGame() {
    if (!isSoundInitialized) initAudio();
    
    gameStarted = true;
    gamePaused = false;
    
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    
    // Play start sound and then begin
    playStartSound();
    
    // Start siren after intro melody
    setTimeout(() => {
        if (!isPowerMode) startSiren();
    }, 1500);
    
    lastFrameTime = performance.now();
    animationFrameId = requestAnimationFrame(updateGame);
}

function updateGame(timestamp = 0) {
    if (gamePaused) return;
    
    const deltaTime = timestamp - lastFrameTime;
    
    if (deltaTime >= FRAME_TIME) {
        lastFrameTime = timestamp - (deltaTime % FRAME_TIME);
        
        updatePacman();
        updateGhosts();
        checkCollisions();
        renderGame();
        updateScoreDisplay();
        
        // Check win condition
        if (dots.length === 0 && powerDots.length === 0) {
            handleWin();
            return;
        }
    }
    
    animationFrameId = requestAnimationFrame(updateGame);
}

function updatePacman() {
    // Try next direction
    const nextX = pacman.x + pacman.nextDirection.x;
    const nextY = pacman.y + pacman.nextDirection.y;
    
    if (!isWall(nextX, nextY)) {
        pacman.direction = { ...pacman.nextDirection };
    }
    
    // Move in current direction
    let newX = pacman.x + pacman.direction.x;
    let newY = pacman.y + pacman.direction.y;
    
    // Handle tunnel wraparound
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < 0) newX = GRID_SIZE - 1;
        else if (newX >= GRID_SIZE) newX = 0;
    }
    
    if (!isWall(newX, newY)) {
        pacman.x = newX;
        pacman.y = newY;
        pacman.moving = true;
        collectDots();
    } else {
        pacman.moving = false;
    }
    
    // Animate mouth
    animatePacmanMouth();
}

function animatePacmanMouth() {
    if (pacman.moving || pacman.direction.x !== 0 || pacman.direction.y !== 0) {
        pacman.mouthAngle += pacman.mouthDirection * 8;
        
        if (pacman.mouthAngle >= 45) {
            pacman.mouthDirection = -1;
        } else if (pacman.mouthAngle <= 5) {
            pacman.mouthDirection = 1;
        }
    }
}

function updateGhosts() {
    ghosts.forEach((ghost, index) => {
        if (!ghost.isReleased) return;
        
        if (ghost.isEaten) {
            // Return to ghost house
            const targetX = 10;
            const targetY = 9;
            
            moveTowardsTarget(ghost, targetX, targetY, 1.5);
            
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
                ghost.x += ghost.direction.x;
            } else {
                // Aligned with door, move up
                ghost.x = doorX; // Snap to door position
                ghost.direction = DIRECTION_UP;
                ghost.y -= 1;
                
                // Check if exited the house (above the door at y=7)
                if (ghost.y <= 7) {
                    ghost.y = 7;
                    ghost.inHouse = false;
                    ghost.direction = Math.random() < 0.5 ? DIRECTION_LEFT : DIRECTION_RIGHT;
                }
            }
        } else {
            // Normal AI behavior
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
            
            moveGhost(ghost, ghost.currentSpeed || ghost.speed);
        }
    });
}

function moveTowardsTarget(ghost, targetX, targetY, speed) {
    const dx = targetX - ghost.x;
    const dy = targetY - ghost.y;
    
    if (Math.abs(dx) > Math.abs(dy)) {
        ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
    } else {
        ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
    }
    
    const newX = ghost.x + ghost.direction.x * speed;
    const newY = ghost.y + ghost.direction.y * speed;
    
    ghost.x = newX;
    ghost.y = newY;
}

function chasePlayer(ghost) {
    if (Math.random() < 0.3) {
        const dx = pacman.x - ghost.x;
        const dy = pacman.y - ghost.y;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
        } else {
            ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
        }
    }
}

function ambushPlayer(ghost) {
    if (Math.random() < 0.25) {
        const targetX = pacman.x + pacman.direction.x * 4;
        const targetY = pacman.y + pacman.direction.y * 4;
        
        const dx = targetX - ghost.x;
        const dy = targetY - ghost.y;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
        } else {
            ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
        }
    }
}

function patrolArea(ghost) {
    if (Math.random() < 0.15) {
        const corners = [
            { x: 1, y: 1 }, { x: GRID_SIZE - 2, y: 1 },
            { x: 1, y: GRID_SIZE - 2 }, { x: GRID_SIZE - 2, y: GRID_SIZE - 2 }
        ];
        
        const target = corners[Math.floor(Math.random() * corners.length)];
        const dx = target.x - ghost.x;
        const dy = target.y - ghost.y;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
        } else {
            ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
        }
    }
}

function randomMovement(ghost) {
    if (Math.random() < 0.2) {
        changeGhostDirection(ghost);
    }
}

function fleeFromPacman(ghost) {
    if (Math.random() < 0.4) {
        const dx = ghost.x - pacman.x;
        const dy = ghost.y - pacman.y;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            ghost.direction = dx > 0 ? DIRECTION_RIGHT : DIRECTION_LEFT;
        } else {
            ghost.direction = dy > 0 ? DIRECTION_DOWN : DIRECTION_UP;
        }
    }
}

function moveGhost(ghost, speed) {
    let newX = ghost.x + ghost.direction.x * speed;
    let newY = ghost.y + ghost.direction.y * speed;
    
    // Handle tunnels
    if (Math.round(newY) === TUNNEL_Y) {
        if (newX < 0) newX = GRID_SIZE - 1;
        else if (newX >= GRID_SIZE) newX = 0;
    }
    
    // Use isGhost=true to allow passage through ghost door
    if (!isWall(Math.round(newX), Math.round(newY), true)) {
        ghost.x = newX;
        ghost.y = newY;
    } else {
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
        removeDotElement(dot);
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
        removeDotElement(dot);
        checkFruitSpawn();
    }
    
    // Bonus fruit
    if (bonusFruit && Math.abs(bonusFruit.x - px) < 0.5 && Math.abs(bonusFruit.y - py) < 0.5) {
        score += bonusFruit.points;
        playFruitSound();
        showPointsPopup(bonusFruit.x, bonusFruit.y, bonusFruit.points);
        bonusFruit = null;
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
    
    // Fruit disappears after 9-10 seconds
    if (bonusFruitTimer) clearTimeout(bonusFruitTimer);
    bonusFruitTimer = setTimeout(() => {
        bonusFruit = null;
    }, 9000 + Math.random() * 1000);
}

function showPointsPopup(x, y, points) {
    // Brief visual feedback for points (rendered in renderGame)
    // The points will be shown in the score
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
        alert(`Game Over!\nScore: ${score}\nHigh Score: ${highScore}`);
        resetGame();
        createMaze();
        initGhosts();
        renderGame();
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
        
        alert(`Level Complete!\nScore: ${score}`);
        
        createMaze();
        initGhosts();
        staticElementsRendered = false;
        startGame();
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
    
    gamePaused = true;
    setTimeout(() => {
        gamePaused = false;
        startSiren();
        startGame();
    }, 1000);
}

function resetGame() {
    score = 0;
    lives = 3;
    isPowerMode = false;
    gameStarted = false;
    gamePaused = true;
    staticElementsRendered = false;
    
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

function renderGame() {
    if (!staticElementsRendered) {
        gameBoard.innerHTML = '';
        renderStaticElements();
        staticElementsRendered = true;
    } else {
        gameBoard.querySelectorAll('.pacman, .ghost, .bonus-fruit').forEach(el => el.remove());
    }
    
    renderBonusFruit();
    renderPacman();
    renderGhosts();
}

function renderStaticElements() {
    const fragment = document.createDocumentFragment();
    
    // Render walls
    walls.forEach(wall => {
        const el = document.createElement('div');
        el.className = 'wall';
        el.style.gridColumn = wall.x + 1;
        el.style.gridRow = wall.y + 1;
        fragment.appendChild(el);
    });
    
    // Render dots
    dots.forEach(dot => {
        const el = document.createElement('div');
        el.className = 'dot';
        el.style.gridColumn = dot.x + 1;
        el.style.gridRow = dot.y + 1;
        dotElements.set(`${dot.x},${dot.y}`, el);
        fragment.appendChild(el);
    });
    
    // Render power dots
    powerDots.forEach(dot => {
        const el = document.createElement('div');
        el.className = 'power-dot';
        el.style.gridColumn = dot.x + 1;
        el.style.gridRow = dot.y + 1;
        dotElements.set(`${dot.x},${dot.y}`, el);
        fragment.appendChild(el);
    });
    
    gameBoard.appendChild(fragment);
}

function renderBonusFruit() {
    if (!bonusFruit) return;
    
    const el = document.createElement('div');
    el.className = `bonus-fruit ${bonusFruit.name}`;
    el.style.gridColumn = bonusFruit.x + 1;
    el.style.gridRow = bonusFruit.y + 1;
    el.textContent = bonusFruit.symbol;
    el.style.fontSize = '1.2em';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    gameBoard.appendChild(el);
}

function renderPacman() {
    const el = document.createElement('div');
    el.className = `pacman ${selectedCharacter}`;
    
    // Calculate rotation based on direction
    let rotation = 0;
    if (pacman.direction.x === 1) rotation = 0;
    else if (pacman.direction.x === -1) rotation = 180;
    else if (pacman.direction.y === -1) rotation = 270;
    else if (pacman.direction.y === 1) rotation = 90;
    
    el.style.gridColumn = Math.round(pacman.x) + 1;
    el.style.gridRow = Math.round(pacman.y) + 1;
    el.style.transform = `rotate(${rotation}deg)`;
    
    // Create the mouth wedge for chomping effect
    const mouth = document.createElement('div');
    mouth.className = 'pacman-mouth';
    // Dynamic mouth angle for chomping
    const mouthOpen = Math.abs(Math.sin(pacman.mouthAngle * Math.PI / 45)) * 35 + 5;
    mouth.style.clipPath = `polygon(50% 50%, 100% ${50 - mouthOpen}%, 100% ${50 + mouthOpen}%)`;
    el.appendChild(mouth);
    
    // Add eye
    const eye = document.createElement('div');
    eye.className = 'pacman-eye';
    el.appendChild(eye);
    
    // Add bow for Ms. Pac-Man
    if (selectedCharacter === CHARACTERS.MS_PACMAN) {
        el.classList.add('ms-pacman');
    }
    
    gameBoard.appendChild(el);
}

function renderGhosts() {
    ghosts.forEach(ghost => {
        const el = document.createElement('div');
        el.className = `ghost ${ghost.name.toLowerCase()}`;
        
        if (isPowerMode && !ghost.isEaten) {
            el.classList.add('frightened');
        }
        if (ghost.isEaten) {
            el.classList.add('eaten');
        }
        
        el.style.gridColumn = Math.round(ghost.x) + 1;
        el.style.gridRow = Math.round(ghost.y) + 1;
        
        // Ghost body
        const body = document.createElement('div');
        body.className = 'ghost-body';
        el.appendChild(body);
        
        // Ghost skirt with waves
        const skirt = document.createElement('div');
        skirt.className = 'ghost-skirt';
        for (let i = 0; i < 4; i++) {
            const wave = document.createElement('div');
            wave.className = 'ghost-skirt-wave';
            skirt.appendChild(wave);
        }
        el.appendChild(skirt);
        
        // Eyes
        const eyes = document.createElement('div');
        eyes.className = 'ghost-eyes';
        
        for (let i = 0; i < 2; i++) {
            const eye = document.createElement('div');
            eye.className = 'eye';
            
            const pupil = document.createElement('div');
            pupil.className = 'pupil';
            
            let pupilX = 0, pupilY = 0;
            if (ghost.direction.x > 0) pupilX = 2;
            else if (ghost.direction.x < 0) pupilX = -2;
            if (ghost.direction.y > 0) pupilY = 2;
            else if (ghost.direction.y < 0) pupilY = -2;
            
            pupil.style.transform = `translate(${pupilX}px, ${pupilY}px)`;
            
            eye.appendChild(pupil);
            eyes.appendChild(eye);
        }
        
        el.appendChild(eyes);
        gameBoard.appendChild(el);
    });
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
