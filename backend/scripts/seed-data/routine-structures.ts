import type { IRoutineStructureDocument } from "../../src/infrastructure/database/mongo/routine-structure-document.js";

// La estructura de bloques es variable según el entrenador y el objetivo del
// cliente: la rutina 3 son pocos bloques simples, la 2 es intermedia y la 1
// anida múltiples circuitos con distintas repeticiones y tiempos de descanso.

const ROUTINE_ID = {
    fullBodyStrength: 1,
    basicEndurance: 2,
    generalMobility: 3,
    advancedStrengthA: 4,
    advancedStrengthB: 5,
    strengthConditioning: 6,
    powerMobility: 7,
    advancedStrengthProgress: 8,
    advancedStrengthKnee: 9,
};

const EXERCISE_ID = {
    benchPress: 1,
    squat: 2,
    dumbbellRow: 3,
    bicepsCurl: 4,
    fastWalk: 5,
    stationaryBike: 6,
    abdominalPlank: 7,
    hamstringStretch: 8,
    chestStretch: 9,
    hipMobility: 10,
    shoulderPress: 11,
    pullUps: 12,
    deadlift: 13,
    parallelDips: 14,
    dumbbellLunge: 15,
    lateralRaise: 16,
    hammerCurl: 17,
    jumpRope: 18,
    rowingMachine: 19,
    jog: 20,
    backStretch: 21,
    shoulderMobility: 22,
};

