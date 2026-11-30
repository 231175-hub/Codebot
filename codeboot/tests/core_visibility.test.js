const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const readScript = name => readFileSync(join(__dirname, '..', 'js', name), 'utf8');
const { GameEngine, GameEngine3D, LEVELS } = runInNewContext(
	['levels.js', 'alien_patrols.js', 'engine.js', 'engine3d.js'].map(readScript).join('\n') +
		'\n({ GameEngine, GameEngine3D, LEVELS })',
	{
		window: {},
		document: { getElementById: () => ({ getContext: () => ({ clearRect() {} }) }) },
		RouteMarkers: { draw() {} },
		requestAnimationFrame() {},
		setTimeout: callback => callback(),
		performance
	}
);

function visibleCores2D(engine) {
	const visible = [];
	engine.drawCore = core => visible.push(core);
	engine.draw();
	return visible;
}

for (const id of ['2.1', '5.1', '5.2', '5.3', '5.4']) {
	const level = LEVELS.find(mission => mission.id === id);

	test(`el núcleo activado desaparece del tablero 2D en ${id}`, async () => {
		const engine = new GameEngine('canvas');
		Object.assign(engine, {
			drawTile() {}, drawBattery() {}, drawAlien() {}, drawBot() {}, spawnCoreParticles() {}
		});
		engine.loadLevel(level);
		const [first] = engine.cores;
		assert.equal(visibleCores2D(engine).length, engine.cores.length);

		Object.assign(engine.bot, { x: first.x, y: first.y });
		await engine.performTurnOn();

		assert.equal(first.active, true);
		assert.equal(engine.isAtGoal(), true);
		assert.equal(engine.areAllCoresActive(), engine.cores.length === 1);
		assert.equal(visibleCores2D(engine).includes(first), false);
		assert.equal(visibleCores2D(engine).length, engine.cores.length - 1);

		engine.reset();
		assert.equal(visibleCores2D(engine).length, engine.cores.length);
		assert.equal(engine.areAllCoresActive(), false);
	});

	test(`el núcleo activado desaparece del tablero 3D en ${id}`, async () => {
		const engine = Object.create(GameEngine3D.prototype);
		const cores = level.grid.flatMap((row, y) => row.flatMap((tile, x) => tile === 2 ? [{
			x, y, active: false,
			group: { visible: true, position: { x, z: y } },
			crystalMesh: { material: { color: { setHex() {} } } },
			light: { intensity: 0.8 }
		}] : []));
		const [first, ...remaining] = cores;
		Object.assign(engine, {
			level, grid: level.grid, cores, bot: { x: first.x, y: first.y },
			bot3D: { setMood() {} }, spawnCoreParticles3D() {}
		});

		await engine.performTurnOn();

		assert.equal(first.active, true);
		assert.equal(first.group.visible, false);
		assert.equal(first.light.intensity, 0);
		assert.ok(remaining.every(core => core.group.visible && core.light.intensity > 0));
		assert.equal(engine.isAtGoal(), true);
		assert.equal(engine.areAllCoresActive(), cores.length === 1);
	});
}
