const canvas = document.getElementById('galtonCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const speedSlider = document.getElementById('speedSlider');
const ballCountInput = document.getElementById('ballCount');
const droppedCountSpan = document.getElementById('droppedCount');

canvas.width = 800;
canvas.height = 700;

const ROWS = 11;
const PEG_RADIUS = 4;
const BALL_RADIUS = 5;
const BINS = ROWS + 1;
const GRAVITY = 0.3;
const BOUNCE_DAMPING = 0.5;

let balls = [];
let pegs = [];
let bins = new Array(BINS).fill(0);
let isRunning = false;
let ballsToRelease = 0;
let releaseTimer = 0;
let droppedCount = 0;
let speedMultiplier = 1;

class Ball {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = 0;
        this.radius = BALL_RADIUS;
        this.settled = false;
        this.binIndex = -1;
    }

    update() {
        if (this.settled) return;

        this.vy += GRAVITY * speedMultiplier;
        this.x += this.vx * speedMultiplier;
        this.y += this.vy * speedMultiplier;

        pegs.forEach(peg => {
            const dx = this.x - peg.x;
            const dy = this.y - peg.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.radius + peg.radius) {
                const angle = Math.atan2(dy, dx);
                const overlap = this.radius + peg.radius - distance;

                this.x += Math.cos(angle) * overlap;
                this.y += Math.sin(angle) * overlap;

                const normalX = dx / distance;
                const normalY = dy / distance;
                const dotProduct = this.vx * normalX + this.vy * normalY;

                this.vx = (this.vx - 2 * dotProduct * normalX) * BOUNCE_DAMPING;
                this.vy = (this.vy - 2 * dotProduct * normalY) * BOUNCE_DAMPING;
            }
        });

        if (this.x < this.radius) {
            this.x = this.radius;
            this.vx *= -BOUNCE_DAMPING;
        }
        if (this.x > canvas.width - this.radius) {
            this.x = canvas.width - this.radius;
            this.vx *= -BOUNCE_DAMPING;
        }

        const binTop = canvas.height - 150;
        if (this.y >= binTop && !this.settled) {
            const binWidth = canvas.width / BINS;
            this.binIndex = Math.floor(this.x / binWidth);
            this.binIndex = Math.max(0, Math.min(BINS - 1, this.binIndex));

            bins[this.binIndex]++;

            const binX = this.binIndex * binWidth + binWidth / 2;
            const stackHeight = bins[this.binIndex] * (BALL_RADIUS * 2);

            this.x = binX;
            this.y = canvas.height - stackHeight;
            this.settled = true;
            this.vx = 0;
            this.vy = 0;
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.settled ? '#2196F3' : '#FF5722';
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function initPegs() {
    pegs = [];
    const startY = 120;
    const verticalSpacing = 40;
    const baseWidth = canvas.width;
    const centerX = canvas.width / 2;

    const horizontalSpacing = baseWidth / (ROWS + 1);

    for (let row = 0; row < ROWS; row++) {
        const pegsInRow = row + 1;
        const rowWidth = horizontalSpacing * (pegsInRow - 1);
        const startX = centerX - rowWidth / 2;

        for (let col = 0; col < pegsInRow; col++) {
            pegs.push({
                x: startX + horizontalSpacing * col,
                y: startY + row * verticalSpacing,
                radius: PEG_RADIUS
            });
        }
    }
}

function drawPegs() {
    ctx.fillStyle = '#333';
    pegs.forEach(peg => {
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, peg.radius, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawBins() {
    const binWidth = canvas.width / BINS;
    const binTop = canvas.height - 150;

    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;

    for (let i = 0; i <= BINS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * binWidth, binTop);
        ctx.lineTo(i * binWidth, canvas.height);
        ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(0, binTop);
    ctx.lineTo(canvas.width, binTop);
    ctx.stroke();

    ctx.fillStyle = 'rgba(76, 175, 80, 0.3)';
    const maxBin = Math.max(...bins, 1);
    bins.forEach((count, i) => {
        const height = (count / maxBin) * 140;
        ctx.fillRect(i * binWidth + 2, canvas.height - height, binWidth - 4, height);
    });

    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    bins.forEach((count, i) => {
        if (count > 0) {
            ctx.fillText(count, i * binWidth + binWidth / 2, canvas.height - 5);
        }
    });
}

function drawFunnel() {
    const topY = 50;
    const funnelWidth = 60;
    const centerX = canvas.width / 2;

    ctx.fillStyle = '#555';
    ctx.beginPath();
    ctx.moveTo(centerX - funnelWidth / 2, topY);
    ctx.lineTo(centerX + funnelWidth / 2, topY);
    ctx.lineTo(centerX + 20, 90);
    ctx.lineTo(centerX - 20, 90);
    ctx.closePath();
    ctx.fill();
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawFunnel();
    drawPegs();
    drawBins();

    if (isRunning && ballsToRelease > 0) {
        releaseTimer++;
        if (releaseTimer >= Math.max(1, 10 - speedMultiplier)) {
            balls.push(new Ball(canvas.width / 2, 60));
            ballsToRelease--;
            droppedCount++;
            droppedCountSpan.textContent = droppedCount;
            releaseTimer = 0;
        }
    }

    balls.forEach(ball => {
        ball.update();
        ball.draw();
    });

    requestAnimationFrame(animate);
}

function start() {
    if (!isRunning) {
        isRunning = true;
        ballsToRelease = parseInt(ballCountInput.value);
        speedMultiplier = parseInt(speedSlider.value) / 5;
        startBtn.textContent = 'Running...';
        startBtn.disabled = true;
    }
}

function reset() {
    balls = [];
    bins = new Array(BINS).fill(0);
    isRunning = false;
    ballsToRelease = 0;
    droppedCount = 0;
    droppedCountSpan.textContent = '0';
    startBtn.textContent = 'Start';
    startBtn.disabled = false;
}

startBtn.addEventListener('click', start);
resetBtn.addEventListener('click', reset);

initPegs();
animate();
