const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
let grid = [];
let currentPiece;
let score = 0;
let gameState = 'TITLE'; 
let dropInterval = 60;
let dropCounter = 0;
let isSoundStarted = false;

const TETROMINOES = [
    { shape: [[1, 1, 1, 1]], color: '#00f0ff' },
    { shape: [[1, 1], [1, 1]], color: '#ffff00' },
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#a000f0' },
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#f0a000' },
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#0000f0' },
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#00f000' },
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#f00000' }
];

function setup() {
    let canvas = createCanvas(COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);
    canvas.parent('game-container');

    // UIイベント
    select('#start-btn').mousePressed(startGame);
    select('#rank-btn').mousePressed(showRanking);
    select('#back-btn').mousePressed(showTitle);
    select('#retry-btn').mousePressed(startGame);
    select('#home-btn').mousePressed(showTitle);
    select('#quit-btn').mousePressed(confirmQuit);

    // コントローラー
    const bind = (id, act) => {
        let b = select(id);
        b.mousePressed(() => { if(gameState === 'PLAYING') act(); });
        b.elt.addEventListener('touchstart', (e) => { e.preventDefault(); if(gameState === 'PLAYING') act(); }, {passive: false});
    };
    bind('#ctrl-left', () => movePiece(-1, 0));
    bind('#ctrl-right', () => movePiece(1, 0));
    bind('#ctrl-down', () => movePiece(0, 1));
    bind('#ctrl-rotate', () => rotatePiece());

    resetGame();
}

function draw() {
    background(20);
    drawGrid();
    if (gameState === 'PLAYING') {
        drawPiece(currentPiece);
        handleGameLogic();
    }
}

function handleGameLogic() {
    dropCounter++;
    if (dropCounter > dropInterval) {
        movePiece(0, 1, false);
        dropCounter = 0;
    }
}

function movePiece(dx, dy, manual = true) {
    if (!currentPiece) return;
    if (isValidMove(currentPiece.shape, currentPiece.x + dx, currentPiece.y + dy)) {
        currentPiece.x += dx;
        currentPiece.y += dy;
        if (manual) playSE('MOVE');
        return true;
    } else if (dy > 0) {
        lockPiece();
        playSE('LOCK');
        clearLines();
        spawnPiece();
        if (!isValidMove(currentPiece.shape, currentPiece.x, currentPiece.y)) gameOver();
        return false;
    }
}

function rotatePiece() {
    if (!currentPiece) return;
    let newShape = currentPiece.shape[0].map((_, i) => currentPiece.shape.map(row => row[i])).map(row => row.reverse());
    if (isValidMove(newShape, currentPiece.x, currentPiece.y)) {
        currentPiece.shape = newShape;
        playSE('ROTATE');
    }
}

function isValidMove(shape, ox, oy) {
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c]) {
                let nx = ox + c, ny = oy + r;
                if (nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && grid[ny][nx])) return false;
            }
        }
    }
    return true;
}

function lockPiece() {
    currentPiece.shape.forEach((row, r) => {
        row.forEach((v, c) => {
            if (v) {
                let py = currentPiece.y + r, px = currentPiece.x + c;
                if (py >= 0) grid[py][px] = currentPiece.color;
            }
        });
    });
}

function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every(v => v !== 0)) {
            grid.splice(r, 1);
            grid.unshift(Array(COLS).fill(0));
            cleared++; r++;
        }
    }
    if (cleared > 0) {
        score += cleared * 100 * cleared;
        updateScore();
        playSE('CLEAR');
        if (dropInterval > 10) dropInterval -= 2;
    }
}

function spawnPiece() {
    const t = random(TETROMINOES);
    currentPiece = { shape: JSON.parse(JSON.stringify(t.shape)), color: t.color, x: floor(COLS/2)-1, y: 0 };
}

