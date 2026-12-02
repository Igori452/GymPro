// scripts/level3.js
const Level3 = {
    config: {
        timeLimit: 60,
        spawnInterval: 1500, 
        baseFallSpeed: 1.5,  
        pointsForCut: 30,
        pointsForWrongNumber: -10,
        pointsForWrongShape: -5,
        pointsForMiss: -5,
        useNumbers: true
    },

    colorNames: {
        '#e74c3c': 'КРАСНЫЕ', '#3498db': 'СИНИЕ', '#2ecc71': 'ЗЕЛЕНЫЕ', 
        '#f1c40f': 'ЖЕЛТЫЕ', '#9b59b6': 'ФИОЛЕТОВЫЕ'
    },
    shapeNames: {
        'circle': 'КРУГИ', 'square': 'КВАДРАТЫ', 'triangle': 'ТРЕУГОЛЬНИКИ', 
        'pentagon': 'ПЯТИУГОЛЬНИКИ', 'hexagon': 'ШЕСТИУГОЛЬНИКИ'
    },

    targetColor: null,
    targetType: null,
    isLevelEnding: false,
    gameArea: null,
    dropZone: null,
    
    activeShapes: [], 
    spawnTimer: null,
    animationFrameId: null,
    
    draggedShape: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    currentShapeInZone: null,
    
    requiredNumber: null,
    waitingForNumber: false,
    
    pieceColors: ['#e74c3c', '#2ecc71', '#3498db', '#f1c40f', '#9b59b6'],

    init(gameArea) {
        this.isLevelEnding = false;
        this.gameArea = gameArea;
        this.activeShapes = [];
        this.draggedShape = null;
        this.currentShapeInZone = null;
        this.waitingForNumber = false;

        const oldElements = gameArea.querySelectorAll('.shape, .slice-piece');
        oldElements.forEach(el => el.remove());

        this.dropZone = document.getElementById('drop-zone');
        this.dropZone.innerHTML = '<p>Окно разрезания</p>';
        this.dropZone.classList.remove('highlight', 'error');
        
        document.getElementById('digit-value').textContent = '';
        document.getElementById('result-text').textContent = '';
        document.getElementById('result-text').classList.remove('show', 'error');

        // Создаем мобильную клавиатуру 0-9, если цифры включены
        this.setupMobileNumpad();

        this.generateTask();
        this.bindEvents(); 

        this.spawnTimer = setInterval(() => this.spawnShape(), this.config.spawnInterval);
        this.animate();
    },

    setupMobileNumpad() {
        const bottomPanel = document.getElementById('bottom-panel');
        let numpad = document.getElementById('mobile-numpad');

        if (!this.config.useNumbers) {
            if (numpad) numpad.remove();
            return;
        }

        if (!numpad && bottomPanel) {
            numpad = document.createElement('div');
            numpad.id = 'mobile-numpad';
            for (let i = 0; i <= 9; i++) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'numpad-btn';
                btn.textContent = i;
                btn.addEventListener('click', () => this.handleNumberInput(i));
                numpad.appendChild(btn);
            }
            bottomPanel.appendChild(numpad);
        }
    },

    generateTask() {
        const colorsKeys = Object.keys(this.colorNames);
        const shapesKeys = Object.keys(this.shapeNames);
        
        this.targetColor = ShapesFactory.getRandom(colorsKeys);
        this.targetType = ShapesFactory.getRandom(shapesKeys);

        const colorText = this.colorNames[this.targetColor];
        const shapeText = this.shapeNames[this.targetType];

        const actionText = this.config.useNumbers ? ', тащи в окно и жми цифру!' : ' и тащи их в окно!';
        document.getElementById('game-prompt').textContent = `Лови ${colorText} ${shapeText}${actionText}`;
    },

    spawnShape() {
        if (this.isLevelEnding || this.waitingForNumber) return;

        // На телефоне делаем фигуры меньше (52px вместо 70px)
        const isMobile = window.innerWidth <= 768;
        const size = isMobile ? 52 : 70;
        const maxX = this.gameArea.clientWidth - size;
        let x = 0;
        let isValidPosition = false;
        let attempts = 0;

        while (!isValidPosition && attempts < 15) {
            x = Math.random() * maxX;
            isValidPosition = true;

            for (let other of this.activeShapes) {
                const otherTop = parseFloat(other.style.top);
                if (otherTop < size * 2) {
                    const otherLeft = parseFloat(other.style.left);
                    if (Math.abs(x - otherLeft) < size + 10) {
                        isValidPosition = false;
                        break;
                    }
                }
            }
            attempts++;
        }

        if (!isValidPosition) return;
        
        let isTarget = Math.random() < 0.4;
        let type, color;

        if (isTarget) {
            type = this.targetType;
            color = this.targetColor;
        } else {
            type = ShapesFactory.getRandom(ShapesFactory.types);
            color = ShapesFactory.getRandom(ShapesFactory.colors);
            if (type === this.targetType && color === this.targetColor) {
                color = '#95a5a6';
            }
        }

        const el = ShapesFactory.createElement(type, color, size);
        el.style.left = `${x}px`;
        el.style.top = `-${size}px`; 
        
        el.dataset.speed = this.config.baseFallSpeed + Math.random() * 1.0;
        el.dataset.isTarget = isTarget;

        // Используем pointerdown вместо mousedown — работает и для пальца, и для мыши
        el.addEventListener('pointerdown', (e) => {
            if (this.isLevelEnding || this.waitingForNumber || this.currentShapeInZone) return;
            
            if (el.dataset.isTarget !== 'true') {
                el.classList.add('denied');
                setTimeout(() => el.classList.remove('denied'), 300);
                GameManager.addScore(this.config.pointsForWrongShape);
                this.showResult("Не та фигура! " + this.config.pointsForWrongShape, true);
                return;
            }

            e.preventDefault();
            this.startDragging(el, e);
        });

        this.activeShapes.push(el);
        this.gameArea.appendChild(el);
    },

    animate() {
        if (this.isLevelEnding) return;

        const areaHeight = this.gameArea.clientHeight;
        const size = 70;
        const safeGap = 10;

        for (let i = this.activeShapes.length - 1; i >= 0; i--) {
            const el = this.activeShapes[i];
            
            if (el === this.draggedShape) continue;

            let currentTop = parseFloat(el.style.top);
            let currentLeft = parseFloat(el.style.left);
            let speed = parseFloat(el.dataset.speed);

            for (let other of this.activeShapes) {
                if (other === el || other === this.draggedShape) continue;

                let otherTop = parseFloat(other.style.top);
                let otherLeft = parseFloat(other.style.left);

                if (Math.abs(currentLeft - otherLeft) < size) {
                    if (otherTop > currentTop && (otherTop - currentTop) < (size + safeGap)) {
                        let otherSpeed = parseFloat(other.dataset.speed);
                        if (speed > otherSpeed) {
                            speed = otherSpeed;
                            el.dataset.speed = speed;
                        }
                    }
                }
            }
            
            currentTop += speed;
            el.style.top = `${currentTop}px`;

            if (currentTop > areaHeight) {
                if (el.dataset.isTarget === 'true') {
                    GameManager.addScore(this.config.pointsForMiss);
                }
                el.remove();
                this.activeShapes.splice(i, 1);
            }
        }
        this.animationFrameId = requestAnimationFrame(() => this.animate());
    },

    startDragging(element, e) {
        this.draggedShape = element;
        this.activeShapes = this.activeShapes.filter(el => el !== element);
        
        const rect = element.getBoundingClientRect();
        this.dragOffsetX = e.clientX - rect.left;
        this.dragOffsetY = e.clientY - rect.top;
        
        document.body.appendChild(element);
        element.style.position = 'fixed';
        element.style.left = `${rect.left}px`;
        element.style.top = `${rect.top}px`;
        element.style.zIndex = '9999';
        element.style.pointerEvents = 'none';
        element.style.cursor = 'grabbing';
    },

    bindEvents() {
        this.gameArea.oncontextmenu = (e) => e.preventDefault();

        this.handlePointerMove = (e) => {
            if (!this.draggedShape) return;
            
            let newX = e.clientX - this.dragOffsetX;
            let newY = e.clientY - this.dragOffsetY;
            
            this.draggedShape.style.left = `${newX}px`;
            this.draggedShape.style.top = `${newY}px`;
            
            if (this.isOverDropZone(e.clientX, e.clientY)) {
                this.dropZone.classList.add('highlight');
            } else {
                this.dropZone.classList.remove('highlight');
            }
        };

        this.handlePointerUp = (e) => {
            if (!this.draggedShape) return;
            
            this.dropZone.classList.remove('highlight');

            if (this.isOverDropZone(e.clientX, e.clientY)) {
                this.dropShapeInZone(this.draggedShape);
            } else {
                this.gameArea.appendChild(this.draggedShape);
                const gameRect = this.gameArea.getBoundingClientRect();
                
                let newLeft = e.clientX - gameRect.left - this.dragOffsetX;
                let newTop = e.clientY - gameRect.top - this.dragOffsetY;
                
                this.draggedShape.style.position = 'absolute';
                this.draggedShape.style.left = `${newLeft}px`;
                this.draggedShape.style.top = `${newTop}px`;
                this.draggedShape.style.zIndex = '1';
                this.draggedShape.style.pointerEvents = 'auto';
                this.draggedShape.style.cursor = 'grab';
                this.activeShapes.push(this.draggedShape);
            }
            
            this.draggedShape = null;
        };

        this.keydownHandler = (e) => {
            if (e.key >= '0' && e.key <= '9') {
                this.handleNumberInput(parseInt(e.key));
            }
        };

        window.addEventListener('pointermove', this.handlePointerMove);
        window.addEventListener('pointerup', this.handlePointerUp);
        document.addEventListener('keydown', this.keydownHandler);
    },

    handleNumberInput(digit) {
        if (!this.waitingForNumber || !this.currentShapeInZone) return;

        if (digit === this.requiredNumber) {
            this.processCut();
        } else {
            this.dropZone.classList.add('error');
            setTimeout(() => this.dropZone.classList.remove('error'), 300);
            GameManager.addScore(this.config.pointsForWrongNumber);
            this.showResult("Не та цифра! " + this.config.pointsForWrongNumber, true);

            this.waitingForNumber = false;
            document.getElementById('digit-value').textContent = '';
            
            if (this.currentShapeInZone) {
                this.currentShapeInZone.remove();
                this.currentShapeInZone = null;
            }
        }
    },

    showResult(text, isError = false) {
        const el = document.getElementById('result-text');
        el.textContent = text;
        el.classList.add('show');
        
        if (isError) {
            el.classList.add('error');
        } else {
            el.classList.remove('error');
        }

        clearTimeout(this.resultTimeout);
        this.resultTimeout = setTimeout(() => {
            el.classList.remove('show');
        }, 1500);
    },

    isOverDropZone(clientX, clientY) {
        const zoneRect = this.dropZone.getBoundingClientRect();
        return (
            clientX >= zoneRect.left &&
            clientX <= zoneRect.right &&
            clientY >= zoneRect.top &&
            clientY <= zoneRect.bottom
        );
    },

    dropShapeInZone(element) {
        this.currentShapeInZone = element;
        
        this.dropZone.appendChild(element);
        element.style.position = 'absolute';
        element.style.left = '50%';
        element.style.top = '50%';
        element.style.transform = 'translate(-50%, -50%)';
        element.style.zIndex = '10';
        element.style.pointerEvents = 'none';

        // Если цифры отключены — разрезаем фигуру сразу
        if (!this.config.useNumbers) {
            this.processCut();
            return;
        }
        
        this.requiredNumber = Math.floor(Math.random() * 10);
        document.getElementById('digit-value').textContent = this.requiredNumber;
        document.getElementById('result-text').classList.remove('show');
        
        this.waitingForNumber = true;
    },

    processCut() {
        this.waitingForNumber = false;
        document.getElementById('digit-value').textContent = '';
        
        const el = this.currentShapeInZone;
        this.shatterShape(el, 3);
        el.remove();

        GameManager.addScore(this.config.pointsForCut);
        this.showResult("Успех! +" + this.config.pointsForCut, false);
        
        this.currentShapeInZone = null;
    },

    shatterShape(element, piecesCount) {
        const rect = element.getBoundingClientRect();
        const size = rect.width;
        const shapeTypeClass = Array.from(element.classList).find(c => c !== 'shape' && c !== 'cut' && c !== 'wrong');
        
        const pieceWidth = size / piecesCount;

        for (let i = 0; i < piecesCount; i++) {
            const wrapper = document.createElement('div');
            wrapper.classList.add('slice-piece');
            wrapper.style.width = `${pieceWidth}px`;
            wrapper.style.height = `${size}px`;
            wrapper.style.left = `${rect.left + (i * pieceWidth)}px`; 
            wrapper.style.top = `${rect.top}px`;
            wrapper.style.overflow = 'hidden';
            wrapper.style.position = 'fixed';

            const inner = document.createElement('div');
            if (shapeTypeClass) inner.classList.add('shape', shapeTypeClass);
            inner.style.width = `${size}px`;
            inner.style.height = `${size}px`;
            inner.style.left = `-${i * pieceWidth}px`; 
            inner.style.top = `0px`;
            inner.style.backgroundColor = this.pieceColors[i % this.pieceColors.length];
            inner.style.pointerEvents = 'none'; 
            
            wrapper.appendChild(inner);
            document.body.appendChild(wrapper);

            setTimeout(() => {
                wrapper.classList.add('fly-away');
                const centerIndex = (piecesCount - 1) / 2;
                const offsetX = (i - centerIndex) * 50;   
                const offsetY = (i % 2 === 0 ? -40 : 40); 
                const rotation = (i - centerIndex) * 20;  
                wrapper.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`;
            }, 50);

            setTimeout(() => {
                wrapper.remove();
            }, 1000);
        }
    },

    stop() {
        this.isLevelEnding = true;
        clearInterval(this.spawnTimer);
        cancelAnimationFrame(this.animationFrameId);
        clearTimeout(this.resultTimeout);
        
        window.removeEventListener('pointermove', this.handlePointerMove);
        window.removeEventListener('pointerup', this.handleMouseUp);
        document.removeEventListener('keydown', this.keydownHandler);

        const oldElements = this.gameArea.querySelectorAll('.shape, .slice-piece');
        oldElements.forEach(el => el.remove());
        
        document.getElementById('digit-value').textContent = '';
        document.getElementById('result-text').classList.remove('show');
        this.activeShapes = [];
    }
};