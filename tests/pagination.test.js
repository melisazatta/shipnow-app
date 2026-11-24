import { expect } from "chai"
import { getPagination, getFilter } from "../src/utils/pagination.js"

describe("Paginación y filtros", () => {
    describe("getPagination", () => {
        it("usa page 1 y limit 20 si no se envían", () => {
            expect(getPagination({})).to.deep.equal({ page: 1, limit: 20, skip: 0 })
        })

        it("calcula cuántos documentos saltear (skip)", () => {
            expect(getPagination({ page: "3", limit: "10" })).to.deep.equal({ page: 3, limit: 10, skip: 20 })
        })

        it("acepta el máximo permitido (100)", () => {
            expect(getPagination({ limit: "100" }).limit).to.equal(100)
        })

        it("rechaza un limit mayor a 100", () => {
            expect(() => getPagination({ limit: "101" })).to.throw().with.property("name", "InvalidPagination")
        })

        const invalidos = ["abc", "0", "-1", "1.5", ""]
        invalidos.forEach((valor) => {
            it(`rechaza page="${valor}" y limit="${valor}"`, () => {
                expect(() => getPagination({ page: valor })).to.throw().with.property("name", "InvalidPagination")
                expect(() => getPagination({ limit: valor })).to.throw().with.property("name", "InvalidPagination")
            })
        })
    })

    describe("getFilter", () => {
        it("copia solo los campos permitidos", () => {
            const query = { status: "created", page: "2", password: "x" }

            expect(getFilter(query, ["status", "priority"])).to.deep.equal({ status: "created" })
        })

        it("ignora los valores que no son texto (parámetro repetido)", () => {
            expect(getFilter({ status: ["a", "b"] }, ["status"])).to.deep.equal({})
        })

        it("sin parámetros devuelve un filtro vacío", () => {
            expect(getFilter({}, ["status"])).to.deep.equal({})
        })
    })
})