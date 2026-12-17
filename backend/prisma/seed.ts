// Datos iniciales de la base de datos

import 'dotenv/config'
import { createPrismaClient } from '../src/infrastructure/database/prisma/prisma-client.js'
import { Gender, Intensity, Type } from '../src/infrastructure/database/generated/enums.js'
import { BcryptPasswordHashGateway } from '../src/interfaces/gateways/auth/bcrypt-password-hash-gateway.js'

function required(name: string): string {
    const value = process.env[name]
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`)
    }
    return value
}

/**
 * Resincroniza la secuencia autoincremental de una tabla con el máximo id existente.
 * Necesario porque los seeds insertan varias filas con ids explícitos (p. ej. {idUser: 5}),
 * lo que deja la secuencia por detrás: el próximo INSERT tomaría un id ya ocupado y
 * fallaría con una violación de clave primaria (P2002).
 *
 * Ojo: pg_get_serial_sequence NO distingue mayúsculas a menos que el nombre lleve
 * comillas dobles embebidas, por eso se pasan como '"Sede"' y no como 'Sede'.
 */
async function resetSequence(tableName: string, idColumn: string): Promise<void> {
    await prisma.$executeRawUnsafe(
        `SELECT setval(
            pg_get_serial_sequence('"${tableName}"', '${idColumn}'),
            COALESCE((SELECT MAX("${idColumn}") FROM "${tableName}"), 0) + 1,
            false
        )`
    );
}

const prisma = createPrismaClient(required('DATABASE_URL'));

try{
    await main()
} finally{
    await prisma.$disconnect();
}

async function main(){
    await seedLocations();
    await seedUsers();
    await seedAdmins();
    await seedTrainers();
    await seedHeadTrainer();
    await seedClients();
    await seedExerciseTypes();
    await seedMuscleGroups();
    await seedExercises();
    await seedClassificationByType();
    await seedClassificationByMuscleGroups();
    await seedTrainingPrograms();
    await seedProgramCoversGroups();
    await seedGenerateRoutinePermissions();
    await seedValidateRoutinePermissions();
    await seedProgramEnrollments();
    await seedEnrollmentRequests();
    await seedRoutines();
    await seedRoutineBelongPrograms();
    await seedIsModification();
    await seedIncludesExercises();
    await seedValidateRoutines();
    await seedRoutineValidationHistory();
    await seedAssignedRoutines();
    await seedAssignmentRequests();
    await seedSessions();
    await seedAdjustmentRequests();
}

//===Añadiendo sedes===
async function seedLocations(){
    if (await prisma.location.count() === 0) {
        await prisma.location.createMany({
            data:[
                {name: "Sede Centro", address: "Calle 23, esquina a L, Plaza"},
                {name: "Sede Este"  , address: "Avenida del Puerto 120, Habana del Este"},
                {name: "Sede Oeste" , address: "Calle 100, Playa"},
                {name: "Sede Norte" , address: "Avenida 5ta y 112, Marianao"},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Sede añadidos correctamente")
    }
    await resetSequence('Sede', 'id_sede');
}

async function seedUsers(){
    if (await prisma.user.count() === 0) {
        const hasher = new BcryptPasswordHashGateway(12);
        // Contraseña común de entrenadores y clientes; los administradores
        // conservan sus credenciales originales porque las usan pruebas y docs.
        const password = await hasher.hash('WeWillRockYou2026!')
        await prisma.user.createMany({
            data:[
                // ==Administradores==
                {idUser:1 , name: "Diana Martínez"    , email: "diana.admin@gym.test"    , phone: "55501010", active:true, password: await hasher.hash('Dimoon2!')    , registerDate:new Date('2026-01-10')},
                {idUser:2 , name: "José Antonio Bello", email: "jose.admin@gym.test"     , phone: "55501011", active:true, password: await hasher.hash('jotaBello1!'), registerDate:new Date('2026-01-12')},
                {idUser:3 , name: "Andriu Ferreyra"   , email: "andriu.admin@gym.test"   , phone: "55501012", active:true, password: await hasher.hash('drewds3!')   , registerDate:new Date('2026-01-15')},
                {idUser:4 , name: "Yisell Velázquez"  , email: "yisell.admin@gym.test"   , phone: "55501014", active:true, password: await hasher.hash('G153ll3!')   , registerDate:new Date('2026-01-20')},
                {idUser:5 , name: "Ana Laura Oliva"   , email: "ana.admin@gym.test"      , phone: "55501015", active:true, password: await hasher.hash('Black_witch06'), registerDate:new Date('2026-01-25')},

                // ==Entrenadores==
                {idUser:6 , name: "Satoru Gojo"       , email: "satoru.trainer@gym.test" , phone: "55501016", active:true, password, registerDate:new Date('2026-02-01')},
                {idUser:7 , name: "Anthony Stark"     , email: "ironman.trainer@gym.test", phone: "55501017", active:true, password, registerDate:new Date('2026-02-05')},
                {idUser:8 , name: "Escanor Lion"      , email: "escanor.trainer@gym.test", phone: "55501018", active:true, password, registerDate:new Date('2026-02-10')},
                {idUser:12, name: "Marta Sánchez"     , email: "marta.trainer@gym.test"  , phone: "55501022", active:true, password, registerDate:new Date('2026-02-15')},
                {idUser:13, name: "Rafael Duarte"     , email: "rafael.trainer@gym.test" , phone: "55501023", active:true, password, registerDate:new Date('2026-02-20')},
                {idUser:23, name: "Carlos Ruiz"       , email: "carlos.trainer@gym.test" , phone: "55501033", active:true, password, registerDate:new Date('2026-02-25')},

                // ==Clientes==
                {idUser:9 , name: "Light Yagami"      , email: "light.client@gym.test"   , phone: "55501019", active:true, password, registerDate:new Date('2026-03-01')},
                {idUser:10, name: "Derek Hale"        , email: "derek.client@gym.test"   , phone: "55501020", active:true, password, registerDate:new Date('2026-03-05')},
                {idUser:11, name: "Ace Portgas"       , email: "firefist.client@gym.test", phone: "55501021", active:true, password, registerDate:new Date('2026-03-10')},
                {idUser:14, name: "Laura Méndez"      , email: "laura.mendez@gym.test"   , phone: "55501024", active:true, password, registerDate:new Date('2026-04-01')},
                {idUser:15, name: "Carlos Rivas"      , email: "carlos.rivas@gym.test"   , phone: "55501025", active:true, password, registerDate:new Date('2026-04-10')},
                {idUser:16, name: "Mariana Pérez"     , email: "mariana.perez@gym.test"  , phone: "55501026", active:true, password, registerDate:new Date('2026-05-01')},
                {idUser:17, name: "Diego Fuentes"     , email: "diego.fuentes@gym.test"  , phone: "55501027", active:true, password, registerDate:new Date('2026-05-15')},
                {idUser:18, name: "Valeria Castro"    , email: "valeria.castro@gym.test" , phone: "55501028", active:true, password, registerDate:new Date('2026-06-01')},
                {idUser:19, name: "Héctor Salas"      , email: "hector.salas@gym.test"   , phone: "55501029", active:true, password, registerDate:new Date('2026-06-15')},
                {idUser:20, name: "Camila Duarte"     , email: "camila.duarte@gym.test"  , phone: "55501030", active:true, password, registerDate:new Date('2026-08-01')},
                {idUser:21, name: "Alex Ibarra"       , email: "alex.ibarra@gym.test"    , phone: "55501031", active:true, password, registerDate:new Date('2026-09-01')},
                {idUser:22, name: "Rosa Herrera"      , email: "rosa.herrera@gym.test"   , phone: "55501032", active:false, password, registerDate:new Date('2026-09-15')},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Usuario añadidos correctamente")
    }
    await resetSequence('Usuario', 'id_usuario');
}

async function seedAdmins() {
    if(await prisma.admin.count()>0) return;
    await prisma.admin.createMany({
        data: [
            {idAdmin:1},
            {idAdmin:2},
            {idAdmin:3},
            {idAdmin:4},
            {idAdmin:5},
        ],
        skipDuplicates:true,
    })
    console.log("Datos de la tabla Administrador añadidos correctamente")
}

//===Rellenando roles de entrenadores===
async function seedTrainers(){
    if(await prisma.trainer.count()>0) return;
    await prisma.trainer.createMany({
        data:[
            {idTrainer:6, specialty:"Fuerza e hipertrofia"},
            {idTrainer:7, specialty:"Acondicionamiento físico"},
            {idTrainer:8, specialty:"Movilidad y flexibilidad"},
            {idTrainer:12, specialty:"Rehabilitación y movilidad"},
            {idTrainer:13, specialty:"Fuerza avanzada y potencia"},
            {idTrainer:23, specialty:"Fuerza y resistencia"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Entrenador añadidos correctamente")
}

//===Jefe de sala===
async function seedHeadTrainer(){
    if(await prisma.headTrainer.count()>0) return;
    await prisma.headTrainer.createMany({
        data:[
            {idHeadTrainer:6},
            {idHeadTrainer:13},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Jefe_de_sala añadidos correctamente")
}

//===Rellenando roles de clientes===
async function seedClients(){
    if(await prisma.client.count()>0) return;
    await prisma.client.createMany({
        data:[
            {idClient:9 , age:23, gender:Gender.MASCULINO, idLocation:1},
            {idClient:10, age:24, gender:Gender.MASCULINO, idLocation:1},
            {idClient:11, age:20, gender:Gender.MASCULINO, idLocation:2},
            {idClient:14, age:27, gender:Gender.FEMENINO , idLocation:1},
            {idClient:15, age:34, gender:Gender.MASCULINO, idLocation:2},
            {idClient:16, age:41, gender:Gender.FEMENINO , idLocation:3},
            {idClient:17, age:19, gender:Gender.MASCULINO, idLocation:4},
            {idClient:18, age:52, gender:Gender.FEMENINO , idLocation:1},
            {idClient:19, age:46, gender:Gender.MASCULINO, idLocation:3},
            {idClient:20, age:31, gender:Gender.FEMENINO , idLocation:4},
            {idClient:21, age:22, gender:Gender.OTRO     , idLocation:2},
            {idClient:22, age:58, gender:Gender.FEMENINO , idLocation:1},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Cliente añadidos correctamente")
}

//===Tipos de ejercicio===
async function seedExerciseTypes(){
    if (await prisma.exerciseType.count() === 0) {
        await prisma.exerciseType.createMany({
            data:[
                {idType:1, name:Type.FUERZA},
                {idType:2, name:Type.CARDIO},
                {idType:3, name:Type.FLEXIBILIDAD},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Tipo_Ejercicio añadidos correctamente")
    }
    await resetSequence('Tipo_Ejercicio', 'id_tipo');
}

//===Grupos musculares===
async function seedMuscleGroups(){
    if(await prisma.muscleGroup.count()>0) return;
    await prisma.muscleGroup.createMany({
        data:[
            {idGroup:1 , name:"Pectorales"},
            {idGroup:2 , name:"Espalda"},
            {idGroup:3 , name:"Hombros"},
            {idGroup:4 , name:"Bíceps"},
            {idGroup:5 , name:"Tríceps"},
            {idGroup:6 , name:"Cuádriceps"},
            {idGroup:7 , name:"Isquiotibiales"},
            {idGroup:8 , name:"Glúteos"},
            {idGroup:9 , name:"Abdominales"},
            {idGroup:10, name:"Pantorrillas"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Grupo_Muscular añadidos correctamente")
}

//===Ejercicios creados por los entrenadores===
async function seedExercises(){
    if (await prisma.exercise.count() === 0) {
        await prisma.exercise.createMany({
            data:[
                // Gojo
                {name:"Press de banca"                , description:"Empuje horizontal con barra en banco plano"                        , idCreator:6 , intensity:Intensity.ALTA },
                {name:"Sentadilla"                    , description:"Flexión de rodillas y cadera con barra"                            , idCreator:6 , intensity:Intensity.ALTA },
                {name:"Remo con mancuerna"            , description:"Tracción unilateral de mancuerna hacia la cadera"                  , idCreator:6 , intensity:Intensity.MEDIA},
                {name:"Curl de bíceps"                , description:"Flexión de codo con mancuernas"                                    , idCreator:6 , intensity:Intensity.BAJA },
                // Stark
                {name:"Caminata rápida"               , description:"Desplazamiento continuo a ritmo elevado"                           , idCreator:7 , intensity:Intensity.BAJA },
                {name:"Bicicleta estática"            , description:"Pedaleo continuo en bicicleta estacionaria"                        , idCreator:7 , intensity:Intensity.MEDIA},
                {name:"Plancha Abdominal"             , description:"Sostener el cuerpo alineado sobre antebrazos y pies"               , idCreator:7 , intensity:Intensity.MEDIA},
                // Escanor
                {name:"Estiramiento de isquiotibiales", description:"Flexión de tronco controlada con piernas extendidas"               , idCreator:8 , intensity:Intensity.BAJA },
                {name:"Estiramiento de pectoral"      , description:"Apertura del brazo apoyado contra una pared"                       , idCreator:8 , intensity:Intensity.BAJA },
                {name:"Movilidad de cadera"           , description:"Rotaciones controladas de cadera en posición de pie"               , idCreator:8 , intensity:Intensity.MEDIA},
                // Marta (fuerza avanzada y rehabilitación)
                {name:"Press militar"                 , description:"Empuje vertical con barra desde los hombros"                       , idCreator:12, intensity:Intensity.ALTA },
                {name:"Dominadas"                     , description:"Tracción vertical con el peso corporal en barra fija"              , idCreator:12, intensity:Intensity.ALTA },
                {name:"Peso muerto"                   , description:"Levantamiento de barra desde el suelo con cadera y rodillas"       , idCreator:12, intensity:Intensity.ALTA },
                {name:"Zancadas con mancuernas"       , description:"Zancadas alternas con mancuernas"                                  , idCreator:12, intensity:Intensity.MEDIA},
                {name:"Curl martillo"                 , description:"Flexión de codo con mancuernas en agarre neutro"                   , idCreator:12, intensity:Intensity.BAJA },
                // Rafael (fuerza avanzada)
                {name:"Fondos en paralelas"           , description:"Fondos en paralelas con el peso corporal"                          , idCreator:13, intensity:Intensity.ALTA },
                {name:"Elevación lateral de hombros"  , description:"Elevación lateral de brazos con mancuernas"                        , idCreator:13, intensity:Intensity.BAJA },
                // Stark (cardio)
                {name:"Salto de cuerda"               , description:"Saltos continuos con cuerda"                                       , idCreator:7 , intensity:Intensity.ALTA },
                {name:"Remo ergómetro"                , description:"Tracción continua en remo ergómetro"                               , idCreator:7 , intensity:Intensity.MEDIA},
                {name:"Trote continuo"                , description:"Carrera continua a ritmo moderado"                                 , idCreator:7 , intensity:Intensity.BAJA },
                // Escanor (flexibilidad)
                {name:"Estiramiento de espalda"       , description:"Flexión de tronco para estirar la espalda"                         , idCreator:8 , intensity:Intensity.BAJA },
                {name:"Movilidad de hombros"          , description:"Rotaciones y elevaciones controladas de hombros"                   , idCreator:8 , intensity:Intensity.BAJA },
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Ejercicio añadidos correctamente")
    }
    await resetSequence('Ejercicio', 'id_ejercicio');
}

//===Clasificación de tipo de los ejercicios===
async function seedClassificationByType(){
    if(await prisma.classificationByType.count()>0) return;
    await prisma.classificationByType.createMany({
        data:[
            {idExercise:1 , idType:1},
            {idExercise:2 , idType:1},
            {idExercise:3 , idType:1},
            {idExercise:4 , idType:1},
            {idExercise:5 , idType:2},
            {idExercise:6 , idType:2},
            {idExercise:7 , idType:1},
            {idExercise:8 , idType:3},
            {idExercise:9 , idType:3},
            {idExercise:10, idType:3},
            {idExercise:11, idType:1},
            {idExercise:12, idType:1},
            {idExercise:13, idType:1},
            {idExercise:14, idType:1},
            {idExercise:15, idType:1},
            {idExercise:16, idType:1},
            {idExercise:17, idType:1},
            {idExercise:18, idType:2},
            {idExercise:19, idType:2},
            {idExercise:20, idType:2},
            {idExercise:21, idType:3},
            {idExercise:22, idType:3},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Clasificacion_por_Tipo añadidos correctamente")
}

//===Clasificación por grupos musculares===
async function seedClassificationByMuscleGroups(){
    if(await prisma.classificationByMuscleGroup.count()>0) return;
    await prisma.classificationByMuscleGroup.createMany({
        data:[
            // Press de banca
            {idExercise:1 , idGroup:1}, {idExercise:1 , idGroup:5}, {idExercise:1 , idGroup:3},
            // Sentadilla
            {idExercise:2 , idGroup:6}, {idExercise:2 , idGroup:8}, {idExercise:2 , idGroup:7},
            // Remo con mancuerna
            {idExercise:3 , idGroup:2}, {idExercise:3 , idGroup:4},
            // Curl de bíceps
            {idExercise:4 , idGroup:4},
            // Caminata rápida
            {idExercise:5 , idGroup:6}, {idExercise:5 , idGroup:8}, {idExercise:5 , idGroup:10},
            // Bicicleta estática
            {idExercise:6 , idGroup:6}, {idExercise:6 , idGroup:7}, {idExercise:6 , idGroup:10},
            // Plancha Abdominal
            {idExercise:7 , idGroup:9},
            // Estiramiento de isquiotibiales
            {idExercise:8 , idGroup:7},
            // Estiramiento de pectoral
            {idExercise:9 , idGroup:1},
            // Movilidad de cadera
            {idExercise:10, idGroup:8}, {idExercise:10, idGroup:6},
            // Press militar
            {idExercise:11, idGroup:3}, {idExercise:11, idGroup:5},
            // Dominadas
            {idExercise:12, idGroup:2}, {idExercise:12, idGroup:4},
            // Peso muerto
            {idExercise:13, idGroup:7}, {idExercise:13, idGroup:8}, {idExercise:13, idGroup:2},
            // Fondos en paralelas
            {idExercise:14, idGroup:1}, {idExercise:14, idGroup:5},
            // Zancadas con mancuernas
            {idExercise:15, idGroup:6}, {idExercise:15, idGroup:8},
            // Elevación lateral de hombros
            {idExercise:16, idGroup:3},
            // Curl martillo
            {idExercise:17, idGroup:4},
            // Salto de cuerda
            {idExercise:18, idGroup:10}, {idExercise:18, idGroup:6},
            // Remo ergómetro
            {idExercise:19, idGroup:2}, {idExercise:19, idGroup:6},
            // Trote continuo
            {idExercise:20, idGroup:6}, {idExercise:20, idGroup:7}, {idExercise:20, idGroup:10},
            // Estiramiento de espalda
            {idExercise:21, idGroup:2},
            // Movilidad de hombros
            {idExercise:22, idGroup:3},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Clasificacion_por_Grupo_Muscular añadidos correctamente")
}

//===Programas de entrenamiento===
async function seedTrainingPrograms(){
    if (await prisma.trainingProgram.count() === 0) {
        await prisma.trainingProgram.createMany({
            data:[
                {
                    name:"Hipertrofia inicial",
                    active:true,
                    objective:"Aumentar fuerza y masa muscular con progresión gradual",
                    description:"Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y una progresión de carga controlada.",
                },
                {
                    name:"Resistencia general",
                    active:true,
                    objective:"Mejorar capacidad cardiovascular y resistencia muscular",
                    description:"Programa centrado en actividades aeróbicas continuas y ejercicios de tonificación para elevar la resistencia física general.",
                },
                {
                    name:"Movilidad y Bienestar",
                    active:true,
                    objective:"Mejorar movilidad articular y flexibilidad",
                    description:"Programa basado en estiramientos y ejercicios de movilidad articular para mejorar la flexibilidad y prevenir lesiones.",
                },
                {
                    name:"Fuerza avanzada",
                    active:true,
                    objective:"Desarrollar fuerza máxima y potencia con cargas altas",
                    description:"Programa para clientes con experiencia que dominan la técnica básica y buscan incrementar su fuerza máxima mediante cargas altas y progresión controlada.",
                },
                {
                    name:"Rehabilitación y movilidad",
                    active:false,
                    objective:"Recuperar movilidad y prevenir lesiones",
                    description:"Programa pausado temporalmente. Está orientado a la recuperación de movilidad articular y al fortalecimiento preventivo tras una lesión.",
                },
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Programa_de_Entrenamiento añadidos correctamente")
    }
    await resetSequence('Programa_de_Entrenamiento', 'id_programa');
}

//===Grupos cubiertos por cada programa===
async function seedProgramCoversGroups(){
    if(await prisma.programCoversGroup.count()>0) return;
    await prisma.programCoversGroup.createMany({
        data:[
            // Hipertrofia inicial cubre pectorales, espalda, bíceps, tríceps, cuádriceps y glúteos
            {idProgram:1, idGroup:1}, {idProgram:1, idGroup:2}, {idProgram:1, idGroup:4},
            {idProgram:1, idGroup:5}, {idProgram:1, idGroup:6}, {idProgram:1, idGroup:8},
            // Resistencia general cubre cuádriceps, abdominales y pantorrillas
            {idProgram:2, idGroup:6}, {idProgram:2, idGroup:9}, {idProgram:2, idGroup:10},
            // Movilidad y bienestar cubre pectorales, isquiotibiales y glúteos
            {idProgram:3, idGroup:1}, {idProgram:3, idGroup:7}, {idProgram:3, idGroup:8},
            // Fuerza avanzada cubre pectorales, espalda, hombros, tríceps, cuádriceps y glúteos
            {idProgram:4, idGroup:1}, {idProgram:4, idGroup:2}, {idProgram:4, idGroup:3},
            {idProgram:4, idGroup:5}, {idProgram:4, idGroup:6}, {idProgram:4, idGroup:8},
            // Rehabilitación y movilidad cubre isquiotibiales, glúteos, abdominales y pantorrillas
            {idProgram:5, idGroup:7}, {idProgram:5, idGroup:8}, {idProgram:5, idGroup:9},
            {idProgram:5, idGroup:10},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Programa_Cubre_Grupo añadidos correctamente")
}

//===Permisos para generar rutinas===
async function seedGenerateRoutinePermissions(){
    if(await prisma.generateRoutinePermission.count()>0) return;
    await prisma.generateRoutinePermission.createMany({
        data:[
            {idTrainer:6, idProgram:1},
            {idTrainer:7, idProgram:2},
            {idTrainer:8, idProgram:3},
            {idTrainer:12, idProgram:4},
            // Rafael es jefe de sala y genera rutinas en dos programas.
            {idTrainer:13, idProgram:4},
            {idTrainer:13, idProgram:5},
            // Carlos genera rutinas en dos programas activos.
            {idTrainer:23, idProgram:1},
            {idTrainer:23, idProgram:2},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Puede_Generar_Rutina añadidos correctamente")
}

//===Permisos para validar rutinas===
async function seedValidateRoutinePermissions(){
    if(await prisma.validateRoutinePermission.count()>0) return;
    await prisma.validateRoutinePermission.createMany({
        data:[
            {idTrainer:6, idProgram:1},
            {idTrainer:6, idProgram:2},
            {idTrainer:6, idProgram:3},
            {idTrainer:13, idProgram:4},
            {idTrainer:13, idProgram:5},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Puede_Validar_Rutina añadidos correctamente")
}

//===Inscripciones a programas===
async function seedProgramEnrollments(){
    if(await prisma.programEnrollment.count()>0) return;
    await prisma.programEnrollment.createMany({
        data:[
            // Programa 1: activos, más una clienta inactiva.
            {idClient:9 , idProgram:1, registrationDate:new Date('2026-10-01'), state:"Activo"},
            {idClient:14, idProgram:1, registrationDate:new Date('2026-08-20'), state:"Activo"},
            {idClient:22, idProgram:1, registrationDate:new Date('2026-07-15'), state:"Inactivo"},
            // Programa 2: varios activos.
            {idClient:9 , idProgram:2, registrationDate:new Date('2026-10-10'), state:"Activo"},
            {idClient:10, idProgram:2, registrationDate:new Date('2026-10-03'), state:"Activo"},
            {idClient:11, idProgram:2, registrationDate:new Date('2026-09-01'), state:"Activo"},
            // Programa 3: un activo y uno inactivo.
            {idClient:11, idProgram:3, registrationDate:new Date('2026-10-05'), state:"Activo"},
            {idClient:18, idProgram:3, registrationDate:new Date('2026-07-01'), state:"Inactivo"},
            // Programa 4: activos y un completado.
            {idClient:15, idProgram:4, registrationDate:new Date('2026-09-01'), state:"Activo"},
            {idClient:16, idProgram:4, registrationDate:new Date('2026-09-02'), state:"Activo"},
            {idClient:17, idProgram:4, registrationDate:new Date('2026-08-15'), state:"Activo"},
            {idClient:19, idProgram:4, registrationDate:new Date('2026-05-10'), state:"Completado"},
            // Programa 5: inscripción activa para las clientas del programa pausado.
            {idClient:18, idProgram:5, registrationDate:new Date('2026-10-01'), state:"Activo"},
            {idClient:20, idProgram:5, registrationDate:new Date('2026-09-20'), state:"Activo"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Inscripcion_Programa añadidos correctamente")
}

//===Solicitudes de inscripción===
async function seedEnrollmentRequests(){
    if(await prisma.enrollmentRequest.count()>0) return;
    await prisma.enrollmentRequest.createMany({
        data:[
            {clientId:11, trainingProgramId:1, date:new Date('2026-12-05'), type:"ASIGNAR"},
            {clientId:14, trainingProgramId:4, date:new Date('2026-12-04'), type:"ASIGNAR"},
            {clientId:17, trainingProgramId:1, date:new Date('2026-12-06'), type:"ASIGNAR"},
            {clientId:18, trainingProgramId:3, date:new Date('2026-12-01'), type:"REASIGNAR"},
            {clientId:19, trainingProgramId:4, date:new Date('2026-12-02'), type:"DESASIGNAR"},
            {clientId:21, trainingProgramId:1, date:new Date('2026-12-03'), type:"ASIGNAR"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Peticion_Inscripcion añadidos correctamente")
}

//===Rutinas===
async function seedRoutines(){
    if (await prisma.routine.count() === 0) {
        await prisma.routine.createMany({
            data:[
                {idRoutine:1, name:"Fuerza cuerpo completo"        , strength:1.00, cardio:0.00, flexibility:0.00, exercisesNumber:5, idCreator:6 , date:new Date('2026-10-01'), automaticGeneration:true},
                {idRoutine:2, name:"Resistencia básica"            , strength:0.50, cardio:0.50, flexibility:0.00, exercisesNumber:4, idCreator:7 , date:new Date('2026-10-02'), automaticGeneration:true},
                {idRoutine:3, name:"Movilidad general"             , strength:0.00, cardio:0.00, flexibility:1.00, exercisesNumber:3, idCreator:8 , date:new Date('2026-10-03'), automaticGeneration:true},
                {idRoutine:4, name:"Fuerza avanzada — bloque A"    , strength:0.80, cardio:0.20, flexibility:0.00, exercisesNumber:6, idCreator:12, date:new Date('2026-09-01'), automaticGeneration:false},
                {idRoutine:5, name:"Fuerza avanzada — bloque B"    , strength:1.00, cardio:0.00, flexibility:0.00, exercisesNumber:5, idCreator:12, date:new Date('2026-09-12'), automaticGeneration:true},
                {idRoutine:6, name:"Fuerza y acondicionamiento"    , strength:0.60, cardio:0.40, flexibility:0.00, exercisesNumber:5, idCreator:13, date:new Date('2026-09-20'), automaticGeneration:true},
                {idRoutine:7, name:"Potencia y movilidad"          , strength:0.60, cardio:0.20, flexibility:0.20, exercisesNumber:5, idCreator:13, date:new Date('2026-10-01'), automaticGeneration:true},
                {idRoutine:8, name:"Fuerza avanzada — progresión"  , strength:0.80, cardio:0.20, flexibility:0.00, exercisesNumber:5, idCreator:13, date:new Date('2026-11-15'), automaticGeneration:true},
                {idRoutine:9, name:"Fuerza avanzada — ajuste rodilla", strength:1.00, cardio:0.00, flexibility:0.00, exercisesNumber:5, idCreator:12, date:new Date('2026-10-17'), automaticGeneration:false},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Rutina añadidos correctamente")
    }
    await resetSequence('Rutina', 'id_rutina');
}

//===Rutina pertenece a programas===
async function seedRoutineBelongPrograms(){
    if(await prisma.routineBelongProgram.count()>0) return;
    await prisma.routineBelongProgram.createMany({
        data:[
            {idProgram:1, idRoutine:1},
            {idProgram:2, idRoutine:1},
            {idProgram:2, idRoutine:2},
            {idProgram:3, idRoutine:3},
            {idProgram:4, idRoutine:4},
            {idProgram:4, idRoutine:5},
            {idProgram:4, idRoutine:8},
            {idProgram:4, idRoutine:9},
            // El programa 5 agrupa las rutinas de rehabilitación y movilidad.
            {idProgram:5, idRoutine:6},
            {idProgram:5, idRoutine:7},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Rutina_Pertenece_Programa añadidos correctamente")
}

//===Rutinas que son modificaciones de otra===
async function seedIsModification(){
    if(await prisma.isModification.count()>0) return;
    await prisma.isModification.createMany({
        data:[
            {originalRoutineId:4, modificatedRoutineId:9},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Es_Modificacion añadidos correctamente")
}

//===Rutinas incluyen ejercicios===
async function seedIncludesExercises(){
    if(await prisma.includesExercise.count()>0) return;
    await prisma.includesExercise.createMany({
        data:[
            // Fuerza cuerpo completo
            {idRoutine:1, idExercise:1}, {idRoutine:1, idExercise:2}, {idRoutine:1, idExercise:3},
            {idRoutine:1, idExercise:4}, {idRoutine:1, idExercise:7},
            // Resistencia básica
            {idRoutine:2, idExercise:5}, {idRoutine:2, idExercise:6}, {idRoutine:2, idExercise:7},
            {idRoutine:2, idExercise:2},
            // Movilidad general
            {idRoutine:3, idExercise:8}, {idRoutine:3, idExercise:9}, {idRoutine:3, idExercise:10},
            // Fuerza avanzada — bloque A
            {idRoutine:4, idExercise:11}, {idRoutine:4, idExercise:12}, {idRoutine:4, idExercise:13},
            {idRoutine:4, idExercise:15}, {idRoutine:4, idExercise:16}, {idRoutine:4, idExercise:22},
            // Fuerza avanzada — bloque B
            {idRoutine:5, idExercise:12}, {idRoutine:5, idExercise:13}, {idRoutine:5, idExercise:14},
            {idRoutine:5, idExercise:17}, {idRoutine:5, idExercise:18},
            // Fuerza y acondicionamiento
            {idRoutine:6, idExercise:3}, {idRoutine:6, idExercise:5}, {idRoutine:6, idExercise:6},
            {idRoutine:6, idExercise:18}, {idRoutine:6, idExercise:19},
            // Potencia y movilidad
            {idRoutine:7, idExercise:8}, {idRoutine:7, idExercise:9}, {idRoutine:7, idExercise:10},
            {idRoutine:7, idExercise:21}, {idRoutine:7, idExercise:22},
            // Fuerza avanzada — progresión
            {idRoutine:8, idExercise:1}, {idRoutine:8, idExercise:2}, {idRoutine:8, idExercise:11},
            {idRoutine:8, idExercise:12}, {idRoutine:8, idExercise:18},
            // Fuerza avanzada — ajuste rodilla
            {idRoutine:9, idExercise:10}, {idRoutine:9, idExercise:11}, {idRoutine:9, idExercise:12},
            {idRoutine:9, idExercise:15}, {idRoutine:9, idExercise:17},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Incluye_Ejercicio añadidos correctamente")
}

//===Validación de rutinas===
async function seedValidateRoutines(){
    if(await prisma.validateRoutine.count()>0) return;
    await prisma.validateRoutine.createMany({
        data:[
            {idValdidator:6 , idRoutine:1, date:new Date('2026-10-12'), approved:true , observations:"Rutina revisada; carga inicial adecuada"},
            {idValdidator:6 , idRoutine:2, date:new Date('2026-10-13'), approved:true , observations:"Distribución equilibrada de actividades"},
            {idValdidator:6 , idRoutine:3, date:new Date('2026-10-14'), approved:false, observations:"Ajustar selección de ejercicios y volver a presentar"},
            {idValdidator:13, idRoutine:4, date:new Date('2026-09-10'), approved:true , observations:"Carga alta verificada y progresión adecuada"},
            {idValdidator:13, idRoutine:6, date:new Date('2026-09-28'), approved:true , observations:"Distribución cardiovascular adecuada"},
            {idValdidator:13, idRoutine:7, date:new Date('2026-10-05'), approved:false, observations:"Incluir más ejercicios de movilidad de cadera"},
            {idValdidator:13, idRoutine:9, date:new Date('2026-10-20'), approved:true , observations:"Ajuste de rodilla aprobado"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Validar_Rutina añadidos correctamente")
}

//===Historial de validación de rutinas===
async function seedRoutineValidationHistory(){
    if(await prisma.routineValidationHistory.count()>0) return;
    await prisma.routineValidationHistory.createMany({
        data:[
            // Rutina 1: creada por el jefe de sala 6 y aprobada por él mismo.
            {idRoutine:1, state:"Pendiente", date:new Date('2026-10-10'), observations:"", idActor:6},
            {idRoutine:1, state:"Aprobada" , date:new Date('2026-10-12'), observations:"Rutina revisada; carga inicial adecuada", idActor:6},
            // Rutina 2: creada por el entrenador 7 y aprobada por el jefe de sala 6.
            {idRoutine:2, state:"Pendiente", date:new Date('2026-10-11'), observations:"", idActor:7},
            {idRoutine:2, state:"Aprobada" , date:new Date('2026-10-13'), observations:"Distribución equilibrada de actividades", idActor:6},
            // Rutina 3: creada por el entrenador 8 y rechazada por el jefe de sala 6.
            {idRoutine:3, state:"Pendiente", date:new Date('2026-10-12'), observations:"", idActor:8},
            {idRoutine:3, state:"Rechazada", date:new Date('2026-10-14'), observations:"Ajustar selección de ejercicios y volver a presentar", idActor:6},
            // Rutina 4: creada por la entrenadora 12 y aprobada por el jefe de sala 13.
            {idRoutine:4, state:"Pendiente", date:new Date('2026-09-08'), observations:"", idActor:12},
            {idRoutine:4, state:"Aprobada" , date:new Date('2026-09-10'), observations:"Carga alta verificada y progresión adecuada", idActor:13},
            // Rutina 5: pendiente de validación.
            {idRoutine:5, state:"Pendiente", date:new Date('2026-09-12'), observations:"", idActor:12},
            // Rutina 6: creada y aprobada por el jefe de sala 13.
            {idRoutine:6, state:"Pendiente", date:new Date('2026-09-22'), observations:"", idActor:13},
            {idRoutine:6, state:"Aprobada" , date:new Date('2026-09-28'), observations:"Distribución cardiovascular adecuada", idActor:13},
            // Rutina 7: creada por el jefe de sala 13 y rechazada por él mismo.
            {idRoutine:7, state:"Pendiente", date:new Date('2026-10-02'), observations:"", idActor:13},
            {idRoutine:7, state:"Rechazada", date:new Date('2026-10-05'), observations:"Incluir más ejercicios de movilidad de cadera", idActor:13},
            // Rutina 8: pendiente de validación.
            {idRoutine:8, state:"Pendiente", date:new Date('2026-11-16'), observations:"", idActor:13},
            // Rutina 9: ajuste de la rutina 4, aprobado por el jefe de sala 13.
            {idRoutine:9, state:"Pendiente", date:new Date('2026-10-18'), observations:"", idActor:12},
            {idRoutine:9, state:"Aprobada" , date:new Date('2026-10-20'), observations:"Ajuste de rodilla aprobado", idActor:13},
        ],
    });
    console.log("Datos de la tabla Historial_Validacion_Rutina añadidos correctamente")
}

//===Asignación de rutinas===
async function seedAssignedRoutines(){
    if(await prisma.assignedRoutine.count()>0) return;
    await prisma.assignedRoutine.createMany({
        data:[
            {idClient:9 , idRoutine:1, state:"Activo"},
            {idClient:10, idRoutine:2, state:"Activo"},
            {idClient:15, idRoutine:4, state:"Inactivo"},
            {idClient:15, idRoutine:9, state:"Activo"},
            {idClient:16, idRoutine:4, state:"Activo"},
            {idClient:17, idRoutine:4, state:"Activo"},
            {idClient:18, idRoutine:6, state:"Activo"},
            {idClient:19, idRoutine:4, state:"Completado"},
            {idClient:20, idRoutine:6, state:"Activo"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Rutina_Asignada añadidos correctamente")
}

//===Solicitudes de asignación de rutinas===
async function seedAssignmentRequests(){
    if(await prisma.assignmentRequest.count()>0) return;
    await prisma.assignmentRequest.createMany({
        data:[
            // Light (inscrito en los programas 1 y 2) pide la rutina 2, del programa 2.
            // El entrenador 7 genera rutinas en el programa 2, así que puede aceptarla.
            {clientId:9 , routineId:2, date:new Date('2026-12-10'), type:"ASIGNAR"},
            // Derek (programa 2) pide la rutina 1, compartida por los programas 1 y 2.
            {clientId:10, routineId:1, date:new Date('2026-12-08'), type:"ASIGNAR"},
            // Ace (programas 2 y 3) pide la rutina 2, del programa 2.
            {clientId:11, routineId:2, date:new Date('2026-12-09'), type:"ASIGNAR"},
            // Laura (programa 1) pide la rutina 1.
            {clientId:14, routineId:1, date:new Date('2026-12-05'), type:"ASIGNAR"},
            // Diego (programa 4) pide la rutina 9.
            {clientId:17, routineId:9, date:new Date('2026-12-07'), type:"ASIGNAR"},
            // Camila (programa 5) pide la rutina 6.
            {clientId:20, routineId:6, date:new Date('2026-12-06'), type:"ASIGNAR"},
        ],
        skipDuplicates:true,
    });
    console.log("Datos de la tabla Peticion_Asignacion añadidos correctamente")
}

//===Sesiones de entrenamiento===
async function seedSessions(){
    if (await prisma.session.count() === 0) {
        await prisma.session.createMany({
            data:[
                // Light con la rutina de fuerza
                {idSession:1, idClient:9 , idRoutine:1, date:new Date('2026-10-15'), duration:new Date(Date.UTC(1970, 0, 1, 1, 15)), observations:"Primera sesión de la rutina; técnica correcta en press de banca", totalRoutineExercises:5, completionRate:60},
                {idSession:2, idClient:9 , idRoutine:1, date:new Date('2026-10-17'), duration:new Date(Date.UTC(1970, 0, 1, 1, 10)), observations:"Buena ejecución general; se aumentó la carga en sentadilla", totalRoutineExercises:5, completionRate:80},
                {idSession:3, idClient:9 , idRoutine:1, date:new Date('2026-10-19'), duration:new Date(Date.UTC(1970, 0, 1, 1, 20)), observations:"Sesión completa; plancha abdominal sostenida un minuto", totalRoutineExercises:5, completionRate:100},
                // Derek con la rutina de resistencia
                {idSession:4, idClient:10, idRoutine:2, date:new Date('2026-10-16'), duration:new Date(Date.UTC(1970, 0, 1, 0, 45)), observations:"Caminata rápida y bicicleta completadas sin molestias", totalRoutineExercises:4, completionRate:50},
                {idSession:5, idClient:10, idRoutine:2, date:new Date('2026-10-18'), duration:new Date(Date.UTC(1970, 0, 1, 0, 50)), observations:"Mejoró la resistencia; plancha sostenida durante 40 segundos", totalRoutineExercises:4, completionRate:100},
                // Héctor con la rutina de fuerza avanzada (inscripción completada)
                {idSession:6, idClient:19, idRoutine:4, date:new Date('2026-09-12'), duration:new Date(Date.UTC(1970, 0, 1, 0, 55)), observations:"Primera sesión del bloque avanzado; técnica estable", totalRoutineExercises:6, completionRate:66.67},
                {idSession:7, idClient:19, idRoutine:4, date:new Date('2026-09-19'), duration:new Date(Date.UTC(1970, 0, 1, 0, 60)), observations:"Completó todas las series con buena postura", totalRoutineExercises:6, completionRate:100},
                // Carlos con la rutina 4 y después con la rutina 9 (ajuste aplicado)
                {idSession:8, idClient:15, idRoutine:4, date:new Date('2026-09-15'), duration:new Date(Date.UTC(1970, 0, 1, 1, 5)), observations:"Sesión completa; peso muerto sin molestias", totalRoutineExercises:6, completionRate:100},
                {idSession:9, idClient:15, idRoutine:4, date:new Date('2026-09-29'), duration:new Date(Date.UTC(1970, 0, 1, 1, 10)), observations:"Molestia leve en la rodilla durante el peso muerto", totalRoutineExercises:6, completionRate:83.33},
                {idSession:10, idClient:15, idRoutine:9, date:new Date('2026-10-25'), duration:new Date(Date.UTC(1970, 0, 1, 1, 0)), observations:"Primera sesión con la rutina ajustada; sin dolor", totalRoutineExercises:5, completionRate:100},
                {idSession:11, idClient:15, idRoutine:9, date:new Date('2026-11-08'), duration:new Date(Date.UTC(1970, 0, 1, 0, 55)), observations:"Progresión controlada; falta una serie de dominadas", totalRoutineExercises:5, completionRate:80},
                // Mariana con la rutina 4
                {idSession:12, idClient:16, idRoutine:4, date:new Date('2026-10-06'), duration:new Date(Date.UTC(1970, 0, 1, 0, 50)), observations:"Adaptación a las cargas altas; descansos algo largos", totalRoutineExercises:6, completionRate:66.67},
                {idSession:13, idClient:16, idRoutine:4, date:new Date('2026-10-20'), duration:new Date(Date.UTC(1970, 0, 1, 1, 0)), observations:"Mejor control técnico en press militar y dominadas", totalRoutineExercises:6, completionRate:83.33},
                {idSession:14, idClient:16, idRoutine:4, date:new Date('2026-11-03'), duration:new Date(Date.UTC(1970, 0, 1, 1, 5)), observations:"Sesión completa con incremento de carga", totalRoutineExercises:6, completionRate:100},
                // Valeria con la rutina 6
                {idSession:15, idClient:18, idRoutine:6, date:new Date('2026-11-18'), duration:new Date(Date.UTC(1970, 0, 1, 0, 45)), observations:"Abandonó tras el segundo bloque de cardio", totalRoutineExercises:5, completionRate:40},
                {idSession:16, idClient:18, idRoutine:6, date:new Date('2026-12-02'), duration:new Date(Date.UTC(1970, 0, 1, 0, 50)), observations:"Completó el circuito con buen ritmo", totalRoutineExercises:5, completionRate:100},
                // Camila con la rutina 6
                {idSession:17, idClient:20, idRoutine:6, date:new Date('2026-11-04'), duration:new Date(Date.UTC(1970, 0, 1, 0, 50)), observations:"Buen ritmo en remo y bicicleta", totalRoutineExercises:5, completionRate:80},
                {idSession:18, idClient:20, idRoutine:6, date:new Date('2026-11-25'), duration:new Date(Date.UTC(1970, 0, 1, 0, 55)), observations:"Completó todo el circuito; plancha al límite", totalRoutineExercises:5, completionRate:100},
                // Diego con la rutina 4
                {idSession:19, idClient:17, idRoutine:4, date:new Date('2026-12-01'), duration:new Date(Date.UTC(1970, 0, 1, 0, 40)), observations:"Sesión parcial; se detuvo por fatiga", totalRoutineExercises:6, completionRate:66.67},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Sesion añadidos correctamente")
    }
    if (await prisma.sessionExercise.count() === 0) {
        await prisma.sessionExercise.createMany({
            data:[
                // Sesión 1 (Light - rutina 1: 1,2,3,4,7)
                {idSession:1, idExercise:1, completed:true, notes:"Técnica correcta en press de banca"},
                {idSession:1, idExercise:2, completed:true, notes:null},
                {idSession:1, idExercise:3, completed:true, notes:null},
                {idSession:1, idExercise:4, completed:false, notes:"Fatiga en la última serie"},
                // Sesión 2
                {idSession:2, idExercise:1, completed:true, notes:null},
                {idSession:2, idExercise:2, completed:true, notes:"Se aumentó la carga en sentadilla"},
                {idSession:2, idExercise:3, completed:true, notes:null},
                {idSession:2, idExercise:4, completed:true, notes:null},
                {idSession:2, idExercise:7, completed:false, notes:"Pendiente completar último minuto"},
                // Sesión 3
                {idSession:3, idExercise:1, completed:true, notes:null},
                {idSession:3, idExercise:2, completed:true, notes:null},
                {idSession:3, idExercise:3, completed:true, notes:null},
                {idSession:3, idExercise:4, completed:true, notes:null},
                {idSession:3, idExercise:7, completed:true, notes:"Plancha sostenida un minuto"},
                // Sesión 4 (Derek - rutina 2: 5,6,7,2)
                {idSession:4, idExercise:5, completed:true, notes:"Sin molestias"},
                {idSession:4, idExercise:6, completed:true, notes:"Ritmo constante"},
                {idSession:4, idExercise:7, completed:false, notes:"Molestia leve en zona lumbar"},
                // Sesión 5
                {idSession:5, idExercise:5, completed:true, notes:null},
                {idSession:5, idExercise:6, completed:true, notes:null},
                {idSession:5, idExercise:7, completed:true, notes:"Sostenida durante 40 segundos"},
                {idSession:5, idExercise:2, completed:true, notes:null},
                // Sesión 6 (Héctor - rutina 4: 11,12,13,15,16,22)
                {idSession:6, idExercise:22, completed:true, notes:null},
                {idSession:6, idExercise:11, completed:true, notes:null},
                {idSession:6, idExercise:12, completed:true, notes:"Dominadas con banda de apoyo"},
                {idSession:6, idExercise:13, completed:true, notes:null},
                {idSession:6, idExercise:15, completed:false, notes:"Fatiga en la última serie"},
                // Sesión 7
                {idSession:7, idExercise:22, completed:true, notes:null},
                {idSession:7, idExercise:11, completed:true, notes:null},
                {idSession:7, idExercise:12, completed:true, notes:null},
                {idSession:7, idExercise:13, completed:true, notes:"Buena postura"},
                {idSession:7, idExercise:15, completed:true, notes:null},
                {idSession:7, idExercise:16, completed:true, notes:null},
                // Sesión 8 (Carlos - rutina 4)
                {idSession:8, idExercise:22, completed:true, notes:null},
                {idSession:8, idExercise:11, completed:true, notes:null},
                {idSession:8, idExercise:12, completed:true, notes:null},
                {idSession:8, idExercise:13, completed:true, notes:"Sin molestias"},
                {idSession:8, idExercise:15, completed:true, notes:null},
                {idSession:8, idExercise:16, completed:true, notes:null},
                // Sesión 9
                {idSession:9, idExercise:22, completed:true, notes:null},
                {idSession:9, idExercise:11, completed:true, notes:null},
                {idSession:9, idExercise:12, completed:true, notes:null},
                {idSession:9, idExercise:13, completed:true, notes:"Molestia leve en rodilla"},
                {idSession:9, idExercise:15, completed:false, notes:"Se detuvo por prevención"},
                {idSession:9, idExercise:16, completed:true, notes:null},
                // Sesión 10 (Carlos - rutina 9: 10,11,12,15,17)
                {idSession:10, idExercise:10, completed:true, notes:null},
                {idSession:10, idExercise:11, completed:true, notes:null},
                {idSession:10, idExercise:12, completed:true, notes:null},
                {idSession:10, idExercise:15, completed:true, notes:"Sin dolor en la rodilla"},
                {idSession:10, idExercise:17, completed:true, notes:null},
                // Sesión 11
                {idSession:11, idExercise:10, completed:true, notes:null},
                {idSession:11, idExercise:11, completed:true, notes:null},
                {idSession:11, idExercise:12, completed:true, notes:null},
                {idSession:11, idExercise:15, completed:true, notes:null},
                {idSession:11, idExercise:17, completed:false, notes:"Faltó una serie"},
                // Sesión 12 (Mariana - rutina 4)
                {idSession:12, idExercise:22, completed:true, notes:null},
                {idSession:12, idExercise:11, completed:true, notes:null},
                {idSession:12, idExercise:12, completed:false, notes:"Dominadas asistidas"},
                {idSession:12, idExercise:13, completed:true, notes:null},
                {idSession:12, idExercise:15, completed:true, notes:null},
                // Sesión 13
                {idSession:13, idExercise:22, completed:true, notes:null},
                {idSession:13, idExercise:11, completed:true, notes:null},
                {idSession:13, idExercise:12, completed:true, notes:null},
                {idSession:13, idExercise:13, completed:true, notes:null},
                {idSession:13, idExercise:15, completed:true, notes:null},
                {idSession:13, idExercise:16, completed:false, notes:"Última serie incompleta"},
                // Sesión 14
                {idSession:14, idExercise:22, completed:true, notes:null},
                {idSession:14, idExercise:11, completed:true, notes:null},
                {idSession:14, idExercise:12, completed:true, notes:null},
                {idSession:14, idExercise:13, completed:true, notes:null},
                {idSession:14, idExercise:15, completed:true, notes:null},
                {idSession:14, idExercise:16, completed:true, notes:null},
                // Sesión 15 (Valeria - rutina 6: 3,5,6,18,19)
                {idSession:15, idExercise:3, completed:true, notes:null},
                {idSession:15, idExercise:5, completed:true, notes:null},
                {idSession:15, idExercise:6, completed:false, notes:"No llegó al bloque de core"},
                // Sesión 16 (Valeria - rutina 6)
                {idSession:16, idExercise:3, completed:true, notes:null},
                {idSession:16, idExercise:5, completed:true, notes:null},
                {idSession:16, idExercise:6, completed:true, notes:null},
                {idSession:16, idExercise:18, completed:true, notes:null},
                {idSession:16, idExercise:19, completed:true, notes:"Ritmo constante"},
                // Sesión 17 (Camila - rutina 6)
                {idSession:17, idExercise:3, completed:true, notes:null},
                {idSession:17, idExercise:5, completed:true, notes:null},
                {idSession:17, idExercise:6, completed:true, notes:null},
                {idSession:17, idExercise:18, completed:true, notes:null},
                {idSession:17, idExercise:19, completed:false, notes:"Sin tiempo para terminar"},
                // Sesión 18 (Camila - rutina 6)
                {idSession:18, idExercise:3, completed:true, notes:null},
                {idSession:18, idExercise:5, completed:true, notes:null},
                {idSession:18, idExercise:6, completed:true, notes:"Plancha al límite"},
                {idSession:18, idExercise:18, completed:true, notes:null},
                {idSession:18, idExercise:19, completed:true, notes:null},
                // Sesión 19 (Diego - rutina 4)
                {idSession:19, idExercise:22, completed:true, notes:null},
                {idSession:19, idExercise:11, completed:true, notes:null},
                {idSession:19, idExercise:12, completed:true, notes:null},
                {idSession:19, idExercise:13, completed:true, notes:null},
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Sesion_Ejercicio añadidos correctamente")
    }
    await resetSequence('Sesion', 'id_sesion');
}

//===Solicitudes de ajustes===
async function seedAdjustmentRequests(){
    if (await prisma.adjustmentRequest.count() === 0) {
        await prisma.adjustmentRequest.createMany({
            data:[
                {
                    idClient: 9,
                    idTrainer: 6,
                    idRoutine: 1,
                    reason: "Aumentar el peso en press de banca y sentadilla",
                    date: new Date('2026-10-16'),
                    state: "Rechazado",
                    result: "Mantener cargas actuales antes de incrementar intensidad",
                    resolvedAt: new Date('2026-10-17'),
                },
                {
                    idClient: 16,
                    idTrainer: 12,
                    idRoutine: 4,
                    reason: "Dolor leve en el hombro al press militar",
                    date: new Date('2026-12-05'),
                    state: "Pendiente",
                    result: null,
                    resolvedAt: null,
                },
                {
                    idClient: 17,
                    idTrainer: 13,
                    idRoutine: 4,
                    reason: "Quiero reducir el tiempo de press militar y añadir más cardio",
                    date: new Date('2026-12-04'),
                    state: "En revisión",
                    result: null,
                    resolvedAt: null,
                },
                {
                    idClient: 15,
                    idTrainer: 12,
                    idRoutine: 4,
                    reason: "Molestia en la rodilla al hacer peso muerto",
                    date: new Date('2026-10-16'),
                    state: "Aplicado",
                    result: "4->9",
                    resolvedAt: new Date('2026-10-21'),
                },
                {
                    idClient: 20,
                    idTrainer: 13,
                    idRoutine: 6,
                    reason: "Añadir más trabajo de core",
                    date: new Date('2026-11-20'),
                    state: "Cancelada",
                    result: "El cliente canceló la solicitud",
                    resolvedAt: new Date('2026-11-21'),
                },
            ],
            skipDuplicates:true,
        });
        console.log("Datos de la tabla Solicitud_Ajuste añadidos correctamente")
    }
    await resetSequence('Solicitud_Ajuste', 'id_solicitud');
}
