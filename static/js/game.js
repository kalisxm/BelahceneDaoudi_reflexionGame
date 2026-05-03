/**
 * Color Water Sort — Space Edition
 * Logique de jeu côté client (Spring MVC + Thymeleaf)
 *
 * Règles :
 *  - Cliquer sur une bouteille source pour la sélectionner
 *  - Cliquer sur n'importe quelle bouteille destination
 *  - Le versement est valide si :
 *      • La destination n'est pas pleine
 *      • La destination est vide OU sa couleur du dessus == couleur source
 *  - Si le versement est impossible → flash rouge (l'utilisateur résout seul)
 *  - Victoire quand chaque bouteille est soit vide soit monochrome pleine
 */

// ── État global ──────────────────────────────────────────────────────────────

const BOTTLE_CAPACITY = 4;

let bottles      = [];   // tableau de tableaux de couleurs (bas → haut)
let selected     = -1;   // index de la bouteille source sélectionnée (-1 = aucune)
let history      = [];   // pile d'états pour "Annuler" (max 10)
let timerSeconds = 0;
let timerInterval = null;
let gameOver     = false;

// Palette de couleurs pour le rendu SVG
const COLOR_MAP = {
    'rouge':  { fill: '#ef4444', glow: 'rgba(239,68,68,0.5)' },
    'bleu':   { fill: '#3b82f6', glow: 'rgba(59,130,246,0.5)' },
    'vert':   { fill: '#22c55e', glow: 'rgba(34,197,94,0.5)' },
    'jaune':  { fill: '#eab308', glow: 'rgba(234,179,8,0.5)' },
    'violet': { fill: '#a855f7', glow: 'rgba(168,85,247,0.5)' },
    'orange': { fill: '#f97316', glow: 'rgba(249,115,22,0.5)' },
    'rose':   { fill: '#ec4899', glow: 'rgba(236,72,153,0.5)' },
};

// ── Initialisation ───────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    try {
        bottles = JSON.parse(INITIAL_BOTTLES);
    } catch (e) {
        console.error('Erreur parsing bouteilles :', e);
        bottles = [];
    }

    timerSeconds = INITIAL_ELAPSED;
    startTimer();
    renderBottles();
});

// ── Chronomètre ──────────────────────────────────────────────────────────────

