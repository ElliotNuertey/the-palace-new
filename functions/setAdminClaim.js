const {
  initializeApp,
  cert,
} = require("firebase-admin/app");

const {
  getAuth,
} = require("firebase-admin/auth");

const serviceAccount =
  require(process.env.GOOGLE_APPLICATION_CREDENTIALS);

initializeApp({
  credential:
    cert(serviceAccount),
});

async function setAdminClaim() {
  const email =
    "nuerteyelliot@gmail.com";

  console.log(
    `Looking up ${email}...`,
  );

  const user =
    await getAuth().getUserByEmail(
      email,
    );

  console.log(
    `User found: ${user.uid}`,
  );

  console.log(
    "Current claims:",
    user.customClaims || {},
  );

  await getAuth().setCustomUserClaims(
    user.uid,
    {
      ...(user.customClaims || {}),

      admin: true,

      role: "admin",
    },
  );

  console.log("");
  console.log(
    "SUCCESS: Admin claims set.",
  );

  console.log({
    admin: true,
    role: "admin",
  });

  console.log("");
  console.log(
    "Sign out and sign back in to refresh the token.",
  );
}

setAdminClaim()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(
      "FAILED:",
      error,
    );

    process.exit(1);
  });