/**
 * Candle Prediction Game Logic
 * Physics simulation + multiplayer game management
 */

// Candle materials with base burn rates (lower = burns faster)
const CANDLE_MATERIALS = {
    red: { name: 'Beeswax', color: 'linear-gradient(180deg, #ff6b6b, #c92a2a)', baseBurn: 0.8 },
    blue: { name: 'Paraffin', color: 'linear-gradient(180deg, #74c0fc, #1c7ed6)', baseBurn: 1.0 },
    green: { name: 'Soy', color: 'linear-gradient(180deg, #8ce99a, #2f9e44)', baseBurn: 1.2 },
    yellow: { name: 'Palm', color: 'linear-gradient(180deg, #ffe066, #fab005)', baseBurn: 0.9 },
    purple: { name: 'Gel', color: 'linear-gradient(180deg, #da77f2, #9c36b5)', baseBurn: 1.1 },
    white: { name: 'Tallow', color: 'linear-gradient(180deg, #f8f9fa, #adb5bd)', baseBurn: 0.7 }
};

// Menorah materials that modify burn rate
const MENORAH_MATERIALS = {
    brass: { name: 'Brass', emoji: '🥇', modifier: 0.85 },      // Conducts heat, faster burn
    silver: { name: 'Silver', emoji: '🥈', modifier: 0.9 },
    ceramic: { name: 'Ceramic', emoji: '🏺', modifier: 1.15 },   // Insulates, slower burn
    wood: { name: 'Wood', emoji: '🪵', modifier: 1.0 },
    glass: { name: 'Glass', emoji: '🔮', modifier: 1.05 }
};

const POSITIONS = ['S', '1', '2', '3', '4', '5', '6', '7', '8']; // Data storage order
// Hebrew order: right-to-left display, shamash in middle
const DISPLAY_LABELS = ['8', '7', '6', '5', 'S', '4', '3', '2', '1'];
const DATA_INDEX = [8, 7, 6, 5, 0, 4, 3, 2, 1]; // Maps display position to data array index

// Difficulty progression
const DIFFICULTY = [
    { menorahs: 1, materials: 3, patterns: ['uniform', 'alternating'] },
    { menorahs: 2, materials: 3, patterns: ['uniform', 'alternating', 'gradient'] },
    { menorahs: 2, materials: 4, patterns: ['alternating', 'gradient', 'rainbow'] },
    { menorahs: 3, materials: 4, patterns: ['gradient', 'rainbow', 'random'] },
    { menorahs: 3, materials: 5, patterns: ['rainbow', 'random'] }
];

// Game state
let gameState = {
    players: [],
    night: 8,
    round: 1,
    totalRounds: 5,
    currentPlayerIndex: 0,
    menorahs: [],
    predictions: {},  // { playerName: { menorahIndex: [order array] } }
    scores: {},       // { playerName: totalScore }
    activeMaterials: [],
    activeMenorahMaterials: [],
    history: []       // { round, menorahs: [{material, candles, burnOrder}] }
};

// Initialize
function initGame() {
    renderNightOptions();
    setupEventListeners();
}

function setupEventListeners() {
    document.getElementById('addPlayerBtn').addEventListener('click', addPlayer);
    document.getElementById('playerNameInput').addEventListener('keypress', e => {
        if (e.key === 'Enter') addPlayer();
    });
    document.getElementById('startGameBtn').addEventListener('click', startGame);
    document.getElementById('clearPredictionBtn').addEventListener('click', clearCurrentPrediction);
    document.getElementById('submitPredictionBtn').addEventListener('click', submitPrediction);
    document.getElementById('nextRoundBtn').addEventListener('click', nextRound);
    document.getElementById('playAgainBtn').addEventListener('click', resetGame);
}

function renderNightOptions() {
    const container = document.getElementById('nightOptions');
    container.textContent = '';
    for (let n = 1; n <= 8; n++) {
        const btn = document.createElement('button');
        btn.className = 'option-btn' + (n === gameState.night ? ' selected' : '');
        btn.textContent = n;
        btn.addEventListener('click', () => selectNight(n));
        container.appendChild(btn);
    }
}

