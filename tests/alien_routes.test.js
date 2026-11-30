const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const readScript = name => readFileSync(join(__dirname, '..', 'js', name), 'utf8');
const { GameEngine, GameEngine3D, AlienPatrols, LEVELS } = runInNewContext(
	['levels.js', 'alien_patrols.js', 'engine.js', 'engine3d.js'].map(readScript).join('\n') +
		'\n({ GameEngine, GameEngine3D, AlienPatrols, LEVELS })',
	{
		window: {},
		document: { getElementById: () => ({ width: 800, height: 500, getContext: () => ({}) }) },
		requestAnimationFrame() {},
		setTimeout: callback => callback(),
		performance
	}
);
const actions = {
	F: 'avanzar', L: 'girar_izq', R: 'girar_der', C: 'despejar', W: 'esperar', P: 'empujar', E: 'encender',
	J: 'saltar', N: 'neutralizar_alien', K: 'recoger', M: 'sumar_memoria'
};
const missions = [
	['1.1', 'F2 N F3 E', 'R F4 L F5 L F4 E'],
	['1.2', 'F4 L F4 E', 'F2 L F2 R F2 L F2 E'],
	['1.3', 'F3 R F4 L F2 E', 'F3 R F2 R F2 L F2 L F4 E', true],
	['1.4', 'F3 E F2 R F4 E', 'F3 E R F2 L F2 R F2 E'],
	['7.1', 'F5 R F2', 'R F6 L F11 L F4 L F6'],
	['7.2', 'F C W F4', 'R F5 L F11 L F5 L F6'],
	['7.3', 'C L F R F4 R F L F', 'R F4 L F11 L F3 L F6 R F'],
	['7.4', 'F P F5 R F', 'R F5 L F12 L F4 L F6'],
	['7.5', 'F R F2 L C L F R R F L F2 R F R F2 L F L F3 W F L F',
		'F8 R F2 L F R F L C L F R R F L F2 R F R F2 L F L F2 L F2 L F3 R F L F3 L F']
];

const guardRoutes = {
	'2.1': 'N F7 E',
	'2.2': 'N F J F R F J F E',
	'2.3': 'N F J F J F E',
	'2.4': 'N E F4 E R F4 E R F4 E',
	'3.1': 'N F J F J F E',
	'3.2': 'N F W F5 E',
	'3.3': 'N F5 R F5 R F5 R F3 R F3 R F E',
	'3.4': 'N F J W F2 J E',
	'4.1': 'F3 K F R N F3 E',
	'4.2': 'F M F M F M N F3 E',
	'4.3': 'N F2 M F3 R F2 M F3 R E',
	'4.4': 'N F2 M F3 R F2 M F3 R F2 M F3 R F2 M R2 F2 L F2 L F2 R F E',
	'5.1': 'N F2 E F2 E F2 E',
	'5.2': 'N F2 E R2 F2 R F2 E R2 F2 R F2 E R2 F2 R F2 E',
	'5.3': 'F J F M F2 R N F4 E',
	'5.4': 'F J E F3 R N F5 R F3 J E'
};

const alternateRoutes = {
	'2.1': 'N F R F L F N F4 L F R F E',
	'2.2': 'N R N F L J R J L F2 R F E',
	'2.3': 'N F R F L F N F J2 L F E',
	'2.4': 'R E F L N F4 L F R2 E F4 R E F4 E',
	'3.1': 'N F L F R F N F J2 R F E',
	'3.2': 'L W N F R F6 R F E',
	'3.3': 'N F3 R N F3 E',
	'3.4': 'L W N F R J F J2 R F E',
	'4.1': 'F3 K F2 R F N2 F R F L F E',
	'4.2': 'F M F M F M R N F L F2 L F R F E',
	'4.3': 'N F2 M F R F2 L N F2 M R F3 E',
	'4.4': 'N F2 M F3 R F2 M F3 R F2 M F3 R F2 M R2 F L F3 L F E',
	'5.1': 'R N2 F L F2 L F E R F2 E F2 E',
	'5.2': 'N F2 E R2 F4 E R2 F L N F2 R F E R2 F L F2 N2 F2 L F E',
	'5.3': 'R N2 F L F2 N2 F L F R F M F2 R N F4 E',
	'5.4': 'F J E F2 R F3 N2 F2 R F2 J E'
};

