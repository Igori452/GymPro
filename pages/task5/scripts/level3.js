// scripts/level3.js
const Level3 = {
    config: {
        timeLimit: 60,
        spawnInterval: 1500, 
        baseFallSpeed: 1.5,  
        pointsForCut: 35,
        pointsForWrongShape: -5,
        pointsForMiss: -5    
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
    dropZone: null,
    
    activeShapes: [], 
    spawnTimer: null,
    animationFrameId: null,
    
    draggedShape: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    currentShapeInZone: null,
    
    cutLines: [],
    waitingForSlice: false,
    isSlicingInZone: false,

    init(gameArea) {
        this.isLevelEnding = false;
        this.gameArea = gameArea;
        this.activeShapes = [];
        this.draggedShape = null;
        this.currentShapeInZone = null;
        this.waitingForSlice = false;
        this.isSlicingInZone = false;
        this.cutLines = [];

        const screenGame = document.getElementById('screen-game');
        if (screenGame) screenGame.classList.add('level3-layout');

        const oldElements = gameArea.querySelectorAll('.shape, .slice-piece');
        oldElements.forEach(el => el.remove());

        this.dropZone = document.getElementById('drop-zone');
        this.dropZone.innerHTML = '<p>Окно разрезания</p>';
        this.dropZone.classList.remove('highlight', 'error');
        
        const leftPanel = document.getElementById('left-panel');
        if (leftPanel) leftPanel.style.display = 'none';
        const numpad = document.getElementById('mobile-numpad');
        if (numpad) numpad.remove();

        document.getElementById('digit-value').textContent = '';
        document.getElementById('result-text').textContent = '';
        document.getElementById('result-text').classList.remove('show', 'error');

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

        const colorText = this.colorNames[this.targetColor];
        const shapeText = this.shapeNames[this.targetType];

        document.getElementById('game-prompt').textContent = `Лови ${colorText} ${shapeText}, тащи в окно и разрезай по линиям!`;
    },

    spawnShape() {
        if (this.isLevelEnding || this.waitingForSlice) return;

        const isMobile = window.innerWidth <= 768;
        const size = isMobile ? 55 : 75;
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
        
        el.dataset.speed = this.config.baseFallSpeed + Math.random() * 1.0;
        el.dataset.isTarget = isTarget;

        el.addEventListener('pointerdown', (e) => {
            if (this.isLevelEnding || this.waitingForSlice || this.currentShapeInZone) return;
            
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

        if (this.waitingForSlice) {
            this.animationFrameId = requestAnimationFrame(() => this.animate());
            return;
        }

        const areaHeight = this.gameArea.clientHeight;
        const isMobile = window.innerWidth <= 768;
        const size = isMobile ? 55 : 75;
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
            if (this.draggedShape) {
                let newX = e.clientX - this.dragOffsetX;
                let newY = e.clientY - this.dragOffsetY;
                
                this.draggedShape.style.left = `${newX}px`;
                this.draggedShape.style.top = `${newY}px`;
                
                if (this.isOverDropZone(e.clientX, e.clientY)) {
                    this.dropZone.classList.add('highlight');
                } else {
                    this.dropZone.classList.remove('highlight');
                }
                return;
            }

            if (this.waitingForSlice && this.isSlicingInZone && !this.hasCutInCurrentSwipe && this.currentShapeInZone) {
                this.checkZoneSlice(e.clientX, e.clientY);
            }
        };

        this.handlePointerUp = (e) => {
            if (this.draggedShape) {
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
            }

            if (this.isSlicingInZone) {
                this.isSlicingInZone = false;
                this.hasCutInCurrentSwipe = false;
                this.cutLines.forEach(line => {
                    if (!line.done) {
                        line.passedStart = false;
                        line.passedEnd = false;
                    }
                });
            }
        };

        this.dropZone.onpointerdown = (e) => {
            if (!this.waitingForSlice || !this.currentShapeInZone) return;
            e.preventDefault();
            this.isSlicingInZone = true;
            this.hasCutInCurrentSwipe = false;
            this.checkZoneSlice(e.clientX, e.clientY);
        };

        window.addEventListener('pointermove', this.handlePointerMove);
        window.addEventListener('pointerup', this.handlePointerUp);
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
        this.dropZone.innerHTML = '';

        const zoneSize = window.innerWidth <= 768 ? 135 : 175;
        element.style.width = `${zoneSize}px`;
        element.style.height = `${zoneSize}px`;
        
        this.dropZone.appendChild(element);
        element.style.position = 'absolute';
        element.style.left = '50%';
        element.style.top = '50%';
        element.style.transform = 'translate(-50%, -50%)';
        element.style.zIndex = '10';
        element.style.pointerEvents = 'none';

        this.generateCutLines(element);
        this.showResult("Режь по линиям!", false);
        
        this.waitingForSlice = true;
    },

    generateCutLines(element) {
        const vertices = JSON.parse(element.dataset.vertices);
        const linesCount = Math.random() < 0.5 ? 2 : 3;
        this.cutLines = [];

        const getRandomEdgePoint = (edgeIndex) => {
            const vA = vertices[edgeIndex % vertices.length];
            const vB = vertices[(edgeIndex + 1) % vertices.length];
            const t = 0.25 + Math.random() * 0.5;
            return {
                x: Math.round((vA.x + (vB.x - vA.x) * t) * 10) / 10,
                y: Math.round((vA.y + (vB.y - vA.y) * t) * 10) / 10
            };
        };

        let attempts = 0;
        while (this.cutLines.length < linesCount && attempts < 50) {
            attempts++;
            const edge1 = Math.floor(Math.random() * vertices.length);

            const offset = Math.max(1, Math.floor(vertices.length / 2));
            const edge2 = (edge1 + offset + (Math.random() < 0.5 ? 0 : 1)) % vertices.length;
            if (edge1 === edge2) continue;

            const p1 = getRandomEdgePoint(edge1);
            const p2 = getRandomEdgePoint(edge2);

            const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            if (length < 45) continue; 

            const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

            const tooCloseInAngle = this.cutLines.some(existing => {
                const existingAngle = Math.atan2(existing.p2.y - existing.p1.y, existing.p2.x - existing.p1.x);
                let diff = Math.abs(angle - existingAngle) % Math.PI;
                if (diff > Math.PI / 2) diff = Math.PI - diff;
                return diff < 0.6;
            });

            if (tooCloseInAngle) continue;

            this.cutLines.push({
                p1,
                p2,
                passedStart: false,
                passedEnd: false,
                done: false
            });
        }

        if (this.cutLines.length === 0) {
            const p1 = getRandomEdgePoint(0);
            const p2 = getRandomEdgePoint(1);
            this.cutLines.push({ p1, p2, passedStart: false, passedEnd: false, done: false });
        }

        this.renderCutLinesSVG(element);
    },

    renderCutLinesSVG(element) {
        const linesSvg = this.cutLines.map(line => {
            if (line.done) {
                return `<line x1="${line.p1.x}" y1="${line.p1.y}" x2="${line.p2.x}" y2="${line.p2.y}" stroke="#1e272e" stroke-width="6" stroke-linecap="round" />`;
            } else {
                return `
                    <line x1="${line.p1.x}" y1="${line.p1.y}" x2="${line.p2.x}" y2="${line.p2.y}" stroke="rgba(0,0,0,0.45)" stroke-width="7" stroke-dasharray="7,5" stroke-linecap="round" />
                    <line x1="${line.p1.x}" y1="${line.p1.y}" x2="${line.p2.x}" y2="${line.p2.y}" stroke="#ffffff" stroke-width="4" stroke-dasharray="7,5" stroke-linecap="round" />
                `;
            }
        }).join('');

        element.innerHTML = `<svg viewBox="0 0 100 100" style="position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none;">${linesSvg}</svg>`;
    },

    checkZoneSlice(clientX, clientY) {
        if (this.hasCutInCurrentSwipe) return;

        const rect = this.currentShapeInZone.getBoundingClientRect();
        const endTolerance = rect.width * 0.15;
        const corridorTolerance = rect.width * 0.16;

        const distToLine = (px, py, x1, y1, x2, y2) => {
            const len = Math.hypot(x2 - x1, y2 - y1);
            if (len === 0) return Math.hypot(px - x1, py - y1);
            return Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1) / len;
        };

        for (let line of this.cutLines) {
            if (line.done) continue;

            const t1 = {
                x: rect.left + (line.p1.x / 100) * rect.width,
                y: rect.top + (line.p1.y / 100) * rect.height
            };
            const t2 = {
                x: rect.left + (line.p2.x / 100) * rect.width,
                y: rect.top + (line.p2.y / 100) * rect.height
            };

            const isInsideBox = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
            if (isInsideBox && distToLine(clientX, clientY, t1.x, t1.y, t2.x, t2.y) > corridorTolerance) {
                line.passedStart = false;
                line.passedEnd = false;
                continue;
            }

            if (Math.hypot(clientX - t1.x, clientY - t1.y) <= endTolerance) {
                line.passedStart = true;
            }
            if (Math.hypot(clientX - t2.x, clientY - t2.y) <= endTolerance) {
                line.passedEnd = true;
            }

            if (line.passedStart && line.passedEnd) {
                line.done = true;
                this.hasCutInCurrentSwipe = true;

                this.cutLines.forEach(other => {
                    if (!other.done) {
                        other.passedStart = false;
                        other.passedEnd = false;
                    }
                });

                this.currentShapeInZone.style.transform = 'translate(-50%, -50%) scale(0.92)';
                setTimeout(() => {
                    if (this.currentShapeInZone) {
                        this.currentShapeInZone.style.transform = 'translate(-50%, -50%) scale(1)';
                    }
                }, 120);

                this.renderCutLinesSVG(this.currentShapeInZone);

                if (this.cutLines.every(l => l.done)) {
                    this.processCut();
                }
                break;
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

    processCut() {

        this.waitingForSlice = false;
        this.isSlicingInZone = false;
        const el = this.currentShapeInZone;

        this.shatterPolygonPieces(el);
        el.remove();

        GameManager.addScore(this.config.pointsForCut);
        this.showResult("Раскроено! +" + this.config.pointsForCut, false);
        this.currentShapeInZone = null;

        setTimeout(() => {
            if (!this.currentShapeInZone && !this.isLevelEnding) {
                this.dropZone.innerHTML = 'Окно разрезания';
            }
        }, 400);
    },

    shatterPolygonPieces(element) {
        
        const rect = element.getBoundingClientRect();
        const size = rect.width;
        const color = element.dataset.color;

        let pieces = [JSON.parse(element.dataset.vertices)];

        for (let line of this.cutLines) {
            const nextPieces = [];

            for (let poly of pieces) {
            const [pA, pB] = ShapesFactory.slicePolygon(poly, line.p1, line.p2);
                if (pA.length >= 3) nextPieces.push(pA);
                if (pB.length >= 3) nextPieces.push(pB);
            }

            if (nextPieces.length > 0) pieces = nextPieces;
        }

        pieces.forEach((poly, i) => {
            const piece = document.createElement('div');

            piece.classList.add('slice-piece');
            piece.style.width = `${size}px`;
            piece.style.height = `${size}px`;
            piece.style.left = `${rect.left}px`;
            piece.style.top = `${rect.top}px`;
            piece.style.position = 'fixed';
            piece.style.zIndex = '9999';
            piece.style.backgroundColor = color;
            piece.style.clipPath = ShapesFactory.verticesToClipPath(poly);
            document.body.appendChild(piece);

            const angle = (Math.PI * 2 * i) / pieces.length;
            const offsetX = Math.cos(angle) * 65;
            const offsetY = Math.sin(angle) * 65;
            const rotation = (i % 2 === 0 ? 25 : -25);

            setTimeout(() => {
                piece.classList.add('fly-away');
                piece.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`;
            }, 40);
            setTimeout(() => piece.remove(), 950);
        });
    },
    
    stop() {
        this.isLevelEnding = true;
        clearInterval(this.spawnTimer);
        cancelAnimationFrame(this.animationFrameId);
        clearTimeout(this.resultTimeout);

        const screenGame = document.getElementById('screen-game');
        if (screenGame) screenGame.classList.remove('level3-layout');
        
        window.removeEventListener('pointermove', this.handlePointerMove);
        window.removeEventListener('pointerup', this.handlePointerUp);
        if (this.dropZone) this.dropZone.onpointerdown = null;

        if (this.draggedShape) {
            this.draggedShape.remove();
            this.draggedShape = null;
        }
        if (this.currentShapeInZone) {
            this.currentShapeInZone.remove();
            this.currentShapeInZone = null;
        }

        document.querySelectorAll('.shape, .slice-piece').forEach(el => el.remove());
        
        document.getElementById('digit-value').textContent = '';
        document.getElementById('result-text').classList.remove('show');
        this.activeShapes = [];
    }
};