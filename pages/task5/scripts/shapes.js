// scripts/shapes.js
const ShapesFactory = {
    colors: ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6'],
    
    types: ['triangle', 'quad', 'pentagon', 'hexagon'],

    generatePolygonVertices(type) {
        let sides = 3;
        if (type === 'quad') sides = 4;
        else if (type === 'pentagon') sides = 5;
        else if (type === 'hexagon') sides = 6;

        const angles = [];
        const step = (Math.PI * 2) / sides;
        const startAngle = Math.random() * Math.PI * 2;

        for (let i = 0; i < sides; i++) {
            const jitter = (Math.random() - 0.5) * step * 0.7;
            angles.push(startAngle + i * step + jitter);
        }
        angles.sort((a, b) => a - b);

        const vertices = angles.map(angle => {
            const rx = 32 + Math.random() * 18;
            const ry = 32 + Math.random() * 18;
            return {
                x: Math.round((50 + Math.cos(angle) * rx) * 10) / 10,
                y: Math.round((50 + Math.sin(angle) * ry) * 10) / 10
            };
        });

        return vertices;
    },

    verticesToClipPath(vertices) {
        const pointsStr = vertices.map(v => `${v.x}% ${v.y}%`).join(', ');
        return `polygon(${pointsStr})`;
    },

    createElement(type, color, size = 70, customVertices = null) {
        const el = document.createElement('div');
        el.classList.add('shape', type);
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.backgroundColor = color;
        
        const vertices = customVertices || this.generatePolygonVertices(type);
        el.style.clipPath = this.verticesToClipPath(vertices);
        el.dataset.vertices = JSON.stringify(vertices);
        el.dataset.type = type;
        el.dataset.color = color;

        return el;
    },

    getRandom(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },

    slicePolygon(vertices, p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        
        if (Math.hypot(dx, dy) < 5) {
            p1 = { x: 0, y: 20 };
            p2 = { x: 100, y: 80 };
        }

        const nx = -(p2.y - p1.y);
        const ny = (p2.x - p1.x);

        const sideOf = (pt) => (pt.x - p1.x) * nx + (pt.y - p1.y) * ny;

        const intersect = (a, b) => {
            const da = sideOf(a);
            const db = sideOf(b);
            const t = da / (da - db);
            return {
                x: Math.round((a.x + t * (b.x - a.x)) * 10) / 10,
                y: Math.round((a.y + t * (b.y - a.y)) * 10) / 10
            };
        };

        const poly1 = [];
        const poly2 = [];

        for (let i = 0; i < vertices.length; i++) {
            const curr = vertices[i];
            const next = vertices[(i + 1) % vertices.length];
            const dCurr = sideOf(curr);
            const dNext = sideOf(next);

            if (dCurr >= 0) poly1.push(curr);
            if (dCurr <= 0) poly2.push(curr);

            if ((dCurr > 0 && dNext < 0) || (dCurr < 0 && dNext > 0)) {
                const crossPt = intersect(curr, next);
                poly1.push(crossPt);
                poly2.push(crossPt);
            }
        }

        return [poly1, poly2];
    },

    calcArea(vertices) {
        if (!vertices || vertices.length < 3) return 0;
        let area = 0;
        for (let i = 0; i < vertices.length; i++) {
            const j = (i + 1) % vertices.length;
            area += vertices[i].x * vertices[j].y;
            area -= vertices[j].x * vertices[i].y;
        }
        return Math.abs(area) / 2;
    }
};