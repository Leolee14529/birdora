import { Router } from 'express'
import * as controller from './observation.controller.js'
import { authRequired } from '../../middlewares/auth.js'

const router = Router()

router.use(authRequired)
router.get('/', controller.list)
router.post('/', controller.create)
router.get('/:id', controller.detail)
router.put('/:id', controller.update)
router.delete('/:id', controller.remove)

export default router
