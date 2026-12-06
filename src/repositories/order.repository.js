import Order from "../models/order.model.js";

class OrderRepository {
    async findAll(filter = {}, skip = 0, limit = 20){
        return Order.find(filter)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate("customer", "firstName lastName email").populate("delivery")
    }
    async count(filter = {}){
    return Order.countDocuments(filter)
}

    async findById(id){
        return Order.findById(id).populate("customer", "firstName lastName email").populate("delivery")
    }

    async create(orderData){
        return Order.create(orderData)
    }

    async update(id, orderData){
        return Order.findByIdAndUpdate(id, orderData, {returnDocument: "after", runValidators: true})
    }

    async delete(id){
        return Order.findByIdAndDelete(id)
    }

    async insertMany(orderData) {
        return Order.insertMany(orderData)
    }

    async linkDelivery(orderId, deliveryId) {
    return Order.findByIdAndUpdate(
        orderId,
        { delivery: deliveryId },
        { returnDocument: "after" }
    );
}
}

export default OrderRepository