import User from "../models/user.model.js";

class UserRepository {
    async findAll(filter = {}, skip = 0, limit = 20){
        return User.find(filter)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .select("-password")
    }
    async count(filter = {}){
    return User.countDocuments(filter)
}

    async findById(id){
        return User.findById(id).select("-password")
    }

    async create(userData){
        return User.create(userData)
    }

    async update(id, userData){
        return User.findByIdAndUpdate(id, userData, {returnDocument: "after",  runValidators: true}).select("-password")
    }

    // $push agrega el documento sin leer ni pisar el resto del arreglo
    async addDocument(id, document){
        return User.findByIdAndUpdate(
            id,
            { $push: { documents: document } },
            { returnDocument: "after", runValidators: true }
        ).select("-password")
    }

    async findByEmail(email) {
    return User.findOne({ email });
  }

    async delete(id){
        return User.findByIdAndDelete(id).select("-password")
    }

    async insertMany(usersData){
        return User.insertMany(usersData)
    }
}

export default UserRepository