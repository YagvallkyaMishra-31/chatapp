require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const morgan = require("morgan");
const app = express();
const connectDB = require("./src/config/db");
const chatRoutes = require("./src/routes/chat.routes");
const errorMiddleware = require("./src/middleware/error.middleware");
const { initSocket } = require("./src/socket/socket");

// Create HTTP server
const server = http.createServer(app);

// Initialize socket.io
const io = initSocket(server);

// Middleware
app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(express.static("public"));
app.use(morgan("dev"));

// Routes
app.use("/api/chat", chatRoutes);

// Health check
app.get("/", (req, res) => res.send("Chat API Running"));

// Error middleware
app.use(errorMiddleware);

// DB connection and server start
connectDB().then(() => {
    server.listen(process.env.PORT, () => {
        console.log("Server is running on port", process.env.PORT);
    });
});