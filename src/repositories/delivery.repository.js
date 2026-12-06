
import Delivery from "../models/delivery.model.js";

class DeliveryRepository {
    async findAll(filter = {}, skip = 0, limit = 20){
        return Delivery.find(filter)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate("order")
        .populate("driver", "firstName lastName email");
    }
    async count(filter = {}) {
    return Delivery.countDocuments(filter);
}

    async findById(id) {
        return Delivery.findById(id)
            .populate("order")
            .populate("driver", "firstName lastName email");
    }

    async create(deliveryData) {
        return Delivery.create(deliveryData);
    }

    async update(id, deliveryData) {
        return Delivery.findByIdAndUpdate(
            id,
            deliveryData,
            { returnDocument: "after", runValidators: true }
        );
    }

     // $push agrega el comprobante sin pisar el resto; devuelve la entrega actualizada y populada
    async addProof(id, proof) {
        return Delivery.findByIdAndUpdate(
            id,
            { $push: { proofs: proof } },
            { returnDocument: "after", runValidators: true }
        )
            .populate("order")
            .populate("driver", "firstName lastName email");
    }

    async delete(id) {
        return Delivery.findByIdAndDelete(id);
    }

    async insertMany(deliveriesData) {
        return Delivery.insertMany(deliveriesData);
    }
}

export default DeliveryRepository;
