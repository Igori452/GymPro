// scripts/main.js
document.addEventListener('DOMContentLoaded', () => {
    
    const inputName = document.getElementById('player-name');
    const btnStart = document.getElementById('btn-start');
    const btnExit = document.getElementById('btn-exit');
    const errorMsg = document.getElementById('error-msg');

    // Восстанавливаем имя из LocalStorage
    const savedName = localStorage.getItem('cutShape_playerName');
    if (savedName) {
        inputName.value = savedName;
    }

    // Функция запуска
    function handleStartGame() {
        const playerName = inputName.value.trim();

        if (playerName === "") {
            errorMsg.classList.remove('hidden');
            inputName.focus();
            return;
        }

        errorMsg.classList.add('hidden');
        
        // Сохраняем имя в LocalStorage
        localStorage.setItem('cutShape_playerName', playerName);
        
        // ВОТ ГЛАВНАЯ СТРОЧКА: Передаем управление GameManager!
        GameManager.start(playerName);
    }

    // Обработчики событий
    btnStart.addEventListener('click', handleStartGame);

    inputName.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            handleStartGame();
        }
    });

    inputName.addEventListener('input', () => {
        errorMsg.classList.add('hidden');
    });

    // Клик по кнопке "Выйти"
    btnExit.addEventListener('click', () => {
        // Завершаем игру и возвращаемся в меню
        GameManager.gameOver(); 
    });
});