function playSE(type) {
    if (!isSoundStarted) return;
    let osc = new p5.Oscillator(), env = new p5.Envelope();
    if (type === 'MOVE') { osc.setType('square'); osc.freq(150); env.setADSR(0.01, 0.05, 0, 0); }
    if (type === 'ROTATE') { osc.setType('sine'); osc.freq(400); env.setADSR(0.01, 0.1, 0, 0); }
    if (type === 'LOCK') { osc.setType('triangle'); osc.freq(100); env.setADSR(0.01, 0.1, 0, 0); }
    if (type === 'CLEAR') { osc.setType('sine'); osc.freq(880); env.setADSR(0.01, 0.3, 0.1, 0.1); }
    if (type === 'GAMEOVER') { osc.setType('sawtooth'); osc.freq(60); env.setADSR(0.1, 0.5, 0.5, 1.0); }
    osc.start(); env.play(osc, 0, 0.1);
    setTimeout(() => osc.stop(), 1000);
}

function drawGrid() {
    stroke(40);
    grid.forEach((row, r) => {
        row.forEach((v, c) => {
            if (v) { fill(v); rect(c*BLOCK_SIZE, r*BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE); }
            else { noFill(); rect(c*BLOCK_SIZE, r*BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE); }
        });
    });
}

function drawPiece(p) {
    if (!p) return;
    fill(p.color); stroke(0);
    p.shape.forEach((row, r) => {
        row.forEach((v, c) => {
            if (v) rect((p.x+c)*BLOCK_SIZE, (p.y+r)*BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        });
    });
}

function keyPressed() {
    if (gameState !== 'PLAYING') return;
    if (keyCode === LEFT_ARROW) movePiece(-1, 0);
    if (keyCode === RIGHT_ARROW) movePiece(1, 0);
    if (keyCode === DOWN_ARROW) movePiece(0, 1);
    if (keyCode === UP_ARROW) rotatePiece();
}

function startGame() {
    userStartAudio().then(() => isSoundStarted = true);
    resetGame(); spawnPiece(); gameState = 'PLAYING'; toggleScreen('hud');
}

function confirmQuit() {
    if (confirm("タイトルに戻りますか？")) showTitle();
}

function gameOver() {
    gameState = 'GAMEOVER'; playSE('GAMEOVER');
    select('#final-score').html(score);
    if (score > 0) saveScore(score);
    toggleScreen('gameover-screen');
}

function showTitle() { gameState = 'TITLE'; toggleScreen('title-screen'); }

function showRanking() { loadRanking(); toggleScreen('ranking-screen'); }

function toggleScreen(id) {
    ['title-screen', 'ranking-screen', 'gameover-screen'].forEach(s => {
        let el = select('#'+s);
        if (s === id) { el.removeClass('hidden'); el.addClass('active'); }
        else { el.addClass('hidden'); el.removeClass('active'); }
    });
    if (id === 'hud') select('#hud').removeClass('hidden'); else select('#hud').addClass('hidden');
}

function resetGame() { grid = Array.from({length: ROWS}, () => Array(COLS).fill(0)); score = 0; dropInterval = 60; updateScore(); }
function updateScore() { select('#current-score').html(score); }

function saveScore(s) {
    let h = JSON.parse(localStorage.getItem('t_scores')) || [];
    h.push({score: s, date: Date.now()});
    localStorage.setItem('t_scores', JSON.stringify(h));
}

function loadRanking() {
    let h = JSON.parse(localStorage.getItem('t_scores')) || [];
    const getTop = (days) => {
        let cut = Date.now() - (days*24*60*60*1000);
        return h.filter(i => i.date > cut).sort((a,b)=>b.score-a.score).slice(0,5);
    };
    const render = (list, data) => {
        list.html(data.length ? '' : '<li>なし</li>');
        data.forEach((d, i) => {
            let date = new Date(d.date);
            list.elt.innerHTML += `<li>${i+1}位: ${d.score}点<br><small>${date.getMonth()+1}/${date.getDate()}</small></li>`;
        });
    };
    render(select('#weekly-list'), getTop(7));
    render(select('#monthly-list'), getTop(30));
}