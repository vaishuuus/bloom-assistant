require("dns").setServers(["8.8.8.8", "8.8.4.4"]); // keep only if you needed the DNS fix
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("./models/Product");

const products = [
  { name: "Red Rose Bouquet", description: "A dozen classic red roses.", price: 899, occasion: ["romance", "anniversary"], colors: ["red"], stock: 20 },
  { name: "Sunshine Mix", description: "Bright sunflowers and yellow daisies.", price: 599, occasion: ["birthday", "get-well", "congratulations"], colors: ["yellow", "white"], stock: 15 },
  { name: "White Lily Elegance", description: "Calm white lilies in a tall wrap.", price: 749, occasion: ["sympathy", "wedding"], colors: ["white"], stock: 12 },
  { name: "Pink Peony Dream", description: "Soft pink peonies with greenery.", price: 1199, occasion: ["wedding", "anniversary", "thank-you"], colors: ["pink", "white"], stock: 8 },
  { name: "Lavender Calm", description: "Lavender and purple tulips.", price: 649, occasion: ["get-well", "thank-you"], colors: ["purple"], stock: 18 },
  { name: "Orange Gerbera Joy", description: "Cheerful orange gerberas.", price: 449, occasion: ["birthday", "congratulations"], colors: ["orange"], stock: 25 },
  { name: "Classic Carnation Box", description: "Mixed carnations in a gift box.", price: 349, occasion: ["thank-you", "birthday"], colors: ["red", "pink", "white"], stock: 30 },
  { name: "Royal Orchid Arrangement", description: "Premium purple orchids.", price: 1499, occasion: ["congratulations", "wedding"], colors: ["purple", "white"], stock: 5 },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany();
    await Product.insertMany(products);
    console.log(`Seeded ${products.length} products`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seed();