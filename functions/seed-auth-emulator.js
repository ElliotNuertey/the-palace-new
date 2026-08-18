const admin = require("firebase-admin");

/*
|--------------------------------------------------------------------------
| Use the LOCAL Authentication Emulator
|--------------------------------------------------------------------------
*/

process.env.FIREBASE_AUTH_EMULATOR_HOST =
  "127.0.0.1:9099";

admin.initializeApp({
  projectId: "the-palace-new",
});

const auth = admin.auth();

/*
|--------------------------------------------------------------------------
| Local Admin Account
|--------------------------------------------------------------------------
*/

const ADMIN_EMAIL =
  "admin@thepalacenew.local";

const ADMIN_PASSWORD =
  "PalaceAdmin123!";

/*
|--------------------------------------------------------------------------
| Create / Update Local Admin
|--------------------------------------------------------------------------
*/

async function createAdmin() {
  try {
    let user;

    /*
     * Check whether the user already exists.
     */

    try {
      user =
        await auth.getUserByEmail(
          ADMIN_EMAIL,
        );

      console.log(
        "Local admin already exists.",
      );
    } catch (error) {
      if (
        error.code ===
        "auth/user-not-found"
      ) {
        user =
          await auth.createUser({
            email:
              ADMIN_EMAIL,

            password:
              ADMIN_PASSWORD,

            emailVerified:
              true,

            displayName:
              "The Palace New Admin",
          });

        console.log(
          "✅ Local admin created.",
        );
      } else {
        throw error;
      }
    }

    /*
     * Set the custom admin role.
     *
     * This is the important security step.
     */

    await auth.setCustomUserClaims(
      user.uid,
      {
        role: "admin",
        admin: true,
      },
    );

    console.log("");
    console.log(
      "✅ Admin role assigned.",
    );

    console.log("");
    console.log(
      "Local Admin Login",
    );

    console.log(
      "---------------------------",
    );

    console.log(
      `Email: ${ADMIN_EMAIL}`,
    );

    console.log(
      `Password: ${ADMIN_PASSWORD}`,
    );

    console.log(
      "Role: admin",
    );

    console.log(
      "---------------------------",
    );

    console.log("");

    console.log(
      "The custom claim is now:",
    );

    console.log(
      '{ role: "admin", admin: true }',
    );

    console.log("");

    process.exit(0);
  } catch (error) {
    console.error(
      "❌ Unable to create/configure local admin:",
      error,
    );

    process.exit(1);
  }
}

createAdmin();