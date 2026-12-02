// scripts/trail.js
const BladeEffect = {
    canvas: null,
    ctx: null,
    points: [],
    lastX: 0,
    lastY: 0,
    isDrawing: false,
    animationFrameId: null,

    init(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error("ОШИБКА: Canvas с id='" + canvasId + "' не найден в HTML!");
            return;
        }
        this.ctx = this.canvas.getContext('2d');
        this.points = [];
        this.isDrawing = false;
        this.resize();

        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        this.update();
    },

    resize() {
        if (!this.canvas) return;
        const parent = this.canvas.parentElement;
        this.canvas.width = parent.clientWidth;
        this.canvas.height = parent.clientHeight;
    },

    start(e) {
        if (!this.canvas) return; 
        this.isDrawing = true;
        const rect = this.canvas.getBoundingClientRect();
        this.lastX = e.clientX - rect.left;
        this.lastY = e.clientY - rect.top;
    },

    stop() {
        this.isDrawing = false;
        this.points = []; 
    },

    draw(e) {
        if (!this.isDrawing) return;
        if (!this.canvas) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        this.points.push({
            x1: this.lastX,
            y1: this.lastY,
            x2: x,
            y2: y,
            life: 1
        });

        this.lastX = x;
        this.lastY = y;
    },

    update() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        if (this.points.length === 0 && !this.isDrawing) {
            this.animationFrameId = requestAnimationFrame(() => this.update());
            return;
        }
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.lineWidth = 6;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#e74c3c';

        for (let i = this.points.length - 1; i >= 0; i--) {
            const p = this.points[i];
            this.ctx.beginPath();
            this.ctx.moveTo(p.x1, p.y1);
            this.ctx.lineTo(p.x2, p.y2);
            this.ctx.strokeStyle = `rgba(231, 76, 60, ${p.life})`;
            this.ctx.stroke();
            p.life -= 0.08; 
            if (p.life <= 0) {
                this.points.splice(i, 1);
            }
        }
        this.animationFrameId = requestAnimationFrame(() => this.update());
    }
};

window.addEventListener('resize', () => BladeEffect.resize());