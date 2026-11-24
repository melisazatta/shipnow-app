import { expect } from "chai"
import { spawnSync } from "child_process"
import { pathToFileURL } from "url"
import os from "os"
import path from "path"

// La configuración se valida al importar config.js, así que cada caso se prueba en un proceso aparte.
// Se ejecuta desde una carpeta temporal para que no se cargue el .env del proyecto.
const CONFIG_URL = pathToFileURL(path.resolve("src/config/config.js")).href
const SCRIPT = `
    const c = (await import(${JSON.stringify(CONFIG_URL)})).default
    console.log(JSON.stringify({
        port: c.port,
        environment: c.environment,
        logLevel: c.logLevel,
        apiBaseUrl: c.apiBaseUrl,
        features: c.features,
        hasShippingApiKey: Boolean(c.shippingApiKey)
    }))
`

const MANAGED = [
    "PORT", "NODE_ENV", "MONGODB_URI", "MONGODB_URI_TEST", "JWT_SECRET", "LOG_LEVEL",
    "API_BASE_URL", "SHIPPING_API_KEY", "UPLOADS_DIR", "ENABLE_DOCS", "ENABLE_INTERNAL_ENDPOINTS"
]

const VALID = {
    NODE_ENV: "test",
    PORT: "8080",
    MONGODB_URI_TEST: "mongodb://127.0.0.1:27017/shipnow_test",
    JWT_SECRET: "secreto-de-prueba"
}

const run = (overrides = {}, remove = []) => {
    const env = { ...process.env }
    MANAGED.forEach((name) => delete env[name])

    const merged = { ...VALID, ...overrides }
    remove.forEach((name) => delete merged[name])

    const result = spawnSync(process.execPath, ["--input-type=module", "-e", SCRIPT], {
        cwd: os.tmpdir(),
        env: { ...env, ...merged },
        encoding: "utf8"
    })
    return {
        status: result.status,
        stderr: result.stderr,
        config: result.status === 0 ? JSON.parse(result.stdout) : null
    }
}

const expectFailure = (result, message) => {
    expect(result.status, "la app no debería arrancar").to.not.equal(0)
    expect(result.stderr).to.include(message)
}

// Estos tests no usan la base de datos
describe("Test de configuración y variables de entorno", function () {
    this.timeout(15000)

    describe("Arranque con variables válidas", () => {
        it("Config: En testing usa los valores por defecto", () => {
            const { status, config } = run()

            expect(status).to.equal(0)
            expect(config).to.deep.include({ port: 8080, environment: "test", logLevel: "debug", apiBaseUrl: "http://localhost:8080" })
            expect(config.features).to.deep.equal({ docs: true, internalEndpoints: true })
            expect(config.hasShippingApiKey).to.equal(true)
        })

        it("Config: En producción apaga los endpoints internos y exige la clave de envío", () => {
            const { status, config } = run({
                NODE_ENV: "production",
                MONGODB_URI: "mongodb+srv://usuario:clave@cluster.mongodb.net/shipnow",
                SHIPPING_API_KEY: "clave-de-envio"
            })

            expect(status).to.equal(0)
            expect(config).to.deep.include({ environment: "production", logLevel: "info" })
            expect(config.features).to.deep.equal({ docs: true, internalEndpoints: false })
        })

        it("Config: API_BASE_URL reemplaza el valor por defecto y se limpia la barra final", () => {
            const { config } = run({ API_BASE_URL: "https://api.shipnow.com/" })

            expect(config.apiBaseUrl).to.equal("https://api.shipnow.com")
        })
    })

    describe("La app no arranca si faltan variables críticas", () => {
        ;["PORT", "JWT_SECRET", "NODE_ENV", "MONGODB_URI_TEST"].forEach((name) => {
            it(`Config: Falta ${name}`, () => {
                const result = run({}, [name])

                expectFailure(result, `Falta la variable de entorno: ${name}`)
            })
        })

        it("Config: En producción falta SHIPPING_API_KEY", () => {
            const result = run({
                NODE_ENV: "production",
                MONGODB_URI: "mongodb://127.0.0.1:27017/shipnow"
            })

            expectFailure(result, "Falta la variable de entorno: SHIPPING_API_KEY")
        })
    })

    describe("La app no arranca si una variable tiene un valor inválido", () => {
        it("Config: NODE_ENV desconocido", () => {
            expectFailure(run({ NODE_ENV: "staging" }), "NODE_ENV debe ser uno de: development, test, production")
        })

        ;["abc", "0", "70000", "80.5"].forEach((port) => {
            it(`Config: PORT="${port}"`, () => {
                expectFailure(run({ PORT: port }), "PORT debe ser un número entero entre 1 y 65535")
            })
        })

        it("Config: LOG_LEVEL desconocido", () => {
            expectFailure(run({ LOG_LEVEL: "verbose" }), "LOG_LEVEL debe ser uno de: fatal, error, warning, info, http, debug")
        })

        it("Config: La URI de la base no empieza con mongodb://", () => {
            expectFailure(run({ MONGODB_URI_TEST: "http://localhost:27017/shipnow_test" }), "MONGODB_URI_TEST debe empezar con mongodb:// o mongodb+srv://")
        })

        it("Config: La URI de la base tiene espacios (comentario al final de la línea)", () => {
            expectFailure(run({ MONGODB_URI_TEST: "mongodb://127.0.0.1:27017/shipnow_test # base de testing" }), "MONGODB_URI_TEST no debe contener espacios")
        })

        it("Config: API_BASE_URL no es una URL", () => {
            expectFailure(run({ API_BASE_URL: "ftp://servidor" }), "API_BASE_URL debe ser una URL válida")
        })

        it("Config: ENABLE_DOCS con un valor que no es true ni false", () => {
            expectFailure(run({ ENABLE_DOCS: "1" }), "La variable de entorno ENABLE_DOCS debe ser true o false")
        })
    })
})