function startTimer() {
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        if (!gameOver) {
            timerSeconds++;
            updateTimerDisplay();
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
    const s = (timerSeconds % 60).toString().padStart(2, '0');
    const el = document.getElementById('timer');
    if (el) el.textContent = m + ':' + s;
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// ── Rendu des bouteilles ──────────────────────────────────────────────────────

function renderBottles() {
    const container = document.getElementById('bottlesContainer');
    if (!container) return;
    container.innerHTML = '';

    bottles.forEach((bottle, idx) => {
        const wrapper = document.createElement('div');
        wrapper.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            cursor: pointer;
            transition: transform 0.15s;
        `;
        wrapper.dataset.index = idx;

        // SVG de la bouteille
        const svg = buildBottleSVG(bottle, idx === selected);
        wrapper.appendChild(svg);

        // Numéro de bouteille
        const label = document.createElement('div');
        label.style.cssText = `
            font-family: var(--font-title);
            font-size: 0.6rem;
            color: var(--text-muted);
            margin-top: 0.4rem;
            letter-spacing: 1px;
        `;
        label.textContent = `#${idx + 1}`;
        wrapper.appendChild(label);

        wrapper.addEventListener('click', () => handleBottleClick(idx));
        container.appendChild(wrapper);
    });
}

function buildBottleSVG(bottle, isSelected) {
    const W = 56, H = 140;
    const neckW = 20, neckH = 22;
    const bodyW = 46, bodyH = 90;
    const bodyX = (W - bodyW) / 2;
    const bodyY = H - bodyH - 8;
    const neckX = (W - neckW) / 2;
    const neckY = bodyY - neckH;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Ombre/lueur si sélectionnée
    if (isSelected) {
        svg.style.filter = 'drop-shadow(0 0 10px rgba(0,245,255,0.8))';
        svg.style.transform = 'translateY(-8px)';
    }

    // Corps de la bouteille (fond)
    const bodyBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bodyBg.setAttribute('x', bodyX);
    bodyBg.setAttribute('y', bodyY);
    bodyBg.setAttribute('width', bodyW);
    bodyBg.setAttribute('height', bodyH);
    bodyBg.setAttribute('rx', '6');
    bodyBg.setAttribute('fill', isSelected ? 'rgba(0,245,255,0.08)' : 'rgba(15,23,42,0.9)');
    bodyBg.setAttribute('stroke', isSelected ? '#00f5ff' : 'rgba(0,245,255,0.25)');
    bodyBg.setAttribute('stroke-width', isSelected ? '2' : '1');
    svg.appendChild(bodyBg);

    // Liquides (du bas vers le haut)
    const slotH = bodyH / BOTTLE_CAPACITY;
    bottle.forEach((color, i) => {
        const colorData = COLOR_MAP[color] || { fill: '#888', glow: 'rgba(136,136,136,0.3)' };
        const slotY = bodyY + bodyH - (i + 1) * slotH;
        const isTop = (i === bottle.length - 1);

        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', bodyX + 1);
        rect.setAttribute('y', slotY);
        rect.setAttribute('width', bodyW - 2);
        rect.setAttribute('height', slotH);
        rect.setAttribute('fill', colorData.fill);
        rect.setAttribute('opacity', '0.88');

        // Arrondi uniquement en haut pour la dernière couche
        if (isTop) {
            rect.setAttribute('rx', '4');
        }
        svg.appendChild(rect);

        // Reflet sur le dessus de la dernière couche
        if (isTop) {
            const shine = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            shine.setAttribute('x', bodyX + 4);
            shine.setAttribute('y', slotY + 3);
            shine.setAttribute('width', bodyW / 3);
            shine.setAttribute('height', 3);
            shine.setAttribute('rx', '2');
            shine.setAttribute('fill', 'rgba(255,255,255,0.35)');
            svg.appendChild(shine);
        }
    });

    // Contour corps (au-dessus des liquides)
    const bodyOutline = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bodyOutline.setAttribute('x', bodyX);
    bodyOutline.setAttribute('y', bodyY);
    bodyOutline.setAttribute('width', bodyW);
    bodyOutline.setAttribute('height', bodyH);
    bodyOutline.setAttribute('rx', '6');
    bodyOutline.setAttribute('fill', 'none');
    bodyOutline.setAttribute('stroke', isSelected ? '#00f5ff' : 'rgba(0,245,255,0.25)');
    bodyOutline.setAttribute('stroke-width', isSelected ? '2' : '1');
    svg.appendChild(bodyOutline);

    // Col de la bouteille
    const neck = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    neck.setAttribute('x', neckX);
    neck.setAttribute('y', neckY);
    neck.setAttribute('width', neckW);
    neck.setAttribute('height', neckH);
    neck.setAttribute('rx', '3');
    neck.setAttribute('fill', isSelected ? 'rgba(0,245,255,0.08)' : 'rgba(15,23,42,0.9)');
    neck.setAttribute('stroke', isSelected ? '#00f5ff' : 'rgba(0,245,255,0.25)');
    neck.setAttribute('stroke-width', isSelected ? '2' : '1');
    svg.appendChild(neck);

    // Bouchon
    const cap = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    cap.setAttribute('x', neckX - 2);
    cap.setAttribute('y', neckY - 8);
    cap.setAttribute('width', neckW + 4);
    cap.setAttribute('height', 10);
    cap.setAttribute('rx', '3');
    cap.setAttribute('fill', isSelected ? '#00f5ff' : 'rgba(100,116,139,0.6)');
    svg.appendChild(cap);

    // Reflet sur le corps
    const bodyShine = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bodyShine.setAttribute('x', bodyX + 4);
    bodyShine.setAttribute('y', bodyY + 6);
    bodyShine.setAttribute('width', 5);
    bodyShine.setAttribute('height', bodyH - 14);
    bodyShine.setAttribute('rx', '3');
    bodyShine.setAttribute('fill', 'rgba(255,255,255,0.06)');
    svg.appendChild(bodyShine);

    return svg;
}

// ── Logique de clic ───────────────────────────────────────────────────────────

function handleBottleClick(idx) {
    if (gameOver) return;

    if (selected === -1) {
        // Aucune bouteille sélectionnée → sélectionner si non vide
        if (bottles[idx].length === 0) {
            showStatus('Cette bouteille est vide, sélectionnez une source.', 'info');
            return;
        }
        selected = idx;
        renderBottles();
    } else if (selected === idx) {
        // Désélectionner
        selected = -1;
        renderBottles();
    } else {
        // Tentative de versement
        const poured = pourLiquid(selected, idx);
        if (!poured) {
            // Flash rouge sur la bouteille destination
            flashError(idx);
        }
        selected = -1;
        renderBottles();

        if (checkVictory()) {
            triggerVictory();
        }
    }
}

// ── Mécanique de versement ────────────────────────────────────────────────────

function pourLiquid(fromIdx, toIdx) {
    const from = bottles[fromIdx];
    const to   = bottles[toIdx];

    if (from.length === 0) return false;
    if (to.length >= BOTTLE_CAPACITY) return false;

    const topColor = from[from.length - 1];

    // La destination doit être vide ou avoir la même couleur au sommet
    if (to.length > 0 && to[to.length - 1] !== topColor) return false;

    // Sauvegarder l'état avant modification
    saveHistory();

    // Verser toutes les couches de même couleur consécutives
    let poured = 0;
    while (
        from.length > 0 &&
        from[from.length - 1] === topColor &&
        to.length < BOTTLE_CAPACITY
    ) {
        to.push(from.pop());
        poured++;
    }

    return poured > 0;
}

// ── Détection de victoire ─────────────────────────────────────────────────────

function checkVictory() {
    return bottles.every(bottle => {
        if (bottle.length === 0) return true;
        if (bottle.length !== BOTTLE_CAPACITY) return false;
        return bottle.every(c => c === bottle[0]);
    });
}

function triggerVictory() {
    gameOver = true;
    stopTimer();

    // Notifier le serveur
    fetch(CONTEXT_PATH + 'game/complete', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [CSRF_HEADER]: CSRF_TOKEN
        },
        body: JSON.stringify({ level: GAME_LEVEL, time: timerSeconds })
    }).catch(err => console.error('Erreur envoi victoire :', err));

    // Afficher l'overlay de victoire
    document.getElementById('victoryLevel').textContent = GAME_LEVEL;
    document.getElementById('victoryTime').textContent  = formatTime(timerSeconds);

    if (GAME_LEVEL < 3) {
        const btn = document.getElementById('nextLevelBtn');
        btn.href = CONTEXT_PATH + 'game/level/' + (GAME_LEVEL + 1);
        btn.style.display = 'inline-block';
    }

    const overlay = document.getElementById('victoryOverlay');
    overlay.style.display = 'flex';
}

