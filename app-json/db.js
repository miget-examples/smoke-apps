const { Client } = require("pg");

const config = () => {
  const url = new URL(process.env.DATABASE_URL);
  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");

  return {
    connectionString: url.toString(),
    ssl: sslmode && sslmode !== "disable" ? { rejectUnauthorized: false } : false,
  };
};

const query = async (sql) => {
  const client = new Client(config());
  await client.connect();
  try {
    return await client.query(sql);
  } finally {
    await client.end();
  }
};

module.exports = { query };
