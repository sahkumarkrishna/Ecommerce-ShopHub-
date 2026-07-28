const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Workflow = require('../../../models/Workflow');
const ApprovalRequest = require('../../../models/ApprovalRequest');
const Notification = require('../../../models/Notification');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

// @desc    Create workflow
// @route   POST /api/v1/workflows
// @access  Private (Admin)
exports.createWorkflow = asyncHandler(async (req, res, next) => {
  const { name, description, type, trigger, steps, escalationMatrix } = req.body;

  if (!name || !type || !trigger || !trigger.event || !steps || steps.length === 0) {
    return next(new ErrorResponse('Name, type, trigger event, and at least one step are required', 400));
  }

  const workflow = await Workflow.create({
    name,
    description,
    type,
    trigger,
    steps,
    escalationMatrix,
    createdBy: req.user.id,
  });

  res.status(201).json({ success: true, data: workflow });
});

// @desc    Get all workflows
// @route   GET /api/v1/workflows
// @access  Private (Admin)
exports.getWorkflows = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, status, search, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (type) { conditions.push('w.type = ?'); params.push(type); }
  if (status) { conditions.push('w.status = ?'); params.push(status); }
  if (search) {
    conditions.push('(w.name LIKE ? OR w.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [workflows] = await pool.query(
    `SELECT w.*, u.name as creator_name, u.email as creator_email,
      (SELECT COUNT(*) FROM approval_requests a WHERE a.workflow_id = w.id) as trigger_count
     FROM workflows w
     LEFT JOIN users u ON w.createdBy_id = u.id
     ${whereClause}
     ORDER BY w.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM workflows w ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = workflows.map(w => ({
    ...w,
    createdBy: w.createdBy_id ? { _id: w.createdBy_id, name: w.creator_name, email: w.creator_email } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single workflow
// @route   GET /api/v1/workflows/:id
// @access  Private (Admin)
exports.getWorkflow = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT w.*, u.name as creator_name, u.email as creator_email
     FROM workflows w
     LEFT JOIN users u ON w.createdBy_id = u.id
     WHERE w.id = ?`,
    [req.params.id]
  );
  const workflow = rows[0] || null;
  if (!workflow) {
    return next(new ErrorResponse('Workflow not found', 404));
  }
  workflow.createdBy = workflow.createdBy_id ? { _id: workflow.createdBy_id, name: workflow.creator_name, email: workflow.creator_email } : null;
  res.status(200).json({ success: true, data: workflow });
});

// @desc    Update workflow
// @route   PUT /api/v1/workflows/:id
// @access  Private (Admin)
exports.updateWorkflow = asyncHandler(async (req, res, next) => {
  const workflow = await Workflow.findById(req.params.id);
  if (!workflow) {
    return next(new ErrorResponse('Workflow not found', 404));
  }

  const allowedUpdates = ['name', 'description', 'type', 'status', 'trigger', 'steps', 'escalationMatrix'];
  const updateData = {};
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  const updated = await Workflow.update(workflow.id, updateData);

  res.status(200).json({ success: true, data: updated });
});

// @desc    Delete workflow
// @route   DELETE /api/v1/workflows/:id
// @access  Private (Admin)
exports.deleteWorkflow = asyncHandler(async (req, res, next) => {
  const workflow = await Workflow.findById(req.params.id);
  if (!workflow) {
    return next(new ErrorResponse('Workflow not found', 404));
  }

  const activeRequests = await ApprovalRequest.count({
    workflow: workflow.id,
    status: 'pending',
  });

  if (activeRequests > 0) {
    return next(new ErrorResponse('Cannot delete workflow with active approval requests', 400));
  }

  await Workflow.delete(workflow.id);
  res.status(200).json({ success: true, message: 'Workflow deleted' });
});

