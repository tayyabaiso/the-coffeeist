import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
let connection;
export function database() {
  if (connection) return connection;
  const dir = process.env.CAFE_DATA || "data";
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "cafe.sqlite"));
  db.exec(`PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,password TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,owner INTEGER,request TEXT UNIQUE,created INTEGER,details TEXT,status TEXT,payment TEXT);
CREATE INDEX IF NOT EXISTS by_owner ON orders(owner);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,oid INTEGER,created INTEGER,message TEXT);
CREATE INDEX IF NOT EXISTS by_order ON events(oid);
CREATE TABLE IF NOT EXISTS stock(id TEXT PRIMARY KEY,sold INTEGER,delta INTEGER);
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,paused INTEGER,banner TEXT);
INSERT OR IGNORE INTO settings VALUES(1,0,'');
CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY,until INTEGER,n INTEGER);`);
  connection = {
    all: (q, ...args) => db.prepare(q).all(...args),
    one: (q, ...args) => db.prepare(q).get(...args),
    run: (q, ...args) => db.prepare(q).run(...args),
    transaction(fn) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const value = fn();
        db.exec("COMMIT");
        return value;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
  };
  return connection;
}
