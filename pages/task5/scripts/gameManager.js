// scripts/gameManager.js
const GameManager = {
    score: 0,
    timeLeft: 0,
    timerInterval: null,
    isPlaying: false,
    isCutting: false,
    currentLevel: 1,

    ui: {
        screenMenu: document.getElementById('screen-menu'),
        screenGame: document.getElementById('screen-game'),
        hudScore: document.getElementById('hud-score'),
        hudTimer: document.getElementById('hud-timer'),
        hudLevel: document.getElementById('hud-level'),
        gameArea: document.getElementById('game-area')
    },

    start(playerName) {
        this.score = 0;
        this.currentLevel = 1;
        this.ui.hudScore.textContent = this.score;
        document.getElementById('hud-player-name').textContent = `Игрок: ${playerName}`;
        
        this.ui.screenMenu.classList.add('hidden');
        this.ui.screenGame.classList.remove('hidden');
        
        this.startLevel(1);
    },

    startLevel(levelNumber) {
        this.currentLevel = levelNumber;
        this.ui.hudLevel.textContent = levelNumber;
        this.isPlaying = true;
        this.isCutting = false;
        
        if (levelNumber === 1) {
            this.timeLeft = Level1.config.timeLimit;
            Level1.init(this.ui.gameArea);
        } else if (levelNumber === 2) {
            this.timeLeft = Level2.config.timeLimit;
            Level2.init(this.ui.gameArea);
        }

        this.updateTimerDisplay();
        BladeEffect.init('cut-canvas');

        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            
            if (this.timeLeft <= 0) {
                if (this.currentLevel === 2) {
                    this.levelComplete();
                } else {
                    this.gameOver();
                }
            }
        }, 1000);

              this.ui.gameArea.onmousedown = (e) => {
            if (!this.isPlaying) return;
            this.isCutting = true;
            BladeEffect.start(e); 
        };

        this.ui.gameArea.onmousemove = (e) => {
            if (this.isCutting) BladeEffect.draw(e); 
        };

        window.onmouseup = () => {
            this.isCutting = false;
            BladeEffect.stop(); 
        };
    },

    addScore(points) {
        this.score += points;
        this.ui.hudScore.textContent = this.score;
        if (points > 0) this.ui.hudScore.style.color = '#2ecc71';
        else this.ui.hudScore.style.color = '#e74c3c';
        setTimeout(() => this.ui.hudScore.style.color = '#333', 300);
    },

    updateTimerDisplay() {
        this.ui.hudTimer.textContent = this.timeLeft;
        if (this.timeLeft <= 10) this.ui.hudTimer.style.color = '#e74c3c';
        else this.ui.hudTimer.style.color = '#333';
    },

     levelComplete() {
        clearInterval(this.timerInterval);
        
        if (this.currentLevel === 1) Level1.stop();
        if (this.currentLevel === 2) Level2.stop();
        if (this.currentLevel === 3) Level3.stop();

        if (this.currentLevel === 1) {
            alert(`Уровень 1 пройден! Ваш счет: ${this.score}. Приготовьтесь ко 2 уровню!`);
            this.startLevel(2);
        } else if (this.currentLevel === 2) {
            alert(`Уровень 2 пройден! Ваш счет: ${this.score}. Приготовьтесь к финальному 3 уровню!`);
            this.startLevel(3);
        } else {
            this.isPlaying = false;
            this.isCutting = false;
            alert(`Поздравляем! Вы прошли игру! Ваш итоговый счет: ${this.score}`);
            this.ui.screenGame.classList.add('hidden');
            this.ui.screenMenu.classList.remove('hidden');
        }
    },

    gameOver() {
        clearInterval(this.timerInterval);
        this.isPlaying = false;
        this.isCutting = false;
        
        if (this.currentLevel === 1) Level1.stop ? Level1.stop() : null;
        if (this.currentLevel === 2) Level2.stop();

        alert(`Время вышло! Ваш итоговый счет: ${this.score}`);
        this.ui.screenGame.classList.add('hidden');
        this.ui.screenMenu.classList.remove('hidden');
    }
};