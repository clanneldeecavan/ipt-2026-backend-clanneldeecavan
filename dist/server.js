import express from "express";
import cors from "cors";
import { errorHandler } from "./middleware/errorHandler";
import { initialize } from "./_helpers/db";
import usersController from "./users/users.controller";
import accountsController from "./accounts/accounts.controller";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import path from "path";

const swaggerDocument = YAML.load(
    path.join(__dirname, "swagger.yaml")
);

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: (origin, callback) => callback(null, true), credentials: true }));
app.use(cookieParser());

// Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/", (req, res) => res.redirect("/api-docs"));

// Routes
app.use("/accounts", accountsController);
app.use("/users", usersController);

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

// ✅ SAFE DATABASE INIT (NO CRASH)
initialize()
    .then(() => {
        console.log("✅ DB INIT COMPLETED (or skipped)");

        app.listen(PORT, () => {
            console.log(`SERVER RUNNING ON http://localhost:${PORT}`);
            console.log(`API DOCS: http://localhost:${PORT}/api-docs`);
        });
    })
    .catch((err) => {
        // ❗ DO NOT EXIT — JUST CONTINUE
        console.log("⚠️ DATABASE FAILED BUT SERVER STILL STARTS");
        console.log(err?.message || err);

        app.listen(PORT, () => {
            console.log(`SERVER RUNNING WITHOUT DB ON http://localhost:${PORT}`);
            console.log(`API DOCS: http://localhost:${PORT}/api-docs`);
        });
    });