import express from "express";
import morgan from "morgan";
import webhookRoutes from "./routes/webhook.js";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Practice Stripe API - Server is running!");
});

app.use("/webhook/stripe", webhookRoutes);
app.use(express.json());

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  res.status(500).json({
    status: "error",
    message: "Something went wrong!",
  });
});

app.listen(PORT, () => {
  console.log(`Stripe practice server running on port ${PORT}`);
});
