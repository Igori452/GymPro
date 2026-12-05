// scripts/level2.js
const Level2 = {
    config: {
        timeLimit: 60,
        spawnInterval: 950, 
        baseFallSpeed: 120,
        pointsForCut: 15,
        pointsForWrong: -10,
        pointsForMiss: -5    
    },

    speedModes: {
        slow:   { label: 'Медленно', multiplier: 0.6, spawnInterval: 1400 },
        medium: { label: 'Средне',   multiplier: 1.0, spawnInterval: 950 },
        fast:   { label: 'Быстро',   multiplier: 1.6, spawnInterval: 650 }
    },

    currentSpeedMode: 'medium',
    speedMultiplier: 1.0,
    lastFrameTime: null,


    colorNames: {
        '#e74c3c': 'КРАСНЫЕ', '#3498db': 'СИНИЕ', '#2ecc71': 'ЗЕЛЕНЫЕ', 
        '#f1c40f': 'ЖЕЛТЫЕ', '#9b59b6': 'ФИОЛЕТОВЫЕ'
    },
    shapeNames: {
        'triangle': 'ТРЕУГОЛЬНИКИ', 'quad': 'ЧЕТЫРЕХУГОЛЬНИКИ', 
        'pentagon': 'ПЯТИУГОЛЬНИКИ', 'hexagon': 'ШЕСТИУГОЛЬНИКИ'
    },

    targetColor: null,
    targetType: null,
    isLevelEnding: false,
    gameArea: null,
    
    activeShapes: [], 
    spawnTimer: null,
    animationFrameId: null,

    init(gameArea) {
        this.isLevelEnding = false;
        this.gameArea = gameArea;
        this.activeShapes = [];
        this.currentSpeedMode = 'medium';
        this.speedMultiplier = this.speedModes.medium.multiplier;
        this.lastFrameTime = null;

        const oldShapes = gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());

        this.createSpeedControls();
        this.generateTask();
        this.bindEvents(); 

        this.spawnTimer = setInterval(() => this.spawnShape(), this.speedModes.medium.spawnInterval);
        this.animationFrameId = requestAnimationFrame((ts) => this.animate(ts));
    },

    createSpeedControls() {
        this.removeSpeedControls();

        const controls = document.createElement('div');
        controls.id = 'l2-speed-controls';
        controls.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: center;
            flex-wrap: wrap;
            gap: 14px;
            background: rgba(255, 255, 255, 0.95);
            padding: 8px 16px;
            margin: 8px auto;
            border-radius: 10px;
            box-shadow: 0 2px 6px rgba(0,0,0,0.1);
            font-family: inherit;
            font-size: 14px;
            color: #333;
            width: fit-content;
            max-width: 95%;
        `;

        const title = document.createElement('span');
        title.textContent = 'Скорость:';
        title.style.cssText = 'font-weight: bold; color: #555;';
        controls.appendChild(title);

        Object.entries(this.speedModes).forEach(([key, mode]) => {
            const label = document.createElement('label');
            label.style.cssText = 'display: inline-flex; align-items: center; gap: 5px; cursor: pointer; user-select: none;';

            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'level2-speed';
            radio.value = key;
            radio.checked = (key === this.currentSpeedMode);
            radio.style.cursor = 'pointer';

            radio.addEventListener('change', () => {
                if (radio.checked) {
                    this.setSpeedMode(key);
                }
            });

            label.appendChild(radio);
            label.appendChild(document.createTextNode(mode.label));
            controls.appendChild(label);
        });

        this.gameArea.parentNode.insertBefore(controls, this.gameArea);
    },

    setSpeedMode(modeKey) {
        const mode = this.speedModes[modeKey];
        if (!mode) return;

        this.currentSpeedMode = modeKey;
        this.speedMultiplier = mode.multiplier;

        clearInterval(this.spawnTimer);
        this.spawnTimer = setInterval(() => this.spawnShape(), mode.spawnInterval);
    },

    removeSpeedControls() {
        const oldControls = document.getElementById('l2-speed-controls');
        if (oldControls) oldControls.remove();
    },


    generateTask() {
        const colorsKeys = Object.keys(this.colorNames);
        const shapesKeys = Object.keys(this.shapeNames);
        
        this.targetColor = ShapesFactory.getRandom(colorsKeys);
        this.targetType = ShapesFactory.getRandom(shapesKeys);

        const colorText = this.colorNames[this.targetColor];
        const shapeText = this.shapeNames[this.targetType];

        document.getElementById('game-prompt').textContent = `На лету разрезай все ${colorText} ${shapeText} одним взмахом!`;
    },

    bindEvents() {
        let prevX = null;
        let prevY = null;

        const checkSegmentIntersection = (x1, y1, x2, y2) => {
            for (let i = this.activeShapes.length - 1; i >= 0; i--) {
                const el = this.activeShapes[i];
                if (el.classList.contains('cut') || el.classList.contains('wrong')) continue;

                const rect = el.getBoundingClientRect();
                const pad = rect.width * 0.12;
                const left = rect.left + pad;
                const right = rect.right - pad;
                const top = rect.top + pad;
                const bottom = rect.bottom - pad;

                if (this.segmentHitsRect(x1, y1, x2, y2, left, top, right, bottom)) {
                    if (el.dataset.isTarget === 'true') {
                        this.handleTargetHit(el, x1, y1, x2, y2);
                    } else {
                        this.handleDistractorHit(el);
                    }
                }
            }
        };

        this.gameArea.onmousedown = (e) => {
            if (this.isLevelEnding) return;
            GameManager.isCutting = true;
            prevX = e.clientX;
            prevY = e.clientY;
            BladeEffect.start(e);
        };
        this.gameArea.onmousemove = (e) => {
            if (!GameManager.isCutting || this.isLevelEnding) return;
            BladeEffect.draw(e);
            if (prevX !== null && prevY !== null) {
                checkSegmentIntersection(prevX, prevY, e.clientX, e.clientY);
            }
            prevX = e.clientX;
            prevY = e.clientY;
        };
        this.gameArea.onmouseup = () => {
            if (!GameManager.isCutting || this.isLevelEnding) return;
            GameManager.isCutting = false;
            prevX = null;
            prevY = null;
            BladeEffect.stop();
        };

        if (!this.gameArea.dataset.touchBoundL2) {
            this.gameArea.dataset.touchBoundL2 = 'true';
            this.gameArea.addEventListener('touchstart', (e) => {
                if (this.isLevelEnding) return;
                const t = e.touches[0];
                prevX = t.clientX;
                prevY = t.clientY;
            }, { passive: true });

            this.gameArea.addEventListener('touchmove', (e) => {
                if (!GameManager.isCutting || this.isLevelEnding) return;
                const t = e.touches[0];
                if (prevX !== null && prevY !== null) {
                    checkSegmentIntersection(prevX, prevY, t.clientX, t.clientY);
                }
                prevX = t.clientX;
                prevY = t.clientY;
            }, { passive: true });
        }
    },

    segmentHitsRect(x1, y1, x2, y2, minX, minY, maxX, maxY) {

        if ((x1 >= minX && x1 <= maxX && y1 >= minY && y1 <= maxY) ||
            (x2 >= minX && x2 <= maxX && y2 >= minY && y2 <= maxY)) {
            return true;
        }

        if ((x1 < minX && x2 < minX) || (x1 > maxX && x2 > maxX) ||
            (y1 < minY && y2 < minY) || (y1 > maxY && y2 > maxY)) {
            return false;
        }

        const steps = 6;
        for (let s = 1; s < steps; s++) {
            const t = s / steps;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
                return true;
            }
        }
        return false;
    },

    spawnShape() {
        if (this.isLevelEnding) return;

        const isMobile = window.innerWidth <= 768;
        const size = isMobile ? (55 + Math.random() * 15) : (75 + Math.random() * 20); 
        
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

        let isTarget = Math.random() < 0.45;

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
        
        el.dataset.speed = this.config.baseFallSpeed + Math.random() * 60;

        el.dataset.speed = this.config.baseFallSpeed + Math.random() * 1.1; 
        el.dataset.isTarget = isTarget;
        el.dataset.lane = chosenLane;
        

        this.activeShapes.push(el);
        this.gameArea.appendChild(el);
    },

    animate(timestamp) {
        if (this.isLevelEnding) return;

        if (!this.lastFrameTime) this.lastFrameTime = timestamp;
        const deltaTime = Math.min((timestamp - this.lastFrameTime) / 1000, 0.1);
        this.lastFrameTime = timestamp;

        const areaHeight = this.gameArea.clientHeight;

        for (let i = this.activeShapes.length - 1; i >= 0; i--) {
            const el = this.activeShapes[i];
            if (el.classList.contains('cut')) continue;

            let currentTop = parseFloat(el.style.top);
            let speed = parseFloat(el.dataset.speed) * this.speedMultiplier;
            
            currentTop += speed * deltaTime;
            el.style.top = `${currentTop}px`;

            if (currentTop > areaHeight) {
                if (el.dataset.isTarget === 'true') {
                    GameManager.addScore(this.config.pointsForMiss);
                }
                el.remove();
                this.activeShapes.splice(i, 1);
            }
        }
        this.animationFrameId = requestAnimationFrame((ts) => this.animate(ts));
    },

    handleTargetHit(element, x1, y1, x2, y2) {
        if (element.classList.contains('cut')) return;

        element.classList.add('cut');
        GameManager.addScore(this.config.pointsForCut);
        this.activeShapes = this.activeShapes.filter(el => el !== element);

        const rect = element.getBoundingClientRect();
        const p1 = {
            x: ((x1 - rect.left) / rect.width) * 100,
            y: ((y1 - rect.top) / rect.height) * 100
        };
        const p2 = {
            x: ((x2 - rect.left) / rect.width) * 100,
            y: ((y2 - rect.top) / rect.height) * 100
        };

        const vertices = JSON.parse(element.dataset.vertices);
        const [poly1, poly2] = ShapesFactory.slicePolygon(vertices, p1, p2);

        this.shatterPolygon(element, poly1, poly2, p1, p2);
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

    shatterPolygon(element, poly1, poly2, p1, p2) {
        const rect = element.getBoundingClientRect();
        const gameRect = this.gameArea.getBoundingClientRect();
        const left = rect.left - gameRect.left;
        const top = rect.top - gameRect.top;
        const size = rect.width;
        const color = element.dataset.color;
        
        element.remove();

        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const normalX = -Math.sin(angle);
        const normalY = Math.cos(angle);

        const pieces = (poly1.length >= 3 && poly2.length >= 3) ? [poly1, poly2]
            : ShapesFactory.slicePolygon(JSON.parse(element.dataset.vertices), {x: 0, y: 30}, {x: 100, y: 70});

        pieces.forEach((poly, idx) => {
            const piece = document.createElement('div');
            piece.classList.add('slice-piece');
            piece.style.width = `${size}px`;
            piece.style.height = `${size}px`;
            piece.style.left = `${left}px`;
            piece.style.top = `${top}px`;
            piece.style.backgroundColor = color;
            piece.style.clipPath = ShapesFactory.verticesToClipPath(poly);
            this.gameArea.appendChild(piece);

            const dir = idx === 0 ? 1 : -1;
            const offsetX = normalX * 50 * dir;
            const offsetY = normalY * 50 * dir + 30;
            const rotation = 22 * dir;

            setTimeout(() => {
                piece.classList.add('fly-away');
                piece.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`;
            }, 30);
            
            setTimeout(() => piece.remove(), 900);
        });
    },

    stop() {
        this.isLevelEnding = true;
        clearInterval(this.spawnTimer);
        cancelAnimationFrame(this.animationFrameId);
        this.removeSpeedControls();
        this.lastFrameTime = null;

        delete this.gameArea.dataset.touchBoundL2;
        const oldShapes = this.gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());
        this.activeShapes = [];
    }
};