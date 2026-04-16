const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const UI = {
    menu: document.getElementById('menu-overlay'),
    gameOver: document.getElementById('game-over-overlay'),
    hud: document.getElementById('ui-hud'),
    score: document.getElementById('scoreValue'),
    lives: document.getElementById('livesValue'),
    wave: document.getElementById('waveValue'),
    finalScore: document.getElementById('finalScore'),
    startBtn: document.getElementById('startBtn'),
    restartBtn: document.getElementById('restartBtn')
};

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

const STATE = { MENU: 0, PLAYING: 1, GAME_OVER: 2 };
let currentState = STATE.MENU;

let score = 0;
let lives = 3;
let wave = 1;

let lastTime = 0;

// Input tracking
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    Space: false
};

window.addEventListener('keydown', e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.ArrowLeft = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.ArrowRight = true;
    if (e.code === 'Space') {
        keys.Space = true;
        if(currentState === STATE.PLAYING && !player.bullet) {
            player.shoot();
        }
    }
});

window.addEventListener('keyup', e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.ArrowLeft = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.ArrowRight = false;
    if (e.code === 'Space') keys.Space = false;
});

// Particles for explosions
let particles = [];
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 200;
        this.vy = (Math.random() - 0.5) * 200;
        this.life = 1.0;
        this.color = color;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt * 2.0; // half second life
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, 4, 4);
        ctx.restore();
    }
}

function createExplosion(x, y, color, count = 15) {
    for(let i=0; i<count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// Stars Background
const stars = [];
for(let i = 0; i < 150; i++) {
    stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 20 + 5
    });
}

// Player Object
const player = {
    x: CANVAS_WIDTH / 2 - 25,
    y: CANVAS_HEIGHT - 40,
    width: 50,
    height: 20,
    speed: 350,
    color: '#00f3ff',
    bullet: null,

    update(dt) {
        if (keys.ArrowLeft) this.x -= this.speed * dt;
        if (keys.ArrowRight) this.x += this.speed * dt;

        if (this.x < 10) this.x = 10;
        if (this.x + this.width > CANVAS_WIDTH - 10) this.x = CANVAS_WIDTH - 10 - this.width;

        if (this.bullet) {
            this.bullet.y -= 600 * dt;
            if (this.bullet.y < 0) this.bullet = null;
        }
    },
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        
        ctx.fillRect(this.x, this.y + 10, this.width, 10);
        ctx.fillRect(this.x + 15, this.y + 4, 20, 6);
        ctx.fillRect(this.x + 22, this.y, 6, 6);

        ctx.shadowBlur = 0;

        if (this.bullet) {
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#00f3ff';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.bullet.x, this.bullet.y, 4, 18);
            ctx.shadowBlur = 0;
        }
    },
    shoot() {
        this.bullet = { x: this.x + this.width / 2 - 2, y: this.y - 18, width: 4, height: 18 };
    }
};

// Enemy Settings
const COLORS = ['#ff00ea', '#39ff14', '#00f3ff', '#ffbe0b', '#ff2a2a'];

let aliens = [];
let alienBullets = [];
let alienDirection = 1; 
let alienMoveTimer = 0;
let baseAlienMoveInterval = 0.8;
let alienStepX = 15;
let alienStepY = 25;

function createAliens() {
    aliens = [];
    alienDirection = 1;
    const rows = 5;
    const cols = 11;
    const spacingX = 45;
    const spacingY = 40;
    const totalWidth = cols * spacingX;
    const offsetX = (CANVAS_WIDTH - totalWidth) / 2 + 20;
    const offsetY = 70;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            aliens.push({
                x: offsetX + c * spacingX,
                y: offsetY + r * spacingY,
                width: 30,
                height: 20,
                row: r,
                col: c,
                color: COLORS[r % COLORS.length]
            });
        }
    }
}

// Shields
let shields = [];
function createShields() {
    shields = [];
    const count = 4;
    const shieldWidth = 72; 
    const spacing = (CANVAS_WIDTH - (count * shieldWidth)) / (count + 1);

    for (let i = 0; i < count; i++) {
        let x = spacing + i * (shieldWidth + spacing);
        let y = CANVAS_HEIGHT - 130;
        let blocks = [];
        
        for (let r = 0; r < 14; r++) {
            for (let c = 0; c < 18; c++) {
                // Rounded top and cut-out bottom
                if (r < 2 && (c < 3 || c > 14)) continue;
                if (r < 4 && (c < 2 || c > 15)) continue;
                if (r > 9 && c > 5 && c < 12) continue;

                blocks.push({
                    x: x + c * 4,
                    y: y + r * 4,
                    w: 4,
                    h: 4,
                    active: true
                });
            }
        }
        shields.push(blocks);
    }
}