function make2DEngine(level) {
	const engine = new GameEngine('canvas');
	engine.loadLevel(level);
	return engine;
}

function make3DEngine(level) {
	const engine = Object.create(GameEngine3D.prototype);
	const cores = level.grid.flatMap((row, y) => row.flatMap((tile, x) => tile === 2 ? [{
		x, y, active: false,
		crystalMesh: { material: { color: { setHex() {} } } },
		light: {},
		group: { position: { x, z: y } }
	}] : []));
	Object.assign(engine, {
		level,
		grid: level.grid.map(row => [...row]),
		cores,
		batteries: level.grid.flatMap((row, y) => row.flatMap((tile, x) => tile === 4 ? [{
			x, y, value: 1, collected: false, group: {}
		}] : [])),
		bot: { ...level.start, renderAngle: 0, memory: 0 },
		bot3D: { setMood() {} },
		alienPatrols: AlienPatrols.create(level.aliens || []),
		alienModels: [],
		alienStepRevision: 0,
		laserState: true,
		laserMeshes: [],
		gateMeshes: [],
		infotronsCollected: 0,
		infotronsRequired: level.infotronsRequired || 0,
		exitUnlocked: !level.infotronsRequired,
		spawnCoreParticles3D() {},
		refreshSupaplexMeshes() {}
	});
	return engine;
}

async function runProgram(engine, program) {
	engine.startAnimation = animation => {
		Object.assign(engine.bot, { renderX: animation.toX, renderY: animation.toY, renderAngle: animation.toAngle });
		return Promise.resolve();
	};
	const visited = new Set();
	let turns = 0;
	let blocks = 0;
	const canRepeat = engine.level.availableBlocks.includes('repetir');
	for (const command of program.split(' ')) {
		const action = actions[command[0]];
		const blockType = { C: 'despejar_frente', P: 'empujar_frente', K: 'recoger_memoria' }[command[0]] || action;
		assert.ok(engine.level.availableBlocks.includes(blockType), `Bloque no disponible: ${blockType}`);
		const count = Number(command.slice(1)) || 1;
		blocks += canRepeat ? Math.min(count, 2) : count;
		for (let step = 0; step < count; step++) {
			const location = `${engine.bot.x},${engine.bot.y}`;
			try {
				await engine.step(action);
			} catch (error) {
				throw new Error(`Paso ${turns + 1} (${action} desde ${location}): ${error.message}`);
			}
			visited.add(`${engine.bot.x},${engine.bot.y}`);
			turns++;
		}
	}
	return { turns, blocks, visited };
}

async function solveMission(engine, program) {
	const result = await runProgram(engine, program);
	assert.equal(engine.infotronsCollected, engine.level.infotronsRequired || 0);
	assert.equal(engine.isAtGoal(), true);
	assert.equal(engine.areAllCoresActive(), true);
	return result;
}

function assertDistinctRoutes(level, first, second) {
	assert.equal(level.routeMarkers.length, 2);
	const [a, b] = level.routeMarkers.map(([x, y]) => `${x},${y}`);
	assert.ok(first.visited.has(a) && !second.visited.has(a), `Baliza A: ${a}`);
	assert.ok(second.visited.has(b) && !first.visited.has(b), `Baliza B: ${b}`);
}

