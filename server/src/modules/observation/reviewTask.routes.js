import { Router } from 'express'
import * as controller from './reviewTask.controller.js'
import { authRequired } from '../../middlewares/auth.js'

const router = Router()

router.use(authRequired)
router.get('/', controller.list)
router.post('/', controller.create)
router.put('/:id', controller.update)

export default router
