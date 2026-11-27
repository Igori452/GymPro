// scripts/shapes.js
const ShapesFactory = {
    colors: ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6'],
    
    types: ['circle', 'square', 'triangle', 'pentagon', 'hexagon'],

    createElement(type, color, size = 60) {
        const el = document.createElement('div');
        el.classList.add('shape', type);
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.backgroundColor = color;
        
        el.dataset.type = type;
        el.dataset.color = color;

        return el;
    },

    getRandom(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }
};