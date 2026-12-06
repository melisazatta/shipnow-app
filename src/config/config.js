import dotenv from 'dotenv'

dotenv.config({ quiet: true })

const VALID_ENVIRONMENTS = ['development', 'test', 'production']
const LOG_LEVELS = ['fatal', 'error', 'warning', 'info', 'http', 'debug']

// ---------- 1. Entorno: se valida primero porque de él depende qué otras variables se exigen ----------
if (!process.env.NODE_ENV) {
    throw new Error('Falta la variable de entorno: NODE_ENV')
}
if (!VALID_ENVIRONMENTS.includes(process.env.NODE_ENV)) {
    throw new Error(`NODE_ENV debe ser uno de: ${VALID_ENVIRONMENTS.join(', ')} (valor recibido: "${process.env.NODE_ENV}")`)
}

const isTest = process.env.NODE_ENV === 'test'
const isProduction = process.env.NODE_ENV === 'production'

const mongoUriName = isTest ? 'MONGODB_URI_TEST' : 'MONGODB_URI'

// ---------- 2. Variables obligatorias: la app no arranca si falta alguna ----------
const requiredEnvs = ['PORT', 'JWT_SECRET', mongoUriName]

// En producción también se exige la clave del servicio de envío
if (isProduction) requiredEnvs.push('SHIPPING_API_KEY')

requiredEnvs.forEach((envVars)=>{
    if(!process.env[envVars]) {
        throw new Error(`Falta la variable de entorno: ${envVars}`)
    }
})

// ---------- 3. Valores válidos ----------
const port = Number(process.env.PORT)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT debe ser un número entero entre 1 y 65535 (valor recibido: "${process.env.PORT}")`)
}

const logLevel = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug')
if (!LOG_LEVELS.includes(logLevel)) {
    throw new Error(`LOG_LEVEL debe ser uno de: ${LOG_LEVELS.join(', ')} (valor recibido: "${logLevel}")`)
}

const mongoUri = process.env[mongoUriName]
if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    throw new Error(`${mongoUriName} debe empezar con mongodb:// o mongodb+srv://`)
}
if (/\s/.test(mongoUri)) {
    throw new Error(`${mongoUriName} no debe contener espacios (¿hay un comentario al final de la línea en el archivo de variables?)`)
}

// URL con la que se accede a la API desde afuera (la usa Swagger). Por defecto, localhost con el puerto.
const parseUrl = (name, value) => {
    try {
        const url = new URL(value)
        if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocolo')
        return value.replace(/\/+$/, '')
    } catch {
        throw new Error(`${name} debe ser una URL válida que empiece con http:// o https:// (valor recibido: "${value}")`)
    }
}
const apiBaseUrl = process.env.API_BASE_URL
    ? parseUrl('API_BASE_URL', process.env.API_BASE_URL)
    : `http://localhost:${port}`

// Lee una variable booleana ("true" / "false"). Si no está definida usa el valor por defecto.

const parseBoolean = (name, defaultValue) => {
    const value = process.env[name]

    if (value === undefined || value === '') return defaultValue

    if (value !== 'true' && value !== 'false') {
        throw new Error(`La variable de entorno ${name} debe ser true o false`)
    }
    return value === 'true'
}

// const config = {
//     port: Number(process.env.PORT),
//     mongoUri: isTest ? process.env.MONGODB_URI_TEST : process.env.MONGODB_URI,
//     jwtSecret: process.env.JWT_SECRET,
//     environment: process.env.NODE_ENV,
//     logLevel: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),

// ---------- 4. Configuración ----------
const config = {
    port,
    mongoUri,
    jwtSecret: process.env.JWT_SECRET,
    environment: process.env.NODE_ENV,
    logLevel,

    // Salida de logs por consola: solo en desarrollo/test por defecto.
    // En producción se apaga (los logs quedan en archivos), salvo LOG_TO_CONSOLE=true (útil con Docker: docker logs).
    logToConsole: parseBoolean('LOG_TO_CONSOLE', !isProduction),
    
    apiBaseUrl,

    // Los tests suben a una subcarpeta aparte para no mezclarse con los archivos reales
    uploadsDir: process.env.UPLOADS_DIR || (isTest ? "uploads/test" : "uploads"),

// Clave del servicio de cálculo de envío. En producción es obligatoria;
    // fuera de producción alcanza con un valor de desarrollo (no es un secreto real).
    shippingApiKey: process.env.SHIPPING_API_KEY || (isProduction ? undefined : 'local-dev-key'),

    // Swagger (/api/docs): disponible en todos los entornos; se apaga con ENABLE_DOCS=false.
    // Mocks y loggerTest: solo fuera de producción; se pueden forzar con ENABLE_INTERNAL_ENDPOINTS=true.
    features: {
        docs: parseBoolean('ENABLE_DOCS', true),
        internalEndpoints: parseBoolean('ENABLE_INTERNAL_ENDPOINTS', !isProduction)
    }
}

export default config