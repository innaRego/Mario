// Game Configuration
const GAME_WIDTH = window.innerWidth;
const GAME_HEIGHT = window.innerHeight;
const GRAVITY = 0.5;
const JUMP_POWER = 18;
const MOVE_SPEED = 7;
const GOOMBA_SPEED = 3;

// Game States
const GAME_STATE = {
    MENU: 'menu',
    PLAYING: 'playing',
    GAME_OVER: 'gameOver'
};

// Game Object
const game = {
    state: GAME_STATE.MENU,
    score: 0,
    lives: 3,
    level: 1,
    
    mario: {
        x: 100,
        y: 600,
        width: 50,
        height: 50,
        velocityY: 0,
        velocityX: 0,
        isJumping: false,
        isFacingRight: true,
        speed: MOVE_SPEED
    },
    
    enemies: [],
    coins: [],
    bullets: [],
    platforms: [],
    hazards: [],
    keys: {},
    records: {
        bestScore: 0,
        bestTime: 0,
        bestCoins: 0
    },
    achievements: [],
    audioContext: null,
    soundEnabled: true,
    startTime: 0,
    noDeaths: true,
    coinsCollected: 0,
    enemiesDefeatedCount: 0,
    shootCooldown: 0,
    shootSpeed: 14,
    
    init() {
        this.setupEventListeners();
        this.setupPlatforms();
        this.setupEnemies();
        this.setupHazards();
        this.setupCoins();
        this.initAudio();
        this.loadRecords();
        this.initAchievements();
        this.showMenu();
    },
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            if (e.key === ' ') {
                e.preventDefault();
                if (this.state === GAME_STATE.MENU) {
                    this.startGame();
                } else if (this.state === GAME_STATE.GAME_OVER) {
                    this.restart();
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        window.addEventListener('resize', () => {
            // Handle window resize if needed
        });
    },
    
    setupPlatforms() {
        this.platforms = [
            // Ground
            { x: 0, y: GAME_HEIGHT - 150, width: GAME_WIDTH, height: 150, color: 'ground' },
            // Platform 1
            { x: 150, y: 520, width: 120, height: 20, color: 'platform' },
            // Platform 2
            { x: 350, y: 450, width: 120, height: 20, color: 'platform' },
            // Platform 3
            { x: 550, y: 350, width: 120, height: 20, color: 'platform' },
            // Platform 4
            { x: 800, y: 420, width: 120, height: 20, color: 'platform' },
            // Pipes
            { x: 700, y: 450, width: 60, height: 100, color: 'pipe' },
            { x: 1050, y: 350, width: 80, height: 120, color: 'pipe' }
        ];
    },
    
    setupEnemies() {
        this.enemies = [
            {
                type: 'goomba',
                x: 350,
                y: 400,
                width: 50,
                height: 40,
                velocityX: -GOOMBA_SPEED,
                direction: -1,
                defeated: false,
                minX: 250,
                maxX: 450
            },
            {
                type: 'goomba',
                x: 850,
                y: 370,
                width: 50,
                height: 40,
                velocityX: GOOMBA_SPEED,
                direction: 1,
                defeated: false,
                minX: 750,
                maxX: 950
            },
            {
                type: 'flyer',
                x: 950,
                y: 300,
                width: 45,
                height: 40,
                velocityY: 2.5,
                directionY: 1,
                defeated: false,
                minY: 250,
                maxY: 430
            }
        ];
    },
    
    setupHazards() {
        this.hazards = [
            { type: 'spike', x: 520, y: GAME_HEIGHT - 170, width: 40, height: 20, element: '.spike-1' },
            { type: 'spike', x: 720, y: GAME_HEIGHT - 170, width: 40, height: 20, element: '.spike-2' },
            { type: 'spike', x: 980, y: GAME_HEIGHT - 170, width: 40, height: 20, element: '.spike-3' }
        ];
    },
    
    setupCoins() {
        this.coins = [
            { x: 200, y: 450, width: 25, height: 25, collected: false },
            { x: 400, y: 380, width: 25, height: 25, collected: false },
            { x: 600, y: 280, width: 25, height: 25, collected: false },
            { x: 850, y: 350, width: 25, height: 25, collected: false },
            { x: 1100, y: 270, width: 25, height: 25, collected: false }
        ];
    },
    
    showMenu() {
        document.getElementById('game-menu').classList.remove('hidden');
        document.getElementById('game-over-menu').classList.add('hidden');
    },
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            this.audioContext = null;
        }

        const muteButton = document.getElementById('mute-button');
        if (muteButton) {
            muteButton.addEventListener('click', () => this.toggleSound());
        }

        const resumeAudio = () => {
            if (!this.audioContext) return;
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            document.body.removeEventListener('click', resumeAudio);
            document.body.removeEventListener('keydown', resumeAudio);
        };

        document.body.addEventListener('click', resumeAudio);
        document.body.addEventListener('keydown', resumeAudio);
    },

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const muteButton = document.getElementById('mute-button');
        if (muteButton) {
            muteButton.textContent = this.soundEnabled ? '🔊' : '🔇';
        }
    },

    playSound(type) {
        if (!this.soundEnabled) return;
        if (!this.audioContext) return;
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        let frequency = 440;
        let duration = 0.08;

        switch (type) {
            case 'jump': frequency = 520; duration = 0.1; break;
            case 'coin': frequency = 880; duration = 0.09; break;
            case 'hit': frequency = 180; duration = 0.18; break;
            case 'enemy': frequency = 320; duration = 0.14; break;
            case 'shoot': frequency = 640; duration = 0.08; break;
            case 'achievement': frequency = 1000; duration = 0.18; break;
            default: frequency = 520; break;
        }

        this.playTone(frequency, duration);
    },

    playTone(frequency, duration) {
        const oscillator = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        oscillator.type = 'triangle';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.001, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.15, this.audioContext.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

        oscillator.connect(gain);
        gain.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    },

    loadRecords() {
        this.records.bestScore = Number(localStorage.getItem('bestScore')) || 0;
        this.records.bestTime = Number(localStorage.getItem('bestTime')) || 0;
        this.records.bestCoins = Number(localStorage.getItem('bestCoins')) || 0;
        this.updateRecordsDisplay();
    },

    saveRecords() {
        localStorage.setItem('bestScore', this.records.bestScore);
        localStorage.setItem('bestTime', this.records.bestTime);
        localStorage.setItem('bestCoins', this.records.bestCoins);
    },

    updateRecordsDisplay() {
        document.getElementById('best-score').textContent = this.records.bestScore;
        document.getElementById('best-time').textContent = this.records.bestTime > 0 ? `${this.records.bestTime.toFixed(1)}s` : '0.0s';
    },

    initAchievements() {
        this.achievements = [
            { id: 'achievement-all-coins', unlocked: false, check: () => this.coins.every(c => c.collected) },
            { id: 'achievement-no-deaths', unlocked: false, check: () => this.noDeaths },
            { id: 'achievement-all-enemies', unlocked: false, check: () => this.enemiesDefeatedCount >= this.enemies.length },
            { id: 'achievement-1000', unlocked: false, check: () => this.score >= 1000 }
        ];
        this.updateAchievementDisplay();
    },

    updateAchievementDisplay() {
        for (let achievement of this.achievements) {
            const element = document.getElementById(achievement.id);
            if (!element) continue;
            if (achievement.unlocked) {
                element.classList.add('unlocked');
                element.classList.remove('locked');
            } else {
                element.classList.remove('unlocked');
                element.classList.add('locked');
            }
        }
    },

    unlockAchievement(id) {
        const achievement = this.achievements.find(a => a.id === id);
        if (!achievement || achievement.unlocked) return;
        achievement.unlocked = true;
        const element = document.getElementById(id);
        if (element) {
            element.classList.add('unlocked');
            element.classList.remove('locked');
        }
        this.playSound('achievement');
    },

    startGame() {
        this.state = GAME_STATE.PLAYING;
        this.noDeaths = true;
        this.coinsCollected = 0;
        this.enemiesDefeatedCount = 0;
        this.startTime = performance.now();
        document.getElementById('game-menu').classList.add('hidden');
        this.updateRecordsDisplay();
        this.gameLoop();
    },
    
    gameLoop() {
        if (this.state !== GAME_STATE.PLAYING) return;
        
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    },
    
    update() {
        // Update Mario position
        this.updateMarioInput();
        this.updateMarioPhysics();
        this.updateMarioCollisions();
        
        // Update enemies and bullets
        this.updateEnemies();
        this.updateBullets();
        
        // Check collectibles and hits
        this.checkCoinCollision();
        this.checkBulletCollisions();
        
        // Check game over
        this.checkGameOver();
    },
    
    updateMarioInput() {
        const mario = this.mario;
        
        // Left movement
        if (this.keys['ArrowLeft'] || this.keys['a']) {
            mario.velocityX = -mario.speed;
            mario.isFacingRight = false;
        }
        // Right movement
        else if (this.keys['ArrowRight'] || this.keys['d']) {
            mario.velocityX = mario.speed;
            mario.isFacingRight = true;
        } else {
            mario.velocityX = 0;
        }
        
        if (this.keys['k'] && this.shootCooldown <= 0) {
            this.shootBullet();
            this.shootCooldown = 12;
        }
        
        if (this.shootCooldown > 0) {
            this.shootCooldown -= 1;
        }
        
        // Keep Mario in bounds horizontally
        mario.x += mario.velocityX;
        if (mario.x < 0) mario.x = 0;
        if (mario.x + mario.width > GAME_WIDTH) mario.x = GAME_WIDTH - mario.width;
    },
    
    updateMarioPhysics() {
        const mario = this.mario;
        
        // Apply gravity
        mario.velocityY += GRAVITY;
        mario.y += mario.velocityY;
        
        // Cap fall speed
        if (mario.velocityY > 20) mario.velocityY = 20;
        
        // Ground collision (simple)
        if (mario.y + mario.height >= GAME_HEIGHT - 150) {
            mario.y = GAME_HEIGHT - 150 - mario.height;
            mario.velocityY = 0;
            mario.isJumping = false;
        }
    },
    
    updateMarioCollisions() {
        const mario = this.mario;
        
        // Platform collisions
        for (let platform of this.platforms) {
            // Check collision
            if (this.isColliding(mario, platform)) {
                // Only collide from top
                if (mario.velocityY > 0) {
                    mario.y = platform.y - mario.height;
                    mario.velocityY = 0;
                    mario.isJumping = false;
                    
                    // Allow jumping from platform
                    if (this.keys[' ']) {
                        mario.velocityY = -JUMP_POWER;
                        mario.isJumping = true;
                        this.playSound('jump');
                    }
                }
            }
        }
        
        // Jump with space
        if (this.keys[' '] && !mario.isJumping && mario.velocityY === 0) {
            mario.velocityY = -JUMP_POWER;
            mario.isJumping = true;
            this.playSound('jump');
        }
    },
    
    updateEnemies() {
        for (let enemy of this.enemies) {
            if (enemy.defeated) continue;
            
            if (enemy.type === 'goomba') {
                enemy.x += enemy.velocityX;
                if (enemy.x <= enemy.minX || enemy.x >= enemy.maxX) {
                    enemy.velocityX *= -1;
                    enemy.direction *= -1;
                }
            } else if (enemy.type === 'flyer') {
                enemy.y += enemy.velocityY * enemy.directionY;
                if (enemy.y <= enemy.minY || enemy.y >= enemy.maxY) {
                    enemy.directionY *= -1;
                }
            }
        }
    },

    shootBullet() {
        const mario = this.mario;
        const direction = mario.isFacingRight ? 1 : -1;
        const bullet = {
            x: mario.x + (direction === 1 ? mario.width : -12),
            y: mario.y + mario.height / 2 - 3,
            width: 12,
            height: 6,
            velocityX: this.shootSpeed * direction,
            element: null
        };

        const canvas = document.getElementById('game-canvas');
        if (canvas) {
            const bulletElement = document.createElement('div');
            bulletElement.className = 'bullet';
            bulletElement.style.left = bullet.x + 'px';
            bulletElement.style.top = bullet.y + 'px';
            canvas.appendChild(bulletElement);
            bullet.element = bulletElement;
        }

        this.bullets.push(bullet);
        this.playSound('shoot');
    },

    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.x += bullet.velocityX;
            if (bullet.element) {
                bullet.element.style.left = bullet.x + 'px';
            }

            if (bullet.x < -bullet.width || bullet.x > GAME_WIDTH + bullet.width) {
                if (bullet.element && bullet.element.parentNode) {
                    bullet.element.parentNode.removeChild(bullet.element);
                }
                this.bullets.splice(i, 1);
            }
        }
    },

    checkBulletCollisions() {
        for (let b = this.bullets.length - 1; b >= 0; b--) {
            const bullet = this.bullets[b];
            for (let e = 0; e < this.enemies.length; e++) {
                const enemy = this.enemies[e];
                if (enemy.defeated) continue;
                if (this.isColliding(bullet, enemy)) {
                    enemy.defeated = true;
                    this.markEnemyDefeated(e);
                    this.score += 200;
                    this.enemiesDefeatedCount += 1;
                    this.playSound('enemy');
                    this.updateHUD();
                    this.updateAchievements();

                    if (bullet.element && bullet.element.parentNode) {
                        bullet.element.parentNode.removeChild(bullet.element);
                    }
                    this.bullets.splice(b, 1);
                    break;
                }
            }
        }
    },
    
    checkCoinCollision() {
        const mario = this.mario;
        
        for (let i = 0; i < this.coins.length; i++) {
            let coin = this.coins[i];
            if (coin.collected) continue;
            
            if (this.isColliding(mario, coin)) {
                coin.collected = true;
                this.score += 100;
                this.coinsCollected += 1;
                this.updateHUD();
                this.playSound('coin');
                
                const coinElement = document.querySelector(`[data-index="${i}"]`);
                if (coinElement) {
                    coinElement.classList.add('collected');
                }
                this.updateAchievements();
            }
        }
    },
    
    checkHazardCollision() {
        const mario = this.mario;
        for (let hazard of this.hazards) {
            if (this.isColliding(mario, hazard)) {
                this.applyDamage('hazard');
                return;
            }
        }
    },
    
    checkGameOver() {
        const mario = this.mario;
        
        if (mario.y > GAME_HEIGHT) {
            this.applyDamage('fall');
            return;
        }

        this.checkHazardCollision();
        if (this.state !== GAME_STATE.PLAYING) return;

        for (let i = 0; i < this.enemies.length; i++) {
            const enemy = this.enemies[i];
            if (enemy.defeated) continue;

            if (this.isColliding(mario, enemy)) {
                if (mario.velocityY > 0 && mario.y + mario.height - mario.velocityY <= enemy.y + 15) {
                    enemy.defeated = true;
                    mario.velocityY = -JUMP_POWER / 2;
                    this.score += 200;
                    this.enemiesDefeatedCount += 1;
                    this.playSound('enemy');
                    this.updateHUD();
                    this.markEnemyDefeated(i);
                    this.updateAchievements();
                } else {
                    this.applyDamage('enemy');
                    if (this.state !== GAME_STATE.PLAYING) return;
                }
            }
        }
    },
    
    markEnemyDefeated(index) {
        const enemyElements = document.querySelectorAll('.enemy');
        if (enemyElements[index]) {
            enemyElements[index].classList.add('defeated');
        }
    },
    
    applyDamage(source) {
        if (this.state !== GAME_STATE.PLAYING) return;
        this.noDeaths = false;
        this.lives -= 1;
        this.playSound('hit');

        const canvas = document.getElementById('game-canvas');
        if (canvas) {
            canvas.classList.add('shake');
            setTimeout(() => canvas.classList.remove('shake'), 300);
        }

        if (this.lives <= 0) {
            this.updateAchievements();
            this.updateRecords();
            this.saveRecords();
            this.updateRecordsDisplay();
            this.endGame();
        } else {
            this.resetMario();
            this.updateHUD();
        }
    },
    
    updateRecords() {
        const elapsed = (performance.now() - this.startTime) / 1000;

        if (this.score > this.records.bestScore) {
            this.records.bestScore = this.score;
        }

        if (this.records.bestTime === 0 || elapsed > 0 && elapsed < this.records.bestTime) {
            this.records.bestTime = elapsed;
        }

        if (this.coinsCollected > this.records.bestCoins) {
            this.records.bestCoins = this.coinsCollected;
        }
    },
    
    updateAchievements() {
        for (let achievement of this.achievements) {
            if (!achievement.unlocked && achievement.check()) {
                this.unlockAchievement(achievement.id);
            }
        }
    },
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    },
    
    resetMario() {
        this.mario.x = 100;
        this.mario.y = 600;
        this.mario.velocityY = 0;
        this.mario.velocityX = 0;
        this.mario.isJumping = false;
        this.updateHUD();
    },
    
    endGame() {
        this.state = GAME_STATE.GAME_OVER;
        this.updateAchievements();
        this.updateRecords();
        this.saveRecords();
        this.updateRecordsDisplay();
        
        document.getElementById('game-over-menu').classList.remove('hidden');
        document.getElementById('final-score').textContent = `Score: ${this.score}`;
        document.getElementById('game-over-title').textContent = 
            this.score > 500 ? 'Victory!' : 'Game Over';
    },
    
    restart() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.noDeaths = true;
        this.coinsCollected = 0;
        this.enemiesDefeatedCount = 0;
        this.bullets.forEach(bullet => {
            if (bullet.element && bullet.element.parentNode) {
                bullet.element.parentNode.removeChild(bullet.element);
            }
        });
        this.bullets = [];
        
        this.setupEnemies();
        this.setupHazards();
        this.setupCoins();
        this.initAchievements();
        
        this.mario.x = 100;
        this.mario.y = 600;
        this.mario.velocityY = 0;
        this.mario.velocityX = 0;
        this.mario.isJumping = false;
        
        document.querySelectorAll('.enemy').forEach(el => {
            el.classList.remove('defeated');
        });
        document.querySelectorAll('.coin').forEach(el => {
            el.classList.remove('collected');
        });
        
        this.updateHUD();
        this.state = GAME_STATE.PLAYING;
        document.getElementById('game-over-menu').classList.add('hidden');
        this.gameLoop();
    },
    
    updateHUD() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
    },
    
    render() {
        const mario = this.mario;
        const marioElement = document.getElementById('mario');
        
        marioElement.style.left = mario.x + 'px';
        marioElement.style.top = mario.y + 'px';
        marioElement.classList.toggle('facing-right', mario.isFacingRight);
        marioElement.classList.toggle('facing-left', !mario.isFacingRight);

        const enemyElements = document.querySelectorAll('.enemy');
        this.enemies.forEach((enemy, index) => {
            const element = enemyElements[index];
            if (!element) return;
            element.style.left = enemy.x + 'px';
            element.style.top = enemy.y + 'px';
            element.classList.toggle('defeated', enemy.defeated);
        });
        
        const platform1 = document.querySelector('.platform-1');
        const platform2 = document.querySelector('.platform-2');
        const platform3 = document.querySelector('.platform-3');
        const platform4 = document.querySelector('.platform-4');
        
        if (platform1 && platform2 && platform3 && platform4) {
            const offset = Math.sin(Date.now() / 1000) * 30;
            platform1.style.transform = `translateX(${offset}px)`;
            platform2.style.transform = `translateX(${offset * 1.5}px)`;
            platform3.style.transform = `translateX(${-offset}px)`;
            platform4.style.transform = `translateX(${-offset * 1.5}px)`;
        }
    }
};

// Start game when page loads
window.addEventListener('load', () => {
    game.init();
});
