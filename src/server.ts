import dotenv from "dotenv";
dotenv.config();

import express, { Application } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import path from "path";

import { errorHandler } from "./middleware/errorHandler";
import { initialize } from "./_helpers/db";
import userController from "./users/users.controller";
import accountsController from "./accounts/accounts.controller";

dotenv.config();

const app: Application = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
    cors({
        origin: (origin, callback) => callback(null, true),
        credentials: true
    })
);
app.use(cookieParser());

// Swagger
const swaggerDocument = YAML.load(
    path.join(__dirname, "swagger.yaml")
);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/", (req, res) => res.redirect("/api-docs"));

// Routes
app.use("/accounts", accountsController);
app.use("/users", userController);

// Error handler
app.use(errorHandler);

// PORT
const PORT = process.env.PORT || 4000;

// START SERVER AFTER DB INIT
initialize()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`SERVER RUNNING: http://localhost:${PORT}`);
            console.log(`API DOCS: http://localhost:${PORT}/api-docs`);
        });
    })
    .catch((err) => {
        console.log("DATABASE INIT FAILED:", err);
        process.exit(1);
        console.log("DB USER:", process.env.DB_USER);
        console.log("DB PASS:", process.env.DB_PASS);
    });