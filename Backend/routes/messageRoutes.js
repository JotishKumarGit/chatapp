import express from 'express';
import {
  sendMessage,
  getMessages,
  deleteMessage,
  markAsRead,
} from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, sendMessage);
router.get('/:conversationId', protect, getMessages);
router.delete('/:id', protect, deleteMessage);
router.put('/:id/read', protect, markAsRead);

export default router;