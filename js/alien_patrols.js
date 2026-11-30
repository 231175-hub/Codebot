const AlienPatrols = {
	create(definitions) {
		return definitions.map(({ kind, path }) => ({
			kind,
			path,
			defeated: false,
			index: 0,
			x: path[0][0],
			y: path[0][1]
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

	advance(patrols, bot, grid) {
		for (const alien of patrols) {
			if (alien.defeated) continue;
			const nextIndex = (alien.index + 1) % alien.path.length;
			const [x, y] = alien.path[nextIndex];
			if (![0, 7, 9, 10].includes(grid[y]?.[x])) continue;
			alien.index = nextIndex;
			alien.x = x;
			alien.y = y;
		}
		this.assertFree(patrols, bot.x, bot.y);
	}
};
