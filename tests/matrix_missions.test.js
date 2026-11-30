const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');
const MatrixMission = require('../js/matrix.js');

const readGameScript = file => readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
const levels = runInNewContext(`${readGameScript('levels.js')}\nLEVELS`);
const blocks = runInNewContext(`${readGameScript('blocks.js')}\nBlocksManager`);

const write = (row, column, value) => ['matriz_escribir', { ROW: row, COLUMN: column, VALUE: value }];
const neutralize = (row, column) => ['matriz_neutralizar', { ROW: row, COLUMN: column }];
const copy = (sourceRow, sourceColumn, targetRow, targetColumn) => ['matriz_copiar', {
	SOURCE_ROW: sourceRow,
	SOURCE_COLUMN: sourceColumn,
	TARGET_ROW: targetRow,
	TARGET_COLUMN: targetColumn
}];
const fillColumn = (column, value) => ['matriz_llenar_columna', { COLUMN: column, VALUE: value }];
const copyRowToColumn = (sourceRow, targetColumn) => ['matriz_copiar_fila_columna', {
	SOURCE_ROW: sourceRow,
	TARGET_COLUMN: targetColumn
}];

function workspaceFor(commands) {
	const top = commands.reduceRight((next, [type, fields], i) => ({
		id: `block-${i}`,
		type,
		getFieldValue: key => fields[key],
		getNextBlock: () => next
	}), null);
	return { getTopBlocks: () => top ? [top] : [] };
}

const solutions = {
	'6.1': [write(1, 2, 7), write(2, 3, 4)],
	'6.2': [copy(1, 3, 1, 1), copy(1, 1, 1, 3), copy(2, 1, 2, 2)],
	'6.3': [
		['matriz_llenar_fila', { ROW: 2, VALUE: 7 }],
		['matriz_llenar_columna', { COLUMN: 2, VALUE: 5 }]
	],
	'6.4': [copy(1, 1, 1, 1), copy(1, 2, 2, 1), copy(1, 3, 3, 1), copy(2, 1, 1, 2), copy(2, 2, 2, 2), copy(2, 3, 3, 2)]
};

const alternateSolutions = {
	'6.1': [fillColumn(2, 7), fillColumn(3, 4), write(2, 2, 0), write(1, 3, 0)],
	'6.2': [write(1, 1, 6), write(1, 3, 2), write(2, 2, 8)],
	'6.3': [fillColumn(2, 5), write(2, 1, 7), write(2, 3, 7), write(2, 4, 7)],
	'6.4': [copyRowToColumn(1, 1), copyRowToColumn(2, 2)]
};

async function runProgram(mission, program) {
	const workspace = workspaceFor(program);
	const run = new Function(`return (${blocks.generateExecutableCode(workspace)});`)();
	await run({ step: (action, _id, args) => mission.step(action, args) }, () => false);
}

for (const [id, commands] of Object.entries(solutions)) {
	test(`the generated Blockly program solves matrix mission ${id} within its three-star limit`, async () => {
		const level = levels.find(level => level.id === id);
		const mission = new MatrixMission(level.matrix);
		const program = [...level.matrix.aliens.map(({ row, column }) => neutralize(row, column)), ...commands];
		const sourceBefore = JSON.stringify(level.matrix.source);
		assert.equal(mission.isSolved(), false);
		assert.equal(mission.enemyActive, true);
		assert.ok(program.every(([type]) => level.availableBlocks.includes(type)));
		assert.equal(program.length, level.maxBlocksFor3Stars);

		await runProgram(mission, program);
		assert.equal(mission.enemyActive, false);
		assert.equal(mission.isSolved(), true);
		assert.deepEqual(mission.values, level.matrix.target);
		assert.equal(JSON.stringify(level.matrix.source), sourceBefore);
		mission.reset();
		assert.deepEqual(mission.values, level.matrix.initial);
		assert.equal(mission.enemyActive, true);
		assert.equal(mission.isSolved(), false);
	});

	test(`an alternate Blockly strategy solves matrix mission ${id}`, async () => {
		const level = levels.find(entry => entry.id === id);
		const mission = new MatrixMission(level.matrix);
		const alternate = alternateSolutions[id];
		const program = [...level.matrix.aliens.map(({ row, column }) => neutralize(row, column)), ...alternate];
		const sourceBefore = JSON.stringify(level.matrix.source);
		assert.equal(level.matrix.strategies.length, 2);
		assert.ok(program.every(([type]) => level.availableBlocks.includes(type)));
		assert.ok(alternate.some(([type]) => !commands.some(([originalType]) => type === originalType)));

		await runProgram(mission, program);
		assert.equal(mission.isSolved(), true);
		assert.deepEqual(mission.values, level.matrix.target);
		assert.equal(JSON.stringify(level.matrix.source), sourceBefore);
	});
}