// ── Annuler le dernier coup ───────────────────────────────────────────────────

function saveHistory() {
    history.push(JSON.parse(JSON.stringify(bottles)));
    if (history.length > 10) history.shift();
}

function undoMove() {
    if (history.length === 0) {
        showStatus('Aucun coup à annuler.', 'info');
        return;
    }
    bottles = history.pop();
    selected = -1;
    renderBottles();
}

// ── Sauvegarder la partie ─────────────────────────────────────────────────────

function saveGame() {
    const btn = document.getElementById('saveBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ SAUVEGARDE...';
    }

    fetch(CONTEXT_PATH + 'game/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [CSRF_HEADER]: CSRF_TOKEN
        },
        body: JSON.stringify({
            level:       GAME_LEVEL,
            bottles:     bottles,
            elapsedTime: timerSeconds
        })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            showStatus('✅ Partie sauvegardée avec succès !', 'success');
        } else {
            showStatus('❌ Erreur : ' + data.message, 'error');
        }
    })
    .catch(() => showStatus('❌ Erreur de connexion.', 'error'))
    .finally(() => {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '💾 SAUVEGARDER';
        }
    });
}

// ── Rejouer le niveau ─────────────────────────────────────────────────────────

function restartLevel() {
    window.location.href = CONTEXT_PATH + 'game/level/' + GAME_LEVEL;
}

// ── Feedback visuel ───────────────────────────────────────────────────────────

function flashError(bottleIdx) {
    const container = document.getElementById('bottlesContainer');
    if (!container) return;
    const wrappers = container.querySelectorAll('[data-index]');
    wrappers.forEach(w => {
        if (parseInt(w.dataset.index) === bottleIdx) {
            w.style.animation = 'shake 0.4s ease';
            const svg = w.querySelector('svg');
            if (svg) svg.style.filter = 'drop-shadow(0 0 12px rgba(239,68,68,0.9))';
            setTimeout(() => {
                w.style.animation = '';
                if (svg) svg.style.filter = '';
            }, 450);
        }
    });
    showStatus('⛔ Versement impossible !', 'error');
}

function showStatus(msg, type) {
    const el = document.getElementById('statusMsg');
    if (!el) return;
    el.className = 'alert alert-' + type;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._timeout);
    el._timeout = setTimeout(() => { el.style.display = 'none'; }, 2500);
}
