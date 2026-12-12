require("dns").setServers(["8.8.8.8", "8.8.4.4"]); // keep only if you needed the DNS fix
require("dotenv").config();

const testUri = process.env.MONGO_URI_TEST;
if (!testUri) throw new Error("MONGO_URI_TEST is missing in server/.env");

// Safety check: never run tests against a database that isn't clearly a test one
const dbName = (testUri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/) || [])[1] || "";
if (!dbName.toLowerCase().includes("test")) {
  throw new Error(`Refusing to run: database "${dbName}" does not look like a test database`);
}

process.env.MONGO_URI = testUri;
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret";