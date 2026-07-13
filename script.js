const canvas = document.getElementById('fireflies-canvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

// Fasi dell'animazione:
// 0 = Nel barattolo, 1 = Volo libero, 2 = Formazione Cuore
let phase = 0; 

// Coordinate approssimative del barattolo a schermo
let jarRect = {
    x: width / 2 - 50,
    y: height / 2 - 70,
    w: 100,
    h: 140
};

class Firefly {
    constructor(index, total) {
        // Nascono tutte al centro (dentro il barattolo)
        this.x = jarRect.x + Math.random() * jarRect.w;
        this.y = jarRect.y + Math.random() * jarRect.h;
        
        // Velocità di base
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        
        this.size = Math.random() * 2 + 1.5;
        this.baseAlpha = Math.random() * 0.5 + 0.5;
        
        // Per l'effetto "battito" della singola lucciola
        this.blinkOffset = Math.random() * 100;
        
        // Calcolo della posizione di destinazione per formare il Cuore
        // Utilizziamo l'equazione parametrica del cuore
        const t = Math.PI * 2 * (index / total);
        
        // Genera la forma
        let hx = 16 * Math.pow(Math.sin(t), 3);
        let hy = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
        
        // Aggiunge un po' di "rumore" così il cuore non è un filo sottile, ma uno sciame denso
        const jitterX = (Math.random() - 0.5) * 20;
        const jitterY = (Math.random() - 0.5) * 20;
        
        // Scala del cuore in base allo schermo
        const scale = Math.min(width, height) / 50; 
        
        // Salva il punto target (verrà usato nella Fase 2)
        this.targetX = (hx * scale) + jitterX;
        this.targetY = (hy * scale) + jitterY;
    }

    update() {
        if (phase === 0) {
            // FASE 0: Intrappolate nel barattolo
            this.x += this.vx;
            this.y += this.vy;
            
            // Rimbalzo contro i bordi del vetro
            if (this.x < jarRect.x || this.x > jarRect.x + jarRect.w) this.vx *= -1;
            if (this.y < jarRect.y || this.y > jarRect.y + jarRect.h) this.vy *= -1;
            
        } else if (phase === 1) {
            // FASE 1: Sciamano in tutto lo schermo
            // Movimento un po' più veloce ed erratico
            this.vx += (Math.random() - 0.5) * 0.5;
            this.vy += (Math.random() - 0.5) * 0.5;
            
            // Limite di velocità massima
            const speed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
            if(speed > 4) {
                this.vx = (this.vx/speed) * 4;
                this.vy = (this.vy/speed) * 4;
            }
            
            this.x += this.vx;
            this.y += this.vy;
            
            // Se escono dallo schermo rientrano dal lato opposto
            if (this.x < 0) this.x = width;
            if (this.x > width) this.x = 0;
            if (this.y < 0) this.y = height;
            if (this.y > height) this.y = 0;

        } else if (phase === 2) {
            // FASE 2: Formazione del Cuore Pulsante
            // Calcola il battito del cuore globale (effettua lo scale dei target nel tempo)
            const pulse = 1 + Math.sin(Date.now() * 0.003) * 0.08; 
            
            const currentTargetX = (width / 2) + (this.targetX * pulse);
            // Spostiamo il cuore un po' più in alto per fare spazio alla scritta
            const currentTargetY = (height / 2 - 40) + (this.targetY * pulse);
            
            // Attrazione magnetica verso il punto di destinazione
            this.x += (currentTargetX - this.x) * 0.03;
            this.y += (currentTargetY - this.y) * 0.03;
        }
    }

    draw() {
        // Calcola il lampeggiamento vitale della lucciola
        const currentAlpha = this.baseAlpha + Math.sin(Date.now() * 0.005 + this.blinkOffset) * 0.4;
        const safeAlpha = Math.max(0.1, Math.min(1, currentAlpha));

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        
        // Il bagliore dorato
        ctx.fillStyle = `rgba(255, 230, 100, ${safeAlpha})`;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ffaa00';
        
        // Se è nella fase cuore pulsa anche di luce rosa/rossa
        if (phase === 2) {
            ctx.shadowColor = '#ff0055';
            ctx.fillStyle = `rgba(255, 240, 150, ${safeAlpha + 0.2})`;
        }
        
        ctx.fill();
        ctx.shadowBlur = 0; // Reset per non appesantire il render
    }
}

// Creiamo 250 lucciole
const fireflies = [];
for (let i = 0; i < 250; i++) {
    fireflies.push(new Firefly(i, 250));
}

function animate() {
    // Sfondo scuro che lascia una leggerissima scia
    ctx.fillStyle = 'rgba(5, 5, 16, 0.4)';
    ctx.fillRect(0, 0, width, height);

    fireflies.forEach(f => {
        f.update();
        f.draw();
    });

    requestAnimationFrame(animate);
}

// --- LOGICA DELLE INTERAZIONI ---
const jarContainer = document.getElementById('jar-container');
const finalMessage = document.getElementById('final-message');

jarContainer.addEventListener('click', () => {
    // Se è già stato cliccato, ignora
    if (phase !== 0) return;

    // 1. Tira via il tappo
    jarContainer.classList.add('jar-opened');
    
    // 2. Libera le lucciole
    phase = 1;

    // 3. Dopo 1 secondo fa sparire il vetro del barattolo
    setTimeout(() => {
        jarContainer.classList.add('jar-hidden');
    }, 1000);

    // 4. Dopo 5.5 secondi di volo caotico, richiama le lucciole per formare il cuore
    setTimeout(() => {
        phase = 2;
    }, 5500);

    // 5. Quando il cuore è quasi formato (dopo 8 secondi totali), mostra la dedica
    setTimeout(() => {
        finalMessage.classList.add('show');
    }, 8000);
});

// Aggiorna la posizione del barattolo se si ridimensiona la finestra (prima del click)
window.addEventListener('resize', () => {
    if (phase === 0) {
        jarRect.x = width / 2 - 50;
        jarRect.y = height / 2 - 70;
    }
});

// Avvia la magia
animate();