import mysql from "mysql2/promise";

let pool: mysql.Pool | null = null;

function requireEnv(name: string): string {
  const v = process.env[name];
  if (v === undefined || v === "") {
    throw new Error(`Missing env: ${name}`);
  }
  return v;
}

export function getPool(): mysql.Pool {
  if (pool === null) {
    pool = mysql.createPool({
      host: requireEnv("MYSQL_HOST"),
      port: Number(process.env.MYSQL_PORT ?? "3306"),
      user: requireEnv("MYSQL_USER"),
      password: process.env.MYSQL_PASSWORD ?? "",
      database: requireEnv("MYSQL_DATABASE"),
      waitForConnections: true,
      connectionLimit: 10,
    });
  }
  return pool;
}
