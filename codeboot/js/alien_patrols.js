const AlienPatrols = {
	create(definitions) {
		return definitions.map(({ kind, path }) => ({
			kind,
			path,
			defeated: false,
			index: 0,
			x: path[0][0],
			y: path[0][1],
			fromX: path[0][0],
			fromY: path[0][1]
		}));
	},

	at(patrols, x, y) {
		return patrols.find(alien => !alien.defeated && alien.x === x && alien.y === y);
	},

	neutralize(patrols, x, y) {
		const alien = this.at(patrols, x, y);
		if (alien) alien.defeated = true;
		return alien;
	},

	assertFree(patrols, x, y) {
		if (this.at(patrols, x, y)) {
			throw new Error('Un alien interceptó a BIT. Usa «Neutralizar alien» desde la casilla de enfrente o busca un desvío.');
		}
	},

	async advance(patrols, bot, grid, turn) {
		let moved = false;
		for (const alien of patrols) {
			if (alien.defeated) continue;
			alien.fromX = alien.x;
			alien.fromY = alien.y;
			const nextIndex = (alien.index + 1) % alien.path.length;
			const [x, y] = alien.path[nextIndex];
			if (![0, 7, 9, 10].includes(grid[y]?.[x])) continue;
			moved ||= alien.x !== x || alien.y !== y;
			alien.index = nextIndex;
			alien.x = x;
			alien.y = y;
		}
		if (moved && turn && !(await turn.play())) return;
		this.assertFree(patrols, bot.x, bot.y);
	},

	watch(alien, bot, grid) {
		const dx = bot.x - alien.x;
		const dy = bot.y - alien.y;
		const distance = Math.abs(dx) + Math.abs(dy);
		if ((dx !== 0 && dy !== 0) || distance === 0 || distance > 3) return null;

		const x = Math.sign(dx);
		const y = Math.sign(dy);
		for (let offset = 1; offset < distance; offset++) {
			const tile = grid[alien.y + y * offset]?.[alien.x + x * offset];
			if (tile === undefined || [1, 5, 8].includes(tile)) return null;
		}
		return { x, y };
	},

	pose(alien, bot, grid, progress) {
		const moveX = alien.x - alien.fromX;
		const moveY = alien.y - alien.fromY;
		const moving = progress < 1 && (moveX !== 0 || moveY !== 0);
		const watching = this.watch(alien, bot, grid);
		const intercepting = moving && alien.x === bot.x && alien.y === bot.y;
		const alert = Boolean(watching || intercepting);
		const lift = moving ? Math.sin(progress * Math.PI) : 0;
		return {
			x: alien.fromX + moveX * progress,
			y: alien.fromY + moveY * progress,
			lookX: watching?.x ?? (moving ? Math.sign(moveX) : 0),
			lookY: watching?.y ?? (moving ? Math.sign(moveY) : 0),
			alert,
			lift,
			lean: alert ? 1 : lift
		};
	}
};

class AlienTurn {
	static duration = 150;

	constructor(reducedMotion) {
		this.reducedMotion = reducedMotion;
		this.animation = null;
	}

	play() {
		if (this.reducedMotion.matches) return Promise.resolve(true);
		return new Promise(resolve => {
			const start = performance.now();
			const timer = setTimeout(() => this.finish(true), AlienTurn.duration);
			this.animation = { start, timer, resolve };
		});
	}

	progress(time) {
		if (!this.animation || this.reducedMotion.matches) return 1;
		const elapsed = Math.max(0, Math.min(1, (time - this.animation.start) / AlienTurn.duration));
		return elapsed * elapsed * (3 - 2 * elapsed);
	}

	finish(completed = false) {
		if (!this.animation) return;
		const { timer, resolve } = this.animation;
		this.animation = null;
		clearTimeout(timer);
		resolve(completed);
	}
}
