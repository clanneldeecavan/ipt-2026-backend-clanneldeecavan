import { Sequelize } from "sequelize";

export const db = {
    User: null,
    Account: null,
    RefreshToken: null,
};

export async function initialize() {
    const host = process.env.DB_HOST;
    const port = Number(process.env.DB_PORT || 3306);
    const user = process.env.DB_USER;
    const password = process.env.DB_PASS;
    const database = process.env.DB_NAME;

    // -----------------------------
    // 1. NO ENV → SAFE EXIT (NO CRASH)
    // -----------------------------
    if (!host || !user || !password || !database) {
        console.log("⚠️ DB ENV MISSING → SERVER RUNNING WITHOUT DATABASE");
        return;
    }

    try {
        const sequelize = new Sequelize(database, user, password, {
            host,
            port,
            dialect: "mysql",
            logging: false
        });

        await sequelize.authenticate();
        console.log("✅ Database connected");

        const { default: userModel } = await import("../users/user.model");
        const { default: accountModel } = await import("../accounts/account.model");
        const { default: refreshTokenModel } = await import("../accounts/refresh-token.model");

        db.User = userModel(sequelize);
        db.Account = accountModel(sequelize);
        db.RefreshToken = refreshTokenModel(sequelize);

        db.Account.hasMany(db.RefreshToken, { onDelete: "CASCADE" });
        db.RefreshToken.belongsTo(db.Account);

        await sequelize.sync({ force: false, alter: false });

        console.log("✅ DATABASE READY + MODELS SYNCED");
    } catch (err) {
        console.log("⚠️ DATABASE FAILED → RUNNING WITHOUT DB");
        console.log(err && err.message ? err.message : String(err));

        // IMPORTANT: keep structure safe
        db.User = null;
        db.Account = null;
        db.RefreshToken = null;
    }
}