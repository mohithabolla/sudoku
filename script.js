/**
 * SUDOKU 3D - Core Engine and UI Logic
 * Vanilla JavaScript implementation of a 3D Sudoku game.
 */

class SudokuGame {
    constructor() {
        this.grid = Array(81).fill(0);
        this.solution = Array(81).fill(0);
        this.initialGrid = Array(81).fill(0);
        this.difficulty = 'easy';
        this.selectedCell = null;
        this.timer = 0;
        this.timerInterval = null;
        this.score = 0;
        this.isGameOver = false;

        // Difficulty empty cells count
        this.levels = {
            easy: 35,
            medium: 45,
            hard: 55
        };

        this.initDOM();
        this.addEventListeners();
        this.newGame();
    }

    initDOM() {
        this.gridContainer = document.getElementById('sudoku-grid-3d');
        this.timerDisplay = document.getElementById('timer');
        this.scoreDisplay = document.getElementById('score');
        this.newGameBtn = document.getElementById('new-game-btn');
        this.solveBtn = document.getElementById('solve-btn');
        this.hintBtn = document.getElementById('hint-btn');
        this.themeToggle = document.getElementById('theme-toggle');
        this.modal = document.getElementById('modal-overlay');
        
        // Sounds
        this.clickSound = document.getElementById('click-sound');
        this.successSound = document.getElementById('success-sound');
        this.errorSound = document.getElementById('error-sound');
    }

