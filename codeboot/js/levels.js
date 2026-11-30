const LEVELS = [
	{
		id: "1.1",
		module: "Secuencias",
		title: "Pasarela Estelar",
		instruction: "Recoge 2 infotrones y enciende el núcleo. Puedes cruzar la pasarela patrullada o tomar el túnel inferior.",
		hint: "La pasarela y el túnel tienen dos infotrones cada uno. Para cruzar por la pasarela, acércate a Céfiro y usa «Neutralizar alien» cuando esté justo delante.",
		maxBlocksFor3Stars: 7,
		infotronsRequired: 2,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "esperar", "encender"],
		start: { x: 1, y: 2, dir: 1 },
		exit: { x: 6, y: 2 },
		aliens: [
			{ kind: "orb", path: [[4, 2]] },
			{ kind: "manta", path: [[7, 3], [8, 3], [8, 4], [7, 4]] },
			{ kind: "stalk", path: [[2, 4], [3, 4]] },
			{ kind: "orb", path: [[7, 6], [8, 6], [8, 5], [7, 5]] }
		],
		routeMarkers: [[2, 2], [1, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 1, 1, 0, 0, 1, 1, 1, 1],
			[1, 0, 0, 9, 0, 9, 2, 0, 0, 1],
			[1, 0, 0, 1, 8, 1, 0, 0, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 1, 1, 1, 0, 0, 0, 1],
			[1, 0, 0, 9, 0, 9, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "1.2",
		module: "Secuencias",
		title: "La Curva en Escuadra",
		instruction: "Combina avances y giros para llegar al núcleo. El corredor central tiene una patrulla.",
		hint: "Para hacer un solo giro, avanza cuatro casillas, gira a la izquierda y avanza otras cuatro hasta el núcleo.",
		maxBlocksFor3Stars: 10,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "encender"],
		start: { x: 1, y: 5, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[3, 2], [2, 2], [2, 3], [3, 3]] },
			{ kind: "orb", path: [[6, 1], [7, 1]] },
			{ kind: "manta", path: [[7, 3], [7, 2]] },
			{ kind: "stalk", path: [[7, 5], [6, 5]] }
		],
		routeMarkers: [[4, 5], [3, 4]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 1, 1, 1, 2, 0, 0, 1],
			[1, 1, 0, 0, 1, 0, 1, 0, 1],
			[1, 1, 0, 0, 0, 0, 1, 0, 1],
			[1, 1, 1, 0, 1, 0, 1, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "1.3",
		module: "Secuencias",
		title: "El Laberinto en S",
		instruction: "Enciende el núcleo al final del laberinto. Puedes seguir la S o cruzar el atajo patrullado.",
		hint: "La ruta en S gira hacia el oeste en la tercera fila. Para ahorrar giros, observa la patrulla y sigue hacia el sur.",
		maxBlocksFor3Stars: 18,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "encender"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[4, 3], [4, 4], [5, 4], [5, 3]] },
			{ kind: "orb", path: [[5, 2], [6, 2]] },
			{ kind: "stalk", path: [[6, 3], [7, 3]] },
			{ kind: "manta", path: [[7, 4], [7, 5]] }
		],
		routeMarkers: [[4, 4], [3, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 0, 1, 1, 1, 1],
			[1, 1, 1, 1, 0, 0, 0, 1, 1],
			[1, 1, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 0, 1, 0, 0, 1, 0, 1],
			[1, 1, 0, 0, 0, 0, 2, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "1.4",
		module: "Secuencias",
		title: "Maniobra del Doble Núcleo",
		instruction: "Enciende los dos núcleos. Después del primero puedes seguir por el borde o tomar la bifurcación patrullada.",
		hint: "Activa el primer núcleo al pasar sobre él. Para seguir por el borde, avanza dos casillas antes de girar al sur.",
		maxBlocksFor3Stars: 12,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "encender"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[4, 4], [4, 3], [5, 3], [5, 4]] },
			{ kind: "stalk", path: [[3, 2], [3, 3]] },
			{ kind: "manta", path: [[7, 2], [7, 3]] },
			{ kind: "orb", path: [[7, 4], [7, 5]] }
		],
		routeMarkers: [[5, 1], [4, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 2, 0, 0, 1, 1],
			[1, 1, 1, 0, 0, 1, 0, 0, 1],
			[1, 1, 1, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 2, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "2.1",
		module: "Bucles",
		title: "El Gran Corredor",
		instruction: "Enciende el núcleo. El corredor central admite un solo bucle; la pasarela inferior añade giros y una patrulla.",
		hint: "Neutraliza al guardia al inicio. Por el corredor central, puedes repetir «Avanzar» siete veces y encender el núcleo.",
		maxBlocksFor3Stars: 4,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "encender", "repetir"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[2, 2]] },
			{ kind: "stalk", path: [[3, 1], [4, 1]] },
			{ kind: "manta", path: [[6, 1], [7, 1]] },
			{ kind: "orb", path: [[4, 3], [5, 3]] }
		],
		routeMarkers: [[3, 2], [3, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 2, 1],
			[1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "2.2",
		module: "Bucles",
		title: "El Abismo Abierto",
		instruction: "Llega al núcleo saltando por la pasarela del este o siguiendo el camino que rodea las fosas.",
		hint: "Por el paso directo, neutraliza al alien antes de llegar al borde. Cada salto avanza dos casillas.",
		maxBlocksFor3Stars: 9,
		availableBlocks: ["avanzar", "saltar", "girar_der", "girar_izq", "encender"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[2, 1]] },
			{ kind: "stalk", path: [[1, 2], [2, 2]] },
			{ kind: "orb", path: [[6, 1], [6, 2]] },
			{ kind: "manta", path: [[6, 4], [6, 5]] }
		],
		routeMarkers: [[4, 1], [3, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 3, 0, 0, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 0, 3, 3, 1, 1],
			[1, 1, 1, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 2, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "2.3",
		module: "Bucles",
		title: "Cadencia de Saltos Rítmicos",
		instruction: "Cruza las grietas con un patrón repetido o sigue el corredor inferior entre patrullas.",
		hint: "Neutraliza al guardia antes de repetir dos veces la secuencia «Avanzar, Saltar». Al final, avanza hasta el núcleo.",
		maxBlocksFor3Stars: 6,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "saltar", "encender", "repetir"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[2, 2]] },
			{ kind: "orb", path: [[4, 1], [5, 1]] },
			{ kind: "manta", path: [[4, 3], [5, 3]] },
			{ kind: "stalk", path: [[7, 1], [8, 1]] }
		],
		routeMarkers: [[4, 2], [3, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 0, 1, 0, 0, 1, 0, 0, 1],
			[1, 0, 0, 3, 0, 0, 3, 0, 2, 1],
			[1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "2.4",
		module: "Bucles",
		title: "La Ronda Perimetral",
		instruction: "Activa los cuatro núcleos. Puedes bordear la pista con un bucle o atravesar el centro patrullado.",
		hint: "Neutraliza al guardia frente a BIT. Después enciende cada núcleo en la esquina, avanza por el lado y gira a la derecha.",
		maxBlocksFor3Stars: 8,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "encender", "repetir"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[2, 1]] },
			{ kind: "manta", path: [[2, 2], [3, 2]] },
			{ kind: "stalk", path: [[3, 3], [4, 3]] },
			{ kind: "orb", path: [[2, 4], [3, 4]] }
		],
		routeMarkers: [[3, 1], [3, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1],
			[1, 2, 0, 0, 0, 2, 1],
			[1, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 0, 0, 0, 1],
			[1, 0, 0, 0, 0, 0, 1],
			[1, 2, 0, 0, 0, 2, 1],
			[1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "3.1",
		module: "Condicionales",
		title: "Suelo Irregular Mixto",
		instruction: "Llega al núcleo. Prueba el sensor en la pasarela con grietas o cruza por el corredor superior.",
		hint: "Neutraliza al guardia de la entrada. Usa el sensor de huecos para decidir cuándo saltar.",
		maxBlocksFor3Stars: 6,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "saltar", "encender", "repetir", "si_hueco"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[2, 2]] },
			{ kind: "manta", path: [[1, 3], [2, 3]] },
			{ kind: "orb", path: [[4, 1], [5, 1]] },
			{ kind: "stalk", path: [[7, 3], [8, 3]] }
		],
		routeMarkers: [[4, 2], [3, 1]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 0, 3, 0, 0, 3, 0, 2, 1],
			[1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "3.2",
		module: "Condicionales",
		title: "Barreras Láser en Serie",
		instruction: "Llega al núcleo por el corredor láser o por el paso superior patrullado.",
		hint: "Neutraliza al guardia antes de entrar al corredor y espera cuando el sensor indique que el láser está encendido.",
		maxBlocksFor3Stars: 6,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "esperar", "encender", "repetir", "si_laser"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[2, 2]] },
			{ kind: "orb", path: [[1, 1], [2, 1]] },
			{ kind: "stalk", path: [[4, 3], [4, 4]] },
			{ kind: "manta", path: [[6, 3], [6, 4]] }
		],
		routeMarkers: [[4, 2], [3, 1]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 0, 6, 0, 6, 0, 2, 1],
			[1, 1, 0, 1, 0, 1, 0, 1, 1],
			[1, 1, 1, 1, 0, 1, 0, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "3.3",
		module: "Condicionales",
		title: "El Laberinto Autónomo",
		instruction: "Llega al núcleo interior siguiendo el muro en espiral o por el atajo que custodia una patrulla.",
		hint: "Neutraliza al guardia antes del bucle «Mientras no en núcleo». Dentro, gira a la derecha si hay muro y avanza si está despejado. Enciende el núcleo al salir.",
		maxBlocksFor3Stars: 6,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "encender", "mientras_no_meta", "si_muro"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[2, 1]] },
			{ kind: "manta", path: [[3, 2], [4, 2]] },
			{ kind: "stalk", path: [[2, 4], [3, 4]] },
			{ kind: "orb", path: [[2, 5], [3, 5]] }
		],
		routeMarkers: [[5, 1], [4, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 0, 0, 1, 0, 1],
			[1, 0, 0, 0, 0, 1, 0, 1],
			[1, 0, 0, 0, 2, 1, 0, 1],
			[1, 0, 0, 0, 1, 1, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "3.4",
		module: "Condicionales",
		title: "Pista de Sensores Mixtos",
		instruction: "Cruza los huecos y láseres por el centro o toma el paso superior que rodea la pista.",
		hint: "Neutraliza al guardia al inicio. Usa un sensor para detectar los huecos y el otro para saber cuándo esperar ante el láser.",
		maxBlocksFor3Stars: 8,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "saltar", "esperar", "encender", "repetir", "si_hueco", "si_laser"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[2, 2]] },
			{ kind: "manta", path: [[1, 1], [2, 1]] },
			{ kind: "orb", path: [[4, 3], [4, 4]] },
			{ kind: "stalk", path: [[6, 3], [6, 4]] }
		],
		routeMarkers: [[4, 2], [3, 1]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 0, 3, 0, 6, 0, 3, 2, 1],
			[1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
			[1, 1, 1, 1, 0, 1, 0, 1, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "4.1",
		module: "Variables",
		title: "Acceso de Seguridad Nivel 1",
		instruction: "Recoge la batería de memoria para desbloquear la compuerta de seguridad y acceder al reactor.",
		hint: "Recoge la batería antes de cruzar la compuerta. La ruta A pasa por el guardia. La B rodea por el andén derecho y tiene una patrulla.",
		maxBlocksFor3Stars: 11,
		requiredMemory: 1,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "recoger_memoria", "encender"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[5, 2]] },
			{ kind: "orb", path: [[2, 2], [3, 2]] },
			{ kind: "stalk", path: [[4, 2], [4, 3]] },
			{ kind: "manta", path: [[6, 4], [6, 3]] }
		],
		routeMarkers: [[5, 2], [6, 1]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 0, 4, 0, 0, 1],
			[1, 1, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 0, 5, 0, 1],
			[1, 1, 1, 1, 1, 2, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "4.2",
		module: "Variables",
		title: "Acumulador Trifásico",
		instruction: "Reúne las 3 unidades de energía en memoria para que la compuerta se abra.",
		hint: "Después de las tres baterías, elige entre neutralizar al guardia en A o rodearlo por el túnel B, que también lleva a la compuerta.",
		maxBlocksFor3Stars: 7,
		requiredMemory: 3,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "sumar_memoria", "encender", "repetir"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[5, 2]] },
			{ kind: "manta", path: [[2, 1], [3, 1]] },
			{ kind: "orb", path: [[4, 1], [5, 1]] },
			{ kind: "stalk", path: [[3, 3], [4, 3]] }
		],
		routeMarkers: [[5, 2], [5, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 0, 0, 0, 0, 1, 1, 1],
			[1, 0, 4, 4, 4, 0, 5, 2, 1],
			[1, 1, 0, 0, 0, 0, 0, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "4.3",
		module: "Variables",
		title: "Doble Cámara de Baterías",
		instruction: "Explora las dos salas acumulando 2 baterías antes de cruzar la compuerta hacia el núcleo.",
		hint: "Suma la energía de ambas baterías. A llega a la segunda sala por el borde. B cruza por abajo y evita la vuelta por la esquina.",
		maxBlocksFor3Stars: 11,
		requiredMemory: 2,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "sumar_memoria", "encender", "repetir"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[2, 1]] },
			{ kind: "stalk", path: [[2, 2], [3, 2]] },
			{ kind: "manta", path: [[5, 2], [5, 3]] },
			{ kind: "orb", path: [[4, 6], [5, 6]] }
		],
		routeMarkers: [[6, 2], [4, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 4, 0, 0, 0, 1],
			[1, 1, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 0, 0, 4, 1],
			[1, 1, 1, 1, 1, 1, 0, 1],
			[1, 1, 1, 1, 1, 1, 5, 1],
			[1, 1, 1, 1, 0, 0, 2, 1],
			[1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "4.4",
		module: "Variables",
		title: "La Bóveda Blindada",
		instruction: "Reúne las 4 celdas del circuito exterior para desbloquear la compuerta de la bóveda central.",
		hint: "Reúne las cuatro baterías del perímetro. Puedes abordar la compuerta desde el pasillo sur (A) o desde la entrada lateral oeste (B).",
		maxBlocksFor3Stars: 10,
		requiredMemory: 4,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "sumar_memoria", "encender", "repetir"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[2, 1]] },
			{ kind: "orb", path: [[2, 2], [3, 2]] },
			{ kind: "stalk", path: [[4, 2], [5, 2]] },
			{ kind: "manta", path: [[7, 4], [7, 5]] }
		],
		routeMarkers: [[3, 4], [2, 5]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 4, 0, 0, 0, 1, 1],
			[1, 0, 0, 0, 0, 0, 0, 1, 1],
			[1, 0, 1, 1, 1, 1, 4, 1, 1],
			[1, 4, 1, 0, 2, 1, 0, 0, 1],
			[1, 0, 0, 5, 0, 1, 0, 0, 1],
			[1, 0, 0, 0, 4, 0, 0, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "5.1",
		module: "Funciones",
		title: "Las Tres Torres de Reparación",
		instruction: "Define una función modular para encender cada torre y reutilízala con un bucle.",
		hint: "A sale por el corredor recto. B rodea la primera torre por el sur. Una misma función de avance y reparación puede servir para las torres restantes.",
		maxBlocksFor3Stars: 7,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "encender", "repetir", "definir_funcion", "llamar_funcion"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[2, 2]] },
			{ kind: "orb", path: [[1, 3], [2, 3]] },
			{ kind: "manta", path: [[3, 1], [4, 1]] },
			{ kind: "stalk", path: [[6, 3], [7, 3]] }
		],
		routeMarkers: [[2, 2], [3, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 0, 0, 0, 1, 0, 1, 1, 1],
			[1, 0, 0, 2, 0, 2, 0, 2, 0, 1],
			[1, 0, 0, 0, 0, 1, 0, 0, 1, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "5.2",
		module: "Funciones",
		title: "La Cruz de Energía",
		instruction: "Crea una función para recorrer un brazo de la cruz con retorno al centro e invócala en las 4 direcciones.",
		hint: "Enciende los cuatro núcleos. A conecta los brazos por el centro. B recorre el borde inferior entre los núcleos del oeste y del este.",
		maxBlocksFor3Stars: 12,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "encender", "repetir", "definir_funcion", "llamar_funcion"],
		start: { x: 3, y: 3, dir: 0 },
		aliens: [
			{ kind: "orb", path: [[3, 2]] },
			{ kind: "manta", path: [[1, 2], [2, 2]] },
			{ kind: "stalk", path: [[1, 4], [2, 4]] },
			{ kind: "orb", path: [[4, 4], [5, 4]] }
		],
		routeMarkers: [[2, 3], [2, 4]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1],
			[1, 1, 1, 2, 1, 1, 1],
			[1, 0, 0, 0, 1, 1, 1],
			[1, 2, 0, 0, 0, 2, 1],
			[1, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 2, 1, 1, 1],
			[1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "5.3",
		module: "Funciones",
		title: "Puente Modular Doble",
		instruction: "Usa funciones para cruzar los sectores de prueba, recolectar energía y franquear la compuerta.",
		hint: "A salta la fosa. B la rodea por el pasillo patrullado. En ambas rutas, reúne la energía antes de la compuerta.",
		maxBlocksFor3Stars: 11,
		requiredMemory: 1,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "saltar", "encender", "repetir", "sumar_memoria", "definir_funcion", "llamar_funcion"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[7, 2]] },
			{ kind: "stalk", path: [[1, 2], [2, 2]] },
			{ kind: "orb", path: [[4, 2], [5, 2]] },
			{ kind: "manta", path: [[6, 3], [6, 4]] }
		],
		routeMarkers: [[2, 1], [3, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 3, 0, 4, 0, 0, 1],
			[1, 0, 0, 0, 0, 0, 1, 0, 1],
			[1, 1, 1, 1, 1, 1, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 0, 5, 1],
			[1, 1, 1, 1, 1, 1, 1, 2, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "5.4",
		module: "Funciones",
		title: "El Templo del Gran Maestro",
		instruction: "Crea una función maestra para sortear los sectores de prueba y activar la matriz final en ambas alas.",
		hint: "Tras el primer núcleo, elige el pasillo exterior A o el pasaje interior B. Los dos se unen antes del último salto.",
		maxBlocksFor3Stars: 13,
		availableBlocks: ["avanzar", "girar_der", "girar_izq", "saltar", "encender", "repetir", "definir_funcion", "llamar_funcion"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[7, 2]] },
			{ kind: "manta", path: [[1, 2], [2, 2]] },
			{ kind: "orb", path: [[4, 2], [5, 2]] },
			{ kind: "stalk", path: [[5, 5], [6, 5]] }
		],
		routeMarkers: [[7, 1], [6, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 3, 2, 0, 0, 0, 1],
			[1, 0, 0, 1, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 0, 0, 1],
			[1, 1, 1, 1, 1, 0, 0, 0, 1],
			[1, 1, 2, 3, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "6.1",
		module: "Matrices",
		title: "Balizas de coordenadas",
		instruction: "Usa las coordenadas de fila y columna para colocar las dos señales de la matriz objetivo.",
		hint: "Neutraliza a los tres aliens con sus coordenadas. Luego escribe 7 en la fila 1, columna 2 y 4 en la fila 2, columna 3.",
		maxBlocksFor3Stars: 5,
		availableBlocks: ["matriz_escribir", "matriz_llenar_columna"],
		matrix: {
			strategies: [
				"Escribe las dos señales celda por celda.",
				"Rellena las columnas y corrige los valores sobrantes."
			],
			aliens: [
				{ kind: "orb", row: 1, column: 2 },
				{ kind: "stalk", row: 2, column: 1 },
				{ kind: "manta", row: 2, column: 3 }
			],
			initial: [[0, 0, 0], [0, 0, 0]],
			target: [[0, 7, 0], [0, 0, 4]]
		}
	},
	{
		id: "6.2",
		module: "Matrices",
		title: "Archivo de señales",
		instruction: "Localiza las tres señales en la matriz fuente y cópialas a las posiciones de la matriz objetivo.",
		hint: "Libera las celdas con aliens antes de copiar. El 6 de la fuente (1, 3) va en (1, 1). Cada par indica primero la fila y después la columna.",
		maxBlocksFor3Stars: 6,
		availableBlocks: ["matriz_copiar", "matriz_escribir"],
		matrix: {
			strategies: [
				"Copia las señales desde sus coordenadas en la fuente.",
				"Lee los valores de la fuente y escríbelos en el destino."
			],
			aliens: [
				{ kind: "stalk", row: 1, column: 1 },
				{ kind: "manta", row: 1, column: 3 },
				{ kind: "orb", row: 2, column: 2 }
			],
			initial: [[0, 0, 0], [0, 0, 0]],
			source: [[2, 9, 6], [8, 1, 3]],
			target: [[6, 0, 2], [0, 8, 0]]
		}
	},
	{
		id: "6.3",
		module: "Matrices",
		title: "Cruce de frecuencias",
		instruction: "Llena la segunda fila con 7 y la segunda columna con 5 para reproducir el cruce del objetivo.",
		hint: "Libera las celdas protegidas, llena la fila 2 y luego la columna 2. En su cruce queda el valor de la última operación.",
		maxBlocksFor3Stars: 5,
		availableBlocks: ["matriz_llenar_fila", "matriz_llenar_columna", "matriz_escribir"],
		matrix: {
			strategies: [
				"Rellena la fila y después la columna.",
				"Rellena la columna y escribe las celdas restantes."
			],
			aliens: [
				{ kind: "manta", row: 2, column: 2 },
				{ kind: "orb", row: 2, column: 4 },
				{ kind: "stalk", row: 3, column: 2 }
			],
			initial: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
			target: [[0, 5, 0, 0], [7, 5, 7, 7], [0, 5, 0, 0]]
		}
	},
	{
		id: "6.4",
		module: "Matrices",
		title: "Antena transpuesta",
		instruction: "Transpón la matriz fuente de 2 filas y 3 columnas para reconstruir la antena de 3 filas y 2 columnas.",
		hint: "Neutraliza a los aliens de la matriz de trabajo antes de intercambiar fila y columna de cada señal. Por ejemplo, copia el 4 de (1, 3) a (3, 1).",
		maxBlocksFor3Stars: 9,
		availableBlocks: ["matriz_copiar", "matriz_copiar_fila_columna"],
		matrix: {
			strategies: [
				"Copia cada celda invirtiendo sus coordenadas.",
				"Traslada cada fila de origen a una columna completa."
			],
			aliens: [
				{ kind: "orb", row: 3, column: 2 },
				{ kind: "stalk", row: 2, column: 1 },
				{ kind: "manta", row: 1, column: 2 }
			],
			initial: [[0, 0], [0, 0], [0, 0]],
			source: [[2, 8, 4], [7, 1, 5]],
			target: [[2, 7], [8, 1], [4, 5]]
		}
	},
	{
		id: "7.1",
		module: "Microprocesador",
		title: "Primer bocado al circuito",
		instruction: "Reúne 3 infotrones y activa la terminal. El corredor de pistas es corto y tiene una patrulla; el túnel inferior rodea su territorio.",
		hint: "Observa el recorrido del alien antes de doblar hacia la salida. El túnel que sale al sur de BIT también tiene tres cristales.",
		maxBlocksFor3Stars: 6,
		infotronsRequired: 3,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "despejar_frente", "esperar", "repetir", "si_objeto_frente"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[7, 1], [6, 1], [6, 2], [7, 2], [8, 2], [8, 1]] },
			{ kind: "stalk", path: [[2, 4], [3, 4], [3, 5], [2, 5]] },
			{ kind: "manta", path: [[6, 5], [5, 5], [5, 4], [6, 4]] },
			{ kind: "orb", path: [[8, 4], [9, 4], [9, 5], [8, 5]] },
			{ kind: "stalk", path: [[11, 6], [10, 6], [10, 5], [11, 5]] }
		],
		routeMarkers: [[2, 1], [1, 2]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 7, 9, 7, 9, 7, 0, 0, 1, 1, 1, 1, 1],
			[1, 0, 7, 1, 7, 1, 9, 0, 0, 1, 1, 1, 1, 1],
			[1, 0, 3, 1, 3, 1, 10, 0, 0, 0, 9, 0, 0, 1],
			[1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1],
			[1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1],
			[1, 0, 0, 9, 0, 0, 0, 0, 9, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "7.2",
		module: "Microprocesador",
		title: "Alerta de gravedad",
		instruction: "Reúne 2 infotrones y llega a la terminal. Puedes cruzar bajo el componente pesado o rodearlo por los túneles.",
		hint: "Para cruzar por arriba, avanza un paso, despeja la pista frontal, espera y cruza. El corredor inferior tiene dos cristales y evita la caída.",
		maxBlocksFor3Stars: 7,
		infotronsRequired: 2,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "despejar_frente", "esperar", "repetir", "si_peligro_arriba", "si_objeto_frente"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "stalk", path: [[6, 4], [7, 4], [7, 5], [6, 5], [5, 5], [5, 4]] },
			{ kind: "orb", path: [[8, 3], [8, 4]] },
			{ kind: "manta", path: [[2, 5], [3, 5]] },
			{ kind: "stalk", path: [[11, 4], [11, 5]] },
			{ kind: "orb", path: [[7, 6], [6, 6]] }
		],
		routeMarkers: [[2, 2], [1, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 1, 8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 7, 9, 9, 10, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1],
			[1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1],
			[1, 0, 0, 0, 9, 0, 0, 0, 9, 1, 1, 0, 0, 1],
			[1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1],
			[1, 0, 0, 9, 0, 0, 0, 0, 0, 9, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "7.3",
		module: "Microprocesador",
		title: "Desprendimiento en cascada",
		instruction: "Reúne 3 infotrones y llega a la terminal. Desvía los componentes pesados para abrir el paso superior o explora el túnel profundo.",
		hint: "Despeja la pista justo delante de BIT para que el componente de arriba ruede hacia el hueco lateral. El corredor inferior tiene tres cristales.",
		maxBlocksFor3Stars: 11,
		infotronsRequired: 3,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "despejar_frente", "esperar", "repetir", "si_objeto_frente"],
		start: { x: 1, y: 3, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[6, 1], [5, 1], [4, 1], [4, 2], [4, 3], [5, 3], [5, 2], [6, 2], [7, 2], [7, 1]] },
			{ kind: "orb", path: [[7, 3], [8, 3]] },
			{ kind: "stalk", path: [[10, 3], [11, 3]] },
			{ kind: "manta", path: [[4, 6], [3, 6]] },
			{ kind: "orb", path: [[10, 5], [11, 5]] }
		],
		routeMarkers: [[1, 2], [1, 4]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 8, 9, 9, 0, 0, 1, 1, 1, 1, 1, 1],
			[1, 0, 7, 8, 7, 9, 10, 0, 0, 3, 0, 0, 3, 1],
			[1, 0, 0, 3, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1],
			[1, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1],
			[1, 0, 0, 9, 0, 0, 0, 0, 9, 0, 9, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "7.4",
		module: "Microprocesador",
		title: "El empuje estratégico",
		instruction: "Reúne 2 infotrones y entra en la terminal. Puedes empujar el componente hacia el pozo o rodear el corredor por el sur.",
		hint: "Empuja el bloque desde la izquierda cuando la casilla posterior esté vacía. Caerá por el pozo y podrás continuar.",
		maxBlocksFor3Stars: 7,
		infotronsRequired: 2,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "empujar_frente", "esperar", "repetir", "si_objeto_frente"],
		start: { x: 1, y: 2, dir: 1 },
		aliens: [
			{ kind: "orb", path: [[7, 1], [8, 1], [8, 2], [7, 2], [6, 2], [6, 1]] },
			{ kind: "manta", path: [[10, 4], [10, 5]] },
			{ kind: "stalk", path: [[4, 6], [4, 5]] },
			{ kind: "orb", path: [[7, 5], [6, 5]] },
			{ kind: "manta", path: [[2, 1], [1, 1]] }
		],
		routeMarkers: [[2, 2], [1, 3]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 7, 7, 3, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1],
			[1, 0, 0, 8, 0, 9, 7, 9, 0, 1, 1, 1, 1, 1, 1],
			[1, 0, 1, 1, 0, 1, 1, 10, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1],
			[1, 0, 1, 1, 0, 0, 0, 0, 3, 0, 0, 1, 1, 0, 1],
			[1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
			[1, 0, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	},
	{
		id: "7.5",
		module: "Microprocesador",
		title: "Fusión cuántica del electrón",
		instruction: "Transmuta un electrón al dejar caer un componente pesado, recoge 9 infotrones y llega a la terminal. Hay dos cámaras de fusión.",
		hint: "Despeja lateralmente la pista entre el componente y el electrón. Recoge los infotrones de la cámara por filas y vigila la patrulla al acercarte a la salida.",
		maxBlocksFor3Stars: 28,
		infotronsRequired: 9,
		availableBlocks: ["avanzar", "girar_izq", "girar_der", "despejar_frente", "esperar", "repetir", "si_objeto_frente"],
		start: { x: 1, y: 1, dir: 1 },
		aliens: [
			{ kind: "manta", path: [[6, 6], [6, 5], [7, 5], [8, 5], [8, 6], [7, 6]] },
			{ kind: "stalk", path: [[1, 5], [1, 6]] },
			{ kind: "orb", path: [[5, 7], [5, 6]] },
			{ kind: "manta", path: [[7, 7], [7, 8]] },
			{ kind: "stalk", path: [[13, 7], [13, 8]] }
		],
		routeMarkers: [[2, 2], [4, 1]],
		grid: [
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
			[1, 0, 7, 7, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
			[1, 0, 0, 8, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1],
			[1, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 8, 1, 0, 1],
			[1, 1, 0, 16, 0, 1, 10, 3, 0, 0, 0, 7, 0, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 16, 0, 1, 1],
			[1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
			[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
			[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
		]
	}
].map(level => ({
	...level,
	availableBlocks: [...level.availableBlocks, level.matrix ? "matriz_neutralizar" : "neutralizar_alien"]
}));
