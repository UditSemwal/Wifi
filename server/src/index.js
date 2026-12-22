import { env } from './config/env.js';
import { app } from './app.js';

app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${env.PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`NetBill API is running on http://localhost:${env.PORT}`);
});
