import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { loadBooks, saveBooks } from "./s3Store.js";
import crypto from "node:crypto";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));

function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() :
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = (Math.random()*16)|0, v = c==="x" ? r : (r&0x3|0x8);
      return v.toString(16);
    });
}

// Home: list books
app.get("/", async (req, res, next) => {
  try {
    const books = await loadBooks();
    res.render("index", { books });
  } catch (e) {
    next(e);
  }
});

// Add form
app.get("/new", (req, res) => {
  res.render("form", { book: null });
});

// Edit form
app.get("/edit/:id", async (req, res, next) => {
  try {
    const books = await loadBooks();
    const book = books.find(b => b.id === req.params.id);
    if (!book) return res.status(404).send("Not found");
    res.render("form", { book });
  } catch (e) { next(e); }
});

// Create
app.post("/create", async (req, res, next) => {
  try {
    const books = await loadBooks();
    const book = {
      id: uuid(),
      title: req.body.title?.trim() || "",
      author: req.body.author?.trim() || "",
      genre: req.body.genre?.trim() || "",
      publisher: req.body.publisher?.trim() || "",
      publishedDate: req.body.publishedDate || null,
      coverImageUrl: req.body.coverImageUrl?.trim() || "",
      isAvailable: req.body.isAvailable === "on"
    };
    books.push(book);
    await saveBooks(books);
    res.redirect("/");
  } catch (e) { next(e); }
});

// Update
app.post("/update/:id", async (req, res, next) => {
  try {
    const books = await loadBooks();
    const i = books.findIndex(b => b.id === req.params.id);
    if (i < 0) return res.status(404).send("Not found");

    books[i] = {
      ...books[i],
      title: req.body.title?.trim() || "",
      author: req.body.author?.trim() || "",
      genre: req.body.genre?.trim() || "",
      publisher: req.body.publisher?.trim() || "",
      publishedDate: req.body.publishedDate || null,
      coverImageUrl: req.body.coverImageUrl?.trim() || "",
      isAvailable: req.body.isAvailable === "on"
    };

    await saveBooks(books);
    res.redirect("/");
  } catch (e) { next(e); }
});

// Delete
app.post("/delete/:id", async (req, res, next) => {
  try {
    const books = await loadBooks();
    const nextBooks = books.filter(b => b.id !== req.params.id);
    await saveBooks(nextBooks);
    res.redirect("/");
  } catch (e) { next(e); }
});

// Toggle availability
app.post("/toggle/:id", async (req, res, next) => {
  try {
    const books = await loadBooks();
    const i = books.findIndex(b => b.id === req.params.id);
    if (i < 0) return res.status(404).send("Not found");
    books[i].isAvailable = !books[i].isAvailable;
    await saveBooks(books);
    res.redirect("/");
  } catch (e) { next(e); }
});

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).send("Server error");
});

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
