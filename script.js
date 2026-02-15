const COLORS = ['#FF6B6B', '#48DBFB', '#1DD1A1', '#FF9F43', '#54A0FF', '#EE5253', '#F368E0', '#0ABDE3'];
const TARGET_BALLOONS = 6;
const SPAWN_INTERVAL_MS = 1000; // Check and spawn if fewer

let balloons = []; // Array of balloon objects: { element, speed, x }
let score = 0;
let audioCtx;
let gameStarted = false;

let popBuffer;

// Audio Context Setup
function initAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
        audioCtx = new AudioContext();

        // Load the sound file
        fetch('Balloon-Pop01-4(Reverb).mp3')
            .then(response => response.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => {
                popBuffer = buffer;
            })
            .catch(e => console.error("Error loading audio:", e));
    }
}

function playPopSound() {
    if (!audioCtx || !popBuffer) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const source = audioCtx.createBufferSource();
    source.buffer = popBuffer;

    // Add a slight pitch variation for fun
    source.playbackRate.value = 0.9 + Math.random() * 0.2;

    source.connect(audioCtx.destination);
    source.start(0);
}

// Game Logic
function startGame() {
    if (gameStarted) return;
    gameStarted = true;

    initAudio();

    document.getElementById('start-screen').style.display = 'none';

    // Initial spawn
    for (let i = 0; i < TARGET_BALLOONS; i++) {
        spawnBalloon(true); // true = random vertical start to fill screen initially
    }

    requestAnimationFrame(gameLoop);
}

function spawnBalloon(randomY = false) {
    const container = document.getElementById('game-container');
    const balloon = document.createElement('div');
    balloon.className = 'balloon';

    // Random visual properties
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const size = 120 + Math.random() * 100; // 120px to 220px (Even Larger)
    const startX = Math.random() * (window.innerWidth - size);

    // Adjust start Y. If randomY is true, place it anywhere on screen (for initial fill)
    // Otherwise put it just below the screen.
    let startY = window.innerHeight + size;
    if (randomY) {
        startY = Math.random() * (window.innerHeight + size);
    }

    balloon.style.backgroundColor = color;
    balloon.style.width = `${size}px`;
    balloon.style.height = `${size * 1.2}px`;
    balloon.style.left = `${startX}px`;
    // Set initial position using top. Since we use b.y for logic (0 = top), 
    // we should initialize it here to match b.y if we want to avoid jump.
    // However, b.y is calculated below. Let's calculate y first or use temporary value.
    const startYval = randomY ? Math.random() * window.innerHeight : window.innerHeight;
    balloon.style.top = `${startYval}px`;
    balloon.style.bottom = 'auto'; // Override CSS

    // Custom properties for JS animation
    balloon.dataset.y = startY; // Current Y (distance from top basically, wait no, let's use bottom=0 as reference? Or transform Y. Let's use transform Y for performance)
    // Actually, easier logic:
    // Game loop updates `transform: translate(x, y)`
    // Let's store x, y in a tracking object

    const speed = 0.5 + Math.random() * 1.0; // 0.5 to 1.5 pixels per frame (Slower)

    // Using top-left coordinate system is easier for resizing
    // Y starts at window.innerHeight (bottom) and goes to -size (top)

    const balloonObj = {
        element: balloon,
        x: startX,
        x: startX,
        y: startYval,
        speed: speed,
        popped: false
    };

    // Add interactions
    // Use both for robustness, handle only one
    const popHandler = (e) => {
        e.preventDefault(); // prevent default touch actions
        e.stopPropagation();
        popBalloon(balloonObj);
    };

    balloon.addEventListener('pointerdown', popHandler); // pointerdown covers mouse and touch

    container.appendChild(balloon);
    balloons.push(balloonObj);
}

function popBalloon(balloonObj) {
    if (balloonObj.popped) return;
    balloonObj.popped = true;

    playPopSound();

    // Visual pop
    balloonObj.element.classList.add('pop-anim');

    // Remove from array immediately so we spawn a new one, but keep element for animation
    const index = balloons.indexOf(balloonObj);
    if (index > -1) {
        balloons.splice(index, 1);
    }

    // Updates score
    score++;
    document.getElementById('score').innerText = score;

    // After animation, remove element
    setTimeout(() => {
        if (balloonObj.element.parentNode) {
            balloonObj.element.parentNode.removeChild(balloonObj.element);
        }
    }, 200); // match animation duration

    // Ensure we maintain count
    ensureBalloonCount();
}

function ensureBalloonCount() {
    if (balloons.length < TARGET_BALLOONS) {
        spawnBalloon();
    }
}

function gameLoop() {
    if (!gameStarted) return;

    // Move balloons
    for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        if (b.popped) continue;

        b.y -= b.speed;

        // Render
        // Simple Top/Left approach
        b.element.style.top = `${b.y}px`;

        // Remove if off screen top
        if (b.y < -200) {
            // Remove silently
            if (b.element.parentNode) {
                b.element.parentNode.removeChild(b.element);
            }
            balloons.splice(i, 1);
            ensureBalloonCount();
        }
    }

    requestAnimationFrame(gameLoop);
}

// Event Listeners
document.getElementById('start-btn').addEventListener('click', startGame);

// Prevent default dragging on document
document.addEventListener('touchmove', function (e) {
    e.preventDefault();
}, { passive: false });

// Handle resize
window.addEventListener('resize', () => {
    // Optional: adjust balloon positions if needed
});
