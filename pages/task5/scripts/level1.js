// scripts/level1.js
const Level1 = {
    config: {
        timeLimit: 60,
        shapesCount: 8,      
        pointsForCut: 10,    
        pointsForWrong: -5   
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

    init(gameArea) {
        this.isLevelEnding = false;
        this.gameArea = gameArea;

        const oldShapes = gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());

        this.generateTask();
        this.spawnShapes();
        this.bindEvents();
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

    spawnShapes() {
        const areaWidth = this.gameArea.clientWidth;
        const areaHeight = this.gameArea.clientHeight;
        const placedRects = []; 
        
        // На телефоне делаем фигуры меньше (55px вместо 80px)
        const isMobile = window.innerWidth <= 768;
        const shapeSize = isMobile ? 55 : 80;

        const targetCount = 3;

        // Проверка прохождения 30% фигуры (для мыши + для пальца)
        const bindSliceCheck = (el, onSliced) => {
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
                if (dist >= shapeSize * 0.3) {
                    el.dataset.slicing = 'false';
                    onSliced();
                }
            });

            el.addEventListener('mouseleave', () => {
                el.dataset.slicing = 'false';
            });
        };

        // 2. Добавляем один общий слушатель пальца на gameArea (не трогая bindEvents)
        if (!this.gameArea.dataset.touchBound) {
            this.gameArea.dataset.touchBound = 'true';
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

        for (let i = 0; i < targetCount; i++) {
            const el = ShapesFactory.createElement(this.targetType, this.targetColor, shapeSize);
            el.dataset.hits = 0; 
            el.dataset.isTarget = 'true';

            bindSliceCheck(el, () => this.handleTargetHit(el));

            this.placeShapeSmartly(el, areaWidth, areaHeight, shapeSize, placedRects);
        }

        const distractorsCount = this.config.shapesCount - targetCount;
        for (let i = 0; i < distractorsCount; i++) {
            let type = ShapesFactory.getRandom(ShapesFactory.types);
            let color = ShapesFactory.getRandom(ShapesFactory.colors);
            
            if (type === this.targetType && color === this.targetColor) {
                color = '#95a5a6'; 
            }

            const el = ShapesFactory.createElement(type, color, shapeSize);
            el.dataset.isTarget = 'false';

            bindSliceCheck(el, () => this.handleDistractorHit(el));

            this.placeShapeSmartly(el, areaWidth, areaHeight, shapeSize, placedRects);
        }
    },

    placeShapeSmartly(el, maxX, maxY, size, placedRects) {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 100) {
            attempts++;
            const x = Math.random() * (maxX - size);
            const y = Math.random() * (maxY - size);
            const rect = { x, y, w: size, h: size };

            let overlap = false;
            for (let p of placedRects) {
                if (!(rect.x + rect.w < p.x || rect.x > p.x + p.w || rect.y + rect.h < p.y || rect.y > p.y + p.h)) {
                    overlap = true;
                    break;
                }
            }

            if (!overlap) {
                el.style.left = `${x}px`;
                el.style.top = `${y}px`;
                this.gameArea.appendChild(el);
                placedRects.push(rect);
                placed = true;
            }
        }

        if (!placed) {
            el.style.left = `10px`;
            el.style.top = `10px`;
            this.gameArea.appendChild(el);
        }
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

    handleTargetHit(element) {
        if (element.classList.contains('cut') || this.isLevelEnding) return;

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
            this.shatterShape(element, this.cutsRequired);

            const remainingTargets = Array.from(this.gameArea.querySelectorAll('.shape')).filter(el => {
                return el.dataset.color === this.targetColor && el.dataset.type === this.targetType && !el.classList.contains('cut');
            });

            if (remainingTargets.length === 0) {
                this.isLevelEnding = true;
                setTimeout(() => {
                    GameManager.levelComplete();
                }, 1000);
            }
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
        const oldShapes = this.gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());
    }
};