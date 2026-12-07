const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const audit = require('../services/audit');

const mongoose = require('mongoose');

const MIN_PASSWORD_LENGTH = 8;
const SETUP_LOCK_ID = 'initialAdminSetup';
const PUBLIC_ROLES = ['dispatcher', 'responder'];

// Reads and checks username/email/password from a sign-up body.
// Returns { error } or { username, email, password }.
function readAccountFields(body = {}) {
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const { password } = body;
    if (!username || !email || typeof password !== 'string' || !password) {
        return { error: 'Username, email, and password are required.' };
    }
    if (!/^[A-Za-z0-9._-]{3,40}$/.test(username)) {
        return { error: 'Username must be 3-40 characters: letters, numbers, dots, dashes or underscores.' };
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { error: 'Please enter a valid email address.' };
    }
    if (password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
        return { error: `Password must be ${MIN_PASSWORD_LENGTH}-128 characters.` };
    }
    return { username, email, password };
}

const setupState = () => mongoose.connection.collection('systemState');

// The first-run setup is open only on an empty database that has never been set up.
async function setupIsOpen() {
    if (await User.exists({})) return false;
    return !(await setupState().findOne({ _id: SETUP_LOCK_ID }));
}

router.get('/setup-status', async (req, res) => {
    try {
        res.json({ needsSetup: await setupIsOpen() });
    } catch (err) {
        res.status(500).json({ message: 'Could not check setup status.' });
    }
});

// Creates the very first administrator. Refused once any account exists.
router.post('/setup', async (req, res) => {
    const fields = readAccountFields(req.body);
    if (fields.error) return res.status(400).json({ message: fields.error });

    try {
        if (!(await setupIsOpen())) {
            return res.status(403).json({ message: 'Setup is already complete. Ask an administrator for an account.', code: 'setup_complete' });
        }
        // The lock's unique _id makes sure only one concurrent request can win.
        try {
            await setupState().insertOne({ _id: SETUP_LOCK_ID, startedAt: new Date() });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(403).json({ message: 'Setup is already complete. Ask an administrator for an account.', code: 'setup_complete' });
            }
            throw error;
        }

        let user;
        try {
            user = await User.create({
                username: fields.username,
                email: fields.email,
                password: await bcrypt.hash(fields.password, 10),
                role: 'admin'
            });
        } catch (error) {
            await setupState().deleteOne({ _id: SETUP_LOCK_ID }).catch(() => {});
            throw error;
        }
        await setupState().updateOne({ _id: SETUP_LOCK_ID }, { $set: { completedAt: new Date(), adminId: user._id } });
        await audit.record({ actorId: user._id, actorName: user.username, actorRole: 'admin', action: 'user.created', targetType: 'user', targetId: String(user._id), ip: req.ip, summary: `First-run setup created administrator "${user.username}"`, meta: { role: 'admin', via: 'setup' } });

        res.status(201).json({ message: 'Administrator account created.' });
    } catch (err) {
        res.status(500).json({ message: 'Could not create the administrator account.' });
    }
});

router.post('/register', async (req, res) => {
    try {
        // Anyone may sign up as a dispatcher or a field responder. Administrator
        // accounts come only from first-run setup or an existing admin.
        const role = req.body?.role ?? 'responder';
        if (!PUBLIC_ROLES.includes(role)) {
            return res.status(403).json({ message: "You can sign up as a dispatcher or a field unit. Administrator accounts are created by an existing administrator." });
        }
        const fields = readAccountFields(req.body);
        if (fields.error) return res.status(400).json({ message: fields.error });
        const { username, email, password } = fields;

        const existing = await User.findOne({ $or: [{ email }, { username }] });
        if (existing) return res.status(400).json({ message: "User with this email or username already exists" });

        const user = await User.create({ username, email, password: await bcrypt.hash(password, 10), role });
        const roleLabel = role === 'dispatcher' ? 'a dispatcher' : 'a field responder';
        await audit.record({ actorId: user._id, actorName: user.username, actorRole: role, action: 'user.created', targetType: 'user', targetId: String(user._id), ip: req.ip, summary: `"${user.username}" signed up as ${roleLabel}`, meta: { role, via: 'register' } });

        res.status(201).json({ message: "User registered successfully" });
    } catch (err) {
        res.status(500).json({ message: 'Could not create the account.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, username, identifier, password } = req.body;
        const loginId = identifier || username || email;

        if (!loginId || !password) {
            return res.status(400).json({ message: "Operator ID/Email and password are required" });
        }

        // Query by either email or username
        const user = await User.findOne({
            $or: [{ email: loginId }, { username: loginId }]
        });
        if (!user) {
            await audit.record({ actorName: String(loginId).slice(0, 120), action: 'auth.login_failed', targetType: 'session', ip: req.ip, summary: 'Sign-in with an unknown account' });
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            await audit.record({ actorName: String(loginId).slice(0, 120), action: 'auth.login_failed', targetType: 'session', targetId: user._id, ip: req.ip, summary: `Wrong password for "${user.username}"` });
            return res.status(400).json({ message: "Invalid credentials" });
        }

        if (user.suspended) {
            await audit.record({ actorId: user._id, actorName: user.username, actorRole: user.role, action: 'auth.login_blocked', targetType: 'session', ip: req.ip, summary: `Suspended account "${user.username}" tried to sign in` });
            return res.status(403).json({ message: "This account has been suspended. Please contact an administrator.", code: 'account_suspended' });
        }


        const token = jwt.sign(
            { id: user._id, role: user.role, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        user.lastLoginAt = new Date();
        await user.save();
        await audit.record({ actorId: user._id, actorName: user.username, actorRole: user.role, action: 'auth.login', targetType: 'session', ip: req.ip, summary: `${user.username} signed in` });

        res.json({
            token,
            role: user.role,
            username: user.username,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;