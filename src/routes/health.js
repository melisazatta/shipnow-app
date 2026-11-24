import { Router } from 'express'
import config from '../config/config.js'

const router = Router()

/**
 * @openapi
 * /api/health:
 *   get:
 *     summary: Health check de la API
 *     description: >
 *       Endpoint liviano para monitoreo (Docker, balanceadores, hosting).
 *       No consulta la base de datos y no expone información sensible:
 *       solo estado, entorno de ejecución, uptime y fecha.
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: La API está en funcionamiento
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 environment:
 *                   type: string
 *                   example: production
 *                 uptime:
 *                   type: number
 *                   description: Segundos desde que se inició el proceso
 *                   example: 1234.56
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2026-11-23T15:20:11.391Z"
 */
router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    environment: config.environment,
    uptime: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString()
  })
})

export default router