// @desc    Create approval request
// @route   POST /api/v1/workflows/:id/approve
// @access  Private (All roles)
exports.createApprovalRequest = asyncHandler(async (req, res, next) => {
  const workflow = await Workflow.findById(req.params.id);
  if (!workflow) {
    return next(new ErrorResponse('Workflow not found', 404));
  }

  if (workflow.status !== 'active') {
    return next(new ErrorResponse('Workflow is not active', 400));
  }

  const { entity, entityId, comments, metadata } = req.body;
  if (!entity || !entityId) {
    return next(new ErrorResponse('Entity type and entity ID are required', 400));
  }

  const existingRequest = await ApprovalRequest.findOne({
    workflow: workflow.id,
    entity,
    entityId,
    status: 'pending',
  });

  if (existingRequest) {
    return next(new ErrorResponse('An approval request for this entity is already pending', 400));
  }

  const pool = getPool();
  const steps = [];
  for (let i = 0; i < workflow.steps.length; i++) {
    const stepDef = workflow.steps[i];
    let assigneeId = null;

    if (stepDef.assignee === 'creator') {
      assigneeId = req.user.id;
    } else if (stepDef.assignee === 'specific' && stepDef.specificUser) {
      assigneeId = stepDef.specificUser;
    } else if (stepDef.assignee === 'manager') {
      const [userRows] = await pool.query('SELECT manager FROM users WHERE id = ?', [req.user.id]);
      assigneeId = userRows[0]?.manager || req.user.id;
    } else if (stepDef.assignee === 'admin') {
      const [adminRows] = await pool.query("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
      assigneeId = adminRows[0]?.id || req.user.id;
    }

    steps.push({
      order: stepDef.order,
      assignee: assigneeId,
      status: i === 0 ? 'pending' : 'pending',
    });
  }

  const approvalRequest = await ApprovalRequest.create({
    workflow: workflow.id,
    entity,
    entityId,
    requestedBy: req.user.id,
    currentStep: 0,
    status: 'pending',
    steps,
    comments,
    metadata,
  });

  const populatedRequest = await ApprovalRequest.findById(approvalRequest.id);

  if (steps[0]?.assignee && steps[0].assignee.toString() !== req.user.id.toString()) {
    await Notification.create({
      recipient: steps[0].assignee,
      sender: req.user.id,
      type: 'system',
      title: 'New Approval Request',
      message: `You have a pending approval for ${entity} from ${req.user.name}`,
      data: { approvalRequestId: approvalRequest.id, workflowId: workflow.id },
    });
  }

  res.status(201).json({ success: true, data: populatedRequest });
});

// @desc    Get pending approvals for current user
// @route   GET /api/v1/workflows/approvals/pending
// @access  Private (All roles)
exports.getPendingApprovals = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, sort = '-created_at' } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [approvals] = await pool.query(
    `SELECT a.*, u.name as requester_name, u.email as requester_email
     FROM approval_requests a
     LEFT JOIN users u ON a.requested_by = u.id
     WHERE a.status = 'pending'
     ORDER BY a.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM approval_requests a WHERE a.status = 'pending'`
  );
  const total = countResult[0].count;

  const pendingApprovals = approvals.map(approval => {
    const steps = typeof approval.steps === 'string' ? JSON.parse(approval.steps) : (approval.steps || []);
    const currentStepData = steps[approval.current_step];
    const isMyTurn = currentStepData &&
      currentStepData.assignee &&
      currentStepData.assignee.toString() === req.user.id.toString() &&
      currentStepData.status === 'pending';

    return {
      ...approval,
      requestedBy: approval.requested_by ? { _id: approval.requested_by, name: approval.requester_name, email: approval.requester_email } : null,
      isMyTurn,
    };
  });

  res.status(200).json({
    success: true,
    count: pendingApprovals.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: pendingApprovals,
  });
});