function selectNight(n) {
    gameState.night = n;
    renderNightOptions();
}

function addPlayer() {
    const input = document.getElementById('playerNameInput');
    const name = input.value.trim();
    if (name && !gameState.players.includes(name) && gameState.players.length < 6) {
        gameState.players.push(name);
        gameState.scores[name] = 0;
        input.value = '';
        renderPlayerTags();
    }
}

function removePlayer(name) {
    gameState.players = gameState.players.filter(p => p !== name);
    delete gameState.scores[name];
    renderPlayerTags();
}

function renderPlayerTags() {
    const container = document.getElementById('playerTags');
    container.textContent = '';
    gameState.players.forEach(name => {
        const tag = document.createElement('div');
        tag.className = 'player-tag';

        const span = document.createElement('span');
        span.textContent = name;

        const btn = document.createElement('button');
        btn.className = 'remove';
        btn.textContent = '×';
        btn.addEventListener('click', () => removePlayer(name));

        tag.appendChild(span);
        tag.appendChild(btn);
        container.appendChild(tag);
    });
}

function startGame() {
    if (gameState.players.length === 0) {
        gameState.players = ['Player 1'];
        gameState.scores['Player 1'] = 0;
    }

    gameState.round = 1;
    gameState.currentPlayerIndex = 0;
    Object.keys(gameState.scores).forEach(p => gameState.scores[p] = 0);

    showScreen('gameScreen');
    startRound();
}

function startRound() {
    const diffIdx = Math.min(gameState.round - 1, DIFFICULTY.length - 1);
    const diff = DIFFICULTY[diffIdx];

    // Select active materials for this round
    const materialKeys = Object.keys(CANDLE_MATERIALS);
    gameState.activeMaterials = shuffleArray([...materialKeys]).slice(0, diff.materials);

    const menorahKeys = Object.keys(MENORAH_MATERIALS);
    gameState.activeMenorahMaterials = shuffleArray([...menorahKeys]).slice(0, diff.menorahs);

    // Generate menorahs
    gameState.menorahs = [];
    for (let i = 0; i < diff.menorahs; i++) {
        const menorahMat = gameState.activeMenorahMaterials[i];
        const pattern = diff.patterns[Math.floor(Math.random() * diff.patterns.length)];
        const candles = generateCandlePattern(pattern, gameState.night, gameState.activeMaterials);
        const burnOrder = calculateBurnOrder(candles, menorahMat);

        gameState.menorahs.push({
            material: menorahMat,
            candles: candles,
            burnOrder: burnOrder
        });
    }

    // Reset predictions for new round
    gameState.predictions = {};
    gameState.players.forEach(p => {
        gameState.predictions[p] = {};
        gameState.menorahs.forEach((_, i) => {
            gameState.predictions[p][i] = Array(9).fill(null);
        });
    });

    gameState.currentPlayerIndex = 0;

    updateRoundHeader();
    renderMaterialLegend();
    renderMenorahs();
    updatePlayerTurn();
}

