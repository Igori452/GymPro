// scripts/main.js
document.addEventListener('DOMContentLoaded', () => {
    
    const inputName = document.getElementById('player-name');
    const btnStart = document.getElementById('btn-start');
    const btnExit = document.getElementById('btn-exit');
    const errorMsg = document.getElementById('error-msg');

    const savedName = localStorage.getItem('cutShape_playerName');
    if (savedName) {
        inputName.value = savedName;
    }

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

    btnStart.addEventListener('click', handleStartGame);

    inputName.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            handleStartGame();
        }
    });

    inputName.addEventListener('input', () => {
        errorMsg.classList.add('hidden');
    });

    btnExit.addEventListener('click', () => {
        GameManager.gameOver(); 
    });
});