import { hashPassword } from 'better-auth/crypto';
import { env } from '../config/env.js';
import {
  accountsCollection,
  toIdVariants,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import { connectDB, disconnectDB } from '../db/connection.js';
import { getAuth, revokeUserSessions } from '../lib/auth.js';
import { emailSchema, passwordSchema, usernameSchema } from '../validators/common.js';

async function run() {
  const username = usernameSchema.parse(env.ADMIN_USERNAME);
  const email = emailSchema.parse(env.ADMIN_EMAIL);
  const password = passwordSchema.parse(env.ADMIN_PASSWORD);

  await connectDB();

  const users = usersCollection();
  const existingUser = await users.findOne({ $or: [{ email }, { username }] });

  if (existingUser) {
    const now = new Date();
    const resolvedName = existingUser.name || existingUser.username || username;
    const resolvedDisplayUsername = existingUser.displayUsername || existingUser.username || username;

    await users.updateOne(
      { _id: existingUser._id },
      {
        $set: {
          name: resolvedName,
          displayUsername: resolvedDisplayUsername,
          role: 'admin',
          isActive: true,
          emailVerified: true,
          updatedAt: now,
        },
      },
    );

    // If this was a legacy user without a Better Auth credential account, create one now.
    const accounts = accountsCollection();
    const existingCredential = await accounts.findOne({
      providerId: 'credential',
      userId: { $in: toIdVariants(existingUser._id.toString()) },
    });

    if (!existingCredential) {
      await accounts.insertOne({
        accountId: existingUser._id.toString(),
        providerId: 'credential',
        userId: existingUser._id,
        password: await hashPassword(password),
        createdAt: now,
        updatedAt: now,
      });
      console.log(`Created Better Auth password credential for existing admin "${existingUser.username}".`);
    }

    console.log(
      `Admin "${existingUser.username}" (${existingUser.email}) is active and ready. ` +
        'Existing password was left unchanged if already set.',
    );
    return;
  }

  // Create a brand-new admin through Better Auth so password hashing and accounts stay consistent.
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
  await users.updateOne(
    { _id: toObjectId(created.user.id) },
    {
      $set: {
        role: 'admin',
        isActive: true,
        emailVerified: true,
        updatedAt: new Date(),
      },
    },
  );

  console.log(`Admin "${username}" (${email}) created via Better Auth.`);
}

run()
  .catch((err) => {
    console.error('Seeding failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