test('the JavaScript preview clarifies zero-based indexing for matrix commands', () => {
	const workspace = workspaceFor([neutralize(1, 2), write(1, 2, 7), copy(2, 3, 3, 2), ...solutions['6.3']]);
	assert.equal(blocks.generateCleanCode(workspace), [
		'neutralizarEnCelda(0, 1);',
		'matriz[0][1] = 7;',
		'matriz[2][1] = fuente[1][2];',
		'matriz[1].fill(7);',
		'for (const fila of matriz) {\n\tfila[1] = 5;\n}'
	].join('\n'));
});

test('an out-of-range source or destination leaves the work matrix unchanged', async () => {
	const { matrix } = levels.find(level => level.id === '6.4');
	const mission = new MatrixMission(matrix);
	await assert.rejects(mission.step('matriz_copiar', [3, 1, 1, 1]), /fuente.*fila.*1 y 2/);
	await assert.rejects(mission.step('matriz_copiar', [1, 3, 1, 3]), /trabajo.*columna.*1 y 2/);
	assert.deepEqual(mission.values, matrix.initial);
});

test('transposing a whole row validates length and protects guarded destinations before writing', async () => {
	const initial = [[0], [0], [0]];
	const mission = new MatrixMission({
		initial,
		target: [[6], [7], [8]],
		source: [[6, 7, 8], [1, 2]],
		aliens: [{ kind: 'orb', row: 2, column: 1 }]
	});
	await assert.rejects(mission.step('matriz_copiar_fila_columna', [2, 1]), /misma longitud/);
	await assert.rejects(mission.step('matriz_copiar_fila_columna', [1, 1]), /bloquea la fila 2, columna 1/);
	assert.deepEqual(mission.values, initial);

	await mission.step('matriz_neutralizar', [2, 1]);
	await mission.step('matriz_copiar_fila_columna', [1, 1]);
	assert.equal(mission.isSolved(), true);
	assert.deepEqual(mission.values, [[6], [7], [8]]);
});

test('the alien shields its cell and prevents all partial writes until targeted', async () => {
	const initial = [[0, 0], [0, 0]];
	const mission = new MatrixMission({
		initial,
		target: initial,
		source: [[7]],
		alien: { kind: 'orb', row: 2, column: 2 }
	});
	assert.equal(mission.isSolved(), false);
	await assert.rejects(mission.step('matriz_escribir', [2, 2, 7]), /bloquea la fila 2, columna 2/);
	await assert.rejects(mission.step('matriz_copiar', [1, 1, 2, 2]), /bloquea la fila 2, columna 2/);
	await assert.rejects(mission.step('matriz_llenar_fila', [2, 7]), /bloquea la fila 2, columna 2/);
	await assert.rejects(mission.step('matriz_llenar_columna', [2, 7]), /bloquea la fila 2, columna 2/);
	await assert.rejects(mission.step('matriz_neutralizar', [2, 1]), /No hay un alien activo/);
	assert.deepEqual(mission.values, initial);
	assert.equal(mission.enemyActive, true);
	await mission.step('matriz_neutralizar', [2, 2]);
	assert.equal(mission.enemyActive, false);
	assert.equal(mission.isSolved(), true);
	assert.deepEqual(mission.values, initial);
	await mission.step('matriz_llenar_fila', [2, 7]);
	assert.deepEqual(mission.values, [[0, 0], [7, 7]]);
	mission.reset();
	assert.equal(mission.enemyActive, true);
	assert.equal(mission.isSolved(), false);
	assert.deepEqual(mission.values, initial);
});

test('each alien guards its own work cell until neutralized', async () => {
	const mission = new MatrixMission({
		initial: [[0, 0, 0]],
		target: [[7, 7, 7]],
		aliens: [{ kind: 'orb', row: 1, column: 1 }, { kind: 'manta', row: 1, column: 3 }]
	});

	await mission.step('matriz_neutralizar', [1, 1]);
	assert.equal(mission.enemyActive, true);
	await mission.step('matriz_escribir', [1, 1, 7]);
	await assert.rejects(mission.step('matriz_llenar_fila', [1, 7]), /bloquea la fila 1, columna 3/);
	assert.deepEqual(mission.values, [[7, 0, 0]]);
	assert.equal(mission.isSolved(), false);

	await mission.step('matriz_neutralizar', [1, 3]);
	await mission.step('matriz_llenar_fila', [1, 7]);
	assert.equal(mission.enemyActive, false);
	assert.equal(mission.isSolved(), true);

	mission.reset();
	await assert.rejects(mission.step('matriz_escribir', [1, 1, 7]), /bloquea la fila 1, columna 1/);
	await assert.rejects(mission.step('matriz_escribir', [1, 3, 7]), /bloquea la fila 1, columna 3/);
	assert.deepEqual(mission.values, [[0, 0, 0]]);
});
