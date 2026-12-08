const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ status: "error", message: "name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ status: "error", message: "password must be at least 6 characters" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(409)
        .json({ status: "error", message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      status: "success",
      message: "User created successfully",
      data: { id: user._id, name: user.name, email: user.email },
      token: signToken(user._id),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: "error", message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ status: "error", message: "email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    const validPassword = user && (await bcrypt.compare(password, user.password));

    if (!validPassword) {
      return res
        .status(401)
        .json({ status: "error", message: "Invalid email or password" });
    }

    return res.json({
      status: "success",
      data: { id: user._id, name: user.name, email: user.email },
      token: signToken(user._id),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: "error", message: "Server error" });
  }
});

module.exports = router;