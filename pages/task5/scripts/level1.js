// scripts/level1.js
const Level1 = {
    config: {
        timeLimit: 60,
        shapesCount: 6,      
        pointsForCut: 20,    
        pointsForWrong: -5   
    },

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

        const colorText = this.colorNames[this.targetColor];
        const shapeText = this.shapeNames[this.targetType];

        document.getElementById('game-prompt').textContent = `Разрежь ${colorText} ${shapeText} строго по пунктирной линии!`;
    },

    spawnShapes() {
        const areaWidth = this.gameArea.clientWidth;
        const areaHeight = this.gameArea.clientHeight;
        const placedRects = []; 
        
        const isMobile = window.innerWidth <= 768;
        const shapeSize = isMobile ? 75 : 105;

        const targetCount = Math.floor(Math.random() * 4) + 2;
        const distractorsCount = Math.floor(Math.random() * 2) + 3;

        for (let i = 0; i < targetCount; i++) {
            const el = ShapesFactory.createElement(this.targetType, this.targetColor, shapeSize);
            el.dataset.isTarget = 'true';
            this.addGuideLine(el);
            this.placeShapeSmartly(el, areaWidth, areaHeight, shapeSize, placedRects);
        }

        for (let i = 0; i < distractorsCount; i++) {
            let type = ShapesFactory.getRandom(ShapesFactory.types);
            let color = ShapesFactory.getRandom(ShapesFactory.colors);
            
            if (type === this.targetType && color === this.targetColor) {
                color = '#95a5a6'; 
            }

            const el = ShapesFactory.createElement(type, color, shapeSize);
            el.dataset.isTarget = 'false';
            this.addGuideLine(el);
            this.placeShapeSmartly(el, areaWidth, areaHeight, shapeSize, placedRects);
        }
    },

    addGuideLine(el) {
        if (!el.dataset.vertices) return;
        const vertices = JSON.parse(el.dataset.vertices);
        const idx1 = Math.floor(Math.random() * vertices.length);
        const idx2 = (idx1 + Math.floor(vertices.length / 2)) % vertices.length;

        const v1a = vertices[idx1];
        const v1b = vertices[(idx1 + 1) % vertices.length];
        const v2a = vertices[idx2];
        const v2b = vertices[(idx2 + 1) % vertices.length];

        const p1 = { x: (v1a.x + v1b.x) / 2, y: (v1a.y + v1b.y) / 2 };
        const p2 = { x: (v2a.x + v2b.x) / 2, y: (v2a.y + v2b.y) / 2 };

        el.dataset.guideP1 = JSON.stringify(p1);
        el.dataset.guideP2 = JSON.stringify(p2);

        el.innerHTML = `
            <svg viewBox="0 0 100 100" style="position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none;">
                <line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" 
                      stroke="#ffffff" stroke-width="5" stroke-dasharray="8,6" stroke-linecap="round" />
            </svg>
        `;
    },

    bindEvents() {
        const resetShapeFlags = () => {
            const shapes = this.gameArea.querySelectorAll('.shape');
            shapes.forEach(el => {
                delete el.dataset.passedStart;
                delete el.dataset.passedEnd;
            });
        };

        const distToLine = (px, py, x1, y1, x2, y2) => {
            const len = Math.hypot(x2 - x1, y2 - y1);
            if (len === 0) return Math.hypot(px - x1, py - y1);
            return Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1) / len;
        };

        const processPoint = (clientX, clientY) => {
            const shapes = this.gameArea.querySelectorAll('.shape:not(.cut):not(.wrong)');
            shapes.forEach(el => {
                if (!el.dataset.guideP1 || !el.dataset.guideP2) return;

                const rect = el.getBoundingClientRect();
                const p1Pct = JSON.parse(el.dataset.guideP1);
                const p2Pct = JSON.parse(el.dataset.guideP2);

                const target1 = {
                    x: rect.left + (p1Pct.x / 100) * rect.width,
                    y: rect.top + (p1Pct.y / 100) * rect.height
                };
                const target2 = {
                    x: rect.left + (p2Pct.x / 100) * rect.width,
                    y: rect.top + (p2Pct.y / 100) * rect.height
                };

                const endTolerance = rect.width * 0.14;
                const corridorTolerance = rect.width * 0.18;

                const isInsideBox = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
                if (isInsideBox && distToLine(clientX, clientY, target1.x, target1.y, target2.x, target2.y) > corridorTolerance) {
                    delete el.dataset.passedStart;
                    delete el.dataset.passedEnd;
                    return;
                }

                if (Math.hypot(clientX - target1.x, clientY - target1.y) <= endTolerance) {
                    el.dataset.passedStart = 'true';
                }
                if (Math.hypot(clientX - target2.x, clientY - target2.y) <= endTolerance) {
                    el.dataset.passedEnd = 'true';
                }

                if (el.dataset.passedStart === 'true' && el.dataset.passedEnd === 'true') {
                    delete el.dataset.passedStart;
                    delete el.dataset.passedEnd;

                    if (el.dataset.isTarget === 'true') {
                        this.completeTargetSlice(el, p1Pct, p2Pct);
                    } else {
                        this.handleDistractorHit(el);
                    }
                }
            });
        };

        this.gameArea.onmousedown = (e) => {
            if (this.isLevelEnding) return;
            GameManager.isCutting = true;
            resetShapeFlags();
            processPoint(e.clientX, e.clientY);
            BladeEffect.start(e);
        };
        this.gameArea.onmousemove = (e) => {
            if (!GameManager.isCutting || this.isLevelEnding) return;
            BladeEffect.draw(e);
            processPoint(e.clientX, e.clientY);
        };
        this.gameArea.onmouseup = () => {
            if (!GameManager.isCutting || this.isLevelEnding) return;
            GameManager.isCutting = false;
            resetShapeFlags();
            BladeEffect.stop();
        };

        if (!this.gameArea.dataset.touchBoundL1) {
            this.gameArea.dataset.touchBoundL1 = 'true';
            this.gameArea.addEventListener('touchstart', (e) => {
                if (this.isLevelEnding) return;
                const t = e.touches[0];
                resetShapeFlags();
                processPoint(t.clientX, t.clientY);
            }, { passive: true });

            this.gameArea.addEventListener('touchmove', (e) => {
                if (!GameManager.isCutting || this.isLevelEnding) return;
                const t = e.touches[0];
                processPoint(t.clientX, t.clientY);
            }, { passive: true });

            this.gameArea.addEventListener('touchend', () => {
                resetShapeFlags();
            }, { passive: true });
        }
    },

    completeTargetSlice(element, p1, p2) {
        if (element.classList.contains('cut')) return;
        element.classList.add('cut');
        GameManager.addScore(this.config.pointsForCut);

        const vertices = JSON.parse(element.dataset.vertices);
        const [poly1, poly2] = ShapesFactory.slicePolygon(vertices, p1, p2);
        this.shatterPolygon(element, poly1, poly2, p1, p2);

        const remainingTargets = Array.from(this.gameArea.querySelectorAll('.shape')).filter(el => {
            return el.dataset.isTarget === 'true' && !el.classList.contains('cut');
        });

        if (remainingTargets.length === 0) {
            this.isLevelEnding = true;
            setTimeout(() => {
                GameManager.levelComplete();
            }, 1000);
        }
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

        [poly1, poly2].forEach((poly, idx) => {
            if (poly.length < 3) return;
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
            const offsetX = normalX * 45 * dir;
            const offsetY = normalY * 45 * dir + 25;
            const rotation = 18 * dir;

            setTimeout(() => {
                piece.classList.add('fly-away');
                piece.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`;
            }, 30);

            setTimeout(() => piece.remove(), 900);
        });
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

    handleDistractorHit(element) {
        element.classList.add('wrong');
        GameManager.addScore(this.config.pointsForWrong);
        element.style.pointerEvents = 'none';
        setTimeout(() => {
            element.classList.remove('wrong');
            element.style.pointerEvents = 'auto';
        }, 500);
    },
    
    stop() {
        this.isLevelEnding = true;
        delete this.gameArea.dataset.touchBoundL1;
        const oldShapes = this.gameArea.querySelectorAll('.shape, .slice-piece');
        oldShapes.forEach(shape => shape.remove());
    }
};