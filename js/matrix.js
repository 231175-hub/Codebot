class MatrixMission {
	constructor(definition, panel = null) {
		this.definition = definition;
		this.panel = panel;
		this.values = definition.initial.map(row => row.slice());
		this.totalCells = this.values.reduce((total, row) => total + row.length, 0);
		const aliens = definition.aliens ?? (definition.alien ? [definition.alien] : []);
		this.enemies = new Map(aliens.map(alien => {
			const [row, column] = this.coordinates(this.values, alien.row, alien.column, 'la matriz de trabajo');
			return [`${row},${column}`, { kind: alien.kind }];
		}));
		this.activeEnemies = new Map(this.enemies);
		this.finishStep = null;
		if (panel) this.buildPanel();
	}

	get enemyActive() {
		return this.activeEnemies.size > 0;
	}

	reset() {
		this.cancelAnimation();
		this.values = this.definition.initial.map(row => row.slice());
		this.activeEnemies = new Map(this.enemies);
		if (this.panel) this.updatePanel([], []);
	}

	index(value, length, axis, board) {
		if (!Number.isInteger(value) || value < 1 || value > length) {
			throw new Error(`En ${board}, la ${axis} debe estar entre 1 y ${length}.`);
		}
		return value - 1;
	}

	coordinates(matrix, row, column, board) {
		const rowIndex = this.index(row, matrix.length, 'fila', board);
		const columnIndex = this.index(column, matrix[rowIndex].length, 'columna', board);
		return [rowIndex, columnIndex];
	}

	enemyAt(row, column) {
		return this.activeEnemies.get(`${row},${column}`);
	}

	async step(action, [first, second, third, fourth] = []) {
		const { source } = this.definition;
		const work = 'la matriz de trabajo';
		if (action === 'matriz_neutralizar') {
			const cell = this.coordinates(this.values, first, second, work);
			if (!this.activeEnemies.delete(cell.join(','))) {
				throw new Error(`No hay un alien activo en la fila ${first}, columna ${second}.`);
			}
			await this.showStep([cell], []);
			return;
		}

		let cells;
		let selectedSources = [];
		let value;
		let rowValues;

		switch (action) {
			case 'matriz_escribir':
				cells = [this.coordinates(this.values, first, second, work)];
				value = third;
				break;
			case 'matriz_copiar': {
				if (!source) throw new Error('Este nivel no tiene una matriz fuente.');
				const [sourceRow, sourceColumn] = this.coordinates(source, first, second, 'la matriz fuente');
				selectedSources = [[sourceRow, sourceColumn]];
				cells = [this.coordinates(this.values, third, fourth, work)];
				value = source[sourceRow][sourceColumn];
				break;
			}
			case 'matriz_copiar_fila_columna': {
				if (!source) throw new Error('Este nivel no tiene una matriz fuente.');
				const sourceRow = this.index(first, source.length, 'fila', 'la matriz fuente');
				const targetColumn = this.index(second, this.values[0].length, 'columna', work);
				rowValues = source[sourceRow];
				if (rowValues.length !== this.values.length) {
					throw new Error('La fila de origen y la columna de destino deben tener la misma longitud.');
				}
				cells = this.values.map((_, row) => [row, targetColumn]);
				selectedSources = rowValues.map((_, column) => [sourceRow, column]);
				break;
			}
			case 'matriz_llenar_fila': {
				const row = this.index(first, this.values.length, 'fila', work);
				cells = this.values[row].map((_, column) => [row, column]);
				value = second;
				break;
			}
			case 'matriz_llenar_columna': {
				const column = this.index(first, this.values[0].length, 'columna', work);
				cells = this.values.map((_, row) => [row, column]);
				value = second;
				break;
			}
			default:
				throw new Error('Esta instrucción no modifica una matriz.');
		}

		const values = rowValues ?? cells.map(() => value);
		if (values.some(entry => !Number.isInteger(entry))) throw new Error('La celda necesita un número entero.');
		const blockedCell = cells.find(([row, column]) => this.enemyAt(row, column));
		if (blockedCell) {
			const [row, column] = blockedCell;
			throw new Error(`Un alien bloquea la fila ${row + 1}, columna ${column + 1}. Usa «Neutralizar en celda» antes de modificarla.`);
		}
		for (const [index, [row, column]] of cells.entries()) this.values[row][column] = values[index];
		await this.showStep(cells, selectedSources);
	}

	async showStep(cells, selectedSources) {
		if (!this.panel) return;
		this.cancelAnimation();
		this.updatePanel(cells, selectedSources);
		await new Promise(resolve => {
			const timer = setTimeout(() => this.cancelAnimation(), 260);
			this.finishStep = () => {
				clearTimeout(timer);
				this.finishStep = null;
				resolve();
			};
		});
	}

	cancelAnimation() {
		this.finishStep?.();
	}

	matchingCells() {
		return this.values.reduce((total, row, index) => total + row.filter(
			(value, column) => value === this.definition.target[index][column]
		).length, 0);
	}

	isSolved() {
		return !this.enemyActive && this.matchingCells() === this.totalCells;
	}

	buildPanel() {
		const document = this.panel.ownerDocument;
		const boards = document.createElement('div');
		boards.className = 'matrix-boards';
		if (this.definition.source) {
			this.sourceCells = this.addBoard(boards, this.definition.source, 'Matriz fuente', 'source');
		}
		this.workCells = this.addBoard(boards, this.values, 'Matriz de trabajo', 'work');
		this.addBoard(boards, this.definition.target, 'Matriz objetivo', 'target');
		for (const enemy of this.enemies.values()) {
			const icon = document.createElement('canvas');
			icon.className = 'matrix-enemy-icon';
			icon.width = 64;
			icon.height = 64;
			icon.setAttribute('aria-hidden', 'true');
			const ctx = icon.getContext('2d');
			if (ctx) AlienArt.draw(ctx, enemy.kind, 32, 32, 60);
			enemy.icon = icon;
			enemy.valueLabel = document.createElement('span');
			enemy.valueLabel.className = 'matrix-enemy-value';
		}
		this.progress = document.createElement('p');
		this.progress.className = 'matrix-progress';
		this.progress.setAttribute('role', 'status');
		this.panel.replaceChildren(boards, this.progress);
		if (this.definition.strategies?.length) {
			const strategies = document.createElement('ul');
			strategies.className = 'matrix-strategies';
			strategies.setAttribute('aria-label', 'Estrategias de solución');
			for (const [index, description] of this.definition.strategies.entries()) {
				const option = document.createElement('li');
				const badge = document.createElement('strong');
				badge.textContent = index === 0 ? 'Opción A' : 'Opción B';
				option.append(badge, ' ', description);
				strategies.append(option);
			}
			this.panel.prepend(strategies);
		}
		this.updatePanel([], []);
	}

	addBoard(boards, values, label, role) {
		const document = this.panel.ownerDocument;
		const table = document.createElement('table');
		table.className = `matrix-board matrix-board--${role}`;
		const caption = table.createCaption();
		caption.textContent = label;
		const dims = document.createElement('span');
		dims.className = 'matrix-dimensions';
		dims.textContent = `${values.length} × ${values[0].length}`;
		caption.append(' ', dims);

		const header = table.createTHead().insertRow();
		const corner = document.createElement('td');
		corner.className = 'matrix-axis';
		corner.textContent = 'F/C';
		corner.setAttribute('aria-label', 'Fila y columna');
		header.append(corner);
		for (let column = 0; column < values[0].length; column++) {
			const cell = document.createElement('th');
			cell.className = 'matrix-axis';
			cell.scope = 'col';
			cell.textContent = column + 1;
			cell.setAttribute('aria-label', `Columna ${column + 1}`);
			header.append(cell);
		}

		const body = table.createTBody();
		const cells = values.map((row, index) => {
			const line = body.insertRow();
			const coordinate = document.createElement('th');
			coordinate.className = 'matrix-axis';
			coordinate.scope = 'row';
			coordinate.textContent = index + 1;
			coordinate.setAttribute('aria-label', `Fila ${index + 1}`);
			line.append(coordinate);
			return row.map(value => {
				const cell = line.insertCell();
				cell.className = 'matrix-cell';
				cell.textContent = value;
				return cell;
			});
		});
		const card = document.createElement('div');
		card.className = 'matrix-board-card';
		card.append(table);
		boards.append(card);
		return cells;
	}

	updatePanel(changes, selectedSources) {
		for (let row = 0; row < this.values.length; row++) {
			for (let column = 0; column < this.values[row].length; column++) {
				const cell = this.workCells[row][column];
				const value = this.values[row][column];
				const enemy = this.enemyAt(row, column);
				cell.classList.toggle('is-guarded', Boolean(enemy));
				if (enemy) {
					enemy.valueLabel.textContent = value;
					if (enemy.icon.parentNode !== cell) cell.replaceChildren(enemy.icon, enemy.valueLabel);
					cell.setAttribute('aria-label', `Valor ${value}. Alien en la fila ${row + 1}, columna ${column + 1}.`);
				} else {
					cell.textContent = value;
					cell.removeAttribute('aria-label');
				}
				cell.classList.toggle('is-changed', changes.some(([r, c]) => row === r && column === c));
			}
		}
		for (const cell of this.lastSourceCells || []) cell.classList.remove('is-changed');
		this.lastSourceCells = selectedSources.map(([row, column]) => this.sourceCells[row][column]);
		for (const cell of this.lastSourceCells) cell.classList.add('is-changed');
		const matches = this.matchingCells();
		const status = this.enemies.size ? ` · Aliens activos ${this.activeEnemies.size} / ${this.enemies.size}` : '';
		this.progress.textContent = `${matches} de ${this.totalCells} celdas coinciden con el objetivo${status}`;
		this.progress.classList.toggle('is-solved', !this.enemyActive && matches === this.totalCells);
	}
}

if (typeof module !== 'undefined' && module.exports) module.exports = MatrixMission;