// UFO
let ufo = null;
let ufoTimer = 0;

function spawnUFO() {
    const fromLeft = Math.random() > 0.5;
    ufo = {
        x: fromLeft ? -60 : CANVAS_WIDTH + 60,
        y: 40,
        width: 50,
        height: 20,
        speed: (fromLeft ? 1 : -1) * 150,
        color: '#ff2a2a'
    };
}

function checkCollision(r1, r2) {
    return r1.x < r2.x + (r2.width || r2.w) &&
           r1.x + (r1.width || r1.w) > r2.x &&
           r1.y < r2.y + (r2.height || r2.h) &&
           r1.y + (r1.height || r1.h) > r2.y;
}

function updateGame(dt) {
    if (currentState !== STATE.PLAYING) return;

    // Stars update
    for(let star of stars) {
        star.y += star.speed * dt;
        if(star.y > CANVAS_HEIGHT) {
            star.y = 0;
            star.x = Math.random() * CANVAS_WIDTH;
        }
    }

    player.update(dt);

    if (ufo) {
        ufo.x += ufo.speed * dt;
        if ((ufo.speed > 0 && ufo.x > CANVAS_WIDTH + 50) || (ufo.speed < 0 && ufo.x < -100)) {
            ufo = null;
        } else if (player.bullet && checkCollision(player.bullet, ufo)) {
            score += Math.floor(Math.random() * 3 + 1) * 50; // Random big score
            createExplosion(ufo.x + ufo.width/2, ufo.y + ufo.height/2, ufo.color, 40);
            ufo = null;
            player.bullet = null;
        }
    } else {
        ufoTimer += dt;
        if (ufoTimer > Math.random() * 15 + 10) { 
            spawnUFO();
            ufoTimer = 0;
        }
    }

    // Alien Logic: Speed bug reproduction!
    // As aliens get destroyed, their loop runs faster
    let alienRatio = aliens.length / 55;
    let currentInterval = Math.max(0.015, baseAlienMoveInterval * alienRatio * Math.pow(0.9, wave-1));

    alienMoveTimer += dt;
    if (alienMoveTimer > currentInterval) {
        alienMoveTimer = 0;
        let edgeHit = false;
        let bottomHit = false;
        
        for (let alien of aliens) {
            let nextX = alien.x + alienDirection * alienStepX;
            if (nextX <= 10 || nextX + alien.width >= CANVAS_WIDTH - 10) {
                edgeHit = true;
                break;
            }
        }

        if (edgeHit) {
            alienDirection *= -1;
            for (let alien of aliens) {
                alien.x += alienDirection * alienStepX;
                alien.y += alienStepY;
                if (alien.y + alien.height >= player.y) bottomHit = true;
            }
        } else {
            for (let alien of aliens) {
                alien.x += alienDirection * alienStepX;
            }
        }

        if (bottomHit) {
            gameOver();
            return;
        }

        // Alien Shooting
        if (aliens.length > 0 && Math.random() < 0.25 * (1 + wave * 0.1)) {
            let colsMap = {};
            for (let a of aliens) {
                if (!colsMap[a.col] || a.y > colsMap[a.col].y) {
                    colsMap[a.col] = a; 
                }
            }
            let bottomAliens = Object.values(colsMap);
            let shooter = bottomAliens[Math.floor(Math.random() * bottomAliens.length)];
            
            alienBullets.push({
                x: shooter.x + shooter.width / 2 - 2,
                y: shooter.y + shooter.height,
                width: 4,
                height: 15
            });
        }
    }

    // Wave Check
    if (aliens.length === 0) {
        wave++;
        baseAlienMoveInterval *= 0.85; 
        createAliens();
        player.bullet = null;
        alienBullets = [];
        return;
    }

    // Projectile tracking
    for (let i = alienBullets.length - 1; i >= 0; i--) {
        let b = alienBullets[i];
        b.y += 350 * dt;

        if (b.y > CANVAS_HEIGHT) {
            alienBullets.splice(i, 1);
            continue;
        }

        if (checkCollision({x: player.x, y: player.y, width: player.width, height: player.height}, b)) {
            alienBullets.splice(i, 1);
            lives--;
            createExplosion(player.x + player.width/2, player.y + player.height/2, player.color, 30);
            if (lives <= 0) {
                gameOver();
                return;
            }
        }
    }

    // Player Bullet vs Aliens
    if (player.bullet) {
        for (let i = aliens.length - 1; i >= 0; i--) {
            let a = aliens[i];
            if (checkCollision(player.bullet, a)) {
                score += (6 - a.row) * 10;
                createExplosion(a.x + a.width/2, a.y + a.height/2, a.color, 12);
                aliens.splice(i, 1);
                player.bullet = null;
                break;
            }
        }
    }

    // Shield Interactions (pixel destruction)
    for(let shield of shields) {
        for(let block of shield) {
            if(!block.active) continue;

            if (player.bullet && checkCollision(player.bullet, block)) {
                block.active = false;
                player.bullet = null;
                createExplosion(block.x, block.y, '#39ff14', 3);
            }

            for (let i = alienBullets.length - 1; i >= 0; i--) {
                let b = alienBullets[i];
                if (checkCollision(b, block)) {
                    block.active = false;
                    alienBullets.splice(i, 1);
                    createExplosion(block.x, block.y, '#39ff14', 3);
                }
            }

            for(let a of aliens) {
                if (checkCollision(a, block)) {
                    block.active = false;
                }
            }
        }
    }

    // Particles Update
    for(let i = particles.length - 1; i >= 0; i--) {
        particles[i].update(dt);
        if(particles[i].life <= 0) particles.splice(i, 1);
    }

    updateUI();
}

