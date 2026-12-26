# Sales reports

A small internal web app. `npm start` runs it on port 3000, `npm test` runs the tests. No dependencies.

Sign-in is handled by a proxy that sets the `x-user` header. `src/users.js` says which regions each person can see.
