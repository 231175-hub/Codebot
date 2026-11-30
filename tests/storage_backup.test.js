const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');

function createStorage(allowCompression = true) {
	const cache = new Map();
	return runInNewContext(`${source}\nStorage`, {
		LEVELS: [{ id: '1.1' }, { id: '1.2' }, { id: '1.3' }],
		localStorage: { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) },
		Blob, Response, TextEncoder, TextDecoder, atob, btoa,
		CompressionStream: allowCompression ? CompressionStream : undefined,
		DecompressionStream: allowCompression ? DecompressionStream : undefined
	});
}

function sampleProgress(storage) {
	const actions = ['avanzar', 'avanzar', 'girar_izq', 'neutralizar_alien', 'avanzar', 'avanzar', 'girar_der', 'esperar', 'avanzar', 'encender'];
	const chain = actions.reduceRight((next, action, index) => {
		const link = next ? `<next>${next}</next>` : '';
		return `<block type="${action}" id="paso-${index}">${link}</block>`;
	}, '');
	return {
		...storage.getDefaultState(),
		studentName: 'María José Ñahui',
		unlockedLevel: 2,
		totalScore: 550,
		stars: { '1.1': 3, '1.2': 2 },
		scores: { '1.1': 350, '1.2': 200 },
		blocksUsed: { '1.1': 9, '1.2': 14 },
		attempts: { '1.1': 2, '1.2': 4 },
		bestTimes: { '1.1': 19430, '1.2': 23284 },
		savedWorkspaces: { '1.1': `<xml xmlns="https://developers.google.com/blockly/xml">${chain}</xml>` },
		pendingAttempts: { '1.1': 1 },
		pendingResults: { '1.2': {} },
		pendingImport: { '1.1': 1 }
	};
}

test('compact backup preserves student progress and Blockly programs', async () => {
	const storage = createStorage();
	const state = sampleProgress(storage);
	const compact = await storage.exportCode(state);
	const legacy = await createStorage(false).exportCode(state);
	assert.match(compact, /^CB2-[A-Za-z0-9_-]+$/);
	assert.ok(compact.length < legacy.length / 2, `${compact.length} characters vs ${legacy.length}`);
	const restored = await storage.importCode(`\n${compact.slice(0, 20)}\r\n${compact.slice(20)} `);
	const { pendingAttempts, pendingResults, pendingImport, lastUpdated, ...saved } = restored;
	const { pendingAttempts: oldAttempts, pendingResults: oldResults, pendingImport: oldImport, lastUpdated: oldDate, ...original } = state;
	assert.deepEqual(structuredClone(saved), original);
	assert.equal(Object.keys(pendingAttempts).length, 0);
	assert.equal(Object.keys(pendingResults).length, 0);
	assert.equal(pendingImport, null);
	assert.equal(storage.load().savedWorkspaces['1.1'], state.savedWorkspaces['1.1']);
});

test('legacy CB1 text can be imported and browsers without gzip can still create it', async () => {
	const state = { studentName: 'José', unlockedLevel: 0, stars: { '1.1': 2 } };
	const legacy = 'CB1-' + Buffer.from(JSON.stringify(state), 'utf8').toString('base64');
	assert.equal(await createStorage(false).exportCode(state), legacy);
	const restored = await createStorage().importCode(legacy);
	assert.equal(restored.studentName, state.studentName);
	assert.equal(restored.unlockedLevel, 1);
	assert.equal(restored.totalScore, 200);
});

test('invalid compressed data leaves existing progress intact', async () => {
	const storage = createStorage();
	const state = sampleProgress(storage);
	storage.save(state);
	const compact = await storage.exportCode(state);
	await assert.rejects(storage.importCode(compact.slice(0, -8)), /No se pudo decodificar/);
	assert.equal(storage.load().studentName, state.studentName);
	assert.equal(storage.load().totalScore, state.totalScore);
});

test('changing accounts during decompression cannot overwrite the new account', async () => {
	const storage = createStorage();
	storage.setActiveUser('CODE-A');
	const compact = await storage.exportCode(sampleProgress(storage));
	const pending = storage.importCode(compact);
	storage.setActiveUser('CODE-B');
	await assert.rejects(pending, /La cuenta cambió/);
	assert.equal(storage.load().studentName, '');
});
