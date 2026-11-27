
import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 7000;

// MongoDB Atlas connection
const mongoUrl = process.env.MONGO_URI;
const databaseName = "library_db";

if (!mongoUrl) {
  console.error("MONGO_URI is missing. Add it in Render Environment.");
  process.exit(1);
}

const client = new MongoClient(mongoUrl);

let db;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home route
app.get("/", (req, res) => {
  res.status(200).send("Library Management API is running!");
});

// Create a new book
app.post("/api/v1/books", async (req, res, next) => {
  try {
    const { title, author, category, price } = req.body;

    if (!title || !author || !category || price == null) {
      return res.status(400).json({
        message: "All book fields are required"
      });
    }

    const result = await db.collection("books").insertOne({
      title,
      author,
      category,
      price
    });

    res.status(201).json({
      message: "Book created successfully",
      data: {
        _id: result.insertedId,
        title,
        author,
        category,
        price
      }
    });
  } catch (err) {
    next(err);
  }
});

// Get all books or books by category
app.get("/api/v1/books", async (req, res, next) => {
  try {
    const category = req.query.category;
    const query = category ? { category } : {};

    const books = await db.collection("books").find(query).toArray();

    res.status(200).json({
      message: "Books fetched successfully",
      data: books
    });
  } catch (err) {
    next(err);
  }
});

// Get a single book by ID
app.get("/api/v1/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid book ID" });
    }

    const book = await db.collection("books").findOne({
      _id: new ObjectId(id)
    });

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.status(200).json({
      message: "Book fetched successfully",
      data: book
    });
  } catch (err) {
    next(err);
  }
});

// Update a book by ID
app.put("/api/v1/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, author, category, price } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid book ID" });
    }

    if (!title || !author || !category || price == null) {
      return res.status(400).json({
        message: "All book fields are required"
      });
    }

    const book = { title, author, category, price };

    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(id) },
      { $set: book }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.status(200).json({
      message: "Book updated successfully",
      data: { _id: id, ...book }
    });
  } catch (err) {
    next(err);
  }
});

// Delete a book by ID
app.delete("/api/v1/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid book ID" });
    }

    const result = await db.collection("books").deleteOne({
      _id: new ObjectId(id)
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.status(200).json({
      message: "Book deleted successfully"
    });
  } catch (err) {
    next(err);
  }
});

// 404 middleware
app.use((req, res) => {
  res.status(404).json({ message: "Not Found" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error"
  });
});

// Connect to MongoDB before starting server
async function startServer() {
  try {
    await client.connect();
    db = client.db(databaseName);

    await db.command({ ping: 1 });
    console.log("Connected to MongoDB Atlas");

    app.listen(port, "0.0.0.0", () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

startServer();
