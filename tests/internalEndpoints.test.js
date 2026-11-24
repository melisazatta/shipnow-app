import { expect } from "chai"
import supertest from "supertest"

import { createApp } from "../src/app.js"
import { ErrorDictionary } from "../src/utils/errors.js"

// Valida status HTTP + formato de error definido en utils/errors.js (name, code y message)
const expectError = (response, key) => {
    const { status, name, code, message } = ErrorDictionary[key]

    expect(response.status).to.equal(status)
    expect(response.body).to.have.property("status", "error")
    expect(response.body.error).to.have.all.keys("name", "code", "message")
    expect(response.body.error).to.have.property("name", name)
    expect(response.body.error).to.have.property("code", code)
    expect(response.body.error).to.have.property("message", message)
}

// Estos tests no usan la base de datos: solo verifican qué rutas se montan según la configuración
describe("Test de endpoints internos (criterio por entorno)", () => {
    describe("Con los endpoints internos apagados (como en producción)", () => {
        const requester = supertest(createApp({ docs: true, internalEndpoints: false }))

        it("Mocks: GET /api/mocks/users devuelve 404 RouteNotFound", async () => {
            const response = await requester.get("/api/mocks/users")

            expectError(response, "ROUTE_NOT_FOUND")
        })

        it("Mocks: POST /api/mocks/seed devuelve 404 y no escribe en la base", async () => {
            const response = await requester.post("/api/mocks/seed?qty=5")

            expectError(response, "ROUTE_NOT_FOUND")
        })

        it("Logger: GET /api/loggerTest devuelve 404 RouteNotFound", async () => {
            const response = await requester.get("/api/loggerTest")

            expectError(response, "ROUTE_NOT_FOUND")
        })

        it("Health: sigue disponible", async () => {
            const response = await requester.get("/api/health")

            expect(response.status).to.equal(200)
            expect(response.body).to.have.property("status", "ok")
        })

        it("Swagger: sigue disponible mientras no se apague con ENABLE_DOCS", async () => {
            const response = await requester.get("/api/docs/")

            expect(response.status).to.equal(200)
            expect(response.headers["content-type"]).to.include("text/html")
        })
    })

    describe("Con Swagger apagado (ENABLE_DOCS=false)", () => {
        const requester = supertest(createApp({ docs: false, internalEndpoints: false }))

        it("Swagger: GET /api/docs/ devuelve 404 RouteNotFound", async () => {
            const response = await requester.get("/api/docs/")

            expectError(response, "ROUTE_NOT_FOUND")
        })

        it("Health: sigue disponible", async () => {
            const response = await requester.get("/api/health")

            expect(response.status).to.equal(200)
        })
    })

    describe("Con los endpoints internos encendidos (desarrollo y testing)", () => {
        const requester = supertest(createApp({ docs: true, internalEndpoints: true }))

        it("Logger: GET /api/loggerTest responde 200", async () => {
            const response = await requester.get("/api/loggerTest")

            expect(response.status).to.equal(200)
            expect(response.body).to.have.property("status", "success")
        })

        it("Mocks: GET /api/mocks/users responde 200", async () => {
            const response = await requester.get("/api/mocks/users?qty=2")

            expect(response.status).to.equal(200)
            expect(response.body.payload).to.be.an("array").with.lengthOf(2)
        })
    })
})