function generateCandlePattern(pattern, night, materials) {
    const litCount = night + 1; // Night N has N+1 candles (including shamash)
    const candles = Array(9).fill(null);

    // Shamash is always lit
    candles[0] = materials[0];

    // Light candles from right (position 8) to left based on night
    // Night 1: position 8 only, Night 2: positions 7-8, etc.
    const litPositions = [0]; // Shamash
    for (let i = 0; i < night; i++) {
        litPositions.push(8 - i);
    }

    switch (pattern) {
        case 'uniform':
            const uniformMat = materials[Math.floor(Math.random() * materials.length)];
            litPositions.forEach(pos => { if (pos !== 0) candles[pos] = uniformMat; });
            break;

        case 'alternating':
            const mat1 = materials[0];
            const mat2 = materials[1 % materials.length];
            litPositions.forEach((pos, i) => {
                if (pos !== 0) candles[pos] = i % 2 === 0 ? mat1 : mat2;
            });
            break;

        case 'gradient':
            litPositions.forEach((pos, i) => {
                if (pos !== 0) {
                    const matIdx = Math.floor((i / litPositions.length) * materials.length);
                    candles[pos] = materials[Math.min(matIdx, materials.length - 1)];
                }
            });
            break;

        case 'rainbow':
            litPositions.forEach((pos, i) => {
                if (pos !== 0) candles[pos] = materials[i % materials.length];
            });
            break;

        case 'random':
        default:
            litPositions.forEach(pos => {
                if (pos !== 0) candles[pos] = materials[Math.floor(Math.random() * materials.length)];
            });
            break;
    }

    return candles;
}

function calculateBurnOrder(candles, menorahMaterial) {
    const menorahMod = MENORAH_MATERIALS[menorahMaterial].modifier;
    const burnTimes = [];

    candles.forEach((mat, i) => {
        if (mat === null) {
            burnTimes.push({ pos: i, time: Infinity }); // Unlit
        } else {
            const baseBurn = CANDLE_MATERIALS[mat].baseBurn;
            const noise = 0.85 + Math.random() * 0.3; // ±15% variation
            const time = baseBurn * menorahMod * noise;
            burnTimes.push({ pos: i, time: time });
        }
    });

    // Sort by burn time to get order (fastest burns first)
    const sorted = burnTimes
        .filter(b => b.time !== Infinity)
        .sort((a, b) => a.time - b.time);

    const order = Array(9).fill(null);
    sorted.forEach((item, idx) => {
        order[item.pos] = idx + 1;
    });

    return order;
}

function updateRoundHeader() {
    document.getElementById('roundNum').textContent = gameState.round;
    document.getElementById('totalRounds').textContent = gameState.totalRounds;

    const diff = DIFFICULTY[Math.min(gameState.round - 1, DIFFICULTY.length - 1)];
    document.getElementById('roundInfo').textContent =
        `Night ${gameState.night} • ${diff.menorahs} menorah${diff.menorahs > 1 ? 's' : ''} • ${diff.materials} candle types`;
}

function renderMaterialLegend() {
    const container = document.getElementById('materialLegend');
    container.textContent = '';

    gameState.activeMaterials.forEach(key => {
        const mat = CANDLE_MATERIALS[key];
        const item = document.createElement('div');
        item.className = 'material-item';

        const swatch = document.createElement('div');
        swatch.className = 'material-swatch';
        swatch.style.background = mat.color;

        const label = document.createElement('span');
        label.textContent = mat.name;

        item.appendChild(swatch);
        item.appendChild(label);
        container.appendChild(item);
    });
}

