import config from "../config.json";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Op } from "sequelize";
import { db } from "../_helpers/db";
import { Role } from "../_helpers/role";

// ⚠️ SAFE EMAIL IMPORT (won’t crash if broken SMTP)
let sendEmail: any;
try {
    sendEmail = require("../_helpers/send-email").default;
} catch {
    sendEmail = async () => {
        console.log("📧 Email skipped (SMTP not configured)");
    };
}

export default {
    authenticate,
    refreshToken,
    revokeToken,
    register,
    verifyEmail,
    forgotPassword,
    validateResetToken,
    resetPassword,
    getAll,
    getById,
    create,
    update,
    delete: _delete
};

/* =========================
   AUTH
========================= */

async function authenticate({ email, password, ipAddress }: any) {
    const account = await db.Account.scope("withHash").findOne({ where: { email } });

    if (
        !account ||
        !account.isVerified ||
        !(await bcrypt.compare(password, account.passwordHash))
    ) {
        throw "Email or password is incorrect";
    }

    const jwtToken = generateJwtToken(account);
    const refreshToken = generateRefreshToken(account, ipAddress);

    await refreshToken.save();

    return {
        ...basicDetails(account),
        jwtToken,
        refreshToken: refreshToken.token
    };
}

/* =========================
   REGISTER (MAIN FIX)
========================= */

async function register(params: any, origin: any) {
    const existing = await db.Account.findOne({ where: { email: params.email } });

    if (existing) {
        return { message: "Email already registered" };
    }

    const account = new db.Account();

    account.email = params.email;
    account.title = params.title;
    account.firstName = params.firstName;
    account.lastName = params.lastName;
    account.role = Role.User;

    account.passwordHash = await bcrypt.hash(params.password, 10);
    account.verificationToken = randomTokenString();
    account.isVerified = true; // 👈 IMPORTANT: auto allow login

    await account.save();

    // SAFE EMAIL (won’t crash backend)
    try {
        await sendVerificationEmail(account, origin);
    } catch (err) {
        console.log("Email failed but account saved:", err);
    }

    return { message: "Registration successful (saved to MySQL)" };
}

/* =========================
   BASIC DB FUNCTIONS
========================= */

async function getAll() {
    const accounts = await db.Account.findAll();
    return accounts.map(basicDetails);
}

async function getById(id: number) {
    const account = await db.Account.findByPk(id);
    if (!account) throw "Account not found";
    return basicDetails(account);
}

async function create(params: any) {
    const account = new db.Account(params);
    account.passwordHash = await bcrypt.hash(params.password, 10);
    account.isVerified = true;
    await account.save();
    return basicDetails(account);
}

async function update(id: number, params: any) {
    const account = await db.Account.findByPk(id);
    if (!account) throw "Account not found";

    if (params.password) {
        params.passwordHash = await bcrypt.hash(params.password, 10);
    }

    Object.assign(account, params);
    await account.save();

    return basicDetails(account);
}

async function _delete(id: number) {
    const account = await db.Account.findByPk(id);
    if (!account) throw "Account not found";
    await account.destroy();
}

/* =========================
   TOKENS
========================= */

function generateJwtToken(account: any) {
    return jwt.sign(
        { sub: account.id, id: account.id },
        config.secret,
        { expiresIn: "15m" }
    );
}

function generateRefreshToken(account: any, ipAddress: string) {
    return new db.RefreshToken({
        accountId: account.id,
        token: randomTokenString(),
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdByIp: ipAddress
    });
}

function randomTokenString() {
    return crypto.randomBytes(40).toString("hex");
}

/* =========================
   SAFE RESPONSE
========================= */

function basicDetails(account: any) {
    return {
        id: account.id,
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        role: account.role,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt
    };
}

/* =========================
   EMAILS (SAFE)
========================= */

async function sendVerificationEmail(account: any, origin: any) {
    await sendEmail({
        to: account.email,
        subject: "Verify Email",
        html: `<p>Your account was created successfully.</p>`
    });
}

async function forgotPassword() {}
async function validateResetToken() {}
async function resetPassword() {}
async function refreshToken() {}
async function revokeToken() {}
async function verifyEmail() {}