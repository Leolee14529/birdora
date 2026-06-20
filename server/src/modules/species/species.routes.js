import { Router } from 'express'
import * as speciesController from './species.controller.js'

const router = Router()

// /hot 必须在 /:id 之前，否则会被当成 id
router.get('/hot', speciesController.hot)
router.get('/', speciesController.list)
router.get('/:id', speciesController.detail)

export default router
