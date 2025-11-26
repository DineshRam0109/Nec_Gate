// src/routes/admin/participants.routes.js
import { Router } from 'express';
import { protect } from '../../middleware/auth.middleware.js';
import { restrictToAdmin } from '../../middleware/restrictToAdmin.js';
import {
  getParticipants,
  getParticipantEditable,
  updateParticipant,
  deleteParticipant
} from '../../controllers/admin_controllers/participants.controller.js';

const router = Router();

router.use(protect);
router.use(restrictToAdmin);

router.get('/', getParticipants);
router.get('/:userId/edit', getParticipantEditable);
router.patch('/:userId', updateParticipant);
router.delete('/:userId', deleteParticipant);

export default router;