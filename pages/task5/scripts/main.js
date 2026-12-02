// scripts/main.js
document.addEventListener('DOMContentLoaded', () => {
    
    const inputName = document.getElementById('player-name');
    const btnStart = document.getElementById('btn-start');
    const btnExit = document.getElementById('btn-exit');
    const btnSkip = document.getElementById('btn-skip');
    const btnShowRating = document.getElementById('btn-show-rating');
    const btnBackMenu = document.getElementById('btn-back-menu');
    const errorMsg = document.getElementById('error-msg');

    const savedName = localStorage.getItem('cutShape_playerName');
    if (savedName) inputName.value = savedName;

    function handleStartGame() {
        const playerName = inputName.value.trim();

        if (playerName === "") {
            errorMsg.classList.remove('hidden');
            inputName.focus();
            return;
        }

        errorMsg.classList.add('hidden');
        localStorage.setItem('cutShape_playerName', playerName);
        
        GameManager.start(playerName);
    }

    if (btnStart) btnStart.addEventListener('click', handleStartGame);

    if (inputName) {
        inputName.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') handleStartGame();
        });
        inputName.addEventListener('input', () => errorMsg.classList.add('hidden'));
    }

    if (btnExit) {
        btnExit.addEventListener('click', () => {
            GameManager.score = 0;
            GameManager.isPlaying = false;
            clearInterval(GameManager.timerInterval);
            
            if (GameManager.currentLevel === 1) Level1.stop();
            if (GameManager.currentLevel === 2) Level2.stop();
            if (GameManager.currentLevel === 3) Level3.stop();

            GameManager.ui.screenGame.classList.add('hidden');
            GameManager.ui.screenMenu.classList.remove('hidden');
        });
    }

    if (btnSkip) {
        btnSkip.addEventListener('click', () => {
            GameManager.skipLevel();
        });
    }

    if (btnShowRating) {
        btnShowRating.addEventListener('click', () => {
            GameManager.ui.screenMenu.classList.add('hidden');
            GameManager.ui.screenGame.classList.add('hidden');
            GameManager.showLeaderboard();
        });
    } else {
        console.warn('Проверь index.html: не найдена кнопка id="btn-show-rating"');
    }

    if (btnBackMenu) {
        btnBackMenu.addEventListener('click', () => {
            GameManager.ui.screenRating.classList.add('hidden');
            GameManager.ui.screenGame.classList.add('hidden');
            GameManager.ui.screenMenu.classList.remove('hidden');
        });
    } else {
        console.warn('Проверь index.html: не найдена кнопка id="btn-back-menu"');
    }
});