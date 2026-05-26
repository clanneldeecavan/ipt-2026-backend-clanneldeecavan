import { Sequelize } from "sequelize";

export const db: any = {};

export async function initialize() {
    const host = process.env.DB_HOST;
    const port = Number(process.env.DB_PORT || 3306);
    const user = process.env.DB_USER;
    const password = process.env.DB_PASS;
    const database = process.env.DB_NAME;

    if (!host || !user || !password || !database) {
        console.log("⚠️ DB MISSING → RUNNING WITHOUT DATABASE");
        return;
    }

    try {
        const sequelize = new Sequelize(database, user, password, {
            host,
            port,
            dialect: "mysql",
            logging: false,
        });

        await sequelize.authenticate();
        console.log("✅ DB CONNECTED");

        const { default: userModel } = await import("../users/user.model");
        const { default: accountModel } = await import("../accounts/account.model");
        const { default: refreshTokenModel } = await import("../accounts/refresh-token.model");

        db.User = userModel(sequelize);
        db.Account = accountModel(sequelize);
        db.RefreshToken = refreshTokenModel(sequelize);

        db.Account.hasMany(db.RefreshToken, { onDelete: "CASCADE" });
        db.RefreshToken.belongsTo(db.Account);

        await sequelize.sync({ alter: false });

        console.log("✅ DB READY");
    } catch (err: any) {
        console.log("⚠️ DB FAILED → SERVER STILL RUNS");
        console.log(err?.message ?? err);

        // IMPORTANT: prevent crash
        db.User = null;
        db.Account = null;
        db.RefreshToken = null;
    }
}