function drawGame() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Stars
    ctx.fillStyle = '#ffffff';
    for(let star of stars) {
        ctx.globalAlpha = star.size / 4;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1.0;

    particles.forEach(p => p.draw(ctx));

    if (currentState === STATE.MENU) return;

    player.draw(ctx);

    for (let alien of aliens) {
        ctx.fillStyle = alien.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = alien.color;
        
        ctx.fillRect(alien.x, alien.y + 5, alien.width, alien.height - 5);
        ctx.fillRect(alien.x + 5, alien.y, alien.width - 10, 5);
        ctx.fillRect(alien.x + 6, alien.y + alien.height, 4, 4);
        ctx.fillRect(alien.x + alien.width - 10, alien.y + alien.height, 4, 4);
        ctx.fillStyle = "#000";
        ctx.shadowBlur = 0;
        ctx.fillRect(alien.x + 8, alien.y + 8, 4, 4);
        ctx.fillRect(alien.x + alien.width - 12, alien.y + 8, 4, 4);
    }

    ctx.fillStyle = '#ff00ea';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ea';
    for (let b of alienBullets) {
        ctx.fillRect(b.x, b.y, b.width, b.height);
    }
    ctx.shadowBlur = 0;

    if (ufo) {
        ctx.fillStyle = ufo.color;
        ctx.shadowBlur = 20;
        ctx.shadowColor = ufo.color;
        ctx.fillRect(ufo.x + 8, ufo.y, ufo.width - 16, ufo.height);
        ctx.fillRect(ufo.x, ufo.y + ufo.height/2, ufo.width, ufo.height/2);
        ctx.shadowBlur = 0;
        
        ctx.fillStyle = '#fff';
        ctx.fillRect(ufo.x + 12, ufo.y + 4, 6, 4);
        ctx.fillRect(ufo.x + ufo.width/2 - 3, ufo.y + 4, 6, 4);
        ctx.fillRect(ufo.x + ufo.width - 18, ufo.y + 4, 6, 4);
    }

    ctx.fillStyle = '#39ff14';
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#39ff14';
    for(let shield of shields) {
        for(let block of shield) {
            if(block.active) {
                ctx.fillRect(block.x, block.y, block.w, block.h);
            }
        }
    }
    ctx.shadowBlur = 0;
}

function updateUI() {
    UI.score.innerText = score;
    UI.lives.innerText = lives;
    UI.wave.innerText = wave;
}

function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    if (dt > 0.1) dt = 0.1; 
    lastTime = timestamp;

    updateGame(dt);
    drawGame();

    requestAnimationFrame(loop);
}

function startGame() {
    score = 0;
    lives = 3;
    wave = 1;
    baseAlienMoveInterval = 0.8;
    player.x = CANVAS_WIDTH / 2 - 25;
    player.bullet = null;
    particles = [];
    alienBullets = [];
    currentState = STATE.PLAYING;
    UI.menu.classList.add('hidden');
    UI.gameOver.classList.add('hidden');
    UI.hud.classList.remove('hidden');
    createAliens();
    createShields();
}

function gameOver() {
    currentState = STATE.GAME_OVER;
    UI.finalScore.innerText = score;
    UI.gameOver.classList.remove('hidden');
    UI.hud.classList.add('hidden');
}

UI.startBtn.addEventListener('click', startGame);
UI.restartBtn.addEventListener('click', startGame);

requestAnimationFrame(loop);
