// scripts/level2.js
const Level2 = {
    config: {
        timeLimit: 60,
        spawnInterval: 1000, 
        baseFallSpeed: 1.5,  
        pointsForCut: 15,
        pointsForWrong: -10,
        pointsForMiss: -5,
    },

    colorNames: {
        '#e74c3c': 'КРАСНЫЕ', '#3498db': 'СИНИЕ', '#2ecc71': 'ЗЕЛЕНЫЕ', 
        '#f1c40f': 'ЖЕЛТЫЕ', '#9b59b6': 'ФИОЛЕТОВЫЕ'
    },
    shapeNames: {
        'circle': 'КРУГИ', 'square': 'КВАДРАТЫ', 'triangle': 'ТРЕУГОЛЬНИКИ', 
        'pentagon': 'ПЯТИУГОЛЬНИКИ', 'hexagon': 'ШЕСТИУГОЛЬНИКИ'
    },

    cutsRequired: 0, 
    targetColor: null,
    targetType: null,
    isLevelEnding: false,
    gameArea: null,
    pieceColors: ['#e74c3c', '#2ecc71', '#3498db', '#f1c40f', '#9b59b6'],
    
    activeShapes: [], 
    spawnTimer: null,
    animationFrameId: null,

    init(gameArea) {
        this.isLevelEnding = false;
        this.gameArea = gameArea;
        this.activeShapes = [];

        const oldShapes = gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());

        this.generateTask();
        this.bindEvents(); 

        this.spawnTimer = setInterval(() => this.spawnShape(), this.config.spawnInterval);
        this.animate();
    },

    generateTask() {
        const colorsKeys = Object.keys(this.colorNames);
        const shapesKeys = Object.keys(this.shapeNames);
        
        this.targetColor = ShapesFactory.getRandom(colorsKeys);
        this.targetType = ShapesFactory.getRandom(shapesKeys);
        
        this.cutsRequired = Math.floor(Math.random() * 4) + 1;

        let timesText = "раз";
        if (this.cutsRequired >= 2 && this.cutsRequired <= 4) timesText = "раза";

        const colorText = this.colorNames[this.targetColor];
        const shapeText = this.shapeNames[this.targetType];

        document.getElementById('game-prompt').textContent = `Разрежь ${colorText} ${shapeText}. Каждую по ${this.cutsRequired} ${timesText}!`;
    },

    bindEvents() {
        this.gameArea.onmousedown = (e) => {
            if (this.isLevelEnding) return;
            GameManager.isCutting = true;
            BladeEffect.start(e);
        };
        this.gameArea.onmousemove = (e) => {
            if (GameManager.isCutting) BladeEffect.draw(e);
        };
        this.gameArea.onmouseup = (e) => {
            if (!GameManager.isCutting || this.isLevelEnding) return;
            GameManager.isCutting = false;
            BladeEffect.stop();
        };
    },

       spawnShape() {
        if (this.isLevelEnding) return;

        // На телефоне делаем фигуры меньше (50-62px вместо 70-90px)
        const isMobile = window.innerWidth <= 768;
        const size = isMobile ? (50 + Math.random() * 12) : (70 + Math.random() * 20); 
        
        const lanesCount = 4; 
        const laneWidth = this.gameArea.clientWidth / lanesCount;
        
        let availableLanes = [];
        for (let l = 0; l < lanesCount; l++) {
            let isClear = true;
            for (let shape of this.activeShapes) {
                if (shape.classList.contains('cut')) continue;
                if (parseInt(shape.dataset.lane) === l && parseFloat(shape.style.top) < 150) {
                    isClear = false;
                    break;
                }
            }
            if (isClear) availableLanes.push(l);
        }

        if (availableLanes.length === 0) return;

        const chosenLane = ShapesFactory.getRandom(availableLanes);
        const x = (chosenLane * laneWidth) + (laneWidth / 2) - (size / 2);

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
        el.dataset.hits = 0;
        el.dataset.lane = chosenLane;
        el.dataset.size = size;

        // 1. Логика для мыши (ваша рабочая)
        el.addEventListener('mouseenter', (e) => {
            if (!GameManager.isCutting || this.isLevelEnding || el.classList.contains('cut') || el.classList.contains('wrong')) return;
            el.dataset.startX = e.clientX;
            el.dataset.startY = e.clientY;
            el.dataset.slicing = 'true';
        });

        el.addEventListener('mousemove', (e) => {
            if (!GameManager.isCutting || this.isLevelEnding || el.classList.contains('cut') || el.classList.contains('wrong')) return;
            if (el.dataset.slicing !== 'true') {
                el.dataset.startX = e.clientX;
                el.dataset.startY = e.clientY;
                el.dataset.slicing = 'true';
                return;
            }

            const dist = Math.hypot(e.clientX - parseFloat(el.dataset.startX), e.clientY - parseFloat(el.dataset.startY));
            if (dist >= size * 0.3) {
                el.dataset.slicing = 'false';
                if (isTarget) {
                    this.handleTargetHit(el);
                } else {
                    this.handleDistractorHit(el);
                }
            }
        });

        el.addEventListener('mouseleave', () => {
            el.dataset.slicing = 'false';
        });

        // 2. Слушатель пальца для телефона
        if (!this.gameArea.dataset.touchBoundL2) {
            this.gameArea.dataset.touchBoundL2 = 'true';
            this.gameArea.addEventListener('touchmove', (e) => {
                if (!GameManager.isCutting || this.isLevelEnding) return;
                const touch = e.touches[0];
                const hitEl = document.elementFromPoint(touch.clientX, touch.clientY);
                const shape = hitEl ? hitEl.closest('.shape') : null;

                if (!shape || shape.classList.contains('cut') || shape.classList.contains('wrong')) return;

                if (shape.dataset.slicing !== 'true') {
                    shape.dataset.startX = touch.clientX;
                    shape.dataset.startY = touch.clientY;
                    shape.dataset.slicing = 'true';
                    return;
                }

                const shapeSize = parseFloat(shape.dataset.size) || size;
                const dist = Math.hypot(touch.clientX - parseFloat(shape.dataset.startX), touch.clientY - parseFloat(shape.dataset.startY));
                if (dist >= shapeSize * 0.3) {
                    shape.dataset.slicing = 'false';
                    if (shape.dataset.isTarget === 'true') {
                        this.handleTargetHit(shape);
                    } else {
                        this.handleDistractorHit(shape);
                    }
                }
            }, { passive: true });
        }

        this.activeShapes.push(el);
        this.gameArea.appendChild(el);
    },

    animate() {
        if (this.isLevelEnding) return;

        const areaHeight = this.gameArea.clientHeight;

        for (let i = this.activeShapes.length - 1; i >= 0; i--) {
            const el = this.activeShapes[i];
            
            if (el.classList.contains('cut')) continue;

            let currentTop = parseFloat(el.style.top);
            let speed = parseFloat(el.dataset.speed);
            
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

    handleTargetHit(element) {
        if (element.classList.contains('cut')) return;

        let currentHits = parseInt(element.dataset.hits) + 1;
        element.dataset.hits = currentHits;

        element.style.pointerEvents = 'none';
        setTimeout(() => element.style.pointerEvents = 'auto', 300);

        if (currentHits < this.cutsRequired) {
            const progress = currentHits / this.cutsRequired; 
            
            element.style.opacity = 1 - (progress * 0.6); 
            
            const shadowColor = `rgba(231, 76, 60, ${0.6 + progress * 0.4})`;
            const outlineFilter = `drop-shadow(0 0 2px ${shadowColor}) drop-shadow(0 0 4px ${shadowColor}) drop-shadow(0 0 6px ${shadowColor})`;
            
            element.style.transform = 'scale(0.9)';
            element.style.filter = `${outlineFilter} brightness(1.5)`;
            
            setTimeout(() => {
                element.style.transform = 'scale(1)';
                element.style.filter = outlineFilter;
            }, 200);
            
        } else {
            element.classList.add('cut');
            GameManager.addScore(this.config.pointsForCut);
            
            this.activeShapes = this.activeShapes.filter(el => el !== element);
            
            this.shatterShape(element, this.cutsRequired);
        }
    },

    handleDistractorHit(element) {
        element.classList.add('wrong');
        GameManager.addScore(this.config.pointsForWrong);
        
        element.style.pointerEvents = 'none';
        setTimeout(() => {
            element.classList.remove('wrong');
            element.style.pointerEvents = 'auto';
        }, 500);
    },

    shatterShape(element, piecesCount) {
        const rect = element.getBoundingClientRect();
        const gameRect = this.gameArea.getBoundingClientRect();
        const left = rect.left - gameRect.left;
        const top = rect.top - gameRect.top;
        const size = rect.width;

        const shapeTypeClass = Array.from(element.classList).find(c => c !== 'shape' && c !== 'cut' && c !== 'wrong');
        element.remove();

        const pieceWidth = size / piecesCount;

        for (let i = 0; i < piecesCount; i++) {
            const wrapper = document.createElement('div');
            wrapper.classList.add('slice-piece');
            wrapper.style.width = `${pieceWidth}px`;
            wrapper.style.height = `${size}px`;
            wrapper.style.left = `${left + (i * pieceWidth)}px`; 
            wrapper.style.top = `${top}px`;
            wrapper.style.overflow = 'hidden';

            const inner = document.createElement('div');
            if (shapeTypeClass) inner.classList.add('shape', shapeTypeClass);
            inner.style.width = `${size}px`;
            inner.style.height = `${size}px`;
            inner.style.left = `-${i * pieceWidth}px`; 
            inner.style.top = `0px`;
            inner.style.backgroundColor = this.pieceColors[i % this.pieceColors.length];
            inner.style.pointerEvents = 'none'; 
            
            wrapper.appendChild(inner);
            this.gameArea.appendChild(wrapper);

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
        
        const oldShapes = this.gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());
        this.activeShapes = [];
    }
};