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
const GHOSTS = [
    { color: 'red', name: 'Blinky', startPos: { x: 10, y: 8 }, speed: 1, personality: 'aggressive' },
    { color: 'pink', name: 'Pinky', startPos: { x: 9, y: 10 }, speed: 0.95, personality: 'ambush' },
    { color: 'cyan', name: 'Inky', startPos: { x: 10, y: 10 }, speed: 0.9, personality: 'patrol' },
    { color: 'orange', name: 'Clyde', startPos: { x: 11, y: 10 }, speed: 0.85, personality: 'random' }
];

const GHOST_RELEASE_TIMING = [0, 3000, 6000, 9000];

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
    mouthAngle: 45,
    mouthDirection: -1,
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

// Classic Pac-Man Levels (21x21 grid) - single-cell border walls, proper pill placement
const LEVELS = [
    // Level 1 - Classic layout
    [
        "#####################",
        "#o........#........o#",
        "#.###.###.#.###.###.#",
        "#.###.###.#.###.###.#",
        "#...................#",
        "#.###.#.#####.#.###.#",
        "#.....#...#...#.....#",
        "#####.###.#.###.#####",
        "    #.#.......#.#    ",
        "#####.#.##G##.#.#####",
        "T.......#GGG#.......T",
        "#####.#.#####.#.#####",
        "    #.#.......#.#    ",
        "#####.#.#####.#.#####",
        "#...................#",
        "#.###.###.#.###.###.#",
        "#o..#.....P.....#..o#",
        "###.#.#.#####.#.#.###",
        "#.....#...#...#.....#",
        "#.#######.#.#######.#",
        "#####################"
    ],
    // Level 2
    [
        "#####################",
        "#o.................o#",
        "#.##.##.###.##.##.#.#",
        "#.#...#.....#...#...#",
        "#.#.#.#.###.#.#.#.#.#",
        "#...#.#.....#.#.#...#",
        "###.#.#######.#.#.###",
        "#...#.........#.#...#",
        "#.###.##.G.##.###.#.#",
        "#.....#.GGG.#.......#",
        "T.###.#.GGG.#.###...T",
        "#.....#.###.#.......#",
        "#.###.#.....#.###.#.#",
        "#...#.........#.#...#",
        "###.#.#######.#.#.###",
        "#...#.#.....#.#.#...#",
        "#.#.#.#.###.#.#.#.#.#",
        "#.#...#..P..#...#...#",
        "#.##.##.###.##.##.#.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 3
    [
        "#####################",
        "#o.................o#",
        "#.#####.#####.#####.#",
        "#.#.....#...#.....#.#",
        "#.#.###.#.#.#.###.#.#",
        "#...#.....#.....#...#",
        "#.###.#########.###.#",
        "#.....#.......#.....#",
        "#####.#.##G##.#.#####",
        "#.....#.#GGG#.#.....#",
        "T.###.#.GGG.#.###...T",
        "#.....#.#####.#.....#",
        "#####.#.......#.#####",
        "#.....#########.....#",
        "#.###...........###.#",
        "#.#.#.#########.#.#.#",
        "#.#.#.....P.....#.#.#",
        "#.#.###.#####.###.#.#",
        "#.#.....#...#.....#.#",
        "#o.###.##.#.##.###.o#",
        "#####################"
    ],
    // Level 4
    [
        "#####################",
        "#o.................o#",
        "#.###.#.#.#.#.###.#.#",
        "#...#.#.#.#.#.#.....#",
        "#.#.#.#.#.#.#.#.#.#.#",
        "#.#...#.....#...#.#.#",
        "#.#.#######.#####.#.#",
        "#.#.............#.#.#",
        "#.#####.##G##.#.#.#.#",
        "#.......#GGG#.#.....#",
        "T.#####.GGG.#####...T",
        "#.......#####.......#",
        "#.#####.......#####.#",
        "#.#...#########...#.#",
        "#.#.#...........#.#.#",
        "#.#.#.#########.#.#.#",
        "#.#.#.....P.....#.#.#",
        "#...#.#.#.#.#.#.#...#",
        "#.###.#.#.#.#.#.###.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 5
    [
        "#####################",
        "#o.................o#",
        "#.#.###########.#.#.#",
        "#.#.#.........#.#.#.#",
        "#.#.#.#######.#.#.#.#",
        "#.#.#.#.....#.#.#.#.#",
        "#.#...#.###.#...#.#.#",
        "#.###.#.#.#.#.###.#.#",
        "#.....#.#G#.#.....#.#",
        "#.###.#GGG.#.###.#.#",
        "T.#...#GGG.#...#....T",
        "#.###.#####.###.#.#.#",
        "#.....#...#.....#.#.#",
        "#.###.#.#.#.###.#.#.#",
        "#.#...#.#.#...#.#.#.#",
        "#.#.###.#.###.#.#.#.#",
        "#.#.......P.....#.#.#",
        "#.#.#########.#.#.#.#",
        "#.#.#.........#.#.#.#",
        "#o.###########.#...o#",
        "#####################"
    ],
    // Level 6
    [
        "#####################",
        "#o.................o#",
        "#.###.###.#.###.###.#",
        "#.#.......#.......#.#",
        "#.#.#####.#.#####.#.#",
        "#...#.....#.....#...#",
        "#.###.###.#.###.###.#",
        "#.........#.........#",
        "#.###.###G###.###.#.#",
        "#.#...#.GGG.#...#...#",
        "T.#.###GGG###.#.....T",
        "#.#...#.###.#...#...#",
        "#.###.#.....#.###.#.#",
        "#.........#.........#",
        "#.###.###.#.###.###.#",
        "#...#.....#.....#...#",
        "#.#.#####.P.#####.#.#",
        "#.#.......#.......#.#",
        "#.###.###.#.###.###.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 7
    [
        "#####################",
        "#o.................o#",
        "#.#.#.#.#.#.#.#.#.#.#",
        "#.#.#.#.#.#.#.#.#.#.#",
        "#...................#",
        "#.#####.#####.#####.#",
        "#.#.....#...#.....#.#",
        "#.#.###.#.#.#.###.#.#",
        "#...#...#G#...#.....#",
        "#.###.#.GGG.#.###.#.#",
        "T.....#.GGG.#.......T",
        "#.###.#.###.#.###.#.#",
        "#...#...#.#...#.....#",
        "#.#.###.#.#.#.###.#.#",
        "#.#.....#...#.....#.#",
        "#.#####.#####.#####.#",
        "#.........P.........#",
        "#.#.#.#.#.#.#.#.#.#.#",
        "#.#.#.#.#.#.#.#.#.#.#",
        "#o.................o#",
        "#####################"
    ],
    // Level 8
    [
        "#####################",
        "#o.................o#",
        "#.###.#########.###.#",
        "#.#...#.......#...#.#",
        "#.#.###.#####.###.#.#",
        "#.#.#...#...#...#.#.#",
        "#...#.###.#.###.#...#",
        "#.#.#.#...#...#.#.#.#",
        "#.#.#.#.#G#.#.#.#.#.#",
        "#.#...#.GGG.#...#.#.#",
        "T.###.#.GGG.#.###...T",
        "#.#...#.###.#...#.#.#",
        "#.#.#.#...#...#.#.#.#",
        "#...#.###.#.###.#...#",
        "#.#.#...#...#...#.#.#",
        "#.#.###.#####.###.#.#",
        "#.#...#...P...#...#.#",
        "#.###.#########.###.#",
        "#...................#",
        "#o.................o#",
        "#####################"
    ]
];

let currentLevel = 0;

// Animation variables
let animationFrameId;
let lastFrameTime = 0;
const TARGET_FPS = 12; // Classic Pac-Man speed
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
    }
}

// ==================== MAZE CREATION ====================

function createMaze() {
    walls = [];
    dots = [];
    powerDots = [];
    dotElements.clear();
    staticElementsRendered = false;
    
    const blueprint = LEVELS[currentLevel];
    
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
            // G, T, space are open areas without dots
        }
    }
}

