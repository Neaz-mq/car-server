import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 5000;

// ===== Middleware =====
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // For form data

// ===== MongoDB Setup =====
const uri = "mongodb://127.0.0.1:27017";
const client = new MongoClient(uri);
const dbName = "carDB";

// ===== Cloudinary Configuration =====
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ===== Connect to MongoDB and Define Routes =====
async function main() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");
    const db = client.db(dbName);
    const carsCollection = db.collection("cars");

    // --- Upload car data with Cloudinary image ---
    app.post("/api/cars", async (req, res) => {
      try {
        const { name, price, imageBase64 } = req.body;

        if (!name || !price || !imageBase64)
          return res.status(400).json({ error: "Missing required fields" });

        // Upload image to Cloudinary
        const result = await cloudinary.uploader.upload(imageBase64, {
          folder: "car-showroom",
          transformation: [{ width: 500, height: 300, crop: "fill" }],
        });

        const newCar = {
          name,
          price,
          image: result.secure_url,
        };

        const insertResult = await carsCollection.insertOne(newCar);
        res.status(201).json(insertResult);
      } catch (error) {
        console.error("❌ Upload error:", error);
        res.status(500).json({ error: "Failed to upload car" });
      }
    });

    // --- Get all cars ---
    app.get("/api/cars", async (req, res) => {
      try {
        const cars = await carsCollection.find().toArray();
        res.status(200).json(cars);
      } catch (error) {
        console.error("❌ Fetch error:", error);
        res.status(500).json({ error: "Failed to fetch cars" });
      }
    });

    // --- Root route ---
    app.get("/", (req, res) => {
      res.send("🚗 Car Server is running. Use /api/cars to get data.");
    });

    // Start the server
    app.listen(PORT, () =>
      console.log(`🚀 Server running on http://localhost:${PORT}`)
    );
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
  }
}

main().catch(console.error);
