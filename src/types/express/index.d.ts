declare namespace Express {
  interface Request {
    user: { id: string; _id?: string; role?: string };
  }
}