function isWall(x, y) {
    const roundX = Math.round(x);
    const roundY = Math.round(y);
    
    if (roundX < 0 || roundX >= GRID_SIZE || roundY < 0 || roundY >= GRID_SIZE) {
        // Allow tunnel passage
        if (roundY === TUNNEL_Y && (roundX < 0 || roundX >= GRID_SIZE)) {
            return false;
        }
        return true;
    }
    
    return walls.some(wall => wall.x === roundX && wall.y === roundY);
}

function isGhostHome(x, y) {
    return x >= 8 && x <= 12 && y >= 8 && y <= 11;
}

// ==================== GHOST MANAGEMENT ====================

function initGhosts() {
    ghosts = GHOSTS.map((ghost, index) => ({
        ...ghost,
        x: ghost.startPos.x,
        y: ghost.startPos.y,
        direction: { x: 0, y: -1 },
        isReleased: index === 0,
        isEaten: false,
        releaseTimer: null
    }));
    
    scheduleGhostReleases();
}

function scheduleGhostReleases() {
    ghosts.forEach((ghost, index) => {
        if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
        
        if (index > 0) {
            ghost.releaseTimer = setTimeout(() => {
                releaseGhost(index);
            }, GHOST_RELEASE_TIMING[index]);
        }
    });
}

