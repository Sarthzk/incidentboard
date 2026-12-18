// Fills the database with realistic demo data. WARNING: it first DELETES all users,
// services and incidents, so only run it against a demo database.
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');

const HOUR = 3600000;
const DEMO_PASSWORD = 'password123';

async function createUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  return User.create([
    { name: 'Admin Demo', email: 'admin@demo.com', passwordHash, role: 'admin' },
    { name: 'Riya Sharma', email: 'riya@demo.com', passwordHash },
    { name: 'Karan Mehta', email: 'karan@demo.com', passwordHash },
  ]);
}

function createServices(owner) {
  return Service.create([
    { name: 'Payments API', description: 'Card and UPI payments', owner, tier: 'critical' },
    { name: 'Auth Service', description: 'Login and tokens', owner, tier: 'critical' },
    { name: 'Search', description: 'Product search', owner, tier: 'high' },
    { name: 'Email Worker', description: 'Transactional email', owner, tier: 'standard' },
  ]);
}

// Each row: title, service index, severity, status, hours ago created, hours to resolve, assignee index.
const INCIDENTS = [
  ['Payments failing for UPI users', 0, 'SEV1', 'investigating', 3, null, 1],
  ['Login latency above 5 seconds', 1, 'SEV2', 'open', 6, null, null],
  ['Search results missing new products', 2, 'SEV3', 'investigating', 30, null, 2],
  ['Welcome emails delayed', 3, 'SEV4', 'open', 52, null, null],
  ['Card refunds stuck in pending', 0, 'SEV2', 'resolved', 70, 4, 1],
  ['Token refresh returns 500', 1, 'SEV1', 'closed', 120, 2, 2],
  ['Search index out of memory', 2, 'SEV2', 'closed', 200, 6, 1],
  ['Email provider rate limiting', 3, 'SEV3', 'closed', 260, 9, 2],
  ['Duplicate charges on retry', 0, 'SEV1', 'closed', 330, 3, 1],
  ['Password reset links expire early', 1, 'SEV3', 'resolved', 90, 12, null],
];

function buildIncident(row, services, users) {
  const [title, svc, severity, status, hoursAgo, hoursToResolve, assigneeIdx] = row;
  const createdAt = new Date(Date.now() - hoursAgo * HOUR);
  const resolvedAt = hoursToResolve ? new Date(createdAt.getTime() + hoursToResolve * HOUR) : null;
  const assignee = assigneeIdx === null ? null : users[assigneeIdx]._id;
  const timeline = [];
  if (status !== 'open') {
    timeline.push({
      author: null,
      type: 'status_change',
      message: `Status changed open → investigating by ${users[1].name}`,
      createdAt: new Date(createdAt.getTime() + 0.2 * HOUR),
    });
    timeline.push({
      author: users[1]._id,
      type: 'note',
      message: 'Looking at recent deploys and error logs.',
      createdAt: new Date(createdAt.getTime() + 0.4 * HOUR),
    });
  }
  return {
    title,
    service: services[svc]._id,
    severity,
    status,
    assignee,
    resolvedAt,
    timeline,
    description: 'Reported by monitoring. See timeline for investigation notes.',
    reportedBy: users[1]._id,
    createdAt,
    updatedAt: createdAt,
  };
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany({}), Service.deleteMany({}), Incident.deleteMany({})]);

  const users = await createUsers();
  const services = await createServices(users[0]._id);
  const docs = INCIDENTS.map((row) => buildIncident(row, services, users));
  // timestamps:false keeps the backdated createdAt values, which makes MTTR look realistic.
  await Incident.insertMany(docs, { timestamps: false });

  console.log(
    `Seeded ${users.length} users, ${services.length} services, ${docs.length} incidents.`,
  );
  console.log(
    `Demo logins: admin@demo.com / riya@demo.com / karan@demo.com, password "${DEMO_PASSWORD}"`,
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
