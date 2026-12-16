import { hashPassword } from "better-auth/crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../db/connection.js";
import { getAuth, revokeUserSessions } from "../lib/auth.js";
import { User } from "../models/index.js";
import {
  emailSchema,
  passwordSchema,
  usernameSchema,
} from "../validators/common.js";

async function run() {
  const username = usernameSchema.parse(env.ADMIN_USERNAME);
  const email = emailSchema.parse(env.ADMIN_EMAIL);
  const password = passwordSchema.parse(env.ADMIN_PASSWORD);

  await connectDB();

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });

  if (existingUser) {
    if (!existingUser.name) {
      existingUser.name = existingUser.username || username;
    }
    if (!existingUser.displayUsername) {
      existingUser.displayUsername = existingUser.username || username;
    }
    existingUser.role = "admin";
    existingUser.isActive = true;
    existingUser.emailVerified = true;
    await existingUser.save();

    const db = mongoose.connection.db;
    if (db) {
      const accounts = db.collection("accounts");
      const existingCredential = await accounts.findOne({
        providerId: "credential",
        userId: { $in: [existingUser._id, existingUser._id.toString()] },
      });

      if (!existingCredential) {
        const now = new Date();
        await accounts.insertOne({
          accountId: existingUser._id.toString(),
          providerId: "credential",
          userId: existingUser._id,
          password: await hashPassword(password),
          createdAt: now,
          updatedAt: now,
        });
        console.log(
          `Existing user "${existingUser.username}" upgraded to Better Auth & promoted to admin. Log in with "${existingUser.username}" (or ${existingUser.email}) and ADMIN_PASSWORD from your .env.`,
        );
        return;
      }
    }

    console.log(
      `Existing user "${existingUser.username}" promoted to admin (password unchanged).`,
    );
    return;
  }

  const auth = getAuth();
  const created = await auth.api.signUpEmail({
    body: {
      name: username,
      username,
      email,
      password,
    },
  });

  await revokeUserSessions(created.user.id);

  await User.updateOne(
    { _id: created.user.id },
    {
      $set: {
        role: "admin",
        isActive: true,
        emailVerified: true,
      },
    },
  );

  console.log(
    `Admin "${username}" created! Log in with "${username}" (or ${email}) and the password from your .env.`,
  );
}

run()
  .catch((err) => {
    console.error("Seeding failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
