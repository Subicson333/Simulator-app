import { Router, Request, Response } from "express";

const router = Router();

interface LoginRequest {
  username: string;
  password: string;
}

router.post("/login", (req: Request<{}, {}, LoginRequest>, res: Response) => {
  const { username, password } = req.body;

  const validUsername = process.env.LOGIN_USERNAME || "admin";
  const validPassword = process.env.LOGIN_PASSWORD || "password123";

  if (username === validUsername && password === validPassword) {
    return res.json({
      success: true,
      token: "mock-jwt-token-" + Date.now(),
      message: "Login successful",
    });
  }

  return res.status(401).json({
    success: false,
    message: "Invalid username or password",
  });
});

export default router;
