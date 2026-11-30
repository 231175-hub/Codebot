const origWorkspaceSetScale = (typeof Blockly !== 'undefined' && Blockly.WorkspaceSvg) ? Blockly.WorkspaceSvg.prototype.setScale : null;
if (origWorkspaceSetScale) {
	Blockly.WorkspaceSvg.prototype.setScale = function(newScale) {
		if (this.isFlyout || this.targetWorkspace_) {
			return origWorkspaceSetScale.call(this, 1.0);
		}
		const res = origWorkspaceSetScale.call(this, newScale);
		if (this.flyout_) {
			const flyoutWs = this.flyout_.workspace_ || (typeof this.flyout_.getWorkspace === 'function' && this.flyout_.getWorkspace());
			if (flyoutWs) {
				origWorkspaceSetScale.call(flyoutWs, 1.0);
			}
		}
		return res;
	};
}

const App = {
	state: null,
	engine: null,
	matrixMission: null,
	workspace: null,
	currentLevelIndex: 0,
	isRunning: false,
	isStepMode: false,
	stepResolver: null,
	activeMobileView: 'blockly',
	currentScreen: 'map',
	pendingMigration: null,
	mapModule: null,
	activeRun: null,
	levelStartedAt: null,
	session: null,
	checkingSession: false,
	syncingStates: new WeakSet(),

	init() {
		this.state = Storage.load();
		SoundFX.init();
		this.updateSoundButton(SoundFX.enabled);
		BlocksManager.init();
		if (typeof THREE !== 'undefined' && typeof GameEngine3D !== 'undefined') {
			this.engine = new GameEngine3D('game-canvas');
		} else {
			this.engine = new GameEngine('game-canvas');
		}
		this.engine.onHighlightBlock = (id) => {
			if (this.workspace && id) {
				this.workspace.highlightBlock(id);
			}
		};

		this.selectedBiomeFilter = 'all';
		this.mapModule = (typeof ProgressMap3D !== 'undefined') ? ProgressMap3D : ProgressMap;
		this.initBlockly();
		this.initProgressMap();
		this.initTutorial();
		this.bindEvents();
		this.bindToolbarEvents();
		this.updateResponsiveView();
		Social.init({
			onLogin: async (email, password) => {
				const result = await Auth.login(email, password);
				if (result.success) this.applySession({ ...result, authenticated: true, serverAvailable: true });
				return result;
			},
			onLogout: async () => {
				const result = await Auth.logout();
				if (result.success) this.applySession({ authenticated: false, serverAvailable: true });
				return result;
			},
			onSessionExpired: () => this.applySession({ authenticated: false, serverAvailable: true })
		});
		this.loadLevel(Math.min(this.state.unlockedLevel, LEVELS.length - 1));
		this.showScreen('map');
		this.refreshSession();
		window.addEventListener('online', () => this.flushProgress());
		setInterval(() => {
			if (this.session?.authenticated && !this.session.dbConnected) this.refreshSession();
			else this.flushProgress();
		}, 10000);
	},

	async refreshSession() {
		if (this.checkingSession) return;
		this.checkingSession = true;
		const currentSession = this.session;
		try {
			const session = await Auth.checkSession();
			if (this.session === currentSession && (session.serverAvailable || !currentSession)) {
				this.applySession(session);
			}
		} finally {
			this.checkingSession = false;
		}
	},

	applySession(session) {
		const previousState = this.state;
		const user = session.authenticated ? session.user : null;
		const code = user?.codigoUsuario || null;
		const reconnected = code && !this.session?.dbConnected && session.dbConnected;
		this.session = session;
		if (code !== Storage.activeUserCode) {
			this.pendingMigration = null;
			Storage.setActiveUser(code);
			const local = Storage.load();
			this.state = user ? Storage.hydrateFromRemote(session.progress, user.nombreCompleto, local) : local;
			this.loadLevel(this.state.unlockedLevel);
			this.showScreen('map');
		} else if (reconnected) {
			this.state = Storage.hydrateFromRemote(session.progress, user.nombreCompleto, this.state);
			this.updateMapStats();
			this.mapModule.updateState(this.state);
		}
		if (this.state !== previousState && !document.getElementById('backup-share').hidden
			&& document.getElementById('modal-backup').classList.contains('active')) {
			this.showBackupMode('share');
		}
		Social.setSession(session);
		this.flushProgress();
	},

	recordAttempt(nivelId) {
		const state = this.state;
		state.attempts[nivelId] = (Number(state.attempts[nivelId]) || 0) + 1;
		if (Storage.activeUserCode) {
			const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
			state.pendingAttempts[id] = nivelId;
		}
		Storage.save(state);
		this.flushProgress();
	},

	saveProgressForAccount(levelId) {
		if (levelId && Storage.activeUserCode) {
			const results = this.state.pendingResults;
			results[levelId] = (results[levelId] || 0) + 1;
		}
		Storage.save(this.state);
		this.flushProgress();
	},

	async flushProgress() {
		const state = this.state;
		const expectedUserCode = Storage.activeUserCode;
		if (!expectedUserCode || !this.session?.dbConnected || this.syncingStates.has(state)) return;
		if (!state.pendingImport && !Object.keys(state.pendingAttempts).length && !Object.keys(state.pendingResults).length) return;

		this.syncingStates.add(state);
		try {
			while (this.state === state) {
				const [attempt] = Object.entries(state.pendingAttempts);
				if (attempt) {
					const [id, levelId] = attempt;
					const result = await Auth.recordAttempt(levelId, id, expectedUserCode);
					if (!result || this.state !== state) return;
					delete state.pendingAttempts[id];
					const remaining = Object.values(state.pendingAttempts).filter(pendingLevel => pendingLevel === levelId).length;
					state.attempts[levelId] = result.data.intentos + remaining;
					Storage.save(state);
					continue;
				}
				if (state.pendingImport) {
					const result = await Auth.syncFullProgress({ ...state, attempts: state.pendingImport }, expectedUserCode);
					if (!result || this.state !== state) return;
					state.pendingImport = null;
					state.attempts = { ...result.progress.attempts };
					for (const pendingLevel of Object.values(state.pendingAttempts)) {
						state.attempts[pendingLevel] = (state.attempts[pendingLevel] || 0) + 1;
					}
					Storage.save(state);
					continue;
				}
				const [pending] = Object.entries(state.pendingResults);
				if (!pending) return;
				const [levelId, version] = pending;
				const result = await Auth.saveLevelProgress({
					nivelId: levelId,
					expectedUserCode,
					estrellas: state.stars[levelId],
					puntuacion: state.scores[levelId],
					bloquesUsados: state.blocksUsed[levelId],
					timeMs: state.bestTimes[levelId],
					completado: true,
					unlockedLevel: state.unlockedLevel,
					workspaceXml: state.savedWorkspaces[levelId]
				});
				if (!result || this.state !== state) return;
				if (state.pendingResults[levelId] === version) {
					delete state.pendingResults[levelId];
					Storage.save(state);
				}
			}
		} finally {
			this.syncingStates.delete(state);
		}
	},

	updateSoundButton(enabled) {
		const button = document.getElementById('btn-sound-toggle');
		const icon = document.getElementById('icon-sound');
		const mapButton = document.getElementById('btn-map-sound');
		if (mapButton) mapButton.textContent = enabled ? 'Silenciar música y efectos' : 'Activar música y efectos';
		if (!button || !icon) return;
		if (enabled) {
			icon.innerHTML = '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>';
			button.title = 'Silenciar música y efectos';
			button.setAttribute('aria-label', 'Silenciar música y efectos');
			button.setAttribute('aria-pressed', 'true');
		} else {
			icon.innerHTML = '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>';
			button.title = 'Activar música y efectos';
			button.setAttribute('aria-label', 'Activar música y efectos');
			button.setAttribute('aria-pressed', 'false');
		}
	},

	initBlockly() {
		const initialToolbox = BlocksManager.createToolboxXml(LEVELS[0].availableBlocks);
		this.workspace = Blockly.inject('blockly-div', {
			toolbox: initialToolbox,
			renderer: 'geras',
			trashcan: false,
			scrollbars: true,
			sounds: false,
			grid: {
				spacing: 24,
				length: 3,
				colour: '#cbd5e1',
				snap: false
			},
			zoom: {
				controls: false,
				wheel: true,
				startScale: 1.0,
				maxScale: 1.4,
				minScale: 0.6,
				scaleSpeed: 1.1
			}
		});

		this.lockFlyoutScale();

		this.workspace.addChangeListener(() => {
			this.updateBlockStats();
			this.updateCodePreview();
			this.saveCurrentWorkspace();
		});

		window.addEventListener('resize', () => {
			Blockly.svgResize(this.workspace);
			this.engine.computeLayout();
			this.updateResponsiveView();
		});

		window.addEventListener('keydown', (e) => {
			if ((e.key === 'Delete' || e.key === 'Backspace') && Blockly.selected && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
				Blockly.selected.dispose(true);
			}
		});
	},

	lockFlyoutScale() {
		try {
			if (!this.workspace) return;
			const flyout = this.workspace.getFlyout();
			if (!flyout) return;
			const flyoutWorkspace = flyout.workspace_ || (typeof flyout.getWorkspace === 'function' && flyout.getWorkspace());
			if (flyoutWorkspace) {
				if (origWorkspaceSetScale) {
					origWorkspaceSetScale.call(flyoutWorkspace, 1.0);
				}
				try {
					Object.defineProperty(flyoutWorkspace, 'scale', {
						get() { return 1.0; },
						set(_) {},
						configurable: true
					});
				} catch (e) {}
			}
			const flyoutGroup = flyout.svgGroup_;
			if (flyoutGroup && !flyoutGroup.__wheelIsolated) {
				flyoutGroup.__wheelIsolated = true;
				flyoutGroup.addEventListener('wheel', (e) => {
					e.stopPropagation();
				}, { passive: true });
			}
		} catch (e) {}
	},

	initProgressMap() {
		this.mapModule.init('map-canvas', 'map-scroll-container', 'map-node-tooltip', (levelIndex) => {
			this.selectLevelFromMap(levelIndex);
		}, (levelIndex) => this.isLevelAvailable(levelIndex));
		this.mapModule.updateState(this.state);

		document.getElementById('btn-map-play-current').addEventListener('click', () => {
			const targetLevel = Math.min(this.state.unlockedLevel, LEVELS.length - 1);
			this.selectLevelFromMap(targetLevel);
		});
	},

	showScreen(screen) {
		if (screen !== this.currentScreen) this.levelStartedAt = screen === 'workspace' ? performance.now() : null;
		this.currentScreen = screen;
		Social.setVisible(screen === 'map');
		const mapPanel = document.getElementById('progress-map-panel');
		const header = document.getElementById('main-header');
		const workspacePanel = document.getElementById('main-workspace');

		header.hidden = screen === 'map';
		if (screen === 'map') {
			if (this.isRunning) this.stop();
			mapPanel.classList.add('active-screen');
			workspacePanel.style.display = 'none';
			this.updateMapStats();
			this.mapModule.updateState(this.state);
			this.mapModule.computeLayout();
			this.mapModule.scrollToNode(this.state.unlockedLevel, true);
		} else {
			document.getElementById('map-menu').open = false;
			this.mapModule.hideTooltip();
			mapPanel.classList.remove('active-screen');
			workspacePanel.style.display = 'flex';
			this.updateResponsiveView();
			setTimeout(() => {
				if (this.workspace) Blockly.svgResize(this.workspace);
				if (this.engine) this.engine.computeLayout();
			}, 50);
			setTimeout(() => {
				if (this.engine) this.engine.computeLayout();
			}, 150);
		}
	},

	selectLevelFromMap(levelIndex) {
		if (!this.isLevelAvailable(levelIndex)) return;
		this.loadLevel(levelIndex);
		this.showScreen('workspace');
		document.getElementById('btn-toggle-map').focus({ preventScroll: true });
	},

	isLevelAvailable(index) {
		const level = LEVELS[index];
		if (!level) return false;
		if (level.id === '7.1') return true;
		return Boolean(index <= this.state.unlockedLevel || Number(this.state.stars[level.id]) > 0);
	},

	updateMapStats() {
		const totalStars = Storage.getTotalStars(this.state);
		const el = document.getElementById('map-total-stars');
		if (el) el.textContent = `${totalStars} / ${LEVELS.length * 3}`;
		const playBtnText = document.getElementById('map-play-btn-text');
		if (playBtnText) {
			const currentLevel = LEVELS[Math.min(this.state.unlockedLevel, LEVELS.length - 1)];
			playBtnText.textContent = `Continuar ${currentLevel.id}`;
		}
	},

	getStarSvg(filled, isCelebration) {
		const className = isCelebration ? `star-celebration-icon ${filled ? '' : 'empty'}` : `star-icon ${filled ? '' : 'empty'}`;
		return `<svg class="${className}" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`;
	},

	renderStars(container, count, total, isCelebration) {
		let html = '';
		for (let i = 0; i < total; i++) {
			html += this.getStarSvg(i < count, isCelebration);
		}
		container.innerHTML = html;
	},

	bindToolbarEvents() {
		document.getElementById('btn-dock-undo').addEventListener('click', () => {
			if (this.workspace) {
				this.workspace.undo(false);
			}
		});

		document.getElementById('btn-dock-redo').addEventListener('click', () => {
			if (this.workspace) {
				this.workspace.undo(true);
			}
		});

		document.getElementById('btn-dock-cleanup').addEventListener('click', () => {
			if (this.workspace) {
				this.workspace.cleanUp();
				SoundFX.playSnap();
			}
		});

		document.getElementById('btn-dock-clear').addEventListener('click', () => {
			if (!this.workspace) return;
			const total = this.workspace.getAllBlocks(false).length;
			if (total === 0) return;
			if (confirm('¿Deseas eliminar todos los bloques del lienzo de trabajo?')) {
				this.workspace.clear();
				SoundFX.playSnap();
			}
		});

		document.getElementById('btn-view-blocks').addEventListener('click', () => {
			this.switchMobileView('blockly');
		});

		document.getElementById('btn-view-sim').addEventListener('click', () => {
			this.switchMobileView('simulator');
		});
	},

	switchMobileView(view) {
		this.activeMobileView = view;
		const btnBlocks = document.getElementById('btn-view-blocks');
		const btnSim = document.getElementById('btn-view-sim');
		const panelBlocks = document.getElementById('blockly-panel');
		const panelSim = document.getElementById('simulator-panel');

		if (view === 'blockly') {
			btnBlocks.classList.add('active');
			btnSim.classList.remove('active');
			panelBlocks.classList.add('active-view');
			panelSim.classList.remove('active-view');
			setTimeout(() => {
				if (this.workspace) Blockly.svgResize(this.workspace);
			}, 50);
		} else {
			btnSim.classList.add('active');
			btnBlocks.classList.remove('active');
			panelSim.classList.add('active-view');
			panelBlocks.classList.remove('active-view');
			setTimeout(() => {
				this.engine.computeLayout();
			}, 50);
		}
	},

	updateResponsiveView() {
		const isNarrow = window.innerWidth <= 900;
		const panelBlocks = document.getElementById('blockly-panel');
		const panelSim = document.getElementById('simulator-panel');

		if (!isNarrow) {
			panelBlocks.classList.remove('active-view');
			panelSim.classList.remove('active-view');
		} else {
			this.switchMobileView(this.activeMobileView);
		}
	},

	bindEvents() {
		document.getElementById('btn-run').addEventListener('click', () => {
			if (this.isRunning) {
				this.stop();
			} else {
				if (window.innerWidth <= 900 && this.activeMobileView === 'blockly') {
					this.switchMobileView('simulator');
				}
				this.run(false);
			}
		});

		document.getElementById('btn-step').addEventListener('click', () => {
			if (window.innerWidth <= 900 && this.activeMobileView === 'blockly') {
				this.switchMobileView('simulator');
			}
			if (!this.isRunning) {
				this.run(true);
			} else if (this.isStepMode && this.stepResolver) {
				const resolve = this.stepResolver;
				this.stepResolver = null;
				resolve();
			}
		});

		document.getElementById('btn-reset').addEventListener('click', () => {
			this.stop();
			const simulator = this.matrixMission || this.engine;
			simulator.reset();
			this.updateCircuitStatus();
			this.hideToast();
			if (this.workspace) {
				this.workspace.highlightBlock(null);
			}
		});

		document.getElementById('btn-hint').addEventListener('click', () => {
			const level = LEVELS[this.currentLevelIndex];
			document.getElementById('hint-text').textContent = level.hint;
			this.openModal('modal-hint');
		});

		document.getElementById('btn-toggle-code').addEventListener('click', () => {
			const drawer = document.getElementById('code-drawer');
			drawer.classList.toggle('open');
			this.updateCodePreview();
		});

		document.getElementById('btn-close-code').addEventListener('click', () => {
			document.getElementById('code-drawer').classList.remove('open');
		});

		const toggleSound = () => {
			const enabled = SoundFX.toggle();
			this.updateSoundButton(enabled);
		};
		document.getElementById('btn-sound-toggle').addEventListener('click', toggleSound);

		document.getElementById('btn-toggle-map').addEventListener('click', () => {
			this.showScreen('map');
			document.getElementById('btn-map-play-current').focus({ preventScroll: true });
		});

		document.getElementById('btn-open-tutorial').addEventListener('click', () => {
			this.openTutorialModal(this.matrixMission ? 5 : undefined);
		});

		document.getElementById('btn-map-tutorial').addEventListener('click', () => {
			this.openTutorialModal();
		});

		const btnZoomIn = document.getElementById('btn-cam-zoom-in');
		const btnZoomOut = document.getElementById('btn-cam-zoom-out');
		const btnFocusBot = document.getElementById('btn-cam-focus-bot');

		if (btnZoomIn) {
			btnZoomIn.addEventListener('click', () => {
				if (this.engine && this.engine.zoomIn) {
					this.engine.zoomIn();
				}
			});
		}
		if (btnZoomOut) {
			btnZoomOut.addEventListener('click', () => {
				if (this.engine && this.engine.zoomOut) {
					this.engine.zoomOut();
				}
			});
		}
		if (btnFocusBot) {
			btnFocusBot.addEventListener('click', () => {
				if (this.engine && this.engine.toggleFocus) {
					const isFocused = this.engine.toggleFocus();
					btnFocusBot.classList.toggle('active', isFocused);
				}
			});
		}

		const openLevels = () => {
			this.renderLevelsGrid();
			this.openModal('modal-levels');
		};
		document.getElementById('btn-open-levels').addEventListener('click', openLevels);

		const levelTabs = document.querySelectorAll('#modal-levels-tabs .tab-btn');
		levelTabs.forEach(tab => {
			tab.addEventListener('click', () => {
				levelTabs.forEach(t => t.classList.remove('active'));
				tab.classList.add('active');
				this.selectedBiomeFilter = tab.dataset.biome;
				this.renderLevelsGrid();
			});
		});

		const backupModes = document.querySelectorAll('input[name="backup-mode"]');
		const importPanel = document.getElementById('backup-import');
		const restoreInput = document.getElementById('restore-code-input');
		const restoreButton = document.getElementById('btn-restore-code');
		const openBackup = () => {
			backupModes.forEach(radio => { radio.checked = false; });
			restoreInput.value = '';
			this.showBackupMode();
			this.openModal('modal-backup');
			backupModes[0].focus();
		};
		backupModes.forEach(radio => radio.addEventListener('change', () => this.showBackupMode(radio.value)));
		document.getElementById('btn-open-backup').addEventListener('click', openBackup);

		const mapMenu = document.getElementById('map-menu');
		const mapMenuButton = document.getElementById('btn-map-menu');
		const closeMapMenu = () => {
			mapMenu.open = false;
			mapMenuButton.focus({ preventScroll: true });
		};
		const mapMenuActions = {
			'btn-map-levels': openLevels,
			'btn-map-backup': openBackup,
			'btn-map-sound': toggleSound,
			'btn-map-workspace': () => {
				this.showScreen('workspace');
				document.getElementById('btn-toggle-map').focus({ preventScroll: true });
			}
		};
		for (const [id, action] of Object.entries(mapMenuActions)) {
			document.getElementById(id).addEventListener('click', () => {
				closeMapMenu();
				action();
			});
		}
		mapMenu.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && mapMenu.open) {
				event.preventDefault();
				closeMapMenu();
			}
		});
		document.addEventListener('pointerdown', (event) => {
			if (mapMenu.open && !mapMenu.contains(event.target)) mapMenu.open = false;
		});

		document.getElementById('student-name-input').addEventListener('input', (e) => {
			this.state.studentName = e.target.value;
			Storage.save(this.state);
			this.refreshBackupCode();
		});

		document.getElementById('btn-copy-code').addEventListener('click', async () => {
			const input = document.getElementById('backup-code-display');
			const request = this.backupExportRequest;
			try {
				await navigator.clipboard.writeText(input.value);
				if (request === this.backupExportRequest && !document.getElementById('backup-share').hidden) {
					this.showBackupMessage('Código copiado');
				}
			} catch {
				if (request === this.backupExportRequest && !document.getElementById('backup-share').hidden) {
					input.select();
					this.showBackupMessage('El código está seleccionado. Cópialo con el teclado.', true);
				}
			}
		});

		restoreInput.addEventListener('input', () => this.showBackupMessage());
		restoreButton.addEventListener('click', async () => {
			restoreButton.disabled = true;
			restoreInput.readOnly = true;
			this.showBackupMessage('Restaurando progreso…');
			try {
				const restored = await Storage.importCode(restoreInput.value);
				const previous = this.state;
				this.state = Storage.activeUserCode
					? Storage.hydrateFromRemote(previous, previous.studentName, {
						...restored,
						pendingAttempts: previous.pendingAttempts,
						pendingResults: previous.pendingResults,
						pendingImport: restored.attempts
					})
					: restored;
				this.saveProgressForAccount();
				this.loadLevel(Math.min(this.state.unlockedLevel, LEVELS.length - 1));
				if (this.currentScreen === 'map') this.mapModule.scrollToNode(this.state.unlockedLevel, true);
				restoreInput.value = '';
				if (!document.getElementById('backup-share').hidden) this.showBackupMode('share');
				if (!importPanel.hidden) this.showBackupMessage('Progreso restaurado con éxito');
			} catch (err) {
				if (!importPanel.hidden) this.showBackupMessage(err.message, true);
			} finally {
				restoreButton.disabled = false;
				restoreInput.readOnly = false;
			}
		});

		document.getElementById('btn-victory-next').addEventListener('click', () => {
			this.closeModal('modal-victory');
			if (this.pendingMigration) {
				const mig = this.pendingMigration;
				this.pendingMigration = null;
				const state = this.state;
				this.showScreen('map');
				this.mapModule.animateTransition(mig.from, mig.to).then(() => {
					if (this.currentScreen === 'map' && this.currentLevelIndex === mig.from && this.state === state) {
						this.selectLevelFromMap(mig.to);
					}
				});
			} else if (this.currentLevelIndex < LEVELS.length - 1) {
				this.loadLevel(this.currentLevelIndex + 1);
			}
		});

		document.getElementById('btn-victory-map').addEventListener('click', () => {
			this.closeModal('modal-victory');
			this.showScreen('map');
			if (this.pendingMigration) {
				const mig = this.pendingMigration;
				this.pendingMigration = null;
				this.mapModule.animateTransition(mig.from, mig.to);
			}
		});

		document.getElementById('btn-victory-replay').addEventListener('click', () => {
			this.closeModal('modal-victory');
			this.loadLevel(this.currentLevelIndex);
		});

		document.getElementById('btn-victory-certificate').addEventListener('click', () => {
			this.closeModal('modal-victory');
			this.openCertificateModal();
		});

		document.getElementById('btn-open-diploma-direct').addEventListener('click', () => {
			this.closeModal('modal-backup');
			this.openCertificateModal();
		});

		document.getElementById('btn-download-certificate').addEventListener('click', () => {
			const canvas = document.getElementById('certificate-canvas');
			const link = document.createElement('a');
			link.download = `CodeBoot_Constancia_${this.state.studentName || 'Estudiante'}.png`;
			link.href = canvas.toDataURL('image/png');
			link.click();
		});

		document.querySelectorAll('[data-close]').forEach(btn => {
			btn.addEventListener('click', (e) => {
				const modalId = e.currentTarget.getAttribute('data-close');
				this.closeModal(modalId);
			});
		});

		document.querySelectorAll('.modal-backdrop').forEach(modal => {
			modal.addEventListener('click', (e) => {
				if (e.target === modal) {
					modal.classList.remove('active');
				}
			});
		});
	},

	loadLevel(index) {
		this.stop();
		this.currentLevelIndex = index;
		this.levelStartedAt = this.currentScreen === 'workspace' ? performance.now() : null;
		const level = LEVELS[index];

		document.getElementById('header-level-module').textContent = `Módulo ${level.id.split('.')[0]} •`;
		document.getElementById('header-level-title').textContent = `Nivel ${level.id}`;
		const starsCount = this.state.stars[level.id] || 0;
		this.renderStars(document.getElementById('header-stars'), starsCount, 3, false);

		document.getElementById('mission-module-badge').textContent = level.module;
		document.getElementById('mission-title').textContent = level.title;
		document.getElementById('mission-instruction').textContent = level.instruction;
		document.getElementById('mission-route-guide').hidden = !level.routeMarkers;

		document.getElementById('counter-optimal').textContent = level.maxBlocksFor3Stars;

		const toolboxXml = BlocksManager.createToolboxXml(level.availableBlocks);
		this.workspace.updateToolbox(toolboxXml);
		this.lockFlyoutScale();

		this.workspace.clear();
		const savedXml = this.state.savedWorkspaces[level.id];
		if (savedXml) {
			try {
				const xml = Blockly.utils.xml.textToDom(savedXml);
				Blockly.Xml.domToWorkspace(xml, this.workspace);
			} catch (e) {}
		}

		const matrixPanel = document.getElementById('matrix-panel');
		const isMatrix = Boolean(level.matrix);
		matrixPanel.hidden = !isMatrix;
		document.getElementById('game-canvas').hidden = isMatrix;
		document.querySelector('.sim-camera-toolbar').hidden = isMatrix || typeof this.engine.zoomIn !== 'function';
		document.getElementById('simulator-panel').classList.toggle('matrix-mission-active', isMatrix);
		if (isMatrix) {
			this.matrixMission = new MatrixMission(level.matrix, matrixPanel);
		} else {
			matrixPanel.replaceChildren();
			this.matrixMission = null;
			this.engine.loadLevel(level);
		}
		this.updateCircuitStatus();
		this.hideToast();
		const btnFocusBot = document.getElementById('btn-cam-focus-bot');
		if (btnFocusBot) btnFocusBot.classList.remove('active');
		this.updateBlockStats();
		this.updateCodePreview();
		this.updateMapStats();
		this.mapModule.updateState(this.state);
		Blockly.svgResize(this.workspace);
	},

	updateCircuitStatus() {
		const level = LEVELS[this.currentLevelIndex];
		const status = document.getElementById('mission-circuit-status');
		const count = document.getElementById('mission-infotron-count');
		const enemyCount = document.getElementById('mission-alien-count');
		const rule = document.getElementById('mission-alien-rule');
		const enemies = level.aliens?.length || 0;
		status.hidden = !level.infotronsRequired && !enemies;
		if (status.hidden) return;
		rule.hidden = !enemies;
		enemyCount.hidden = !enemies;
		if (enemies) {
			const defeated = this.engine.alienPatrols.filter(alien => alien.defeated).length;
			const text = `Aliens neutralizados ${defeated} / ${enemies}`;
			if (enemyCount.textContent !== text) enemyCount.textContent = text;
			enemyCount.classList.toggle('is-ready', defeated === enemies);
		}
		count.hidden = !level.infotronsRequired;
		if (count.hidden) return;
		const { infotronsCollected, exitUnlocked } = this.engine;
		const ready = exitUnlocked && this.engine.areAllCoresActive();
		const nextAction = ready ? ' · Salida abierta' : exitUnlocked ? ' · Enciende el núcleo' : '';
		const text = `Infotrones ${infotronsCollected} / ${level.infotronsRequired}${nextAction}`;
		if (text !== count.textContent) count.textContent = text;
		count.classList.toggle('is-ready', ready);
	},

	updateBlockStats() {
		if (!this.workspace) return;
		const blocks = this.workspace.getAllBlocks(false).length;
		const level = LEVELS[this.currentLevelIndex];
		const optimal = level.maxBlocksFor3Stars;

		const currentEl = document.getElementById('counter-current');
		const badge = document.getElementById('block-counter');
		const statusEl = document.getElementById('counter-status');

		currentEl.textContent = blocks;
		badge.classList.remove('warning', 'exceeded');

		if (blocks <= optimal) {
			statusEl.textContent = '(Óptimo)';
		} else if (blocks <= optimal + 2) {
			badge.classList.add('warning');
			statusEl.textContent = '(Aceptable)';
		} else {
			badge.classList.add('exceeded');
			statusEl.textContent = '(Excedido)';
		}
	},

	updateCodePreview() {
		if (!this.workspace) return;
		const preview = document.getElementById('code-preview');
		preview.textContent = BlocksManager.generateCleanCode(this.workspace);
	},

	saveCurrentWorkspace() {
		if (!this.workspace || !this.state) return;
		const level = LEVELS[this.currentLevelIndex];
		const dom = Blockly.Xml.workspaceToDom(this.workspace);
		const xml = Blockly.utils.xml.domToText(dom);
		this.state.savedWorkspaces[level.id] = xml;
		Storage.save(this.state);
	},

	async run(stepMode) {
		if (this.isRunning) return;
		const run = {};
		this.activeRun = run;
		this.isRunning = true;
		this.isStepMode = stepMode;

		const btnRun = document.getElementById('btn-run');
		document.getElementById('run-icon-wrapper').innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>';
		document.getElementById('run-text').textContent = 'Detener';
		btnRun.style.backgroundColor = 'var(--color-danger)';

		const matrix = this.matrixMission;
		const simulator = matrix || this.engine;
		simulator.reset();
		this.updateCircuitStatus();
		this.hideToast();

		const code = BlocksManager.generateExecutableCode(this.workspace);
		const blocks = this.workspace.getAllBlocks(false).length;
		this.recordAttempt(LEVELS[this.currentLevelIndex].id);
		const startedAt = this.levelStartedAt ?? performance.now();

		const shouldAbort = () => this.activeRun !== run;

		const waitStep = () => {
			if (!this.isStepMode) return Promise.resolve();
			return new Promise(resolve => {
				this.stepResolver = resolve;
			});
		};

		const stepProxy = async (action, blockId, arg) => {
			if (shouldAbort()) {
				throw new Error('ABORTED');
			}
			if (matrix) {
				this.workspace.highlightBlock(blockId);
				await matrix.step(action, arg);
			} else {
				await this.engine.step(action, blockId, arg);
				if (!shouldAbort()) this.updateCircuitStatus();
			}
			if (shouldAbort()) {
				throw new Error('ABORTED');
			}
			await waitStep();
		};

		const wrappedEngine = {
			step: stepProxy,
			checkPitAhead: () => this.engine.checkPitAhead(),
			checkWallAhead: () => this.engine.checkWallAhead(),
			checkLaserAhead: () => this.engine.checkLaserAhead(),
			checkDangerAbove: () => this.engine.checkDangerAbove ? this.engine.checkDangerAbove() : false,
			checkAheadType: (type) => this.engine.checkAheadType ? this.engine.checkAheadType(type) : false,
			isAtGoal: () => matrix ? matrix.isSolved() : this.engine.isAtGoal(),
			bot: this.engine.bot
		};

		try {
			const runFn = new Function('engine', 'shouldAbort', `return (${code})(engine, shouldAbort);`);
			await runFn(wrappedEngine, shouldAbort);

			if (!shouldAbort()) {
				const timeMs = Math.min(86400000, Math.max(1, Math.round(performance.now() - startedAt)));
				await new Promise(r => setTimeout(r, 200));
				if (!shouldAbort()) this.evaluateOutcome(blocks, timeMs);
			}
		} catch (err) {
			if (!shouldAbort() && err.message !== 'ABORTED') {
				if (!matrix && this.engine.bot3D) this.engine.bot3D.setMood('error');
				SoundFX.playError();
				this.showToast(err.message, 'error');
			}
		} finally {
			if (!shouldAbort()) {
				this.updateCircuitStatus();
				this.stop();
			}
		}
	},

	evaluateOutcome(blocks, timeMs) {
		const level = LEVELS[this.currentLevelIndex];
		const matrix = this.matrixMission;
		const allCoresActive = Boolean(matrix) || this.engine.areAllCoresActive();
		const atGoal = matrix ? matrix.isSolved() : this.engine.isAtGoal();

		if (allCoresActive && atGoal) {
			let starsWon = 1;
			if (blocks <= level.maxBlocksFor3Stars) {
				starsWon = 3;
			} else if (blocks <= level.maxBlocksFor3Stars + 2) {
				starsWon = 2;
			}

			const prevStars = this.state.stars[level.id] || 0;
			if (starsWon > prevStars) {
				this.state.stars[level.id] = starsWon;
			}
			const score = Storage.calculateLevelScore(starsWon, blocks, level.maxBlocksFor3Stars);
			this.state.scores[level.id] = Math.max(this.state.scores[level.id] || 0, score);
			this.state.blocksUsed[level.id] = Math.min(this.state.blocksUsed[level.id] ?? Infinity, blocks);
			this.state.bestTimes[level.id] = Math.min(this.state.bestTimes[level.id] || Infinity, timeMs);

			const oldUnlocked = this.state.unlockedLevel;
			if (this.currentLevelIndex + 1 > this.state.unlockedLevel) {
				this.state.unlockedLevel = Math.min(this.currentLevelIndex + 1, LEVELS.length - 1);
			}
			if (this.state.unlockedLevel > oldUnlocked) {
				this.pendingMigration = {
					from: this.currentLevelIndex,
					to: this.state.unlockedLevel
				};
			} else {
				this.pendingMigration = null;
			}

			this.saveProgressForAccount(level.id);
			this.mapModule.updateState(this.state);
			if (!matrix && this.engine.bot3D) this.engine.bot3D.setMood('happy');
			SoundFX.playSuccess();
			this.showVictoryModal(starsWon, blocks, level.maxBlocksFor3Stars);
		} else if (matrix) {
			SoundFX.playError();
			const message = matrix.enemyActive
				? 'Neutraliza a los aliens en las celdas que bloquean.'
				: 'La matriz de trabajo aún tiene celdas distintas del objetivo.';
			this.showToast(message, 'info');
		} else if (level.infotronsRequired && !allCoresActive) {
			this.engine.bot3D?.setMood('error');
			SoundFX.playError();
			const message = this.engine.exitUnlocked
				? 'Acerca a BIT al núcleo de salida y enciéndelo.'
				: 'Recoge los infotrones que faltan para abrir la salida.';
			this.showToast(message, 'info');
		} else if (atGoal && !allCoresActive) {
			if (this.engine && this.engine.bot3D) this.engine.bot3D.setMood('error');
			SoundFX.playError();
			this.showToast('BIT llegó al final, pero olvidaste encender todos los núcleos.', 'info');
		} else {
			if (this.engine && this.engine.bot3D) this.engine.bot3D.setMood('error');
			SoundFX.playError();
			this.showToast('BIT terminó sus órdenes, pero no alcanzó el objetivo de la misión.', 'info');
		}
	},

	stop() {
		this.activeRun = null;
		this.isRunning = false;
		this.isStepMode = false;
		if (this.stepResolver) {
			const resolve = this.stepResolver;
			this.stepResolver = null;
			resolve();
		}
		const simulator = this.matrixMission || this.engine;
		simulator?.cancelAnimation();

		const btnRun = document.getElementById('btn-run');
		document.getElementById('run-icon-wrapper').innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
		document.getElementById('run-text').textContent = 'Ejecutar';
		btnRun.style.backgroundColor = 'var(--color-primary)';

		if (this.workspace) {
			this.workspace.highlightBlock(null);
		}
	},

	showToast(text, type) {
		const toast = document.getElementById('status-toast');
		toast.textContent = text;
		toast.className = `status-toast ${type}`;
		toast.style.display = 'flex';
	},

	hideToast() {
		const toast = document.getElementById('status-toast');
		toast.style.display = 'none';
	},

	showVictoryModal(starsWon, blocksUsed, optimal) {
		this.renderStars(document.getElementById('victory-stars'), starsWon, 3, true);
		document.getElementById('victory-blocks-used').textContent = blocksUsed;
		document.getElementById('victory-blocks-optimal').textContent = optimal;

		const ratingText = starsWon === 3 ? 'Perfección Absoluta: 3 Estrellas' : starsWon === 2 ? 'Gran Trabajo: 2 Estrellas' : 'Completado con 1 Estrella';
		document.getElementById('victory-rating').textContent = ratingText;

		const feedback = document.getElementById('victory-feedback');
		if (starsWon === 3) {
			feedback.textContent = 'Escribiste una solución muy eficiente.';
		} else {
			feedback.textContent = 'Puedes optimizar reduciendo bloques para alcanzar las 3 estrellas.';
		}

		const btnCert = document.getElementById('btn-victory-certificate');
		const btnNext = document.getElementById('btn-victory-next');
		if (this.currentLevelIndex >= LEVELS.length - 1) {
			btnNext.style.display = 'none';
			btnCert.style.display = 'inline-block';
		} else {
			btnNext.style.display = 'inline-block';
			btnCert.style.display = 'none';
		}

		this.openModal('modal-victory');
	},

	renderLevelsGrid() {
		const container = document.getElementById('levels-container');
		if (!container) return;
		container.innerHTML = '';

		let totalStars = 0;
		for (const key in this.state.stars) {
			totalStars += this.state.stars[key];
		}
		const starsLabel = document.getElementById('modal-levels-stars');
		if (starsLabel) {
			starsLabel.textContent = `${totalStars} / ${LEVELS.length * 3}`;
		}
		document.querySelector('#modal-levels-tabs [data-biome="all"]').textContent = `Todos (${LEVELS.length})`;

		const biomeColors = {
			1: '#2563eb',
			2: '#d97706',
			3: '#16a34a',
			4: '#0d9488',
			5: '#7c3aed',
			6: '#fb7185',
			7: '#059669'
		};

		LEVELS.forEach((level, idx) => {
			const biomeId = level.id.split('.')[0];
			if (this.selectedBiomeFilter && this.selectedBiomeFilter !== 'all' && this.selectedBiomeFilter !== biomeId) {
				return;
			}

			const isUnlocked = this.isLevelAvailable(idx);
			const isCurrent = idx === this.currentLevelIndex;
			const stars = this.state.stars[level.id] || 0;
			const color = biomeColors[biomeId] || '#2563eb';

			const card = document.createElement('button');
			card.type = 'button';
			card.disabled = !isUnlocked;
			card.className = `level-card ${isUnlocked ? '' : 'is-locked'} ${isCurrent ? 'is-current' : ''}`;
			card.style.setProperty('--biome-color', color);

			const headerRow = document.createElement('span');
			headerRow.className = 'level-card-header';

			const tagSpan = document.createElement('span');
			tagSpan.className = 'level-card-tag';
			tagSpan.textContent = `Nivel ${level.id}`;
			tagSpan.style.backgroundColor = `${color}15`;
			tagSpan.style.color = color;
			headerRow.appendChild(tagSpan);

			const statusSpan = document.createElement('span');
			statusSpan.className = 'level-card-status';
			if (isCurrent) {
				statusSpan.className += ' status-current';
				statusSpan.textContent = 'Actual';
			} else if (stars === 3) {
				statusSpan.className += ' status-perfect';
				statusSpan.textContent = '3 estrellas';
			} else if (isUnlocked) {
				statusSpan.className += ' status-unlocked';
				statusSpan.textContent = stars > 0 ? `${stars}/3` : 'Disponible';
			} else {
				statusSpan.className += ' status-locked';
				statusSpan.innerHTML = '<svg class="svg-icon-xs" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>';
			}
			headerRow.appendChild(statusSpan);
			card.appendChild(headerRow);

			const titleDiv = document.createElement('span');
			titleDiv.className = 'level-card-title';
			titleDiv.textContent = level.title;
			card.appendChild(titleDiv);

			const conceptDiv = document.createElement('span');
			conceptDiv.className = 'level-card-concept';
			conceptDiv.textContent = level.module;
			card.appendChild(conceptDiv);

			const footerRow = document.createElement('span');
			footerRow.className = 'level-card-footer';

			const starsSpan = document.createElement('span');
			starsSpan.className = 'level-card-stars';
			if (isUnlocked) {
				this.renderStars(starsSpan, stars, 3, false);
			} else {
				starsSpan.textContent = 'Bloqueado';
				starsSpan.style.color = '#94a3b8';
				starsSpan.style.fontSize = '0.75rem';
			}
			footerRow.appendChild(starsSpan);

			const blocksHint = document.createElement('span');
			blocksHint.className = 'level-card-hint';
			blocksHint.textContent = `Máx ${level.maxBlocksFor3Stars || 6} blqs`;
			footerRow.appendChild(blocksHint);

			card.appendChild(footerRow);

			if (isUnlocked) {
				card.addEventListener('click', () => {
					this.closeModal('modal-levels');
					this.selectLevelFromMap(idx);
				});
			}

			container.appendChild(card);
		});
	},

	showBackupMode(mode) {
		const sharing = mode === 'share';
		const importing = mode === 'import';
		document.getElementById('backup-share').hidden = !sharing;
		document.getElementById('backup-import').hidden = !importing;
		document.getElementById('btn-restore-code').hidden = !importing;
		document.getElementById('btn-open-diploma-direct').hidden = !sharing
			|| !LEVELS.every(level => Number(this.state.stars[level.id]) > 0);
		this.showBackupMessage();
		if (sharing) {
			document.getElementById('student-name-input').value = this.state.studentName || '';
			this.refreshBackupCode();
		}
	},

	async refreshBackupCode() {
		const input = document.getElementById('backup-code-display');
		const copyButton = document.getElementById('btn-copy-code');
		const panel = document.getElementById('backup-share');
		const request = this.backupExportRequest = Symbol();
		input.value = '';
		input.placeholder = 'Generando código…';
		copyButton.disabled = true;
		this.showBackupMessage();
		try {
			const code = await Storage.exportCode(this.state);
			if (!code) throw new Error();
			if (request !== this.backupExportRequest || panel.hidden) return;
			input.value = code;
			copyButton.disabled = false;
		} catch {
			if (request === this.backupExportRequest && !panel.hidden) {
				this.showBackupMessage('No se pudo generar el código. Vuelve a seleccionar Compartir.', true);
			}
		} finally {
			if (request === this.backupExportRequest) input.placeholder = '';
		}
	},

	showBackupMessage(text = '', error = false) {
		const message = document.getElementById('backup-message');
		message.textContent = text;
		message.dataset.error = String(error);
	},

	openCertificateModal() {
		const canvas = document.getElementById('certificate-canvas');
		let totalStars = 0;
		for (const key in this.state.stars) {
			totalStars += this.state.stars[key];
		}
		Storage.renderCertificate(canvas, this.state.studentName, totalStars, LEVELS.length * 3);
		this.openModal('modal-certificate');
	},

	tutorialStep: 0,

	tutorialSteps: [
		{
			module: "Módulo 1",
			title: "Secuencias y Movimiento",
			badgeColor: "#2563eb",
			desc: "En Pasarela Estelar, recoge infotrones al pasar sobre ellos y enciende el núcleo de salida. Los bloques se ejecutan de arriba abajo. Las patrullas avanzan con cada orden.",
			blocks: [
				{ pill: "Avanzar 1 paso", color: "blue", desc: "Desplaza a BIT una baldosa al frente en la dirección que esté mirando." },
				{ pill: "Girar a la derecha / izquierda", color: "blue", desc: "Rota la orientación de BIT 90 grados en el mismo sitio sin avanzar." },
				{ pill: "Esperar 1 turno", color: "blue", desc: "Mantiene a BIT en su casilla durante un turno." },
				{ pill: "Neutralizar alien", color: "pink", desc: "Desactiva al enemigo de la casilla que tiene justo delante. El pulso consume un turno." },
				{ pill: "Encender núcleo", color: "green", desc: "Activa el núcleo cuando BIT esté sobre su casilla." }
			],
			proTip: "Usa Paso a paso para observar a los aliens y los componentes que caen. Elige un desvío o busca un atajo que te permita ganar tres estrellas con menos bloques."
		},
		{
			module: "Módulo 2",
			title: "Bucles y Automatización",
			badgeColor: "#d97706",
			desc: "Los bucles permiten repetir secuencias de código de forma automática, haciendo tus programas mucho más compactos, elegantes y óptimos.",
			blocks: [
				{ pill: "Repetir [N] veces", color: "orange", desc: "Ejecuta todas las instrucciones dentro de su interior la cantidad de veces indicada." },
				{ pill: "Mientras no en núcleo", color: "orange", desc: "Repite continuamente las órdenes hasta que BIT alcanza con éxito la baldosa meta." }
			],
			proTip: "Si detectas que estás colocando bloques idénticos varias veces, empaquétalos dentro de un bucle 'Repetir N veces' para conseguir las 3 estrellas."
		},
		{
			module: "Módulo 3",
			title: "Condicionales y Sensores",
			badgeColor: "#7c3aed",
			desc: "Permite a BIT tomar decisiones inteligentes en tiempo real analizando los peligros y obstáculos del entorno espacial con sus sensores.",
			blocks: [
				{ pill: "Si hay hueco adelante", color: "purple", desc: "Detecta el vacío del espacio al frente. Usa 'Saltar' si es verdadero o 'Avanzar' si no." },
				{ pill: "Si láser está encendido", color: "purple", desc: "Reconoce barreras láser activas. Si está encendido, ejecuta 'Esperar 1 turno' hasta que se apague." },
				{ pill: "Si hay muro adelante", color: "purple", desc: "Detecta paredes del circuito para ordenar un giro oportuno a izquierda o derecha." },
				{ pill: "Esperar 1 turno", color: "purple", desc: "Pone a BIT en reposo durante 1 ciclo sin desplazarse, ideal para esperar ciclos de láser." }
			],
			proTip: "Combina bucles 'Mientras' con condicionales 'Si / si no' para que BIT navegue de forma autónoma cualquier laberinto dinámico."
		},
		{
			module: "Módulo 4",
			title: "Variables y Memoria",
			badgeColor: "#db2777",
			desc: "Las variables son espacios de memoria donde BIT almacena datos dinámicos, como el conteo de baterías recolectadas para desbloquear compuertas.",
			blocks: [
				{ pill: "Recoger batería", color: "blue", desc: "Recolecta una celda energética de la baldosa y suma +1 al contador de energía de BIT." },
				{ pill: "Comprobar compuerta", color: "pink", desc: "Verifica si la energía almacenada en memoria cumple el requisito para abrir la compuerta de seguridad." },
				{ pill: "Cambiar variable en 1", color: "pink", desc: "Incrementa o disminuye el valor de un registro numérico en la memoria del robot." }
			],
			proTip: "Asegúrate de recoger todas las baterías del camino antes de llegar a la compuerta; de lo contrario, el sistema de seguridad impedirá el paso."
		},
		{
			module: "Módulo 5",
			title: "Funciones y Modularidad",
			badgeColor: "#059669",
			desc: "Las funciones te permiten agrupar algoritmos complejos bajo un solo nombre y reutilizarlos tantas veces como desees sin duplicar código.",
			blocks: [
				{ pill: "Definir función [nombre]", color: "green", desc: "Crea una receta o subrutina con los bloques que quieras reutilizar en cualquier momento." },
				{ pill: "Llamar a función [nombre]", color: "green", desc: "Ejecuta instantáneamente la secuencia completa de la función definida con un solo bloque." }
			],
			proTip: "En los niveles finales, definir una función con la maniobra básica (ej. avanzar y saltar) te permitirá resolver circuitos gigantes con la meta óptima de bloques."
		},
		{
			module: "Módulo 6",
			title: "Matrices y coordenadas",
			badgeColor: "#fb7185",
			desc: "Una matriz organiza valores en filas y columnas. La fila se indica primero. Los bloques cuentan desde 1 y el código JavaScript desde 0.",
			blocks: [
				{ pill: "Neutralizar en celda", color: "pink", desc: "Indica la fila y la columna del alien para liberar la celda de trabajo." },
				{ pill: "Escribir celda", color: "pink", desc: "Cambia el valor en la fila y columna elegidas de la matriz de trabajo." },
				{ pill: "Copiar celda", color: "pink", desc: "Lee un valor de la matriz fuente y escríbelo en la celda de destino." },
				{ pill: "Llenar fila o columna", color: "pink", desc: "Asigna un mismo valor a todas las celdas de una fila horizontal o una columna vertical." }
			],
			proTip: "Para transponer una matriz, intercambia las coordenadas. Copia cada celda de la fila 2, columna 3 a la fila 3, columna 2, y aplica la misma regla al resto."
		}
	],

	initTutorial() {
		const btnPrev = document.getElementById('btn-tutorial-prev');
		const btnNext = document.getElementById('btn-tutorial-next');
		if (btnPrev) {
			btnPrev.addEventListener('click', () => {
				if (this.tutorialStep > 0) {
					this.tutorialStep--;
					this.renderTutorialStep();
				}
			});
		}
		if (btnNext) {
			btnNext.addEventListener('click', () => {
				if (this.tutorialStep < this.tutorialSteps.length - 1) {
					this.tutorialStep++;
					this.renderTutorialStep();
				} else {
					this.closeModal('modal-tutorial');
				}
			});
		}

		const tabs = document.querySelectorAll('#tutorial-tabs .tab-btn');
		tabs.forEach(tab => {
			tab.addEventListener('click', () => {
				const step = parseInt(tab.dataset.step, 10);
				if (!isNaN(step)) {
					this.tutorialStep = step;
					this.renderTutorialStep();
				}
			});
		});

		const dots = document.querySelectorAll('#tutorial-dots .tutorial-dot');
		dots.forEach((dot, idx) => {
			dot.addEventListener('click', () => {
				this.tutorialStep = idx;
				this.renderTutorialStep();
			});
		});
	},

	openTutorialModal(step) {
		if (typeof step === 'number') {
			this.tutorialStep = step;
		}
		this.renderTutorialStep();
		this.openModal('modal-tutorial');
	},

	renderTutorialStep() {
		const data = this.tutorialSteps[this.tutorialStep];
		if (!data) return;

		const indicator = document.getElementById('tutorial-step-indicator');
		if (indicator) {
			indicator.textContent = `Paso ${this.tutorialStep + 1} de ${this.tutorialSteps.length}`;
		}

		const tabs = document.querySelectorAll('#tutorial-tabs .tab-btn');
		tabs.forEach(tab => {
			const step = parseInt(tab.dataset.step, 10);
			if (step === this.tutorialStep) {
				tab.classList.add('active');
			} else {
				tab.classList.remove('active');
			}
		});

		const dots = document.querySelectorAll('#tutorial-dots .tutorial-dot');
		dots.forEach((dot, idx) => {
			if (idx === this.tutorialStep) {
				dot.classList.add('active');
			} else {
				dot.classList.remove('active');
			}
		});

		const btnPrev = document.getElementById('btn-tutorial-prev');
		const btnNext = document.getElementById('btn-tutorial-next');
		if (btnPrev) {
			btnPrev.disabled = (this.tutorialStep === 0);
			btnPrev.style.opacity = (this.tutorialStep === 0) ? '0.5' : '1';
			btnPrev.style.cursor = (this.tutorialStep === 0) ? 'not-allowed' : 'pointer';
		}
		if (btnNext) {
			if (this.tutorialStep === this.tutorialSteps.length - 1) {
				btnNext.textContent = '¡A programar!';
			} else {
				btnNext.textContent = 'Siguiente';
			}
		}

		const body = document.getElementById('tutorial-body');
		if (!body) return;

		let blocksHtml = '';
		data.blocks.forEach(b => {
			blocksHtml += `<div class="tutorial-block-item"><span class="tutorial-block-pill pill-${b.color}">${b.pill}</span><span class="tutorial-block-desc">${b.desc}</span></div>`;
		});

		body.innerHTML = `
			<div class="tutorial-card">
				<div class="tutorial-card-header">
					<span class="tutorial-badge" style="background-color: ${data.badgeColor}15; color: ${data.badgeColor};">${data.module}</span>
				</div>
				<h4 class="tutorial-card-title">${data.title}</h4>
				<p class="tutorial-card-desc">${data.desc}</p>
				<div class="tutorial-grid-blocks">
					${blocksHtml}
				</div>
				<div class="tutorial-pro-tip">
					<svg class="svg-icon-sm tutorial-pro-tip-icon" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.87-3.13-7-7-7zm-2 18c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-1h-4v1z"/></svg>
					<div class="tutorial-pro-tip-text">
						<strong>Consejo Pro:</strong> ${data.proTip}
					</div>
				</div>
			</div>
		`;
	},

	openModal(id) {
		const el = document.getElementById(id);
		if (el) el.classList.add('active');
	},

	closeModal(id) {
		const el = document.getElementById(id);
		if (el) el.classList.remove('active');
	}
};

window.addEventListener('DOMContentLoaded', () => {
	App.init();
});
