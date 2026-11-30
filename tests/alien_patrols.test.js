const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const script = name => readFileSync(join(__dirname, '../js', name), 'utf8');

function setupMotion(reducedMotion = false) {
	let timer = null;
	const { AlienPatrols, AlienTurn } = runInNewContext(
		`${script('alien_patrols.js')}\n({ AlienPatrols, AlienTurn })`,
		{
			performance: { now: () => 0 },
			setTimeout: callback => { timer = callback; },
			clearTimeout: () => { timer = null; }
		}
	);
	const turn = new AlienTurn({ matches: reducedMotion });
	return {
		AlienPatrols, turn,
		midpoint: AlienTurn.duration / 2,
		finish: () => timer?.(),
		pending: () => Boolean(timer)
	};
}

test('la patrulla se desliza entre casillas y señala a BIT en un carril despejado', async () => {
	const { AlienPatrols, turn, midpoint, finish } = setupMotion();
	const patrols = AlienPatrols.create([{ kind: 'orb', path: [[0, 0], [1, 0]] }]);
	const [alien] = patrols;
	const bot = { x: 3, y: 0 };
	const grid = [[0, 0, 0, 0]];
	const step = AlienPatrols.advance(patrols, bot, grid, turn);
	const progress = turn.progress(midpoint);
	const pose = AlienPatrols.pose(alien, bot, grid, progress);

	assert.equal(pose.x, 0.5);
	assert.equal(pose.alert, true);
	assert.equal(pose.lookX, 1);
	grid[0][2] = 1;
	assert.equal(AlienPatrols.pose(alien, bot, grid, progress).alert, false);
	finish();
	await step;
	assert.equal(AlienPatrols.pose(alien, bot, grid, turn.progress(midpoint)).x, 1);
});

test('detener la animación de una intercepción resuelve el turno pendiente', async () => {
	const { AlienPatrols, turn, midpoint, pending } = setupMotion();
	const patrols = AlienPatrols.create([{ kind: 'orb', path: [[0, 0], [1, 0]] }]);
	const bot = { x: 1, y: 0 };
	const grid = [[0, 0]];
	const step = AlienPatrols.advance(patrols, bot, grid, turn);
	assert.ok(pending());
	const pose = AlienPatrols.pose(patrols[0], bot, grid, turn.progress(midpoint));
	assert.equal(pose.alert, true);
	assert.equal(pose.lookX, 1);
	turn.finish();
	await step;
	assert.equal(pending(), false);
});

test('la reducción de movimiento conserva las colisiones sin interpolar', async () => {
	const { AlienPatrols, turn, midpoint, pending } = setupMotion(true);
	const patrols = AlienPatrols.create([{ kind: 'orb', path: [[0, 0], [1, 0]] }]);
	const bot = { x: 1, y: 0 };
	await assert.rejects(AlienPatrols.advance(patrols, bot, [[0, 0]], turn), /Un alien interceptó/);
	assert.equal(pending(), false);
	assert.equal(turn.progress(midpoint), 1);
	assert.equal(patrols[0].x, 1);
});

function setupEngine(engineFile, engineName, path) {
	const { Engine, AlienPatrols } = runInNewContext(
		`${script('alien_patrols.js')}\n${script(engineFile)}\n({ Engine: ${engineName}, AlienPatrols })`,
		{ window: {}, setTimeout: resolve => resolve() }
	);
	const engine = Object.create(Engine.prototype);
	engine.bot = { x: 1, y: 1, dir: 1, renderAngle: 0, memory: 0 };
	engine.grid = Array.from({ length: 5 }, () => Array(6).fill(0));
	engine.alienPatrols = AlienPatrols.create([{ kind: 'orb', path }]);
	engine.alienModels = [];
	engine.laserMeshes = [];
	engine.alienStepRevision = 0;
	engine.startAnimation = async () => {};
	engine.tickPhysics = async () => {};
	engine.updateBot3DPosition = () => {};
	return engine;
}

for (const [engineFile, engineName] of [['engine.js', 'GameEngine'], ['engine3d.js', 'GameEngine3D']]) {
	test(`${engineName} neutraliza al alien frontal y deja libre la casilla`, async () => {
		const engine = setupEngine(engineFile, engineName, [[2, 1], [2, 2]]);
		const [alien] = engine.alienPatrols;
		const group = { visible: true };
		engine.alienModels.push({ alien, group });

		await engine.step('neutralizar_alien');
		assert.equal(engine.bot.x, 1);
		assert.equal(alien.defeated, true);
		assert.equal(engine.checkAheadType('enemigo'), false);
		if (engineName === 'GameEngine3D') assert.equal(group.visible, false);
		await engine.step('avanzar');
		assert.equal(engine.bot.x, 2);
		assert.equal(alien.index, 0);
	});

	test(`${engineName} deja avanzar a la patrulla si el pulso no alcanza al alien`, async () => {
		const engine = setupEngine(engineFile, engineName, [[3, 1], [2, 1]]);
		await engine.step('neutralizar_alien');
		assert.equal(engine.alienPatrols[0].defeated, false);
		assert.equal(engine.checkAheadType('enemigo'), true);
	});

	test(`${engineName} detecta al alien y bloquea cruzar su casilla`, async () => {
		const engine = setupEngine(engineFile, engineName, [[2, 1], [2, 2]]);
		assert.equal(engine.checkAheadType('enemigo'), true);
		assert.equal(engine.checkAheadType('vacio'), false);
		await assert.rejects(engine.step('avanzar'), /Un alien interceptó/);
		assert.equal(engine.bot.x, 1);
		assert.equal(engine.alienPatrols[0].index, 0);

		await engine.step('esperar');
		assert.equal(engine.checkAheadType('vacio'), true);
		await engine.step('girar_izq');
		assert.equal(engine.alienPatrols[0].index, 0);
	});

	test(`${engineName} detecta contacto cuando la patrulla alcanza a BIT`, async () => {
		const engine = setupEngine(engineFile, engineName, [[1, 2], [1, 1]]);
		await assert.rejects(engine.step('esperar'), /Un alien interceptó/);
		assert.equal(engine.alienPatrols[0].index, 1);
	});

	test(`${engineName} bloquea saltos y empujes hacia un alien`, async () => {
		const engine = setupEngine(engineFile, engineName, [[3, 1], [3, 2]]);
		await assert.rejects(engine.step('saltar'), /Un alien interceptó/);
		assert.equal(engine.bot.x, 1);
		engine.grid[1][2] = 8;
		await assert.rejects(engine.step('empujar'), /Espacio bloqueado/);
		assert.equal(engine.grid[1][2], 8);
		assert.equal(engine.grid[1][3], 0);
	});

	test(`${engineName} conserva la posición de la patrulla al detener una orden pendiente`, async () => {
		const engine = setupEngine(engineFile, engineName, [[2, 1], [2, 2]]);
		let finish;
		engine.performWait = () => new Promise(resolve => { finish = resolve; });
		const step = engine.step('esperar');
		engine.cancelAnimation();
		finish();
		await step;
		assert.equal(engine.alienPatrols[0].index, 0);
	});
}
