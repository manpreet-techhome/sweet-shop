// backend/index.js
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const SECRET = "sweetshopsecret";
const db = new sqlite3.Database("./sweetshop.db");

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS sweets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    category TEXT,
    price REAL,
    quantity INTEGER
  )`);
});

// Middleware: auth
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
};

// Middleware: admin
const admin = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });
  next();
};

// Routes
app.get("/", (req, res) => res.send("Sweet Shop API Running"));

// Auth: Register
app.post("/api/auth/register", async (req, res) => {
  const { email, password, role } = req.body;
  const hash = await bcrypt.hash(password, 10);
  db.run(
    "INSERT INTO users (email, password, role) VALUES (?, ?, ?)",
    [email, hash, role || "user"],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID });
    }
  );
});

// Auth: Login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  db.get("SELECT * FROM users WHERE email=?", [email], async (_, user) => {
    if (!user) return res.status(400).json({ message: "User not found" });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid password" });
    const token = jwt.sign({ id: user.id, role: user.role }, SECRET);
    res.json({ token, role: user.role });
  });
});

// Sweets CRUD
app.post("/api/sweets", auth, admin, (req, res) => {
  const { name, category, price, quantity } = req.body;
  db.run(
    "INSERT INTO sweets (name, category, price, quantity) VALUES (?, ?, ?, ?)",
    [name, category, price, quantity],
    function () {
      res.json({ id: this.lastID });
    }
  );
});

app.get("/api/sweets", auth, (_, res) => {
  db.all("SELECT * FROM sweets", [], (_, rows) => res.json(rows));
});

app.get("/api/sweets/search", auth, (req, res) => {
  const { name, category, minPrice, maxPrice } = req.query;
  let query = "SELECT * FROM sweets WHERE 1=1";
  const params = [];
  if (name) { query += " AND name LIKE ?"; params.push(`%${name}%`); }
  if (category) { query += " AND category=?"; params.push(category); }
  if (minPrice) { query += " AND price >= ?"; params.push(minPrice); }
  if (maxPrice) { query += " AND price <= ?"; params.push(maxPrice); }
  db.all(query, params, (_, rows) => res.json(rows));
});

app.put("/api/sweets/:id", auth, admin, (req, res) => {
  const { name, category, price, quantity } = req.body;
  db.run(
    "UPDATE sweets SET name=?, category=?, price=?, quantity=? WHERE id=?",
    [name, category, price, quantity, req.params.id],
    function () { res.json({ updated: this.changes }); }
  );
});

app.delete("/api/sweets/:id", auth, admin, (req, res) => {
  db.run("DELETE FROM sweets WHERE id=?", [req.params.id], function () {
    res.json({ deleted: this.changes });
  });
});

// Inventory
app.post("/api/sweets/:id/purchase", auth, (req, res) => {
  db.run(
    "UPDATE sweets SET quantity = quantity - 1 WHERE id=? AND quantity > 0",
    [req.params.id],
    function () { res.json({ purchased: this.changes > 0 }); }
  );
});

app.post("/api/sweets/:id/restock", auth, admin, (req, res) => {
  db.run(
    "UPDATE sweets SET quantity = quantity + ? WHERE id=?",
    [req.body.amount, req.params.id],
    function () { res.json({ restocked: this.changes > 0 }); }
  );
});

// Start server
app.listen(3000, () => console.log("Backend running on http://localhost:3000"));
