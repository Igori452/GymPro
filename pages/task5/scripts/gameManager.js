// scripts/gameManager.js
const GameManager = {
    score: 0,
    scoreAtLevelStart: 0, // Запоминаем счет перед началом уровня
    timeLeft: 0,
    timerInterval: null,
    isPlaying: false,
    isCutting: false,
    currentLevel: 1,
    playerName: "",

    ui: {
        screenMenu: document.getElementById('screen-menu'),
        screenGame: document.getElementById('screen-game'),
        screenRating: document.getElementById('screen-rating'),
        hudScore: document.getElementById('hud-score'),
        hudTimer: document.getElementById('hud-timer'),
        hudLevel: document.getElementById('hud-level'),
        gameArea: document.getElementById('game-area'),
        btnSkip: document.getElementById('btn-skip')
    },

    start(playerName) {
        this.score = 0;
        this.playerName = playerName;
        this.currentLevel = 1;
        this.ui.hudScore.textContent = this.score;
        document.getElementById('hud-player-name').textContent = `Игрок: ${playerName}`;
        
        this.ui.screenMenu.classList.add('hidden');
        this.ui.screenRating.classList.add('hidden');
        this.ui.screenGame.classList.remove('hidden');
        
        this.startLevel(1);
    },

    startLevel(levelNumber) {
        this.currentLevel = levelNumber;
        this.scoreAtLevelStart = this.score;
        this.ui.hudLevel.textContent = levelNumber;
        this.isPlaying = true;
        this.isCutting = false;
        
        if (levelNumber === 1) {
            this.timeLeft = Level1.config.timeLimit;
            Level1.init(this.ui.gameArea);
        } else if (levelNumber === 2) {
            this.timeLeft = Level2.config.timeLimit;
            Level2.init(this.ui.gameArea);
        } else if (levelNumber === 3) {
            this.timeLeft = Level3.config.timeLimit;
            Level3.init(this.ui.gameArea);
        }

        const bottomPanel = document.getElementById('bottom-panel');
        if (levelNumber === 3) {
            bottomPanel.classList.remove('hidden');
        } else {
            bottomPanel.classList.add('hidden');
        }

        this.updateTimerDisplay();
        
        if (levelNumber !== 3) {
            BladeEffect.init('cut-canvas');
        }

        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            if (this.timeLeft <= 0) {
                this.levelComplete();
            }
        }, 1000);

        this.ui.gameArea.onpointerdown = (e) => {
            if (!this.isPlaying || (e.pointerType === 'mouse' && e.button !== 0)) return;
            this.isCutting = true;
            if (levelNumber !== 3) BladeEffect.start(e); 
        };

        this.ui.gameArea.onpointermove = (e) => {
            if (this.isCutting && levelNumber !== 3) BladeEffect.draw(e); 
        };

        window.onpointerup = () => {
            this.isCutting = false;
            if (levelNumber !== 3) BladeEffect.stop(); 
        };
    },

    skipLevel() {
        if (!this.isPlaying) return;
        
        if (confirm("Вы уверены? Очки, заработанные на этом уровне, будут аннулированы!")) {
            this.score = this.scoreAtLevelStart;
            this.ui.hudScore.textContent = this.score;
            
            this.levelComplete(true); 
        }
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

    levelComplete(isSkipped = false) {
        clearInterval(this.timerInterval);
        
        if (this.currentLevel === 1) Level1.stop();
        if (this.currentLevel === 2) Level2.stop();
        if (this.currentLevel === 3) Level3.stop();

        if (this.currentLevel < 3) {
            const msg = isSkipped ? "Уровень пропущен. Очки аннулированы." : "Уровень пройден!";
            alert(`${msg}\nВаш счет: ${this.score}. Переход на уровень ${this.currentLevel + 1}...`);
            this.startLevel(this.currentLevel + 1);
        } else {
            // ФИНАЛ ИГРЫ
            this.isPlaying = false;
            this.isCutting = false;
            
            this.saveScoreToLeaderboard();
            
            alert(`Поздравляем! Вы прошли игру!\nВаш итоговый счет: ${this.score}`);
            
            this.showLeaderboard();
        }
    },

    gameOver() {
        this.levelComplete();
    },

    saveScoreToLeaderboard() {
        let leaderboard = JSON.parse(localStorage.getItem('cutShape_leaderboard')) || [];
        
        leaderboard.push({
            name: this.playerName,
            score: this.score,
            date: new Date().toLocaleDateString()
        });

        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard = leaderboard.slice(0, 10);
        
        localStorage.setItem('cutShape_leaderboard', JSON.stringify(leaderboard));
    },

    showLeaderboard() {
        this.ui.screenGame.classList.add('hidden');
        this.ui.screenRating.classList.remove('hidden');
        
        const tbody = document.getElementById('rating-list');
        tbody.innerHTML = ''; // Очищаем старые данные
        
        let leaderboard = JSON.parse(localStorage.getItem('cutShape_leaderboard')) || [];
        
        if (leaderboard.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">Пока нет результатов</td></tr>';
            return;
        }

        leaderboard.forEach((entry, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${entry.name}</td>
                <td>${entry.score}</td>
            `;
            tbody.appendChild(tr);
        });
    }
};