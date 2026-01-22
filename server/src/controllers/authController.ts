import { Request, Response } from "express";
import { User } from "../models/User";
import { generateToken } from "../config/jwt";
import { sendVerificationEmail } from "../utils/email";
import crypto from "crypto";

interface RegisterRequest extends Request {
  body: {
    name: string;
    email: string;
    password: string;
  };
}

interface LoginRequest extends Request {
  body: {
    email: string;
    password: string;
  };
}

export const register = async (
  req: RegisterRequest,
  res: Response,
): Promise<void> => {
  try {
    const { name, email, password } = req.body;
    console.log("Register request received for email:", email);

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
      return;
    }

    // Generate verification code
    const verificationCode = crypto.randomBytes(32).toString("hex");

    // Create new user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      verificationCode,
    });

    // Save user (password will be hashed by pre-save middleware)
    await user.save();

    // Send verification email
    try {
      await sendVerificationEmail(user.email, verificationCode);
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      // Don't fail registration if email fails, but log it
    }

    // Return user data (no token until verified)
    res.status(201).json({
      success: true,
      message:
        "User registered successfully. Please check your email to verify your account.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
      },
    });

    console.log("Response sent from register");
  } catch (error) {
    console.error("Registration error:", error);

    // Handle mongoose validation errors
    if (
      error instanceof Error &&
      "name" in error &&
      error.name === "ValidationError"
    ) {
      res.status(400).json({
        success: false,
        message: error.message || "Validation error",
      });
      return;
    }

    // Handle duplicate key error
    if (
      error instanceof Error &&
      "code" in error &&
      (error as any).code === 11000
    ) {
      res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

export const login = async (
  req: LoginRequest,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    // Check if user is verified
    if (!user.isVerified) {
      res.status(401).json({
        success: false,
        message:
          "Email not verified. Please verify your email before logging in.",
      });
      return;
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
    });

    // Set httpOnly cookie with the token
    res.cookie('token', token, {
      httpOnly: true,        // Prevents JavaScript access (XSS protection)
      secure: process.env.NODE_ENV === 'production', // HTTPS only in production
      sameSite: 'strict',    // CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Return user data (token is in cookie)
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

export const getProfile = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          isVerified: user.isVerified,
          },
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve profile",
    });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    // Clear the httpOnly cookie
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
};

export const verifyEmail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { code } = req.query;

    console.log("Email verification attempt with code:", code);

    if (!code || typeof code !== "string") {
      res.status(400).json({
        success: false,
        message: "Verification code is required",
      });
      return;
    }

    // Find user with the verification code
    const user = await User.findOne({ verificationCode: code });
    if (!user) {
      res.status(400).json({
        success: false,
        message: "Invalid verification code",
      });
      return;
    }

    // Check if already verified
    if (user.isVerified) {
      res.status(400).json({
        success: false,
        message: "Email is already verified",
      });
      return;
    }

    // Update user as verified and clear verification code
    user.isVerified = true;
    user.verificationCode = undefined as any;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Email verification error:", error);
    res.status(500).json({
      success: false,
      message: "Email verification failed",
    });
  }
};
