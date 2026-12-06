import Product from "../models/product.model.js";

class ProductRepository {
  // async findAll(filter = {}) {
  //   return Product.find(filter);
  // }
  async findAll(filter = {}, skip = 0, limit = 20) {
    return Product.find(filter).sort({ _id: -1 }).skip(skip).limit(limit);
}

async count(filter = {}) {
    return Product.countDocuments(filter);
}

  async findById(id) {
    return Product.findById(id);
  }

  async create(productData) {
    return Product.create(productData);
  }

  async update(id, productData) {
    return Product.findByIdAndUpdate(id, productData, {
      returnDocument: "after",
      runValidators: true,
    });
  }

  async delete(id) {
    return Product.findByIdAndDelete(id);
  }
}

export default ProductRepository;