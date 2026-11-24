import { PAGINATION } from "../constants/index.js"
import { createError, ErrorDictionary } from "./errors.js"

// Lee page y limit de la URL. Si no vienen, usa los valores por defecto.
export function getPagination(query) {
    const page = Number(query.page ?? PAGINATION.DEFAULT_PAGE)
    const limit = Number(query.limit ?? PAGINATION.DEFAULT_LIMIT)

    const pageIsValid = Number.isInteger(page) && page >= 1
    const limitIsValid = Number.isInteger(limit) && limit >= 1 && limit <= PAGINATION.MAX_LIMIT

    if (!pageIsValid || !limitIsValid) {
        throw createError(ErrorDictionary.INVALID_PAGINATION)
    }

    return { page, limit, skip: (page - 1) * limit }
}

// Arma el filtro de Mongo solo con los campos permitidos
export function getFilter(query, allowedFields) {
    const filter = {}

    for (const field of allowedFields) {
        if (typeof query[field] === "string") {
            filter[field] = query[field]
        }
    }

    return filter
}