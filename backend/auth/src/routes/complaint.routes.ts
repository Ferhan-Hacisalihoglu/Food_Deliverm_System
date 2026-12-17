import { Router } from 'express';
import { archiveComplaintHandler } from '../controllers/complaint/archiveComplaint.controller';
import { createComplaintHandler } from '../controllers/complaint/createComplaint.controller';
import { getActiveComplaintsHandler } from '../controllers/complaint/getActiveComplaint.controller';
import { getArchivedComplaintsHandler } from '../controllers/complaint/getArchivedComplaint.controller';
import { getSingleComplaintHandler } from '../controllers/complaint/getSingleComplaint.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.post('/', requireAuth, requireRole('user'), createComplaintHandler);
router.get('/active', requireAuth, requireRole('admin'), getActiveComplaintsHandler);
router.get('/archived', requireAuth, requireRole('admin'), getArchivedComplaintsHandler);
router.patch('/:complaintId/archive', requireAuth, requireRole('admin'), archiveComplaintHandler);
router.get('/:complaintId', requireAuth, requireRole('admin'), getSingleComplaintHandler);

export default router;
