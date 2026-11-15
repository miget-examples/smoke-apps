const { query } = require("./db");

const run = async () => {
  await query("create table if not exists smoke_postdeploy (ran_at timestamptz not null default now())");
  await query("insert into smoke_postdeploy default values");
  console.log("app-json postdeploy ran");
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
