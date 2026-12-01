import app from "./app";
import { initDB, pool } from "./config/db";
import config from "./config/env";

const PORT = config.port;

// const main = async () => {
//   initDB();
//   app.listen(PORT, () => {
//     console.log(`Example app listening on port ${PORT}`);
//     // console.log(pool);
//   });
// };
const main = async () => {
  try {
    await initDB();

    app.listen(PORT, () => {
      console.log(`Example app listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};

main();