function renderMenorahs(showResults = false) {
    const container = document.getElementById('menorahsContainer');
    container.textContent = '';

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];

    gameState.menorahs.forEach((menorah, mIdx) => {
        const menorahDiv = document.createElement('div');
        menorahDiv.className = 'game-menorah';

        const matInfo = MENORAH_MATERIALS[menorah.material];
        const title = document.createElement('div');
        title.className = 'menorah-material';
        title.textContent = `${matInfo.emoji} ${matInfo.name} Menorah`;
        menorahDiv.appendChild(title);

        const candleRow = document.createElement('div');
        candleRow.className = 'game-candle-row';

        DISPLAY_LABELS.forEach((label, displayIdx) => {
            const dataIdx = DATA_INDEX[displayIdx];
            const isShamash = displayIdx === 4; // Middle position

            const col = document.createElement('div');
            col.className = 'game-candle-col' + (isShamash ? ' shamash' : '');

            const candle = document.createElement('div');
            candle.className = 'game-candle' + (isShamash ? ' shamash' : '');

            const mat = menorah.candles[dataIdx];
            if (mat === null) {
                candle.classList.add('unlit');
                candle.style.background = 'rgba(255,255,255,0.1)';
            } else {
                candle.style.background = CANDLE_MATERIALS[mat].color;

                if (!showResults) {
                    candle.addEventListener('click', () => handleCandleClick(mIdx, dataIdx));

                    // Show prediction badge
                    const pred = gameState.predictions[currentPlayer][mIdx][dataIdx];
                    if (pred !== null) {
                        const badge = document.createElement('div');
                        badge.className = 'prediction-badge';
                        badge.textContent = pred;
                        candle.appendChild(badge);
                    }

                    // Add flame
                    const flame = document.createElement('div');
                    flame.className = 'game-flame';
                    candle.appendChild(flame);
                } else {
                    // Results view - show actual order
                    const actual = menorah.burnOrder[dataIdx];
                    if (actual !== null) {
                        const badge = document.createElement('div');
                        badge.className = 'actual-badge';
                        badge.textContent = actual;
                        candle.appendChild(badge);
                    }
                }
            }

            const posLabel = document.createElement('div');
            posLabel.className = 'pos-label';
            posLabel.textContent = label;

            col.appendChild(candle);
            col.appendChild(posLabel);
            candleRow.appendChild(col);
        });

        menorahDiv.appendChild(candleRow);
        container.appendChild(menorahDiv);
    });
}

function handleCandleClick(menorahIdx, position) {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    const arr = gameState.predictions[currentPlayer][menorahIdx];

    // Check if candle is lit
    if (gameState.menorahs[menorahIdx].candles[position] === null) return;

    if (arr[position] !== null) {
        // Remove and shift down
        const removedVal = arr[position];
        arr[position] = null;
        for (let i = 0; i < 9; i++) {
            if (arr[i] !== null && arr[i] > removedVal) arr[i]--;
        }
    } else {
        // Assign next number
        const used = arr.filter(v => v !== null);
        const next = used.length + 1;
        arr[position] = next;
    }

    renderMenorahs();
}

function clearCurrentPrediction() {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    gameState.menorahs.forEach((_, i) => {
        gameState.predictions[currentPlayer][i] = Array(9).fill(null);
    });
    renderMenorahs();
}

function updatePlayerTurn() {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    document.getElementById('currentPlayerName').textContent = currentPlayer;
    document.getElementById('playerTurn').style.display =
        gameState.players.length > 1 ? 'block' : 'none';
}

function submitPrediction() {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];

    // Check if all lit candles have predictions
    let complete = true;
    gameState.menorahs.forEach((menorah, mIdx) => {
        menorah.candles.forEach((mat, pos) => {
            if (mat !== null && gameState.predictions[currentPlayer][mIdx][pos] === null) {
                complete = false;
            }
        });
    });

    if (!complete) {
        alert('Please predict burn order for all lit candles!');
        return;
    }

    gameState.currentPlayerIndex++;

    if (gameState.currentPlayerIndex < gameState.players.length) {
        // Next player
        updatePlayerTurn();
        renderMenorahs();
    } else {
        // All players done - show results
        showResults();
    }
}

let burnAnimationInterval = null;

function showResults() {
    // Save this round to history
    gameState.history.push({
        round: gameState.round,
        menorahs: gameState.menorahs.map(m => ({
            material: m.material,
            candles: [...m.candles],
            burnOrder: [...m.burnOrder]
        }))
    });

    showScreen('resultsScreen');
    renderResultsMenorahsAnimated();
    renderHistory();
    // Scores will be shown after animation
}

