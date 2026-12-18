const Service = require('../models/Service');
const User = require('../models/User');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');

async function list(req, res) {
  const services = await Service.find().populate('owner', 'name email').sort('name');
  res.json({ data: services });
}

// Shared by create and update: the owner must be a real user and the name must be free.
async function checkOwnerAndName({ owner, name }, ignoreId) {
  if (owner && !(await User.exists({ _id: owner }))) {
    throw new AppError(400, 'INVALID_OWNER', 'Owner does not exist');
  }
  if (name && (await Service.exists({ name, _id: { $ne: ignoreId } }))) {
    throw new AppError(409, 'SERVICE_NAME_TAKEN', 'A service with this name already exists');
  }
}

async function create(req, res) {
  await checkOwnerAndName(req.body);
  const service = await Service.create(req.body);
  await service.populate('owner', 'name email');
  res.status(201).json({ data: service });
}

async function update(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');

  await checkOwnerAndName(req.body, service._id);
  service.set(req.body);
  await service.save();
  await service.populate('owner', 'name email');
  res.json({ data: service });
}

async function remove(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');
  // Resolved and closed incidents are history, so only unfinished ones block deletion.
  const unfinished = await Incident.countDocuments({
    service: service._id,
    status: { $in: ['open', 'investigating'] },
  });
  if (unfinished > 0) {
    throw new AppError(
      409,
      'SERVICE_HAS_OPEN_INCIDENTS',
      `Service has ${unfinished} open incident(s)`,
    );
  }
  await service.deleteOne();
  res.status(204).end();
}

module.exports = { list, create, update, remove };
