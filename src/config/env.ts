import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: path.join(process.cwd(), "src", ".env")
})

const config = {
    port: process.env.PORT,
    connectionString: process.env.DATABASE_URL as string,
    JWT_secret_key: process.env.JWT_SECRET_KEY as string
}

export default config;