function renderResultsMenorahsAnimated() {
    const container = document.getElementById('resultsContainer');
    container.textContent = '';

    // Build the menorah display with flames
    const candleElements = []; // Track {element, flame, order, menorahIdx, pos}

    gameState.menorahs.forEach((menorah, mIdx) => {
        const menorahDiv = document.createElement('div');
        menorahDiv.className = 'game-menorah';
        menorahDiv.id = `result-menorah-${mIdx}`;

        const matInfo = MENORAH_MATERIALS[menorah.material];
        const title = document.createElement('div');
        title.className = 'menorah-material';
        title.textContent = `${matInfo.emoji} ${matInfo.name} Menorah`;
        menorahDiv.appendChild(title);

        const candleRow = document.createElement('div');
        candleRow.className = 'game-candle-row';

        DISPLAY_LABELS.forEach((label, displayIdx) => {
            const dataIdx = DATA_INDEX[displayIdx];
            const isShamash = displayIdx === 4; // Middle position

            const col = document.createElement('div');
            col.className = 'game-candle-col' + (isShamash ? ' shamash' : '');

            const candle = document.createElement('div');
            candle.className = 'game-candle' + (isShamash ? ' shamash' : '');
            candle.id = `result-candle-${mIdx}-${dataIdx}`;

            const mat = menorah.candles[dataIdx];
            if (mat === null) {
                candle.classList.add('unlit');
                candle.style.background = 'rgba(255,255,255,0.1)';
            } else {
                candle.style.background = CANDLE_MATERIALS[mat].color;
                const baseHeight = isShamash ? 65 : 55;
                candle.style.height = baseHeight + 'px';
                candle.dataset.baseHeight = baseHeight;

                // Add flame
                const flame = document.createElement('div');
                flame.className = 'game-flame';
                flame.id = `result-flame-${mIdx}-${dataIdx}`;
                candle.appendChild(flame);

                const order = menorah.burnOrder[dataIdx];
                candleElements.push({
                    candle: candle,
                    flame: flame,
                    order: order,
                    menorahIdx: mIdx,
                    pos: dataIdx
                });
            }

            const posLabel = document.createElement('div');
            posLabel.className = 'pos-label';
            posLabel.textContent = label;

            col.appendChild(candle);
            col.appendChild(posLabel);
            candleRow.appendChild(col);
        });

        menorahDiv.appendChild(candleRow);
        container.appendChild(menorahDiv);
    });

    // Start burn animation
    startBurnAnimation(candleElements);
}

function startBurnAnimation(candleElements) {
    if (burnAnimationInterval) clearInterval(burnAnimationInterval);

    const maxOrder = Math.max(...candleElements.map(c => c.order));
    let step = 0;
    const totalSteps = 100;
    const burnedCandles = new Set();

    // Status text
    const statusDiv = document.createElement('div');
    statusDiv.id = 'burnStatus';
    statusDiv.style.cssText = 'text-align:center;color:var(--flame-yellow);margin:15px 0;font-size:1.1rem;';
    statusDiv.textContent = '🔥 Burning...';
    document.getElementById('resultsContainer').appendChild(statusDiv);

    burnAnimationInterval = setInterval(() => {
        step++;
        const progress = step / totalSteps;

        candleElements.forEach(c => {
            const burnPoint = c.order / (maxOrder + 0.5);
            const burnProgress = Math.min(1, progress / burnPoint);
            const baseHeight = parseFloat(c.candle.dataset.baseHeight);

            // Shrink candle
            const newHeight = baseHeight - (baseHeight - 10) * burnProgress;
            c.candle.style.height = newHeight + 'px';

            // Extinguish flame when burned out
            if (burnProgress >= 0.98 && !burnedCandles.has(c)) {
                burnedCandles.add(c);
                c.flame.classList.add('out');
                c.candle.classList.add('burned');

                // Add the order badge
                const badge = document.createElement('div');
                badge.className = 'actual-badge';
                badge.textContent = c.order;
                badge.style.animation = 'fadeIn 0.3s ease-out';
                c.candle.appendChild(badge);
            }
        });

        // Update status
        statusDiv.textContent = `🔥 Burning... ${burnedCandles.size}/${candleElements.length} out`;

        if (step >= totalSteps) {
            clearInterval(burnAnimationInterval);
            burnAnimationInterval = null;
            statusDiv.textContent = '✨ All candles burned!';

            // Now show scores
            setTimeout(() => {
                renderRoundScores();
            }, 500);
        }
    }, 40);
}

