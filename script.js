document.addEventListener('DOMContentLoaded', () => {

    // --- 1. 全局常量和 DOM 元素 ---
    const BOARD_SIZE = 15;
    const PLAYER = 1; // 玩家 (黑棋)
    const AI = 2;     // AI (白棋)

    // DOM 元素
    const boardElement = document.getElementById('chessboard');
    const statusElement = document.getElementById('status-message');
    const moveCountElement = document.getElementById('move-count');
    const restartButton = document.getElementById('restart-button');
    
    // 新增：菜单和音乐
    const mainMenu = document.getElementById('main-menu');
    const gameContainer = document.getElementById('game-container');
    const startButton = document.getElementById('start-button');
    const rulesButton = document.getElementById('rules-button');
    const rulesModal = document.getElementById('rules-modal');
    const closeRulesButton = document.getElementById('close-rules-button');
    const bgm = document.getElementById('bgm');

    // 游戏状态变量
    let board = []; // 逻辑棋盘, 0: 空, 1: 玩家, 2: AI
    let currentPlayer = PLAYER;
    let isGameOver = false;
    let moveCount = 0;

    // --- 2. 菜单和界面控制 ---
    
    // 点击 "开始游戏"
    startButton.addEventListener('click', () => {
        mainMenu.classList.add('hidden');
        gameContainer.classList.remove('hidden'); // 显示游戏界面
        
        // 播放音乐 (必须由用户交互触发)
        bgm.play().catch(e => console.error("音乐播放失败:", e));
        
        // 初始化游戏
        initializeGame();
    });

    // 点击 "玩法说明"
    rulesButton.addEventListener('click', () => {
        rulesModal.classList.remove('hidden');
    });

    // 点击 "关闭" 玩法说明
    closeRulesButton.addEventListener('click', () => {
        rulesModal.classList.add('hidden');
    });

    // 点击 "重新开始" (游戏内)
    restartButton.addEventListener('click', initializeGame);

    // --- 3. 游戏核心逻辑 ---

    /**
     * 初始化游戏
     */
    function initializeGame() {
        boardElement.innerHTML = ''; 
        board = []; 
        isGameOver = false;
        currentPlayer = PLAYER;
        moveCount = 0;
        
        statusElement.textContent = 'Your Turn (黑棋)';
        moveCountElement.textContent = '0';

        // 创建 15x15 的逻辑棋盘和 DOM 元素
        for (let r = 0; r < BOARD_SIZE; r++) {
            board[r] = []; 
            for (let c = 0; c < BOARD_SIZE; c++) {
                board[r][c] = 0; // 0 表示空
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.row = r;
                cell.dataset.col = c;
                cell.addEventListener('click', onCellClick);
                boardElement.appendChild(cell);
            }
        }
    }

    /**
     * 玩家点击棋盘事件
     */
    function onCellClick(event) {
        if (isGameOver || currentPlayer !== PLAYER) return;
        const cell = event.target;
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);

        if (board[row][col] !== 0) return;

        placePiece(row, col, PLAYER);

        if (checkWin(row, col, PLAYER)) {
            endGame(PLAYER);
            return;
        }
        if (checkDraw()) {
            endGame(0);
            return;
        }

        switchPlayer();
        setTimeout(aiMove, 500); // 给 AI 一点 "思考时间"
    }

    /**
     * AI 移动 (触发器)
     */
    function aiMove() {
        if (isGameOver) return;

        const bestMove = findBestMove(); // 调用新的 AI 逻辑
        
        if (bestMove) {
            placePiece(bestMove.row, bestMove.col, AI);
            if (checkWin(bestMove.row, bestMove.col, AI)) {
                endGame(AI);
                return;
            }
            if (checkDraw()) {
                endGame(0);
                return;
            }
            switchPlayer();
        }
    }
    
    /**
     * 放置棋子 (更新逻辑和 DOM)
     */
    function placePiece(row, col, player) {
        board[row][col] = player;
        const cellIndex = row * BOARD_SIZE + col;
        const cell = boardElement.children[cellIndex];
        
        cell.classList.add(player === PLAYER ? 'black' : 'white');
        
        moveCount++;
        moveCountElement.textContent = moveCount;
    }
    
    /**
     * 切换玩家
     */
    function switchPlayer() {
        currentPlayer = (currentPlayer === PLAYER) ? AI : PLAYER;
        statusElement.textContent = (currentPlayer === PLAYER) ? '轮到您了 (黑棋)' : 'AI 正在思考... (白棋)';
    }

    /**
     * 游戏结束
     */
    function endGame(winner) {
        isGameOver = true;
        if (winner === PLAYER) {
            statusElement.textContent = `恭喜！您在 ${moveCount} 步获胜！`;
        } else if (winner === AI) {
            statusElement.textContent = `很遗憾，您在 ${moveCount} 步被击败。`;
        } else {
            statusElement.textContent = '平局！';
        }
    }

    /**
     * 检查平局
     */
    function checkDraw() {
        return moveCount === BOARD_SIZE * BOARD_SIZE;
    }

    /**
     * 检查胜利 (这个函数不变)
     */
    function checkWin(row, col, player) {
        const directions = [[0, 1], [1, 0], [1, 1], [1, -1]]; // 水平, 垂直, 右下, 右上
        for (const [dr, dc] of directions) {
            let count = 1;
            for (let i = 1; i < 5; i++) {
                const r = row + dr * i;
                const c = col + dc * i;
                if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE || board[r][c] !== player) break;
                count++;
            }
            for (let i = 1; i < 5; i++) {
                const r = row - dr * i;
                const c = col - dc * i;
                if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE || board[r][c] !== player) break;
                count++;
            }
            if (count >= 5) return true;
        }
        return false;
    }

    // --- 4. 全新的 AI 智能 ---

    // 棋型和对应的分数
    const SCORE_PATTERNS = {
        FIVE: 1000000,    // 连五 (胜利)
        LIVE_FOUR: 50000, // 活四
        DEAD_FOUR: 5000,  // 冲四 (死四)
        LIVE_THREE: 1000, // 活三
        DEAD_THREE: 100,  // 死三
        LIVE_TWO: 10,     // 活二
        DEAD_TWO: 1,      // 死二
    };

    /**
     * AI 核心：寻找最佳落子点 (基于评分)
     */
    function findBestMove() {
        let bestScore = -Infinity;
        let bestMove = null;
        
        // 存储每个空位的得分
        const scores = [];
        for(let r=0; r<BOARD_SIZE; r++) {
            scores[r] = [];
            for(let c=0; c<BOARD_SIZE; c++) {
                scores[r][c] = 0;
            }
        }

        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                // 如果是空位
                if (board[r][c] === 0) {
                    // 1. 评估 AI 在这里落子的得分 (进攻分)
                    let aiScore = calculateScore(r, c, AI);
                    
                    // 2. 评估 玩家 在这里落子的得分 (防守分)
                    let playerScore = calculateScore(r, c, PLAYER);
                    
                    // 3. 总分 = 进攻分 + 防守分 (防守分通常更重要)
                    // 我们给防守分一个轻微的权重，让 AI 优先堵截
                    let totalScore = aiScore + playerScore * 1.3; 
                    
                    scores[r][c] = totalScore;
                    
                    // 4. 找到最高分
                    if (totalScore > bestScore) {
                        bestScore = totalScore;
                        bestMove = { row: r, col: c };
                    }
                }
            }
        }
        return bestMove;
    }

    /**
     * 计算 (r, c) 处落子 (player) 的得分
     * 这是 AI 最复杂的部分：检查四个方向的棋型
     */
    function calculateScore(row, col, player) {
        let score = 0;
        
        // [dr, dc]
        const directions = [
            [1, 0], // 垂直
            [0, 1], // 水平
            [1, 1], // 右下
            [1, -1] // 右上
        ];

        for (const [dr, dc] of directions) {
            // 评估这个方向上的棋型
            score += evaluateDirection(row, col, dr, dc, player);
        }
        
        return score;
    }

    /**
     * 评估 (row, col) 在 (dr, dc) 方向上的棋型得分
     */

    function evaluateDirection(row, col, dr, dc, player) {
        let pattern = ""; // 用字符串存储棋型, 'O' =自己, 'X'=对手, '_'=空
        const opponent = (player === PLAYER) ? AI : PLAYER;

        // 1. 向“前”看 4 颗子
        for (let i = -4; i <= 4; i++) {
            // (row, col) 是中心点，我们跳过它，用 'O' 代替
            if (i === 0) {
                pattern += 'O';
                continue;
            }
            
            const r = row + i * dr;
            const c = col + i * dc;

            if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
                pattern += 'X'; // 边界=对手
            } else if (board[r][c] === player) {
                pattern += 'O'; // 自己
            } else if (board[r][c] === opponent) {
                pattern += 'X'; // 对手
            } else {
                pattern += '_'; // 空
            }
        }
        
        // 2. 匹配棋型给分
        // (注意：这里只检查了包含中心点 "O" 的棋型)

        if (pattern.includes("OOOOO")) return SCORE_PATTERNS.FIVE;
        
        // 活四: _OOOO_
        if (pattern.includes("_OOOO_")) return SCORE_PATTERNS.LIVE_FOUR;
        
        // 冲四 A: XOOOO_
        if (pattern.includes("XOOOO_")) return SCORE_PATTERNS.DEAD_FOUR;
        // 冲四 B: _OOOOX
        if (pattern.includes("_OOOOX")) return SCORE_PATTERNS.DEAD_FOUR;
        // 冲四 C: OO_OO (不太准确，但简单)
        if (pattern.includes("OO_OO")) return SCORE_PATTERNS.DEAD_FOUR;
         // 冲四 D: OOO_O
        if (pattern.includes("OOO_O")) return SCORE_PATTERNS.DEAD_FOUR;

        // 活三: _OOO_
        if (pattern.includes("_OOO_")) return SCORE_PATTERNS.LIVE_THREE;
        // 眠三 A: XOOO_
        if (pattern.includes("XOOO_")) return SCORE_PATTERNS.DEAD_THREE;
        // 眠三 B: _OOOX
        if (pattern.includes("_OOOX")) return SCORE_PATTERNS.DEAD_THREE;
        // 眠三 C: O_OO_
        if (pattern.includes("O_OO_")) return SCORE_PATTERNS.DEAD_THREE;

        // 活二: _OO_
        if (pattern.includes("_OO_")) return SCORE_PATTERNS.LIVE_TWO;
        // 眠二 A: XOO_
        if (pattern.includes("XOO_")) return SCORE_PATTERNS.DEAD_TWO;
        // 眠二 B: _OOX
        if (pattern.includes("_OOX")) return SCORE_PATTERNS.DEAD_TWO;
        
        return 0; // 没有有价值的棋型
    }
});