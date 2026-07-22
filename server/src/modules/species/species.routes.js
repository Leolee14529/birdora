import { Router } from 'express'
import { createRateLimit } from '../../middlewares/rateLimit.js'
import * as defaultSpeciesController from './species.controller.js'

// One directory page can legitimately lazy-load 50 thumbnails; keep abuse
// protection without turning normal pagination or shared-NAT users into silhouettes.
const PHOTO_RATE_LIMIT = Object.freeze({ windowMs: 60000, max: 600 })

export function createSpeciesRouter({
  speciesController = defaultSpeciesController,
  photoRateLimit = createRateLimit(PHOTO_RATE_LIMIT)
} = {}) {
  const router = Router()

  // Static routes must stay ahead of /:id so Express does not treat them as IDs.
  router.get('/hot', speciesController.hot)
  router.get('/:id/photo', photoRateLimit, speciesController.photo)
  router.get('/', speciesController.list)
  router.get('/:id', speciesController.detail)

  return router
}

export default createSpeciesRouter()