function renderResultsMenorahs() {
    const container = document.getElementById('resultsContainer');
    container.textContent = '';

    gameState.menorahs.forEach((menorah, mIdx) => {
        const menorahDiv = document.createElement('div');
        menorahDiv.className = 'game-menorah';

        const matInfo = MENORAH_MATERIALS[menorah.material];
        const title = document.createElement('div');
        title.className = 'menorah-material';
        title.textContent = `${matInfo.emoji} ${matInfo.name} Menorah - Actual Burn Order`;
        menorahDiv.appendChild(title);

        const candleRow = document.createElement('div');
        candleRow.className = 'game-candle-row';

        DISPLAY_LABELS.forEach((label, displayIdx) => {
            const dataIdx = DATA_INDEX[displayIdx];
            const isShamash = displayIdx === 4; // Middle position

            const col = document.createElement('div');
            col.className = 'game-candle-col' + (isShamash ? ' shamash' : '');

            const candle = document.createElement('div');
            candle.className = 'game-candle' + (isShamash ? ' shamash' : '');

            const mat = menorah.candles[dataIdx];
            if (mat === null) {
                candle.classList.add('unlit');
                candle.style.background = 'rgba(255,255,255,0.1)';
            } else {
                candle.style.background = CANDLE_MATERIALS[mat].color;
                const actual = menorah.burnOrder[dataIdx];
                if (actual !== null) {
                    const badge = document.createElement('div');
                    badge.className = 'actual-badge';
                    badge.textContent = actual;
                    candle.appendChild(badge);
                }
            }

            const posLabel = document.createElement('div');
            posLabel.className = 'pos-label';
            posLabel.textContent = label;

            col.appendChild(candle);
            col.appendChild(posLabel);
            candleRow.appendChild(col);
        });

        menorahDiv.appendChild(candleRow);
        container.appendChild(menorahDiv);
    });
}

function renderRoundScores() {
    const container = document.getElementById('roundScores');
    container.textContent = '';

    const roundScores = [];

    gameState.players.forEach(player => {
        let playerRoundScore = 0;
        let totalExact = 0;

        gameState.menorahs.forEach((menorah, mIdx) => {
            const pred = gameState.predictions[player][mIdx].filter(v => v !== null);
            const actual = menorah.burnOrder.filter(v => v !== null);

            if (pred.length > 0 && pred.length === actual.length) {
                // Spearman correlation
                const predArr = [], actArr = [];
                for (let i = 0; i < 9; i++) {
                    if (menorah.burnOrder[i] !== null) {
                        predArr.push(gameState.predictions[player][mIdx][i]);
                        actArr.push(menorah.burnOrder[i]);
                    }
                }

                const rho = spearman(predArr, actArr);
                playerRoundScore += Math.round((rho + 1) * 50); // 0-100 scale

                // Exact matches bonus
                const exact = exactMatches(predArr, actArr);
                totalExact += exact;
                playerRoundScore += exact * 10;
            }
        });

        gameState.scores[player] += playerRoundScore;
        roundScores.push({ player, roundScore: playerRoundScore, totalScore: gameState.scores[player], exact: totalExact });
    });

    roundScores.sort((a, b) => b.roundScore - a.roundScore);
    const best = roundScores[0];

    roundScores.forEach(s => {
        const item = document.createElement('div');
        item.className = 'score-item' + (s === best && gameState.players.length > 1 ? ' best' : '');

        const value = document.createElement('div');
        value.className = 'score-value';
        value.textContent = '+' + s.roundScore;

        const label = document.createElement('div');
        label.className = 'score-label';
        label.textContent = s.player;

        const detail = document.createElement('div');
        detail.style.cssText = 'font-size:0.75rem;opacity:0.6;margin-top:5px;';
        detail.textContent = `${s.exact} exact • Total: ${s.totalScore}`;

        item.appendChild(value);
        item.appendChild(label);
        item.appendChild(detail);
        container.appendChild(item);
    });
}

