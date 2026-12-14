import { app } from "./app.js";
import { db } from "./config/database.js";

const port = Number(process.env.PORT || 3000);

await db.query("SELECT 1"); // health check for DB, if error is thrown 
                            // then app is terminated

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
