# Put AK.$ FREELANCERS online

1. Go to console.firebase.google.com and create a project.
2. Build > Authentication > Get started > turn on Email/Password.
3. Build > Firestore Database > Create database (production mode). Location: asia-south1 (Mumbai) is a good choice in India.
4. Firestore > Rules: replace everything with the contents of firestore.rules, then Publish.
5. Project settings > Your apps > Web (</>): copy the values into config.js.
6. Go to app.netlify.com/drop and drag this whole folder in. Sign in to keep the site. You get a public link.
7. On your live site, sign up with your own email. In Firebase > Authentication, copy your User UID.
8. In Firestore, start a collection named admins. Use your UID as the Document ID, add any field, and save.
9. Log in again. You can now approve partners and reply to customer care requests.

Note: double-clicking index.html on your computer will not run the logins. Use the online link.
