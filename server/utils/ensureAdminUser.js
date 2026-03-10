const User = require('../models/User');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'bommu2711raj@gmail.com').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'bommuraj2006';
const ADMIN_NAME = process.env.ADMIN_NAME || 'PlotsFinder Admin';

const ensureAdminUser = async () => {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

    let adminUser = await User.findOne({ email: ADMIN_EMAIL });

    if (!adminUser) {
        adminUser = await User.create({
            name: ADMIN_NAME,
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            role: 'admin',
            phone: '',
        });
        console.log(`Admin account created for ${ADMIN_EMAIL}`);
    } else if (adminUser.role !== 'admin') {
        adminUser.role = 'admin';
        await adminUser.save();
        console.log(`Existing user promoted to admin: ${ADMIN_EMAIL}`);
    }

    if (adminUser.password !== ADMIN_PASSWORD) {
        adminUser.password = ADMIN_PASSWORD;
        await adminUser.save();
        console.log(`Admin password synced for ${ADMIN_EMAIL}`);
    }

    const demoted = await User.updateMany(
        { role: 'admin', email: { $ne: ADMIN_EMAIL } },
        { $set: { role: 'user' } }
    );

    if (demoted.modifiedCount > 0) {
        console.log(`Demoted ${demoted.modifiedCount} extra admin account(s) to user role.`);
    }
};

module.exports = ensureAdminUser;
