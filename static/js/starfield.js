/**
 * Fond étoilé animé — Canvas 2D
 * Génère des étoiles scintillantes et des météorites occasionnelles.
 */
(function () {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W, H, stars = [], meteors = [];

    function resize() {
        W = canvas.width  = window.innerWidth;
        H = canvas.height = window.innerHeight;
    }

    function randomStar() {
        return {
            x:       Math.random() * W,
            y:       Math.random() * H,
            r:       Math.random() * 1.5 + 0.3,
            alpha:   Math.random(),
            dAlpha:  (Math.random() * 0.008 + 0.002) * (Math.random() < 0.5 ? 1 : -1),
            color:   ['#ffffff', '#a5f3fc', '#e0e7ff', '#c4b5fd'][Math.floor(Math.random() * 4)]
        };
    }

    function initStars(count = 220) {
        stars = Array.from({ length: count }, randomStar);
    }

    function spawnMeteor() {
        meteors.push({
            x:     Math.random() * W,
            y:     Math.random() * H * 0.4,
            vx:    -(Math.random() * 4 + 2),
            vy:    Math.random() * 2 + 1,
            len:   Math.random() * 80 + 40,
            alpha: 1
        });
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);

        // Dégradé de fond
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0,   '#030712');
        grad.addColorStop(0.5, '#0a0e1a');
        grad.addColorStop(1,   '#0d1117');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Étoiles
        stars.forEach(s => {
            s.alpha += s.dAlpha;
            if (s.alpha <= 0 || s.alpha >= 1) s.dAlpha *= -1;
            s.alpha = Math.max(0, Math.min(1, s.alpha));

            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.globalAlpha = s.alpha;
            ctx.fill();
        });

        // Météorites
        ctx.globalAlpha = 1;
        meteors = meteors.filter(m => m.alpha > 0.02);
        meteors.forEach(m => {
            ctx.beginPath();
            const grd = ctx.createLinearGradient(
                m.x, m.y, m.x + m.len, m.y + m.len * 0.5
            );
            grd.addColorStop(0, `rgba(255,255,255,${m.alpha})`);
            grd.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = grd;
            ctx.lineWidth = 1.5;
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(m.x + m.len, m.y + m.len * 0.5);
            ctx.stroke();

            m.x  += m.vx * 2;
            m.y  += m.vy * 2;
            m.alpha -= 0.018;
        });

        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
    }

    window.addEventListener('resize', () => { resize(); initStars(); });
    resize();
    initStars();
    draw();

    // Météorite toutes les 4-8 secondes
    setInterval(spawnMeteor, Math.random() * 4000 + 4000);
    setInterval(() => {
        clearInterval();
        setInterval(spawnMeteor, Math.random() * 4000 + 4000);
    }, 8000);
})();