// @desc    Act on approval (approve/reject)
// @route   PUT /api/v1/workflows/approvals/:id/act
// @access  Private (Current step assignee)
exports.actOnApproval = asyncHandler(async (req, res, next) => {
  const { action, comments } = req.body;
  if (!action || !['approve', 'reject'].includes(action)) {
    return next(new ErrorResponse('Action must be "approve" or "reject"', 400));
  }

  const pool = getPool();
  const [approvalRows] = await pool.query(
    `SELECT a.*, w.name as workflow_name, w.type as workflow_type,
            u.name as requester_name, u.email as requester_email
     FROM approval_requests a
     LEFT JOIN workflows w ON a.workflow = w.id
     LEFT JOIN users u ON a.requested_by = u.id
     WHERE a.id = ?`,
    [req.params.id]
  );
  const approval = approvalRows[0] || null;

  if (!approval) {
    return next(new ErrorResponse('Approval request not found', 404));
  }

  if (approval.status !== 'pending') {
    return next(new ErrorResponse(`Approval request is already ${approval.status}`, 400));
  }

  const steps = typeof approval.steps === 'string' ? JSON.parse(approval.steps) : (approval.steps || []);
  const currentStepData = steps[approval.current_step];
  if (!currentStepData) {
    return next(new ErrorResponse('Invalid current step', 400));
  }

  if (currentStepData.assignee.toString() !== req.user.id.toString()) {
    return next(new ErrorResponse('You are not assigned to this approval step', 403));
  }

  if (currentStepData.status !== 'pending') {
    return next(new ErrorResponse('This step has already been acted upon', 400));
  }

  currentStepData.status = action === 'approve' ? 'approved' : 'rejected';
  currentStepData.comments = comments || '';
  currentStepData.actedAt = new Date();

  if (action === 'reject') {
    await ApprovalRequest.update(approval.id, { status: 'rejected', steps });

    await Notification.create({
      recipient: approval.requested_by,
      sender: req.user.id,
      type: 'system',
      title: 'Approval Rejected',
      message: `Your request for ${approval.entity} was rejected at step ${approval.current_step + 1}. ${comments || ''}`,
      data: { approvalRequestId: approval.id },
    });

    return res.status(200).json({ success: true, data: approval });
  }

  const workflow = await Workflow.findById(approval.workflow);
  const totalSteps = workflow.steps.length;
  const nextStepIndex = approval.current_step + 1;

  if (nextStepIndex >= totalSteps) {
    await ApprovalRequest.update(approval.id, { status: 'approved', steps, currentStep: nextStepIndex });

    await Notification.create({
      recipient: approval.requested_by,
      sender: req.user.id,
      type: 'system',
      title: 'Fully Approved',
      message: `Your ${approval.entity} request has been fully approved.`,
      data: { approvalRequestId: approval.id },
    });
  } else {
    const nextStepDef = workflow.steps[nextStepIndex];
    let nextAssigneeId = null;

    if (nextStepDef.assignee === 'specific' && nextStepDef.specificUser) {
      nextAssigneeId = nextStepDef.specificUser;
    } else if (nextStepDef.assignee === 'manager') {
      const [userRows] = await pool.query('SELECT manager FROM users WHERE id = ?', [approval.requested_by]);
      nextAssigneeId = userRows[0]?.manager || approval.requested_by;
    } else if (nextStepDef.assignee === 'admin') {
      const [adminRows] = await pool.query("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
      nextAssigneeId = adminRows[0]?.id || approval.requested_by;
    } else {
      nextAssigneeId = req.user.id;
    }

    steps[nextStepIndex].assignee = nextAssigneeId;
    await ApprovalRequest.update(approval.id, { currentStep: nextStepIndex, steps });

    if (nextAssigneeId && nextAssigneeId.toString() !== req.user.id.toString()) {
      await Notification.create({
        recipient: nextAssigneeId,
        sender: req.user.id,
        type: 'system',
        title: 'Approval Request Pending',
        message: `An approval for ${approval.entity} needs your action (step ${nextStepIndex + 1} of ${totalSteps})`,
        data: { approvalRequestId: approval.id, workflowId: approval.workflow },
      });
    }
  }

  const updatedApproval = await ApprovalRequest.findById(approval.id);
  res.status(200).json({ success: true, data: updatedApproval });
});

// @desc    Get approval history
// @route   GET /api/v1/workflows/approvals/history
// @access  Private (All roles)
exports.getApprovalHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, entity, workflow, sort = '-created_at' } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const conditions = [`(a.requested_by = ? OR JSON_CONTAINS(a.steps, JSON_QUOTE(?), '$[*].assignee'))`];
  const params = [req.user.id, req.user.id];

  if (status) { conditions.push('a.status = ?'); params.push(status); }
  if (entity) { conditions.push('a.entity = ?'); params.push(entity); }
  if (workflow) { conditions.push('a.workflow = ?'); params.push(workflow); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const pool = getPool();
  const [approvals] = await pool.query(
    `SELECT a.*, u.name as requester_name, u.email as requester_email
     FROM approval_requests a
     LEFT JOIN users u ON a.requested_by = u.id
     ${whereClause}
     ORDER BY a.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM approval_requests a ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = approvals.map(a => ({
    ...a,
    requestedBy: a.requested_by ? { _id: a.requested_by, name: a.requester_name, email: a.requester_email } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single approval request
// @route   GET /api/v1/workflows/approvals/:id
// @access  Private (Requester or assignee or admin)
exports.getApprovalRequest = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [approvalRows] = await pool.query(
    `SELECT a.*, w.name as workflow_name, w.type as workflow_type,
            u.name as requester_name, u.email as requester_email, u.role as requester_role
     FROM approval_requests a
     LEFT JOIN workflows w ON a.workflow = w.id
     LEFT JOIN users u ON a.requested_by = u.id
     WHERE a.id = ?`,
    [req.params.id]
  );
  const approval = approvalRows[0] || null;

  if (!approval) {
    return next(new ErrorResponse('Approval request not found', 404));
  }

  const isRequester = approval.requested_by && approval.requested_by.toString() === req.user.id.toString();
  const steps = typeof approval.steps === 'string' ? JSON.parse(approval.steps) : (approval.steps || []);
  const isAssignee = steps.some(
    s => s.assignee && s.assignee.toString() === req.user.id.toString()
  );
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);

  if (!isRequester && !isAssignee && !isAdmin) {
    return next(new ErrorResponse('Not authorized to view this approval request', 403));
  }

  approval.requestedBy = approval.requested_by ? { _id: approval.requested_by, name: approval.requester_name, email: approval.requester_email, role: approval.requester_role } : null;

  res.status(200).json({ success: true, data: approval });
});

// @desc    Auto-process workflow triggers
// @route   POST /api/v1/workflows/auto-process
// @access  Private (System/Admin)
exports.autoProcess = asyncHandler(async (req, res, next) => {
  const { event, entityData } = req.body;
  if (!event || !entityData) {
    return next(new ErrorResponse('Event name and entity data are required', 400));
  }

  const workflows = await Workflow.find({
    status: 'active',
    'trigger.event': event,
  });

  const results = [];

  for (const workflow of workflows) {
    let conditionsMet = true;

    if (workflow.trigger && workflow.trigger.conditions && workflow.trigger.conditions.length > 0) {
      for (const condition of workflow.trigger.conditions) {
        const fieldValue = entityData[condition.field];
        if (fieldValue === undefined) {
          conditionsMet = false;
          break;
        }

        switch (condition.operator) {
          case 'equals':
            if (fieldValue !== condition.value) conditionsMet = false;
            break;
          case 'not_equals':
            if (fieldValue === condition.value) conditionsMet = false;
            break;
          case 'greater_than':
            if (fieldValue <= condition.value) conditionsMet = false;
            break;
          case 'less_than':
            if (fieldValue >= condition.value) conditionsMet = false;
            break;
          case 'contains':
            if (typeof fieldValue === 'string' && !fieldValue.includes(condition.value)) conditionsMet = false;
            break;
          case 'in':
            if (Array.isArray(condition.value) && !condition.value.includes(fieldValue)) conditionsMet = false;
            break;
        }

        if (!conditionsMet) break;
      }
    }

    if (!conditionsMet) continue;

    let autoApproved = true;
    const workflowSteps = typeof workflow.steps === 'string' ? JSON.parse(workflow.steps) : (workflow.steps || []);
    const hasApproveStep = workflowSteps.some(s => s.action === 'approve' || s.action === 'reject');

    if (hasApproveStep) {
      const pool = getPool();
      const steps = [];
      for (let i = 0; i < workflowSteps.length; i++) {
        const stepDef = workflowSteps[i];
        let assigneeId = null;

        if (stepDef.action === 'notify' || stepDef.action === 'auto_approve') {
          steps.push({ order: stepDef.order, assignee: null, status: 'approved' });
          continue;
        }

        if (stepDef.assignee === 'specific' && stepDef.specificUser) {
          assigneeId = stepDef.specificUser;
        } else if (stepDef.assignee === 'admin') {
          const [adminRows] = await pool.query("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
          assigneeId = adminRows[0]?.id;
        }

        if (!assigneeId) {
          autoApproved = false;
        }

        steps.push({ order: stepDef.order, assignee: assigneeId, status: 'pending' });
      }

      const creatorId = entityData.createdBy || req.user.id;

      const approvalRequest = await ApprovalRequest.create({
        workflow: workflow.id,
        entity: entityData.entity || event,
        entityId: entityData.entityId || entityData.id,
        requestedBy: creatorId,
        currentStep: 0,
        status: autoApproved ? 'approved' : 'pending',
        steps,
        metadata: entityData,
      });

      results.push({
        workflowId: workflow.id,
        workflowName: workflow.name,
        approvalRequestId: approvalRequest.id,
        status: autoApproved ? 'auto_approved' : 'pending',
      });

      if (autoApproved) {
        await Notification.create({
          recipient: creatorId,
          type: 'system',
          title: 'Auto-Approved',
          message: `Your ${entityData.entity || event} has been auto-approved via workflow "${workflow.name}"`,
          data: { approvalRequestId: approvalRequest.id },
        });
      }
    } else {
      results.push({
        workflowId: workflow.id,
        workflowName: workflow.name,
        status: 'triggered_no_approval',
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      event,
      workflowsTriggered: results.length,
      results,
    },
  });
});
