# Turn on cloud saving (about 10 minutes, free)

1. Go to console.firebase.google.com, sign in, and create a project. Stay on the free Spark plan.
2. Build > Authentication > Get started > Sign-in method > turn on **Email/Password**.
3. Build > Firestore Database > Create database > **Production mode**.
4. In Firestore's **Rules** tab, replace everything with the contents of `firestore.rules`, then Publish.
5. Project settings (gear) > copy **Project ID** and **Web API Key** (add a web app if the key is missing).
6. Paste both into `js/config.js` and commit.

Next time you open Drop it asks you to make your account again, then uploads the progress on that phone.

Note: handles aren't real email addresses, so there is no "forgot password". Write yours down.