function renderHistory() {
    const container = document.getElementById('historyContainer');
    if (!container) return;
    container.textContent = '';

    if (gameState.history.length === 0) return;

    const title = document.createElement('div');
    title.className = 'history-title';
    title.textContent = '📜 Burn History';
    container.appendChild(title);

    // Show history in reverse (most recent first)
    [...gameState.history].reverse().forEach(roundData => {
        const roundDiv = document.createElement('div');
        roundDiv.className = 'history-round';

        const roundLabel = document.createElement('div');
        roundLabel.className = 'history-round-label';
        roundLabel.textContent = `Round ${roundData.round}`;
        roundDiv.appendChild(roundLabel);

        roundData.menorahs.forEach(m => {
            const menorahRow = document.createElement('div');
            menorahRow.className = 'history-menorah';

            // Menorah base with material color
            const matInfo = MENORAH_MATERIALS[m.material];
            const baseDiv = document.createElement('div');
            baseDiv.className = 'history-base';
            baseDiv.textContent = matInfo.emoji;
            baseDiv.title = matInfo.name;
            menorahRow.appendChild(baseDiv);

            // Mini candles in burn order
            const candlesDiv = document.createElement('div');
            candlesDiv.className = 'history-candles';

            // Get candles sorted by burn order
            const litCandles = [];
            m.candles.forEach((candleMat, pos) => {
                if (candleMat !== null && m.burnOrder[pos] !== null) {
                    litCandles.push({
                        material: candleMat,
                        order: m.burnOrder[pos],
                        pos: pos
                    });
                }
            });
            litCandles.sort((a, b) => a.order - b.order);

            litCandles.forEach(c => {
                const miniCandle = document.createElement('div');
                miniCandle.className = 'history-candle';
                miniCandle.style.background = CANDLE_MATERIALS[c.material].color;
                miniCandle.title = `${CANDLE_MATERIALS[c.material].name} (pos ${POSITIONS[c.pos]})`;
                candlesDiv.appendChild(miniCandle);
            });

            menorahRow.appendChild(candlesDiv);
            roundDiv.appendChild(menorahRow);
        });

        container.appendChild(roundDiv);
    });
}

function nextRound() {
    gameState.round++;

    if (gameState.round > gameState.totalRounds) {
        showFinalResults();
    } else {
        showScreen('gameScreen');
        startRound();
    }
}

function showFinalResults() {
    showScreen('finalScreen');

    const container = document.getElementById('finalLeaderboard');
    container.textContent = '';

    const sorted = Object.entries(gameState.scores)
        .map(([player, score]) => ({ player, score }))
        .sort((a, b) => b.score - a.score);

    const medals = ['🥇', '🥈', '🥉'];

    sorted.forEach((s, i) => {
        const entry = document.createElement('div');
        entry.className = 'leaderboard-entry' + (i === 0 ? ' first' : '');

        const rank = document.createElement('span');
        rank.className = 'rank';
        rank.textContent = medals[i] || (i + 1);

        const name = document.createElement('span');
        name.className = 'name';
        name.textContent = s.player;

        const score = document.createElement('span');
        score.className = 'score';
        score.textContent = s.score + ' pts';

        entry.appendChild(rank);
        entry.appendChild(name);
        entry.appendChild(score);
        container.appendChild(entry);
    });
}

function resetGame() {
    gameState.round = 1;
    gameState.currentPlayerIndex = 0;
    gameState.menorahs = [];
    gameState.predictions = {};
    gameState.history = [];
    Object.keys(gameState.scores).forEach(p => gameState.scores[p] = 0);

    showScreen('setupScreen');
}

function showScreen(screenId) {
    ['setupScreen', 'gameScreen', 'resultsScreen', 'finalScreen'].forEach(id => {
        document.getElementById(id).classList.toggle('hidden', id !== screenId);
    });
}

function shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Start
initGame();