    addEventListeners() {
        // New Game
        this.newGameBtn.addEventListener('click', () => this.newGame());

        // Difficulty selection
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelector('.diff-btn.active').classList.remove('active');
                e.target.classList.add('active');
                this.difficulty = e.target.dataset.level;
                this.newGame();
            });
        });

        // Number pad
        document.querySelectorAll('.num-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleNumberInput(parseInt(btn.dataset.value)));
        });

        // Keyboard input
        document.addEventListener('keydown', (e) => {
            if (this.isGameOver) return;
            if (e.key >= '1' && e.key <= '9') {
                this.handleNumberInput(parseInt(e.key));
            } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
                this.handleNumberInput(0);
            } else if (e.key.startsWith('Arrow')) {
                this.handleArrowNavigation(e.key);
            }
        });

        // Solve & Hint
        this.solveBtn.addEventListener('click', () => this.solvePuzzle());
        this.hintBtn.addEventListener('click', () => this.giveHint());

        // Theme Toggle
        this.themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
            document.body.classList.toggle('dark-theme');
            this.playSound('click');
        });

        // 3D Parallax Effect
        document.addEventListener('mousemove', (e) => {
            const x = (window.innerWidth / 2 - e.pageX) / 30;
            const y = (window.innerHeight / 2 - e.pageY) / 30;
            this.gridContainer.style.transform = `rotateX(${15 + y}deg) rotateY(${-15 + x}deg)`;
        });

        // Modal Close
        document.getElementById('modal-btn').addEventListener('click', () => {
            this.modal.classList.add('hidden');
            this.newGame();
        });
    }

    newGame() {
        this.isGameOver = false;
        this.score = 0;
        this.timer = 0;
        this.scoreDisplay.textContent = '0';
        this.modal.classList.add('hidden');
        
        this.generatePuzzle();
        this.renderGrid();
        this.startTimer();
        this.playSound('click');
    }

    /** SUDOKU GENERATION LOGIC **/

    generatePuzzle() {
        // 1. Start with empty grid
        this.solution = Array(81).fill(0);
        
        // 2. Fill the diagonal 3x3 boxes (they are independent)
        for (let i = 0; i < 9; i += 3) {
            this.fillBox(i, i);
        }

        // 3. Solve the rest of the grid
        this.solveSudoku(this.solution);

        // 4. Copy to initial and remove numbers
        this.grid = [...this.solution];
        this.initialGrid = Array(81).fill(false); // Used to track which cells are fixed

        let attempts = this.levels[this.difficulty];
        while (attempts > 0) {
            let idx = Math.floor(Math.random() * 81);
            if (this.grid[idx] !== 0) {
                this.grid[idx] = 0;
                attempts--;
            }
        }

        // Mark fixed cells
        for (let i = 0; i < 81; i++) {
            if (this.grid[i] !== 0) {
                this.initialGrid[i] = true;
            }
        }
    }

    fillBox(row, col) {
        let num;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                do {
                    num = Math.floor(Math.random() * 9) + 1;
                } while (!this.isSafeInBox(row, col, num, this.solution));
                this.solution[(row + i) * 9 + (col + j)] = num;
            }
        }
    }

    isSafe(row, col, num, grid) {
        // Check row
        for (let x = 0; x < 9; x++) if (grid[row * 9 + x] === num) return false;
        // Check col
        for (let x = 0; x < 9; x++) if (grid[x * 9 + col] === num) return false;
        // Check box
        return this.isSafeInBox(row - row % 3, col - col % 3, num, grid);
    }

    isSafeInBox(rowStart, colStart, num, grid) {
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (grid[(rowStart + i) * 9 + (colStart + j)] === num) return false;
            }
        }
        return true;
    }

    solveSudoku(grid) {
        let row = -1;
        let col = -1;
        let isEmpty = true;
        for (let i = 0; i < 81; i++) {
            if (grid[i] === 0) {
                row = Math.floor(i / 9);
                col = i % 9;
                isEmpty = false;
                break;
            }
        }

        if (isEmpty) return true;

        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (let n of nums) {
            if (this.isSafe(row, col, n, grid)) {
                grid[row * 9 + col] = n;
                if (this.solveSudoku(grid)) return true;
                grid[row * 9 + col] = 0;
            }
        }
        return false;
    }

    /** UI RENDERING **/

    renderGrid() {
        this.gridContainer.innerHTML = '';
        for (let i = 0; i < 81; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = i;
            
            if (this.grid[i] !== 0) {
                cell.textContent = this.grid[i];
                if (this.initialGrid[i]) cell.classList.add('fixed');
                else cell.classList.add('input');
            }

            cell.addEventListener('click', () => this.selectCell(i));
            this.gridContainer.appendChild(cell);
        }
        this.highlightConflicts();
    }

    selectCell(index) {
        if (this.isGameOver) return;
        
        // Remove previous selection
        const prevSelected = document.querySelector('.cell.selected');
        if (prevSelected) prevSelected.classList.remove('selected');
        
        this.selectedCell = index;
        const cell = this.gridContainer.children[index];
        cell.classList.add('selected');

        this.highlightRelated(index);
        this.playSound('click');
    }

    highlightRelated(index) {
        const row = Math.floor(index / 9);
        const col = index % 9;
        const boxRow = row - row % 3;
        const boxCol = col - col % 3;
        const num = this.grid[index];

        document.querySelectorAll('.cell').forEach((cell, idx) => {
            cell.classList.remove('highlighted', 'same-number');
            
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            
            // Highlight same row, column, or box
            if (r === row || c === col || (r >= boxRow && r < boxRow + 3 && c >= boxCol && c < boxCol + 3)) {
                cell.classList.add('highlighted');
            }

            // Highlight same numbers
            if (num !== 0 && this.grid[idx] === num && idx !== index) {
                cell.classList.add('same-number');
            }
        });
    }

    handleNumberInput(num) {
        if (this.selectedCell === null || this.initialGrid[this.selectedCell] || this.isGameOver) return;

        const cell = this.gridContainer.children[this.selectedCell];
        this.grid[this.selectedCell] = num;
        
        if (num === 0) {
            cell.textContent = '';
            cell.classList.remove('input', 'conflict', 'hint');
        } else {
            cell.textContent = num;
            cell.classList.add('input');
            cell.classList.remove('hint');
        }

        this.highlightConflicts();
        this.highlightRelated(this.selectedCell);
        this.checkWin();
    }

    handleArrowNavigation(key) {
        if (this.selectedCell === null) {
            this.selectCell(0);
            return;
        }

        let row = Math.floor(this.selectedCell / 9);
        let col = this.selectedCell % 9;

        if (key === 'ArrowUp') row = (row - 1 + 9) % 9;
        if (key === 'ArrowDown') row = (row + 1) % 9;
        if (key === 'ArrowLeft') col = (col - 1 + 9) % 9;
        if (key === 'ArrowRight') col = (col + 1) % 9;

        this.selectCell(row * 9 + col);
    }

    highlightConflicts() {
        document.querySelectorAll('.cell').forEach(cell => cell.classList.remove('conflict'));
        
        for (let i = 0; i < 81; i++) {
            if (this.grid[i] === 0) continue;
            
            const num = this.grid[i];
            const row = Math.floor(i / 9);
            const col = i % 9;
            
            // Temporarily clear to check safety
            this.grid[i] = 0;
            if (!this.isSafe(row, col, num, this.grid)) {
                this.gridContainer.children[i].classList.add('conflict');
                if (!this.initialGrid[i]) this.playSound('error');
            }
            this.grid[i] = num;
        }
    }

    /** GAME FEATURES **/

    giveHint() {
        if (this.selectedCell === null || this.initialGrid[this.selectedCell] || this.isGameOver) return;
        
        const correctVal = this.solution[this.selectedCell];
        this.handleNumberInput(correctVal);
        this.gridContainer.children[this.selectedCell].classList.add('hint');
        this.score = Math.max(0, this.score - 50);
        this.updateScore();
    }

    solvePuzzle() {
        if (this.isGameOver) return;
        this.grid = [...this.solution];
        this.renderGrid();
        this.isGameOver = true;
        this.stopTimer();
        this.score = 0;
        this.updateScore();
    }

    checkWin() {
        const isFull = this.grid.every(n => n !== 0);
        const hasConflicts = document.querySelectorAll('.cell.conflict').length > 0;

        if (isFull && !hasConflicts) {
            this.handleWin();
        }
    }

    handleWin() {
        this.isGameOver = true;
        this.stopTimer();
        this.playSound('success');
        
        // Calculate final score based on time and difficulty
        const timeBonus = Math.max(0, 1000 - this.timer);
        const diffMultiplier = this.difficulty === 'easy' ? 1 : (this.difficulty === 'medium' ? 2 : 3);
        this.score += timeBonus * diffMultiplier;
        
        document.getElementById('final-time').textContent = this.formatTime(this.timer);
        document.getElementById('final-score').textContent = this.score;
        this.modal.classList.remove('hidden');
    }

    /** HELPERS **/

    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.timerDisplay.textContent = this.formatTime(this.timer);
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
    }

    formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    updateScore() {
        this.scoreDisplay.textContent = this.score;
    }

    playSound(type) {
        if (type === 'click') {
            this.clickSound.currentTime = 0;
            this.clickSound.play().catch(() => {});
        } else if (type === 'success') {
            this.successSound.play().catch(() => {});
        } else if (type === 'error') {
            this.errorSound.currentTime = 0;
            this.errorSound.play().catch(() => {});
        }
    }
}

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.game = new SudokuGame();
});
