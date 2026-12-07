// First-run admin setup and public sign-up, against a real MongoDB.
// Skipped unless TEST_MONGO_URI is set (see integration.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');

const MONGO = process.env.TEST_MONGO_URI;
const skip = MONGO ? false : 'set TEST_MONGO_URI to run integration tests';

test('first-run setup and sign-up', { skip }, async (t) => {
    process.env.JWT_SECRET = 'integration-test-secret-0123456789';
    const mongoose = require('mongoose');
    const app = require('../app');
    const User = require('../models/User');

    await mongoose.connect(MONGO, { dbName: `resqos_signup_test_${Date.now()}` });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${server.address().port}/api`;
    t.after(async () => {
        server.close();
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    const call = async (method, path, body) => {
        const response = await fetch(base + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        const text = await response.text();
        return { status: response.status, data: text ? JSON.parse(text) : null };
    };
    const password = 'correct-horse-battery';

    await t.test('an empty database needs setup', async () => {
        assert.deepEqual((await call('GET', '/auth/setup-status')).data, { needsSetup: true });
    });

    await t.test('setup validates its input', async () => {
        assert.equal((await call('POST', '/auth/setup', { username: 'boss', email: 'boss@test.local', password: 'short' })).status, 400);
        assert.equal((await call('POST', '/auth/setup', { username: 'boss', email: 'not-an-email', password })).status, 400);
        assert.equal((await call('POST', '/auth/setup', { username: { $gt: '' }, email: 'boss@test.local', password })).status, 400);
        assert.equal(await User.countDocuments(), 0);
    });

    await t.test('concurrent setup creates exactly one admin', async () => {
        const results = await Promise.all([1, 2, 3].map((n) =>
            call('POST', '/auth/setup', { username: `boss${n}`, email: `boss${n}@test.local`, password })));
        assert.equal(results.filter((r) => r.status === 201).length, 1);
        assert.ok(results.filter((r) => r.status !== 201).every((r) => r.status === 403));
        assert.equal(await User.countDocuments({ role: 'admin' }), 1);
    });

    await t.test('setup closes once an admin exists', async () => {
        assert.deepEqual((await call('GET', '/auth/setup-status')).data, { needsSetup: false });
        const again = await call('POST', '/auth/setup', { username: 'intruder', email: 'intruder@test.local', password });
        assert.equal(again.status, 403);
        assert.equal(again.data.code, 'setup_complete');
        assert.equal(await User.exists({ username: 'intruder' }), null);
    });

    await t.test('the setup admin can sign in as admin', async () => {
        const admin = await User.findOne({ role: 'admin' });
        const login = await call('POST', '/auth/login', { identifier: admin.email, password });
        assert.equal(login.status, 200);
        assert.equal(login.data.role, 'admin');
    });

    await t.test('public sign-up can create dispatchers but never admins', async () => {
        const denied = await call('POST', '/auth/register', { username: 'sneaky', email: 'sneaky@test.local', password, role: 'admin' });
        assert.equal(denied.status, 403);
        assert.equal(await User.exists({ username: 'sneaky' }), null);

        const created = await call('POST', '/auth/register', { username: 'desk1', email: 'desk1@test.local', password, role: 'dispatcher' });
        assert.equal(created.status, 201);
        const login = await call('POST', '/auth/login', { identifier: 'desk1', password });
        assert.equal(login.data.role, 'dispatcher');
    });

    await t.test('public sign-up defaults to responder', async () => {

        const created = await call('POST', '/auth/register', { username: 'medic7', email: 'Medic7@Test.local', password });
        assert.equal(created.status, 201);
        const user = await User.findOne({ username: 'medic7' });
        assert.equal(user.role, 'responder');
        assert.equal(user.email, 'medic7@test.local');

        const login = await call('POST', '/auth/login', { identifier: 'medic7', password });
        assert.equal(login.data.role, 'responder');

        assert.equal((await call('POST', '/auth/register', { username: 'medic7', email: 'other@test.local', password })).status, 400);
        assert.equal((await call('POST', '/auth/register', { username: 'tiny', email: 'tiny@test.local', password: '123' })).status, 400);
    });
});