function releaseGhost(index) {
    if (index >= 0 && index < ghosts.length) {
        const ghost = ghosts[index];
        ghost.isReleased = true;
        ghost.isEaten = false;
        ghost.x = 10;
        ghost.y = 8;
        ghost.direction = { x: 0, y: -1 };
    }
}

function resetGhost(ghost, index) {
    ghost.x = ghost.startPos.x;
    ghost.y = ghost.startPos.y;
    ghost.isEaten = false;
    ghost.isReleased = false;
    
    if (ghost.releaseTimer) clearTimeout(ghost.releaseTimer);
    ghost.releaseTimer = setTimeout(() => releaseGhost(index), 3000);
}

// ==================== GAME LOOP ====================

function startGame() {
    if (!isSoundInitialized) initAudio();
    
    gameStarted = true;
    gamePaused = false;
    
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    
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
            const targetY = 10;
            
            moveTowardsTarget(ghost, targetX, targetY, 2);
            
            if (Math.abs(ghost.x - targetX) < 0.5 && Math.abs(ghost.y - targetY) < 0.5) {
                resetGhost(ghost, index);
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
            
            moveGhost(ghost, ghost.speed);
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
    
    if (!isWall(Math.round(newX), Math.round(newY))) {
        ghost.x = newX;
        ghost.y = newY;
    } else {
        changeGhostDirection(ghost);
    }
}

function changeGhostDirection(ghost) {
    const available = ALL_DIRECTIONS.filter(dir => 
        !isWall(Math.round(ghost.x) + dir.x, Math.round(ghost.y) + dir.y)
    );
    
    if (available.length > 0) {
        ghost.direction = available[Math.floor(Math.random() * available.length)];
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
        playEatingSound();
        removeDotElement(dot);
    }
    
    // Power dots
    const powerIndex = powerDots.findIndex(dot => 
        Math.abs(dot.x - px) < 0.5 && Math.abs(dot.y - py) < 0.5
    );
    
    if (powerIndex !== -1) {
        const dot = powerDots[powerIndex];
        powerDots.splice(powerIndex, 1);
        score += 50;
        activatePowerMode();
        playPowerSound();
        removeDotElement(dot);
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
                score += 200;
                playGhostEatenSound();
            } else {
                handleDeath();
            }
        }
    });
}

function activatePowerMode() {
    isPowerMode = true;
    document.body.classList.add('power-mode');
    
    if (powerModeTimer) clearTimeout(powerModeTimer);
    
    powerModeTimer = setTimeout(() => {
        isPowerMode = false;
        document.body.classList.remove('power-mode');
    }, 8000);
}

function handleDeath() {
    lives--;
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
    // Find Pac-Man start position from blueprint
    const blueprint = LEVELS[currentLevel];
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
        gameBoard.querySelectorAll('.pacman, .ghost').forEach(el => el.remove());
    }
    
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
    el.style.setProperty('--mouth-angle', `${pacman.mouthAngle}deg`);
    
    // Add bow for Ms. Pac-Man
    if (selectedCharacter === CHARACTERS.MS_PACMAN) {
        const bow = document.createElement('div');
        bow.className = 'ms-pacman-bow';
        el.appendChild(bow);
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

// ==================== AUDIO ====================

function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        isSoundInitialized = true;
    } catch (e) {
        console.warn('Audio not supported');
    }
}

function playSound(frequency, duration, type = 'sine', volumeStart = 0.1) {
    if (!isSoundInitialized || !audioContext) return;
    
    try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(volumeStart, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {}
}

function playEatingSound() {
    playSound(600, 0.05);
}

function playPowerSound() {
    if (!isSoundInitialized) return;
    
    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.3);
        
        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start();
        osc.stop(audioContext.currentTime + 0.4);
    } catch (e) {}
}

function playGhostEatenSound() {
    playSound(800, 0.15, 'square', 0.1);
}

function playDeathSound() {
    if (!isSoundInitialized) return;
    
    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(500, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.8);
        
        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start();
        osc.stop(audioContext.currentTime + 1);
    } catch (e) {}
}

function playWinSound() {
    if (!isSoundInitialized) return;
    
    [400, 500, 600, 700, 800].forEach((freq, i) => {
        setTimeout(() => playSound(freq, 0.15, 'square', 0.08), i * 100);
    });
}

// ==================== INIT ====================

window.addEventListener('load', initGame);
