const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Product.init(), Order.init()]);
};

const clearDB = async () => {
  await Promise.all([User.deleteMany(), Product.deleteMany(), Order.deleteMany()]);
};

const disconnect = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

let counter = 0;

// Creates a user directly in the DB, logs in through the real API, returns the token
const makeUser = async (role = "customer") => {
  counter += 1;
  const email = `${role}${counter}@example.com`;
  const password = "secret123";
  await User.create({ name: `${role} ${counter}`, email, password, role });
  const res = await request(app).post("/api/auth/login").send({ email, password });
  return { token: res.body.token, id: res.body._id, email };
};

const makeProduct = (overrides = {}) =>
  Product.create({
    name: "Test Bouquet",
    price: 500,
    occasion: ["birthday"],
    colors: ["red"],
    stock: 10,
    ...overrides,
  });

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { connect, clearDB, disconnect, makeUser, makeProduct, auth };