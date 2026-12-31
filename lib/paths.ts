import path from "node:path";

// Where photos and closet data live. On a host, point DATA_DIR at a persistent disk.
export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