test('los 29 niveles tienen grupos de aliens y el bloque adecuado para neutralizarlos', () => {
	assert.equal(LEVELS.length, 29);
	for (const level of LEVELS) {
		assert.ok(level.availableBlocks.includes(level.matrix ? 'matriz_neutralizar' : 'neutralizar_alien'), level.id);
		const aliens = level.matrix?.aliens || level.aliens;
		assert.equal(aliens.length, level.matrix ? 3 : level.id.startsWith('7.') ? 5 : 4, level.id);
		assert.equal(new Set(aliens.map(alien => alien.kind)).size, 3, level.id);
		if (level.matrix) {
			assert.equal(new Set(aliens.map(({ row, column }) => `${row},${column}`)).size, aliens.length, level.id);
			continue;
		}
		assert.ok(level.routeMarkers?.length === 2, level.id);
		for (const [x, y] of level.routeMarkers) {
			assert.ok([0, 7, 9].includes(level.grid[y][x]), `${level.id} · baliza en ${x},${y}`);
			assert.ok(x !== level.start.x || y !== level.start.y, level.id);
		}
		assert.ok(aliens.some(alien => alien.path.length > 1), level.id);
		const occupied = new Set();
		for (const { path } of aliens) {
			for (const [index, [x, y]] of path.entries()) {
				const cell = `${x},${y}`;
				assert.ok([0, 7, 9, 10].includes(level.grid[y][x]), `${level.id} · ${cell}`);
				assert.ok(!occupied.has(cell), `${level.id} · ${cell}`);
				assert.ok(level.start.x !== x || level.start.y !== y, level.id);
				const [nextX, nextY] = path[(index + 1) % path.length];
				assert.ok(Math.abs(x - nextX) + Math.abs(y - nextY) <= 1, level.id);
				occupied.add(cell);
			}
		}
	}
});

for (const [renderer, makeEngine] of [['2D', make2DEngine], ['3D', make3DEngine]]) {
	test(`la primera misión exige los infotrones y el núcleo en el motor ${renderer}`, async () => {
		const level = LEVELS[0];
		const engine = makeEngine(level);
		await runProgram(engine, 'F2');
		await assert.rejects(engine.step('avanzar'), /Un alien interceptó/);
		await runProgram(engine, 'N F3');
		assert.equal(engine.alienPatrols.filter(alien => alien.defeated).length, 1);
		assert.equal(engine.infotronsCollected, level.infotronsRequired);
		assert.equal(engine.isAtGoal(), false);
		assert.equal(engine.areAllCoresActive(), false);

		await engine.step('encender');
		assert.equal(engine.isAtGoal(), true);
		await engine.step('girar_der');
		await engine.step('avanzar');
		assert.equal(engine.isAtGoal(), false);

		const withoutCrystals = makeEngine(level);
		Object.assign(withoutCrystals.bot, level.exit);
		await withoutCrystals.step('encender');
		assert.equal(withoutCrystals.isAtGoal(), false);
	});

	for (const [id, shortcut, detour, detourEarnsThreeStars = false] of missions) {
		test(`la misión ${id} se resuelve por dos rutas distintas en el motor ${renderer}`, async () => {
			const level = LEVELS.find(entry => entry.id === id);
			const short = await solveMission(makeEngine(level), shortcut);
			const long = await solveMission(makeEngine(level), detour);
			assert.ok(long.turns > short.turns);
			assert.ok(long.blocks > short.blocks);
			assert.ok(short.blocks <= level.maxBlocksFor3Stars);
			assert.equal(long.blocks <= level.maxBlocksFor3Stars, detourEarnsThreeStars);
			assertDistinctRoutes(level, short, long);
		});
	}

	for (const [id, route] of Object.entries(guardRoutes)) {
		test(`la misión ${id} tiene dos rutas señalizadas en el motor ${renderer}`, async () => {
			const level = LEVELS.find(level => level.id === id);
			const engine = makeEngine(level);
			const first = await solveMission(engine, route);
			assert.ok(engine.alienPatrols[0].defeated);
			const second = await solveMission(makeEngine(level), alternateRoutes[id]);
			assertDistinctRoutes(level, first, second);
		});
	}
}
