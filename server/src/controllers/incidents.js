const Incident = require('../models/Incident');
const Service = require('../models/Service');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { nextStatuses } = require('../utils/incidentStatus');
const { canModifyIncident } = require('../services/permissions');
const { changeStatus } = require('../services/incidentStatusService');

// Turns "a.b*" into text that matches literally inside a RegExp.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function list(req, res) {
  const { status, severity, service, assignee, q, page, limit } = req.validQuery;
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (assignee) filter.assignee = assignee;
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      .populate('service', 'name tier')
      .populate('assignee', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);
  res.json({ data: incidents, page, limit, total });
}

// Loads one incident with every reference filled in, for sending back to the client.
async function loadDetail(id) {
  const incident = await Incident.findById(id)
    .populate('service', 'name tier')
    .populate('assignee', 'name email')
    .populate('reportedBy', 'name')
    .populate('timeline.author', 'name');
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}

// The client uses allowedNextStatuses to build the status dropdown, so the
// transition rules live only on the server.
function detailResponse(incident) {
  const data = { ...incident.toJSON(), allowedNextStatuses: nextStatuses(incident.status) };
  return { data };
}

async function checkReferences({ service, assignee }) {
  if (service && !(await Service.exists({ _id: service }))) {
    throw new AppError(400, 'INVALID_SERVICE', 'Service does not exist');
  }
  if (assignee && !(await User.exists({ _id: assignee }))) {
    throw new AppError(400, 'INVALID_ASSIGNEE', 'Assignee does not exist');
  }
}

// Loads a plain (unpopulated) incident so ids can be compared in permission checks.
async function findForChange(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}

async function create(req, res) {
  await checkReferences(req.body);
  const incident = await Incident.create({ ...req.body, reportedBy: req.user._id });
  res.status(201).json(detailResponse(await loadDetail(incident._id)));
}

async function getOne(req, res) {
  res.json(detailResponse(await loadDetail(req.params.id)));
}

async function update(req, res) {
  const incident = await findForChange(req.params.id);
  if (!canModifyIncident(req.user, incident)) {
    throw new AppError(403, 'FORBIDDEN', 'Only the assignee or an admin can edit this incident');
  }
  await checkReferences(req.body);
  incident.set(req.body);
  await incident.save();
  res.json(detailResponse(await loadDetail(incident._id)));
}

async function updateStatus(req, res) {
  const incident = await findForChange(req.params.id);
  await changeStatus(incident, req.body.status, req.user);
  res.json(detailResponse(await loadDetail(incident._id)));
}

async function addNote(req, res) {
  const incident = await findForChange(req.params.id);
  incident.timeline.push({ author: req.user._id, type: 'note', message: req.body.message });
  await incident.save();
  res.status(201).json(detailResponse(await loadDetail(incident._id)));
}

async function remove(req, res) {
  const incident = await findForChange(req.params.id);
  await incident.deleteOne();
  res.status(204).end();
}

module.exports = { list, create, getOne, update, updateStatus, addNote, remove };