export const routineStructureSeedData: IRoutineStructureDocument[] = [
    // Rutina 1: Fuerza cuerpo completo (ejercicios 1, 2, 3, 4 y 7)
    // Estructura compleja: circuito principal que anida dos circuitos con
    // repeticiones y descansos distintos.
    {
        _id: ROUTINE_ID.fullBodyStrength,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 10,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.abdominalPlank,
                        orden: 1,
                        series: 2,
                        repeticiones: null,
                        tiempo: 30,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 2,
                duracion: null,
                repeticiones: null,
                descanso: 2,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.benchPress,
                        orden: 1,
                        series: 4,
                        repeticiones: 8,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.squat,
                        orden: 2,
                        series: 4,
                        repeticiones: 8,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "descanso",
                orden: 3,
                duracion: 3,
                repeticiones: null,
                descanso: null,
                ejercicios: [],
            },
            {
                tipo: "circuito",
                orden: 4,
                duracion: null,
                repeticiones: 4,
                descanso: null,
                ejercicios: [],
                bloques: [
                    {
                        tipo: "circuito",
                        orden: 1,
                        duracion: null,
                        repeticiones: 3,
                        descanso: 1,
                        ejercicios: [
                            {
                                id_ejercicio: EXERCISE_ID.dumbbellRow,
                                orden: 1,
                                series: 3,
                                repeticiones: 12,
                                tiempo: null,
                            },
                            {
                                id_ejercicio: EXERCISE_ID.bicepsCurl,
                                orden: 2,
                                series: 3,
                                repeticiones: 12,
                                tiempo: null,
                            },
                        ],
                    },
                    {
                        tipo: "circuito",
                        orden: 2,
                        duracion: null,
                        repeticiones: 2,
                        descanso: 2,
                        ejercicios: [
                            {
                                id_ejercicio: EXERCISE_ID.squat,
                                orden: 1,
                                series: 3,
                                repeticiones: 15,
                                tiempo: null,
                            },
                            {
                                id_ejercicio: EXERCISE_ID.abdominalPlank,
                                orden: 2,
                                series: 3,
                                repeticiones: null,
                                tiempo: 45,
                            },
                        ],
                    },
                ],
            },
        ],
    },
    // Rutina 2: Resistencia básica (ejercicios 5, 6, 7 y 2)
    // Estructura intermedia: bloques planos, sin anidamiento.
    {
        _id: ROUTINE_ID.basicEndurance,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 5,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.fastWalk,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 5,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 2,
                duracion: null,
                repeticiones: 3,
                descanso: 1,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.stationaryBike,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 10,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.abdominalPlank,
                        orden: 2,
                        series: null,
                        repeticiones: null,
                        tiempo: 40,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.squat,
                        orden: 3,
                        series: 3,
                        repeticiones: 12,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "descanso",
                orden: 3,
                duracion: 3,
                repeticiones: null,
                descanso: null,
                ejercicios: [],
            },
        ],
    },

    // Rutina 3: Movilidad general (ejercicios 8, 9 y 10)
    // Estructura simple: pocos bloques, cada uno con una sola composición.
    {
        _id: ROUTINE_ID.generalMobility,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 5,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.hipMobility,
                        orden: 1,
                        series: 2,
                        repeticiones: 10,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 2,
                duracion: null,
                repeticiones: null,
                descanso: 1,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.hamstringStretch,
                        orden: 1,
                        series: 3,
                        repeticiones: null,
                        tiempo: 30,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.chestStretch,
                        orden: 2,
                        series: 3,
                        repeticiones: null,
                        tiempo: 30,
                    },
                ],
            },
        ],
    },

    // Rutina 4: Fuerza avanzada — bloque A (11, 12, 13, 15, 16 y 22)
    // Un bloque de series pesadas seguido de un circuito de accesorios.
    {
        _id: ROUTINE_ID.advancedStrengthA,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 10,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.shoulderMobility,
                        orden: 1,
                        series: 2,
                        repeticiones: 12,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 2,
                duracion: null,
                repeticiones: null,
                descanso: 3,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.shoulderPress,
                        orden: 1,
                        series: 5,
                        repeticiones: 5,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.deadlift,
                        orden: 2,
                        series: 5,
                        repeticiones: 5,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 3,
                duracion: null,
                repeticiones: 3,
                descanso: 2,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.pullUps,
                        orden: 1,
                        series: 3,
                        repeticiones: 8,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.dumbbellLunge,
                        orden: 2,
                        series: 3,
                        repeticiones: 10,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.lateralRaise,
                        orden: 3,
                        series: 3,
                        repeticiones: 15,
                        tiempo: null,
                    },
                ],
            },
        ],
    },

    // Rutina 5: Fuerza avanzada — bloque B (12, 13, 14, 17 y 18)
    // Bloques anidados: dos series de fuerza dentro de un circuito principal.
    {
        _id: ROUTINE_ID.advancedStrengthB,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 8,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.jumpRope,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 5,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 2,
                duracion: null,
                repeticiones: 3,
                descanso: 3,
                ejercicios: [],
                bloques: [
                    {
                        tipo: "serie",
                        orden: 1,
                        duracion: null,
                        repeticiones: null,
                        descanso: 2,
                        ejercicios: [
                            {
                                id_ejercicio: EXERCISE_ID.deadlift,
                                orden: 1,
                                series: 3,
                                repeticiones: 5,
                                tiempo: null,
                            },
                            {
                                id_ejercicio: EXERCISE_ID.pullUps,
                                orden: 2,
                                series: 3,
                                repeticiones: 6,
                                tiempo: null,
                            },
                        ],
                    },
                    {
                        tipo: "serie",
                        orden: 2,
                        duracion: null,
                        repeticiones: null,
                        descanso: 1,
                        ejercicios: [
                            {
                                id_ejercicio: EXERCISE_ID.parallelDips,
                                orden: 1,
                                series: 3,
                                repeticiones: 10,
                                tiempo: null,
                            },
                            {
                                id_ejercicio: EXERCISE_ID.hammerCurl,
                                orden: 2,
                                series: 3,
                                repeticiones: 12,
                                tiempo: null,
                            },
                        ],
                    },
                ],
            },
        ],
    },

    // Rutina 6: Fuerza y acondicionamiento (3, 5, 6, 18 y 19)
    // Circuito aeróbico con un bloque de fuerza intercalado.
    {
        _id: ROUTINE_ID.strengthConditioning,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 6,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.fastWalk,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 6,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 2,
                duracion: null,
                repeticiones: 4,
                descanso: 1,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.jumpRope,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 2,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.stationaryBike,
                        orden: 2,
                        series: null,
                        repeticiones: null,
                        tiempo: 8,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.rowingMachine,
                        orden: 3,
                        series: null,
                        repeticiones: null,
                        tiempo: 6,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 3,
                duracion: null,
                repeticiones: null,
                descanso: 2,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.dumbbellRow,
                        orden: 1,
                        series: 3,
                        repeticiones: 12,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "descanso",
                orden: 4,
                duracion: 3,
                repeticiones: null,
                descanso: null,
                ejercicios: [],
            },
        ],
    },

    // Rutina 7: Potencia y movilidad (8, 9, 10, 21 y 22)
    // Estructura de flexibilidad con calentamiento y bloque de movilidad.
    {
        _id: ROUTINE_ID.powerMobility,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 5,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.hipMobility,
                        orden: 1,
                        series: 2,
                        repeticiones: 10,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 2,
                duracion: null,
                repeticiones: 2,
                descanso: 1,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.hamstringStretch,
                        orden: 1,
                        series: 3,
                        repeticiones: null,
                        tiempo: 30,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.chestStretch,
                        orden: 2,
                        series: 3,
                        repeticiones: null,
                        tiempo: 30,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 3,
                duracion: null,
                repeticiones: null,
                descanso: 1,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.backStretch,
                        orden: 1,
                        series: 3,
                        repeticiones: null,
                        tiempo: 30,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.shoulderMobility,
                        orden: 2,
                        series: 3,
                        repeticiones: 12,
                        tiempo: null,
                    },
                ],
            },
        ],
    },

    // Rutina 8: Fuerza avanzada — progresión (1, 2, 11, 12 y 18)
    // Bloque de fuerza con descansos largos y un circuito final de potencia.
    {
        _id: ROUTINE_ID.advancedStrengthProgress,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 10,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.jumpRope,
                        orden: 1,
                        series: null,
                        repeticiones: null,
                        tiempo: 5,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 2,
                duracion: null,
                repeticiones: null,
                descanso: 3,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.benchPress,
                        orden: 1,
                        series: 5,
                        repeticiones: 6,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.squat,
                        orden: 2,
                        series: 5,
                        repeticiones: 6,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.shoulderPress,
                        orden: 3,
                        series: 4,
                        repeticiones: 8,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 3,
                duracion: null,
                repeticiones: 2,
                descanso: 2,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.pullUps,
                        orden: 1,
                        series: 4,
                        repeticiones: 6,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.jumpRope,
                        orden: 2,
                        series: null,
                        repeticiones: null,
                        tiempo: 3,
                    },
                ],
            },
        ],
    },

    // Rutina 9: Fuerza avanzada — ajuste rodilla (10, 11, 12, 15 y 17)
    // Modificación de la rutina 4 sin peso muerto, con menos carga articular.
    {
        _id: ROUTINE_ID.advancedStrengthKnee,
        version: 1,
        bloques: [
            {
                tipo: "calentamiento",
                orden: 1,
                duracion: 8,
                repeticiones: null,
                descanso: null,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.hipMobility,
                        orden: 1,
                        series: 2,
                        repeticiones: 10,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "serie",
                orden: 2,
                duracion: null,
                repeticiones: null,
                descanso: 3,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.shoulderPress,
                        orden: 1,
                        series: 4,
                        repeticiones: 6,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.pullUps,
                        orden: 2,
                        series: 4,
                        repeticiones: 6,
                        tiempo: null,
                    },
                ],
            },
            {
                tipo: "circuito",
                orden: 3,
                duracion: null,
                repeticiones: 3,
                descanso: 2,
                ejercicios: [
                    {
                        id_ejercicio: EXERCISE_ID.dumbbellLunge,
                        orden: 1,
                        series: 3,
                        repeticiones: 10,
                        tiempo: null,
                    },
                    {
                        id_ejercicio: EXERCISE_ID.hammerCurl,
                        orden: 2,
                        series: 3,
                        repeticiones: 12,
                        tiempo: null,
                    },
                ],
            },
        ],
    },
];
