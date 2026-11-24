import fs from "fs"
import DeliveryService from "../services/delivery.service.js";

class DeliveryController {
    deliveryService = new DeliveryService();

    getAll = async (req, res, next) => {
        // try {
        //     const result = await this.deliveryService.getAll(req.query);

        //     res.status(200).json({
        //         status: "success",
        //         payload: result
         try{
                const { items, pagination } = await this.deliveryService.getAll(req.query)
                return res.status(200).json({
                    status: "success",
                    message: "Envios obtenidos exitosamente",
                    payload: items,
                    pagination
            });
        } catch (error) {
            next(error);
        }
    };

    getById = async (req, res, next) => {
        try {
            const result = await this.deliveryService.getById(req.params.id);

            res.status(200).json({
                status: "success",
                payload: result
            });
        } catch (error) {
            next(error);
        }
    };

    create = async (req, res, next) => {
        try {
            const result = await this.deliveryService.create(req.body);

            res.status(201).json({
                status: "success",
                message: "Entrega creada correctamente",
                payload: result
            });
        } catch (error) {
            next(error);
        }
    };

    update = async (req, res, next) => {
        try {
            const result = await this.deliveryService.update(
                req.params.id,
                req.body
            );

            res.status(200).json({
                status: "success",
                message: "Entrega actualizada correctamente",
                payload: result
            });
        } catch (error) {
            next(error);
        }
    };

    delete = async (req, res, next) => {
        try {
            const result = await this.deliveryService.delete(req.params.id);

            res.status(200).json({
                status: "success",
                message: "Entrega eliminada correctamente",
                payload: result
            });
        } catch (error) {
            next(error);
        }
    };

 uploadProof = async (req, res, next) => {
        try {
            const result = await this.deliveryService.addProof(req.params.id, req.file);
 
            res.status(200).json({
                status: "success",
                message: "Comprobante subido exitosamente",
                payload: result
            });
        } catch (error) {
            // Multer ya guardó el archivo: si algo falló, no debe quedar huérfano en disco
           if (req.file) await fs.promises.unlink(req.file.path).catch(() => {});
            next(error);
        }
    };
}


export default DeliveryController;
