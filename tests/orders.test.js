import mongoose from "mongoose"
import dotenv from "dotenv"
import OrderRepository from "../src/repositories/order.repository.js"
import Order from "../src/models/order.model.js"
import User from "../src/models/user.model.js"
import Delivery from "../src/models/delivery.model.js"

import { expect } from "chai"

dotenv.config()

const ordersRepository = new OrderRepository()

const customerData = {
    firstName: "Maria",
    lastName: "Lopez",
    email: "maria_orders@gmail.com",
    password: "123456"
}

let customerId
let orderData
let orderId

describe("Testing Repository de Orders", function () {
    this.timeout(10000)

    before(async () => {
        await mongoose.connect(process.env.MONGODB_URI_TEST, { serverSelectionTimeoutMS: 5000 })

        // Guard: nunca borrar si la base no es de testing
        if (!mongoose.connection.name.endsWith("_test")) {
            const nombre = mongoose.connection.name
            await mongoose.disconnect()
            throw new Error(`La base "${nombre}" no es de testing. Abortando para no borrar datos.`)
        }

        await Order.deleteMany({})
        await User.deleteMany({})

        // Un pedido necesita un cliente: lo creamos dentro del entorno de testing
        const customer = await User.create(customerData)
        customerId = customer._id

        orderData = {
            customer: customerId,
            deliveryAddress: "Av. Siempre Viva 742",
            items: [
                { name: "Auriculares", quantity: 2, price: 50 },
                { name: "Cable USB", quantity: 1, price: 10 }
            ],
            declaredValue: 110,
            shippingCost: 10,
            total: 120
        }
    })

    after(async () => {
        await Order.deleteMany({})
        await User.deleteMany({})
        await mongoose.disconnect()
    })

    it("Crear un pedido completo", async () => {
        const orderCreated = await ordersRepository.create(orderData)
        orderId = orderCreated._id

        expect(orderCreated).to.have.property("_id")
        expect(String(orderCreated.customer)).to.equal(String(customerId))
        expect(orderCreated).to.have.property("deliveryAddress", "Av. Siempre Viva 742")
        expect(orderCreated.items).to.be.an("array").with.lengthOf(2)
        expect(orderCreated).to.have.property("total", 120)
        // Valores por defecto del modelo
        expect(orderCreated).to.have.property("status", "created")
        expect(orderCreated).to.have.property("priority", "normal")
        expect(orderCreated.delivery).to.be.null
    })

    it("No permite crear un pedido sin datos obligatorios", async () => {
        let error
        try {
            await ordersRepository.create({ deliveryAddress: "Sin cliente ni items" })
        } catch (err) {
            error = err
        }

        expect(error).to.exist
        expect(error).to.have.property("name", "ValidationError")
    })

    it("Buscar un pedido inexistente devuelve null", async () => {
        const orderFound = await ordersRepository.findById(new mongoose.Types.ObjectId())

        expect(orderFound).to.be.null
    })

    it("Actualizar el estado de un pedido", async () => {
        const orderUpdated = await ordersRepository.update(orderId, { status: "assigned" })

        expect(String(orderUpdated._id)).to.equal(String(orderId))
        expect(orderUpdated).to.have.property("status", "assigned")
        expect(orderUpdated).to.have.property("deliveryAddress", "Av. Siempre Viva 742")
    })

    it("No permite actualizar con un estado inválido", async () => {
        let error
        try {
            await ordersRepository.update(orderId, { status: "estado_inexistente" })
        } catch (err) {
            error = err
        }

        expect(error).to.exist
        expect(error).to.have.property("name", "ValidationError")
    })

    it("Eliminar un pedido", async () => {
        const orderDeleted = await ordersRepository.delete(orderId)
        expect(String(orderDeleted._id)).to.equal(String(orderId))

        const orderFound = await ordersRepository.findById(orderId)
        expect(orderFound).to.be.null
    })

})