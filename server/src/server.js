import { app } from "./app.js";
import { setup } from "./db.js";
await setup();
app.listen(process.env.PORT, () =>
  console.log("Sweety API listening on port", process.env.PORT),
);
