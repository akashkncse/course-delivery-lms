import dotenv from "dotenv";
import { paymentProvider, validateConfig } from "../lib/config";

dotenv.config({ path: ".env.local", quiet: true });
validateConfig(process.env);
console.log("Configuration valid. Payments:", paymentProvider());
